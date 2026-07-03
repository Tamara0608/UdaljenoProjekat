from datetime import datetime, timezone
from typing import Optional
from sqlalchemy import func, select, text, update
from sqlalchemy.ext.asyncio import AsyncSession

from app.models import NoiseAlert, NoiseReading
from app.schemas import (
    AggregatedBucket,
    AlertOut,
    HistogramBucket,
    ReadingIn,
    ReadingOut,
    StatsOut,
)

# ── Level metadata ────────────────────────────────────────────────────────────

_LEVEL_META: list[tuple[str, str]] = [
    ("Veoma tiho",   "#00F5D4"),
    ("Tiho",         "#00FF99"),
    ("Umereno",      "#7FE7C4"),
    ("Glasno",       "#FFC857"),
    ("Veoma glasno", "#FF4D6D"),
    ("Kriticno",     "#FF0000"),
    ("Kriticno",     "#FF0000"),
]


# ── Readings ──────────────────────────────────────────────────────────────────

async def insert_reading(db: AsyncSession, data: ReadingIn) -> ReadingOut:
    reading = NoiseReading(
        raw=data.raw,
        level=data.level,
        db_value=data.db_value,
        device_id=data.device_id,
    )
    db.add(reading)
    await db.flush()
    await db.refresh(reading)
    await db.commit()
    return ReadingOut.model_validate(reading)


async def get_readings(
    db: AsyncSession,
    from_dt: Optional[datetime],
    to_dt: Optional[datetime],
    limit: int,
    device_id: Optional[str],
) -> list[ReadingOut]:
    stmt = select(NoiseReading).order_by(NoiseReading.time.desc()).limit(limit)
    if from_dt:
        stmt = stmt.where(NoiseReading.time >= from_dt)
    if to_dt:
        stmt = stmt.where(NoiseReading.time <= to_dt)
    if device_id:
        stmt = stmt.where(NoiseReading.device_id == device_id)
    result = await db.execute(stmt)
    rows = result.scalars().all()
    return [ReadingOut.model_validate(r) for r in rows]


# ── Aggregated ────────────────────────────────────────────────────────────────

_VIEW_MAP = {
    "minute": "noise_per_minute",
    "hour":   "noise_per_hour",
    "day":    "noise_daily_stats",
}


async def get_aggregated(
    db: AsyncSession,
    bucket: str,
    from_dt: Optional[datetime],
    to_dt: Optional[datetime],
    device_id: Optional[str],
) -> list[AggregatedBucket]:
    view = _VIEW_MAP.get(bucket, "noise_per_minute")
    conditions: list[str] = []
    params: dict = {}
    if from_dt:
        conditions.append("bucket >= :from_dt")
        params["from_dt"] = from_dt
    if to_dt:
        conditions.append("bucket <= :to_dt")
        params["to_dt"] = to_dt
    if device_id:
        conditions.append("device_id = :device_id")
        params["device_id"] = device_id

    where_clause = ("WHERE " + " AND ".join(conditions)) if conditions else ""
    critical_col = (
        "critical_count" if view == "noise_per_hour" else "NULL::bigint AS critical_count"
    )
    query = text(
        f"SELECT bucket, avg_db, max_db, min_db, {critical_col}, device_id "
        f"FROM {view} {where_clause} ORDER BY bucket DESC"
    )
    result = await db.execute(query, params)
    rows = result.mappings().all()
    return [AggregatedBucket(**dict(r)) for r in rows]


# ── Stats ─────────────────────────────────────────────────────────────────────

async def get_stats(
    db: AsyncSession,
    from_dt: Optional[datetime],
    to_dt: Optional[datetime],
    device_id: Optional[str],
    critical_threshold: float = 100.0,
) -> StatsOut:
    stmt = select(
        func.avg(NoiseReading.db_value).label("avg_db"),
        func.max(NoiseReading.db_value).label("max_db"),
        func.min(NoiseReading.db_value).label("min_db"),
        func.count().label("total_samples"),
        func.count().filter(NoiseReading.db_value >= critical_threshold).label("critical_samples"),
    )
    if from_dt:
        stmt = stmt.where(NoiseReading.time >= from_dt)
    if to_dt:
        stmt = stmt.where(NoiseReading.time <= to_dt)
    if device_id:
        stmt = stmt.where(NoiseReading.device_id == device_id)

    result = await db.execute(stmt)
    row = result.mappings().one()

    last_stmt = (
        select(NoiseReading.db_value)
        .order_by(NoiseReading.time.desc())
        .limit(1)
    )
    if device_id:
        last_stmt = last_stmt.where(NoiseReading.device_id == device_id)
    last_result = await db.execute(last_stmt)
    last_db = last_result.scalar_one_or_none()

    return StatsOut(
        avg_db=row["avg_db"],
        max_db=row["max_db"],
        min_db=row["min_db"],
        last_db=last_db,
        total_samples=row["total_samples"],
        critical_samples=row["critical_samples"],
    )


