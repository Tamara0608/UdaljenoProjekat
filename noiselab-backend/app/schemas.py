from datetime import datetime
from typing import Optional
from pydantic import BaseModel, Field


# ── Readings ─────────────────────────────────────────────────────────────────

class ReadingIn(BaseModel):
    raw: int = Field(..., ge=0, le=4095)
    level: int = Field(..., ge=0, le=6)
    db_value: float
    device_id: str = "ESP32-LAB-01"


class ReadingOut(BaseModel):
    id: int
    time: datetime
    raw: int
    level: int
    db_value: float
    device_id: str
    buzzer_should_fire: bool = False

    model_config = {"from_attributes": True}


# ── Aggregated ────────────────────────────────────────────────────────────────

class AggregatedBucket(BaseModel):
    bucket: datetime
    avg_db: float
    max_db: float
    min_db: float
    critical_count: Optional[int] = None
    device_id: str


# ── Stats ─────────────────────────────────────────────────────────────────────

class StatsOut(BaseModel):
    avg_db: Optional[float]
    max_db: Optional[float]
    min_db: Optional[float]
    last_db: Optional[float]
    total_samples: int
    critical_samples: int


# ── Histogram ─────────────────────────────────────────────────────────────────

class HistogramBucket(BaseModel):
    category: str
    count: int
    color_hex: str


# ── Alerts ────────────────────────────────────────────────────────────────────

class AlertOut(BaseModel):
    id: int
    time: datetime
    db_value: float
    level: int
    message: str
    device_id: str
    acknowledged: bool

    model_config = {"from_attributes": True}