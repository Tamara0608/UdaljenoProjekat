-- NoiseLab database schema

CREATE TABLE IF NOT EXISTS noise_readings (
    id        BIGSERIAL PRIMARY KEY,
    time      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    raw       INTEGER NOT NULL,
    level     SMALLINT NOT NULL,
    db_value  REAL NOT NULL,
    device_id VARCHAR(64) NOT NULL DEFAULT 'ESP32-LAB-01'
);

CREATE TABLE IF NOT EXISTS noise_alerts (
    id             BIGSERIAL PRIMARY KEY,
    time           TIMESTAMPTZ NOT NULL,
    db_value       REAL NOT NULL,
    level          SMALLINT NOT NULL,
    message        TEXT NOT NULL,
    device_id      VARCHAR(64) NOT NULL,
    acknowledged   BOOLEAN NOT NULL DEFAULT FALSE
);

CREATE TABLE IF NOT EXISTS devices (
    device_id     VARCHAR(64) PRIMARY KEY,
    label         VARCHAR(128),
    location      VARCHAR(256),
    registered_at TIMESTAMPTZ,
    last_seen     TIMESTAMPTZ,
    active        BOOLEAN NOT NULL DEFAULT TRUE
);

-- ── NOVA TABELA: pragovi buke ─────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS thresholds (
    key    VARCHAR(32) PRIMARY KEY,
    min_db INTEGER NOT NULL,
    max_db INTEGER NOT NULL
);

-- Default vrijednosti (INSERT OR IGNORE — ne briše postojeće)
INSERT INTO thresholds (key, min_db, max_db) VALUES
    ('veoma_tiho',   0,   30),
    ('tiho',         30,  50),
    ('umereno',      50,  65),
    ('glasno',       65,  80),
    ('veoma_glasno', 80,  100),
    ('kriticno',     100, 140)
ON CONFLICT (key) DO NOTHING;

-- View: per-minute aggregates
CREATE OR REPLACE VIEW noise_per_minute AS
SELECT
    date_trunc('minute', time) AS bucket,
    AVG(db_value)              AS avg_db,
    MAX(db_value)              AS max_db,
    MIN(db_value)              AS min_db,
    device_id
FROM noise_readings
GROUP BY date_trunc('minute', time), device_id;

-- View: per-hour aggregates with critical count
CREATE OR REPLACE VIEW noise_per_hour AS
SELECT
    date_trunc('hour', time)                          AS bucket,
    AVG(db_value)                                     AS avg_db,
    MAX(db_value)                                     AS max_db,
    MIN(db_value)                                     AS min_db,
    COUNT(*) FILTER (WHERE db_value >= 100)           AS critical_count,
    device_id
FROM noise_readings
GROUP BY date_trunc('hour', time), device_id;

-- View: daily stats with histogram counts per level category
CREATE OR REPLACE VIEW noise_daily_stats AS
SELECT
    date_trunc('day', time)                         AS bucket,
    AVG(db_value)                                   AS avg_db,
    MAX(db_value)                                   AS max_db,
    MIN(db_value)                                   AS min_db,
    COUNT(*) FILTER (WHERE level = 0)               AS cat_very_quiet,
    COUNT(*) FILTER (WHERE level = 1)               AS cat_quiet,
    COUNT(*) FILTER (WHERE level = 2)               AS cat_moderate,
    COUNT(*) FILTER (WHERE level = 3)               AS cat_loud,
    COUNT(*) FILTER (WHERE level = 4)               AS cat_very_loud,
    COUNT(*) FILTER (WHERE level >= 5)              AS cat_critical,
    device_id
FROM noise_readings
GROUP BY date_trunc('day', time), device_id;

-- Indexes
CREATE INDEX IF NOT EXISTS idx_readings_time       ON noise_readings (time DESC);
CREATE INDEX IF NOT EXISTS idx_readings_device     ON noise_readings (device_id, time DESC);
CREATE INDEX IF NOT EXISTS idx_alerts_device_time  ON noise_alerts   (device_id, time DESC);