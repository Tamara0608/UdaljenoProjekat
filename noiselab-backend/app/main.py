from datetime import datetime, timezone
from typing import Optional
from contextlib import asynccontextmanager
from fastapi import Depends, FastAPI, HTTPException, Query, WebSocket, WebSocketDisconnect
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import text

from app import crud
from app.database import get_db, AsyncSessionLocal
from app.schemas import (
    AggregatedBucket,
    AlertOut,
    HistogramBucket,
    ReadingIn,
    ReadingOut,
    StatsOut,
)
from app.ws_manager import manager

# ── Default thresholds ────────────────────────────────────────────────────────

DEFAULT_THRESHOLDS = {
    "veoma_tiho":   [0,   30],
    "tiho":         [30,  50],
    "umereno":      [50,  65],
    "glasno":       [65,  80],
    "veoma_glasno": [80,  100],
    "kriticno":     [100, 140],
}

# ── Actuator state ────────────────────────────────────────────────────────────

actuator_state: dict = {
    "leds": [False] * 6,
    "buzzer_manual": False,
    "buzzer_auto": True,
    "thresholds": dict(DEFAULT_THRESHOLDS),
    "wifi_ssid": "",
    "last_level": 0,
    "manual_led_mode": False,  # ESP32 čita ovo da zna da ugasi auto lampice
}

import bcrypt as _bcrypt

async def _get_password_hash() -> str | None:
    async with AsyncSessionLocal() as db:
        try:
            result = await db.execute(text("SELECT password_hash FROM admin_users WHERE username = 'admin'"))
            row = result.fetchone()
            return row[0] if row else None
        except Exception:
            return None

async def _set_password_hash(new_hash: str) -> None:
    async with AsyncSessionLocal() as db:
        await db.execute(
            text("INSERT INTO admin_users (username, password_hash) VALUES ('admin', :h) ON CONFLICT (username) DO UPDATE SET password_hash = EXCLUDED.password_hash"),
            {"h": new_hash}
        )
        await db.commit()


async def load_thresholds_from_db():
    async with AsyncSessionLocal() as db:
        try:
            result = await db.execute(text("SELECT key, min_db, max_db FROM thresholds"))
            rows = result.fetchall()
            if rows:
                for row in rows:
                    actuator_state["thresholds"][row.key] = [row.min_db, row.max_db]
        except Exception:
            pass


async def save_thresholds_to_db(thresholds: dict):
    async with AsyncSessionLocal() as db:
        try:
            for key, val in thresholds.items():
                await db.execute(
                    text("""
                        INSERT INTO thresholds (key, min_db, max_db)
                        VALUES (:key, :min_db, :max_db)
                        ON CONFLICT (key) DO UPDATE
                        SET min_db = EXCLUDED.min_db,
                            max_db = EXCLUDED.max_db
                    """),
                    {"key": key, "min_db": val[0], "max_db": val[1]},
                )
            await db.commit()
        except Exception as e:
            await db.rollback()
            raise e


@asynccontextmanager
async def lifespan(app: FastAPI):
    await load_thresholds_from_db()
    yield


app = FastAPI(title="NoiseLab API", version="1.0.0", lifespan=lifespan)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=False,
    allow_methods=["*"],
    allow_headers=["*"],
)


def db_to_level(db: float, thresholds: dict) -> int:
    if db < thresholds["veoma_tiho"][1]: return 1
    if db < thresholds["tiho"][1]:       return 2
    if db < thresholds["umereno"][1]:    return 3
    if db < thresholds["glasno"][1]:     return 4
    if db < thresholds["veoma_glasno"][1]: return 5
    return 6


class BuzzerIn(BaseModel):
    active: bool

class LedIn(BaseModel):
    active: bool

class ManualLedModeIn(BaseModel):
    active: bool

class ThresholdsIn(BaseModel):
    veoma_tiho:   list[int]
    tiho:         list[int]
    umereno:      list[int]
    glasno:       list[int]
    veoma_glasno: list[int]
    kriticno:     list[int]

class WifiIn(BaseModel):
    ssid: str

class ChangePasswordIn(BaseModel):
    current: str
    new: str


# ── Health ────────────────────────────────────────────────────────────────────

@app.get("/health")
async def health(db: AsyncSession = Depends(get_db)):
    await db.execute(text("SELECT 1"))
    return {
        "status": "ok",
        "ws_clients": manager.count(),
        "timestamp": datetime.now(timezone.utc).isoformat(),
    }


# ── Readings ──────────────────────────────────────────────────────────────────

@app.post("/api/readings", response_model=ReadingOut, status_code=201)
async def create_reading(
    body: ReadingIn,
    db: AsyncSession = Depends(get_db),
):
    calculated_level = db_to_level(body.db_value, actuator_state["thresholds"])
    actuator_state["last_level"] = calculated_level
    corrected = body.model_copy(update={"level": calculated_level})
    reading = await crud.insert_reading(db, corrected)

    if body.db_value >= actuator_state["thresholds"]["kriticno"][0]:
        await crud.insert_alert(db, corrected, reading.time)

    buzzer_should_fire = actuator_state["buzzer_manual"] or (
        actuator_state["buzzer_auto"] and calculated_level >= 4
    )

    await manager.broadcast({
        "type": "reading",
        "id": reading.id,
        "time": reading.time.isoformat(),
        "raw": reading.raw,
        "level": calculated_level,
        "db_value": reading.db_value,
        "device_id": reading.device_id,
        "buzzer_should_fire": buzzer_should_fire,
        "buzzer_manual": actuator_state["buzzer_manual"],
    })

    return ReadingOut(
        id=reading.id,
        time=reading.time,
        raw=reading.raw,
        level=calculated_level,
        db_value=reading.db_value,
        device_id=reading.device_id,
        buzzer_should_fire=buzzer_should_fire,
    )


