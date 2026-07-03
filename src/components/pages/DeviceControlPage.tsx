import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import { Lightbulb, Power, Save } from "lucide-react";
import { GlassCard, CardTitle } from "@/components/ui/GlassCard";
import { PageHeader } from "@/components/ui/PageHeader";
import { CATEGORIES } from "@/lib/noise";
import { toast } from "sonner";

export function DeviceControlPage() {
  const [thresholds, setThresholds] = useState(CATEGORIES.map((c) => ({ ...c })));
  const [leds, setLeds] = useState<boolean[]>([false, false, false, false, false, false]);
  const [manualLedMode, setManualLedMode] = useState(false);
  const [buzzerManual, setBuzzerManual] = useState(false);
  const [buzzerAuto, setBuzzerAuto] = useState(true);

  useEffect(() => {
    fetch("http://localhost:8000/api/actuators/state")
      .then((r) => r.json())
      .then((s) => {
        setLeds(s.leds);
        setBuzzerManual(s.buzzer_manual);
        setBuzzerAuto(s.buzzer_auto);
        if (s.thresholds) {
          const keys = ["veoma_tiho", "tiho", "umereno", "glasno", "veoma_glasno", "kriticno"];
          setThresholds((prev) =>
            prev.map((cat, i) => {
              const t = s.thresholds[keys[i]];
              return t ? { ...cat, min: t[0], max: t[1] } : cat;
            })
          );
        }
      })
      .catch(() => {});
  }, []);

  const updateThresh = (i: number, key: "min" | "max", v: number) => {
    setThresholds((t) => t.map((x, idx) => (idx === i ? { ...x, [key]: v } : x)));
  };

  const saveThresholds = async () => {
    const body = {
      veoma_tiho:   [thresholds[0].min, thresholds[0].max],
      tiho:         [thresholds[1].min, thresholds[1].max],
      umereno:      [thresholds[2].min, thresholds[2].max],
      glasno:       [thresholds[3].min, thresholds[3].max],
      veoma_glasno: [thresholds[4].min, thresholds[4].max],
      kriticno:     [thresholds[5].min, thresholds[5].max],
    };
    try {
      const res = await fetch("http://localhost:8000/api/actuators/thresholds", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      if (!res.ok) throw new Error();
      toast.success("Pragovi sačuvani", { description: "Podešavanja sinhronizovana sa uređajem." });
    } catch {
      toast.error("Greška pri čuvanju pragova");
    }
  };

  // Gasi svih 6 LED-ova na bekendu i u state-u
  const resetAllLeds = () => {
    setLeds([false, false, false, false, false, false]);
    for (let i = 1; i <= 6; i++) {
      fetch(`http://localhost:8000/api/actuators/led/${i}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ active: false }),
      }).catch(() => {});
    }
  };

  // Isključuje buzzer na bekendu i u state-u
  const turnOffBuzzer = async () => {
    try {
      await fetch("http://localhost:8000/api/actuators/buzzer", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ active: false }),
      });
      setBuzzerManual(false);
    } catch {}
  };

  const toggleManualLedMode = async () => {
    const next = !manualLedMode;
    setManualLedMode(next);
    resetAllLeds();
    // Obavijesti bekend o promjeni moda — ESP32 čita ovo polje
    // da zna da treba ugasiti automatske lampice čak i kad su sve LED false
    try {
      await fetch("http://localhost:8000/api/actuators/manual_led_mode", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ active: next }),
      });
    } catch {}
    toast(next ? "Manuelni mod aktivan" : "Automatski mod uključen — LED-ovi resetovani");
  };

  const toggleLed = async (i: number) => {
    if (!manualLedMode) return;
    const next = !leds[i];
    try {
      const res = await fetch(`http://localhost:8000/api/actuators/led/${i + 1}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ active: next }),
      });
      if (!res.ok) throw new Error();
      setLeds((l) => l.map((v, idx) => (idx === i ? next : v)));
      toast(`LED ${i + 1} ${next ? "uključen" : "isključen"}`);
    } catch {
      toast.error(`Greška pri upravljanju LED ${i + 1}`);
    }
  };

  const toggleBuzzerManual = async () => {
    const next = !buzzerManual;
    try {
      const res = await fetch("http://localhost:8000/api/actuators/buzzer", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ active: next }),
      });
      if (!res.ok) throw new Error();
      setBuzzerManual(next);

      // Kad se uključi ručni buzzer — isključi automatski mod
      if (next) {
        try {
          await fetch("http://localhost:8000/api/actuators/buzzer_auto", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ active: false }),
          });
          setBuzzerAuto(false);
        } catch {}
      }

      toast(next ? "Buzzer ručno uključen" : "Buzzer isključen");
    } catch {
      toast.error("Greška pri upravljanju buzzerom");
    }
  };

  const toggleBuzzerAuto = async () => {
    const next = !buzzerAuto;
    try {
      const res = await fetch("http://localhost:8000/api/actuators/buzzer_auto", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ active: next }),
      });
      if (!res.ok) throw new Error();
      setBuzzerAuto(next);
      // U oba slučaja (uključivanje i isključivanje) — isključi ručni buzzer
      await turnOffBuzzer();
      toast(next ? "Automatski mod uključen" : "Automatski mod isključen");
    } catch {
      toast.error("Greška pri upravljanju automatskim modom");
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="ESP32 · Aktuatori · Konfiguracija"
        title="Upravljanje uređajem"
        description="Daljinska konfiguracija pragova, LED indikatora i buzzera. Komande se šalju u realnom vremenu."
      />

      <GlassCard>
        <CardTitle>Konfiguracija pragova buke</CardTitle>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="text-left text-[11px] uppercase tracking-[0.18em] text-muted-foreground">
                <th className="py-2 pr-4">Nivo</th>
                <th className="py-2 pr-4">Donja granica (dB)</th>
                <th className="py-2 pr-4">Gornja granica (dB)</th>
                <th className="py-2 pr-4">Boja</th>
              </tr>
            </thead>
            <tbody>
              {thresholds.map((t, i) => (
                <tr key={t.label} className="border-t border-white/5">
                  <td className="py-3 pr-4 font-medium">{t.label}</td>
                  <td className="py-3 pr-4">
                    <input
                      type="number"
                      value={t.min}
                      onChange={(e) => updateThresh(i, "min", Number(e.target.value))}
                      className="w-24 bg-black/40 border border-white/10 rounded-lg px-3 py-1.5 outline-none focus:border-[color:var(--neon)]"
                    />
                  </td>
                  <td className="py-3 pr-4">
                    <input
                      type="number"
                      value={t.max}
                      onChange={(e) => updateThresh(i, "max", Number(e.target.value))}
                      className="w-24 bg-black/40 border border-white/10 rounded-lg px-3 py-1.5 outline-none focus:border-[color:var(--neon)]"
                    />
                  </td>
                  <td className="py-3 pr-4">
                    <span
                      className="inline-block w-8 h-3 rounded-full"
                      style={{ background: t.hex, boxShadow: `0 0 10px ${t.hex}aa` }}
                    />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <div className="mt-4 flex justify-end">
          <button
            onClick={saveThresholds}
            className="px-4 h-10 rounded-xl border border-white/10 hover:border-[color:var(--neon)] hover:text-[color:var(--neon)] text-sm flex items-center gap-2 bg-black/30"
          >
            <Save className="h-4 w-4" /> Sačuvaj pragove
          </button>
        </div>
      </GlassCard>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <GlassCard>
          <div className="flex items-center justify-between mb-4">
            <CardTitle>LED kontrola</CardTitle>
            <label className="flex items-center gap-2 cursor-pointer">
              <span className="text-xs text-muted-foreground">Manuelni mod</span>
              <button
                onClick={toggleManualLedMode}
                className="relative h-6 w-11 rounded-full transition-all flex-shrink-0"
                style={{
                  background: manualLedMode ? "var(--neon)" : "rgba(255,255,255,0.1)",
                  boxShadow: manualLedMode ? "0 0 12px var(--neon)" : "none",
                }}
              >
                <span
                  className="absolute top-0.5 h-5 w-5 rounded-full bg-white transition-transform duration-200"
                  style={{ transform: manualLedMode ? "translateX(1.25rem)" : "translateX(0.125rem)" }}
                />
              </button>
            </label>
          </div>
          <p className="text-xs text-muted-foreground mb-3">
            {manualLedMode
              ? "Manuelni mod aktivan — kliknite LED da promenite stanje"
              : "Manuelni mod isključen — LED prati nivo buke automatski"}
          </p>
          <div
            className={`grid grid-cols-3 sm:grid-cols-6 gap-3 transition-opacity ${
              !manualLedMode ? "opacity-40 pointer-events-none" : ""
            }`}
          >
            {leds.map((on, i) => (
              <motion.button
                key={i}
                whileHover={{ y: -2 }}
                whileTap={{ scale: 0.95 }}
                onClick={() => toggleLed(i)}
                className="relative flex flex-col items-center gap-2 p-3 rounded-xl border bg-black/40 transition"
                style={{
                  borderColor: on ? "rgba(255,200,87,0.6)" : "rgba(255,255,255,0.08)",
                  boxShadow: on ? "0 0 24px -6px #FFC857" : "none",
                }}
              >
                <Lightbulb
                  className="h-5 w-5"
                  style={{
                    color: on ? "#FFC857" : "#666",
                    filter: on ? "drop-shadow(0 0 6px #FFC857)" : "none",
                  }}
                />
                <span className="text-xs">LED {i + 1}</span>
                <span className="text-[10px] text-muted-foreground">{on ? "AKTIVAN" : "isključen"}</span>
              </motion.button>
            ))}
          </div>
        </GlassCard>

        <GlassCard>
          <CardTitle>Buzzer kontrola</CardTitle>
          <div className="space-y-4 mt-2">
            <div className="flex items-center justify-between p-4 rounded-xl bg-black/30 border border-white/5">
              <div>
                <div className="text-sm font-medium">Automatski mod</div>
                <div className="text-xs text-muted-foreground mt-0.5">
                  Aktivira se automatski na visokom nivou buke (≥80 dB)
                </div>
              </div>
              <button
                onClick={toggleBuzzerAuto}
                className="relative h-6 w-11 rounded-full transition flex-shrink-0"
                style={{
                  background: buzzerAuto ? "#00F5D4" : "rgba(255,255,255,0.1)",
                  boxShadow: buzzerAuto ? "0 0 12px #00F5D4" : "none",
                }}
              >
                <span
                  className="absolute top-0.5 h-5 w-5 rounded-full bg-white transition-transform"
                  style={{ transform: buzzerAuto ? "translateX(1.25rem)" : "translateX(0.125rem)" }}
                />
              </button>
            </div>

            <div className="flex items-center justify-between p-4 rounded-xl bg-black/30 border border-white/5">
              <div>
                <div className="text-sm font-medium">Ručno upravljanje</div>
                <div className="text-xs text-muted-foreground mt-0.5">
                  {buzzerManual ? "Buzzer je ručno uključen" : "Buzzer je isključen"}
                </div>
              </div>
              <motion.button
                whileHover={{ y: -1 }}
                whileTap={{ scale: 0.97 }}
                onClick={toggleBuzzerManual}
                className="px-4 py-2 rounded-xl text-sm font-semibold border transition flex-shrink-0"
                style={{
                  borderColor: buzzerManual ? "rgba(255,77,109,0.6)" : "rgba(0,255,153,0.6)",
                  background: buzzerManual
                    ? "linear-gradient(180deg, rgba(255,77,109,0.18), transparent)"
                    : "linear-gradient(180deg, rgba(0,255,153,0.18), transparent)",
                  color: buzzerManual ? "#FF4D6D" : "#00FF99",
                  boxShadow: buzzerManual ? "0 0 20px -8px #FF4D6D" : "0 0 20px -8px #00FF99",
                }}
              >
                <Power className="h-4 w-4 inline-block mr-2 -mt-0.5" />
                {buzzerManual ? "Isključi buzzer" : "Uključi buzzer"}
              </motion.button>
            </div>
          </div>
        </GlassCard>
      </div>
    </div>
  );
}
