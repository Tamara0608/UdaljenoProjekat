/*
 * NoiseLab ESP32-S3 — KY-037 + 6 LEDs + Passive Buzzer
 * Sends POST /api/readings every 500ms, then polls GET /api/actuators/state.
 * Requires: ArduinoJson, WiFi, HTTPClient
 */

#include <WiFi.h>
#include <HTTPClient.h>
#include <ArduinoJson.h>

// ─── CONFIG ────────────────────────────────────────────────────────────────────
const char* SSID      = "YOUR_WIFI_SSID";
const char* PASS      = "YOUR_WIFI_PASSWORD";
const char* SERVER    = "http://192.168.1.100:8000";  // Backend IP:port
const char* DEVICE_ID = "ESP32-LAB01";

// ─── PINS ──────────────────────────────────────────────────────────────────────
const int MIC_PIN     = 34;
const int BUZZ_PIN    = 25;
const int LED_PINS[6] = {2, 4, 5, 18, 19, 21};

// ─── THRESHOLDS (synced from API on each poll) ─────────────────────────────────
float thresh_tiho         = 30.0f;
float thresh_umereno      = 50.0f;
float thresh_glasno       = 65.0f;
float thresh_veoma_glasno = 80.0f;
float thresh_kriticno     = 100.0f;

// LEDs lit per level: level 0→0, 1→2, 2→3, 3→4, 4→5, 5→6
const int LED_COUNT[6] = {0, 2, 3, 4, 5, 6};

// Buzzer frequency per level (level 0 = silent)
const int BUZZER_FREQ[6] = {0, 200, 700, 1200, 1700, 2200};

// ─── SETUP ─────────────────────────────────────────────────────────────────────
void setup() {
  Serial.begin(115200);

  for (int i = 0; i < 6; i++) {
    pinMode(LED_PINS[i], OUTPUT);
    digitalWrite(LED_PINS[i], LOW);
  }
  pinMode(BUZZ_PIN, OUTPUT);

  WiFi.begin(SSID, PASS);
  Serial.print("Connecting to WiFi");
  while (WiFi.status() != WL_CONNECTED) {
    delay(500);
    Serial.print(".");
  }
  Serial.println("\nConnected: " + WiFi.localIP().toString());
}

// ─── NOISE LEVEL (0-5) using synced thresholds ─────────────────────────────────
int mapLevel(float db) {
  if (db < thresh_tiho)         return 0;
  if (db < thresh_umereno)      return 1;
  if (db < thresh_glasno)       return 2;
  if (db < thresh_veoma_glasno) return 3;
  if (db < thresh_kriticno)     return 4;
  return 5;
}

// ─── APPLY LEDS ────────────────────────────────────────────────────────────────
void applyLeds(bool manualLeds[6], bool anyManual, int level) {
  if (anyManual) {
    for (int i = 0; i < 6; i++) {
      digitalWrite(LED_PINS[i], manualLeds[i] ? HIGH : LOW);
    }
  } else {
    int litCount = LED_COUNT[constrain(level, 0, 5)];
    for (int i = 0; i < 6; i++) {
      digitalWrite(LED_PINS[i], i < litCount ? HIGH : LOW);
    }
  }
}

// ─── POST /api/readings ─────────────────────────────────────────────────────────
void postReading(int raw, int level, float db) {
  if (WiFi.status() != WL_CONNECTED) return;

  HTTPClient http;
  http.begin(String(SERVER) + "/api/readings");
  http.addHeader("Content-Type", "application/json");

  StaticJsonDocument<128> doc;
  doc["raw"]       = raw;
  doc["level"]     = level;
  doc["db_value"]  = db;
  doc["device_id"] = DEVICE_ID;

  String body;
  serializeJson(doc, body);
  int code = http.POST(body);
  if (code < 0) Serial.println("POST error: " + String(code));
  http.end();
}

// ─── GET /api/actuators/state ──────────────────────────────────────────────────
void pollActuators(float currentDb) {
  if (WiFi.status() != WL_CONNECTED) return;

  HTTPClient http;
  http.begin(String(SERVER) + "/api/actuators/state");
  int code = http.GET();

  if (code != 200) {
    http.end();
    return;
  }

  String payload = http.getString();
  http.end();

  StaticJsonDocument<512> doc;
  DeserializationError err = deserializeJson(doc, payload);
  if (err) {
    Serial.println("JSON parse error: " + String(err.c_str()));
    return;
  }

  // Sync thresholds from API
  if (!doc["thresholds"]["tiho"].isNull()) {
    thresh_tiho         = doc["thresholds"]["tiho"][0].as<float>();
    thresh_umereno      = doc["thresholds"]["umereno"][0].as<float>();
    thresh_glasno       = doc["thresholds"]["glasno"][0].as<float>();
    thresh_veoma_glasno = doc["thresholds"]["veoma_glasno"][0].as<float>();
    thresh_kriticno     = doc["thresholds"]["kriticno"][0].as<float>();
  }

  // Recalculate level using updated thresholds
  int level = mapLevel(currentDb);

  // Parse LED overrides
  bool manualLeds[6];
  bool anyManual = false;
  for (int i = 0; i < 6; i++) {
    manualLeds[i] = doc["leds"][i].as<bool>();
    if (manualLeds[i]) anyManual = true;
  }

  bool buzzerManual = doc["buzzer_manual"].as<bool>();
  bool buzzerAuto   = doc["buzzer_auto"].as<bool>();

  // Apply LEDs: manual overrides if any, else level-based count
  applyLeds(manualLeds, anyManual, level);

  // Buzzer: manual always on, auto fires at level >= 4 (>=80 dB)
  if (buzzerManual) {
    tone(BUZZ_PIN, 1000);
  } else if (buzzerAuto && level >= 4) {
    tone(BUZZ_PIN, BUZZER_FREQ[constrain(level, 0, 5)]);
  } else {
    noTone(BUZZ_PIN);
  }
}

// ─── LOOP ──────────────────────────────────────────────────────────────────────
void loop() {
  // Average 10 ADC samples to reduce noise
  long sum = 0;
  for (int i = 0; i < 10; i++) {
    sum += analogRead(MIC_PIN);
    delayMicroseconds(500);
  }
  int raw = (int)(sum / 10);

  // Convert to dB (calibrated for KY-037 on 3.3V / 12-bit ADC)
  float voltage = raw * (3.3f / 4095.0f);
  float db      = 20.0f * log10f(voltage / 0.00631f + 1.0f);
  db            = constrain(db, 0.0f, 140.0f);

  int level = mapLevel(db);

  Serial.printf("raw=%d  db=%.1f  level=%d\n", raw, db, level);

  postReading(raw, level, db);
  pollActuators(db);

  delay(500);
}