@app.get("/api/readings", response_model=list[ReadingOut])
async def list_readings(
    from_dt: Optional[datetime] = Query(None, alias="from"),
    to_dt: Optional[datetime] = Query(None, alias="to"),
    limit: int = Query(200, ge=1, le=1000),
    device_id: Optional[str] = None,
    db: AsyncSession = Depends(get_db),
):
    return await crud.get_readings(db, from_dt, to_dt, limit, device_id)


@app.get("/api/readings/aggregated", response_model=list[AggregatedBucket])
async def aggregated_readings(
    bucket: str = Query("minute", pattern="^(minute|hour|day)$"),
    from_dt: Optional[datetime] = Query(None, alias="from"),
    to_dt: Optional[datetime] = Query(None, alias="to"),
    device_id: Optional[str] = None,
    db: AsyncSession = Depends(get_db),
):
    return await crud.get_aggregated(db, bucket, from_dt, to_dt, device_id)


# ── Stats ─────────────────────────────────────────────────────────────────────

@app.get("/api/stats", response_model=StatsOut)
async def stats(
    from_dt: Optional[datetime] = Query(None, alias="from"),
    to_dt: Optional[datetime] = Query(None, alias="to"),
    device_id: Optional[str] = None,
    db: AsyncSession = Depends(get_db),
):
    critical_threshold = float(actuator_state["thresholds"]["kriticno"][0])
    return await crud.get_stats(db, from_dt, to_dt, device_id, critical_threshold)


# ── Histogram ─────────────────────────────────────────────────────────────────

@app.get("/api/histogram", response_model=list[HistogramBucket])
async def histogram(
    from_dt: Optional[datetime] = Query(None, alias="from"),
    to_dt: Optional[datetime] = Query(None, alias="to"),
    device_id: Optional[str] = None,
    db: AsyncSession = Depends(get_db),
):
    return await crud.get_histogram(db, from_dt, to_dt, device_id)


# ── Alerts ────────────────────────────────────────────────────────────────────

@app.get("/api/alerts", response_model=list[AlertOut])
async def list_alerts(
    limit: int = Query(50, ge=1, le=500),
    acknowledged: Optional[bool] = None,
    device_id: Optional[str] = None,
    db: AsyncSession = Depends(get_db),
):
    return await crud.get_alerts(db, limit, acknowledged, device_id)


@app.patch("/api/alerts/{alert_id}/acknowledge", response_model=AlertOut)
async def ack_alert(
    alert_id: int,
    db: AsyncSession = Depends(get_db),
):
    result = await crud.acknowledge_alert(db, alert_id)
    if result is None:
        raise HTTPException(status_code=404, detail="Alert not found")
    return result


# ── Actuators ─────────────────────────────────────────────────────────────────

@app.get("/api/actuators/state")
async def get_actuator_state():
    return actuator_state


@app.post("/api/actuators/buzzer")
async def set_buzzer(body: BuzzerIn):
    actuator_state["buzzer_manual"] = body.active
    return actuator_state


@app.post("/api/actuators/buzzer_auto")
async def set_buzzer_auto(body: BuzzerIn):
    actuator_state["buzzer_auto"] = body.active
    return actuator_state


@app.post("/api/actuators/led/{led_id}")
async def set_led(led_id: int, body: LedIn):
    if led_id < 1 or led_id > 6:
        raise HTTPException(status_code=422, detail="led_id must be 1–6")
    actuator_state["leds"][led_id - 1] = body.active
    return actuator_state


@app.post("/api/actuators/manual_led_mode")
async def set_manual_led_mode(body: ManualLedModeIn):
    actuator_state["manual_led_mode"] = body.active
    return actuator_state


@app.post("/api/actuators/thresholds")
async def set_thresholds(body: ThresholdsIn):
    actuator_state["thresholds"] = body.model_dump()
    await save_thresholds_to_db(actuator_state["thresholds"])
    await manager.broadcast({"type": "thresholds", "thresholds": actuator_state["thresholds"]})
    return actuator_state


@app.post("/api/device/wifi")
async def set_wifi(body: WifiIn):
    actuator_state["wifi_ssid"] = body.ssid
    return {"ok": True}


# ── Auth ──────────────────────────────────────────────────────────────────────

@app.post("/api/auth/change-password")
async def change_password(body: ChangePasswordIn):
    if len(body.new) < 8:
        raise HTTPException(status_code=400, detail="Nova lozinka mora imati minimum 8 karaktera")
    stored_hash = await _get_password_hash()
    if stored_hash:
        if not _bcrypt.checkpw(body.current.encode(), stored_hash.encode()):
            raise HTTPException(status_code=400, detail="Pogrešna trenutna lozinka")
    else:
        if body.current != "admin123":
            raise HTTPException(status_code=400, detail="Pogrešna trenutna lozinka")
    new_hash = _bcrypt.hashpw(body.new.encode(), _bcrypt.gensalt(12)).decode()
    await _set_password_hash(new_hash)
    return {"ok": True}


# ── WebSocket ─────────────────────────────────────────────────────────────────

@app.websocket("/ws/live")
async def websocket_live(websocket: WebSocket):
    await manager.connect(websocket)
    try:
        while True:
            await websocket.receive_text()
    except WebSocketDisconnect:
        manager.disconnect(websocket)