# ── Histogram — čita pragove iz baze ─────────────────────────────────────────

async def get_histogram(
    db: AsyncSession,
    from_dt: Optional[datetime],
    to_dt: Optional[datetime],
    device_id: Optional[str],
) -> list[HistogramBucket]:
    # Učitaj trenutne pragove iz baze
    _DEFAULTS = {
        "veoma_tiho":   (0,   30),
        "tiho":         (30,  50),
        "umereno":      (50,  65),
        "glasno":       (65,  80),
        "veoma_glasno": (80,  100),
        "kriticno":     (100, 140),
    }
    _KEY_META = [
        ("veoma_tiho",   "Veoma tiho",   "#00F5D4"),
        ("tiho",         "Tiho",         "#00FF99"),
        ("umereno",      "Umereno",      "#7FE7C4"),
        ("glasno",       "Glasno",       "#FFC857"),
        ("veoma_glasno", "Veoma glasno", "#FF4D6D"),
        ("kriticno",     "Kriticno",     "#FF0000"),
    ]

    thresh_dict: dict[str, tuple[int, int]] = dict(_DEFAULTS)
    try:
        thresh_result = await db.execute(
            text("SELECT key, min_db, max_db FROM thresholds ORDER BY min_db")
        )
        for row in thresh_result.fetchall():
            thresh_dict[row.key] = (row.min_db, row.max_db)
    except Exception:
        pass  # koristi defaulte

    buckets = []
    for key, name, color in _KEY_META:
        min_db, max_db = thresh_dict.get(key, _DEFAULTS[key])

        stmt = select(func.count()).where(
            NoiseReading.db_value >= min_db,
            NoiseReading.db_value < max_db,
        )
        if from_dt:
            stmt = stmt.where(NoiseReading.time >= from_dt)
        if to_dt:
            stmt = stmt.where(NoiseReading.time <= to_dt)
        if device_id:
            stmt = stmt.where(NoiseReading.device_id == device_id)

        result = await db.execute(stmt)
        count = result.scalar() or 0
        buckets.append(HistogramBucket(category=name, count=count, color_hex=color))

    return buckets


# ── Alerts ────────────────────────────────────────────────────────────────────

async def insert_alert(db: AsyncSession, reading: ReadingIn, time: datetime) -> None:
    alert = NoiseAlert(
        time=time,
        db_value=reading.db_value,
        level=reading.level,
        message=f"Kritičan nivo buke: {reading.db_value:.1f} dB",
        device_id=reading.device_id,
        acknowledged=False,
    )
    db.add(alert)
    await db.flush()
    await db.commit()


async def get_alerts(
    db: AsyncSession,
    limit: int,
    acknowledged: Optional[bool],
    device_id: Optional[str],
) -> list[AlertOut]:
    stmt = select(NoiseAlert).order_by(NoiseAlert.time.desc()).limit(limit)
    if acknowledged is not None:
        stmt = stmt.where(NoiseAlert.acknowledged == acknowledged)
    if device_id:
        stmt = stmt.where(NoiseAlert.device_id == device_id)
    result = await db.execute(stmt)
    rows = result.scalars().all()
    return [AlertOut.model_validate(r) for r in rows]


async def acknowledge_alert(db: AsyncSession, alert_id: int) -> Optional[AlertOut]:
    stmt = (
        update(NoiseAlert)
        .where(NoiseAlert.id == alert_id)
        .values(acknowledged=True)
        .returning(NoiseAlert)
    )
    result = await db.execute(stmt)
    await db.commit()
    row = result.scalars().one_or_none()
    return AlertOut.model_validate(row) if row else None