import { useState } from "react";
import { motion } from "framer-motion";
import { Lightbulb, Power, Save, Send } from "lucide-react";
import { GlassCard, CardTitle } from "@/components/ui/GlassCard";
import { PageHeader } from "@/components/ui/PageHeader";
import { ServoPanel } from "@/components/ui/ServoPanel";
import { CATEGORIES } from "@/lib/noise";
import { toast } from "sonner";
import type { BuzzerState } from "@/components/ui/BuzzerPanel";

export function DeviceControlPage() {
  const [thresholds, setThresholds] = useState(CATEGORIES.map((c) => ({ ...c })));
  const [leds, setLeds] = useState<boolean[]>([true, true, true, false, false, false]);
  const [angle, setAngle] = useState(90);
  const [buzzer, setBuzzer] = useState<BuzzerState>("off");

  const updateThresh = (i: number, key: "min" | "max", v: number) => {
    setThresholds((t) => t.map((x, idx) => (idx === i ? { ...x, [key]: v } : x)));
  };

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="ESP32 · Aktuatori · Konfiguracija"
        title="Upravljanje uređajem"
        description="Daljinska konfiguracija pragova, LED indikatora, servo motora i buzzera. Komande se šalju u realnom vremenu."
        right={
          <button
            onClick={() => toast.success("Komanda uspešno poslata", { description: "Sva podešavanja sinhronizovana sa uređajem." })}
            className="px-4 h-10 rounded-xl bg-[color:var(--neon)] text-black font-semibold text-sm flex items-center gap-2 neon-glow hover:brightness-110 transition"
          >
            <Send className="h-4 w-4" /> Pošalji sve komande
          </button>
        }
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
                    <span className="inline-block w-8 h-3 rounded-full" style={{ background: t.hex, boxShadow: `0 0 10px ${t.hex}aa` }} />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <div className="mt-4 flex justify-end">
          <button
            onClick={() => toast.success("Pragovi sačuvani")}
            className="px-4 h-10 rounded-xl border border-white/10 hover:border-[color:var(--neon)] hover:text-[color:var(--neon)] text-sm flex items-center gap-2 bg-black/30"
          >
            <Save className="h-4 w-4" /> Sačuvaj pragove
          </button>
        </div>
      </GlassCard>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <GlassCard>
          <CardTitle>LED kontrola</CardTitle>
          <div className="grid grid-cols-3 sm:grid-cols-6 gap-3">
            {leds.map((on, i) => (
              <motion.button
                key={i}
                whileHover={{ y: -2 }}
                whileTap={{ scale: 0.95 }}
                onClick={() => {
                  setLeds((l) => l.map((v, idx) => (idx === i ? !v : v)));
                  toast(`LED ${i + 1} ${on ? "isključen" : "uključen"}`);
                }}
                className="relative flex flex-col items-center gap-2 p-3 rounded-xl border bg-black/40 transition"
                style={{
                  borderColor: on ? "rgba(0,245,212,0.6)" : "rgba(255,255,255,0.08)",
                  boxShadow: on ? "0 0 24px -6px #00F5D4" : "none",
                }}
              >
                <Lightbulb className="h-5 w-5" style={{ color: on ? "#00F5D4" : "#666", filter: on ? "drop-shadow(0 0 6px #00F5D4)" : "none" }} />
                <span className="text-xs">LED {i + 1}</span>
                <span className="text-[10px] text-muted-foreground">{on ? "AKTIVAN" : "isključen"}</span>
              </motion.button>
            ))}
          </div>
        </GlassCard>

        <GlassCard>
          <CardTitle>Servo motor</CardTitle>
          <ServoPanel angle={angle} />
          <div className="mt-5">
            <div className="flex items-center justify-between text-xs text-muted-foreground mb-2">
              <span>0°</span><span>Trenutno: {angle}°</span><span>180°</span>
            </div>
            <input
              type="range"
              min={0} max={180} value={angle}
              onChange={(e) => setAngle(Number(e.target.value))}
              className="w-full accent-[color:var(--neon)]"
            />
          </div>
        </GlassCard>

        <GlassCard className="lg:col-span-2">
          <CardTitle>Buzzer kontrola</CardTitle>
          <div className="grid grid-cols-3 gap-3">
            {(["off", "slow", "fast"] as BuzzerState[]).map((s) => {
              const labels: Record<BuzzerState, string> = { off: "OFF", slow: "SPORO", fast: "BRZO" };
              const active = buzzer === s;
              return (
                <motion.button
                  key={s}
                  whileHover={{ y: -2 }}
                  whileTap={{ scale: 0.97 }}
                  onClick={() => { setBuzzer(s); toast(`Buzzer: ${labels[s]}`); }}
                  className="relative py-4 rounded-xl border text-sm font-semibold tracking-wider transition"
                  style={{
                    borderColor: active ? "rgba(0,245,212,0.6)" : "rgba(255,255,255,0.08)",
                    background: active ? "linear-gradient(180deg, rgba(0,245,212,0.18), transparent)" : "rgba(0,0,0,0.4)",
                    color: active ? "#00F5D4" : "#CFCFCF",
                    boxShadow: active ? "0 0 24px -6px #00F5D4" : "none",
                  }}
                >
                  <Power className="h-4 w-4 inline-block mr-2 -mt-0.5" />
                  {labels[s]}
                </motion.button>
              );
            })}
          </div>
        </GlassCard>
      </div>
    </div>
  );
}