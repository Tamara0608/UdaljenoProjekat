import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import { Activity, Volume2, VolumeX } from "lucide-react";
import { CameraPanel } from "@/components/ui/CameraPanel";
import { NoiseGauge } from "@/components/ui/NoiseGauge";
import { LedPanel } from "@/components/ui/LedPanel";
import { CategoryCard } from "@/components/ui/CategoryCard";
import { GlassCard, CardTitle } from "@/components/ui/GlassCard";
import { AnimatedNumber } from "@/components/ui/AnimatedNumber";
import { PageHeader } from "@/components/ui/PageHeader";
import { ResponsiveContainer, AreaChart, Area, XAxis, YAxis, Tooltip, CartesianGrid } from "recharts";
import { toast } from "sonner";
import { useNoiseWebSocket } from "@/hooks/useNoiseWebSocket";

const LED_COUNT_FOR_LEVEL = [0, 1, 2, 3, 4, 5, 6];
const BUZZER_FREQ = [0, 200, 700, 1200, 1700, 2200];

export function DashboardPage() {
  const { data: series, connected } = useNoiseWebSocket(40);
  const latest = series.length > 0 ? series[series.length - 1] : null;
  const value = latest?.value ?? 0;
  const [leds, setLeds] = useState<boolean[]>([false, false, false, false, false, false]);
  const [thresholds, setThresholds] = useState(null);

  // Učitaj pragove iz bekanda pri startu
  useEffect(() => {
    fetch("http://localhost:8000/api/actuators/state")
      .then((r) => r.json())
      .then((s) => { if (s.thresholds) setThresholds(s.thresholds); })
      .catch(() => {});
  }, []);

  useEffect(() => {
    if (!latest) return;
    if (!latest.buzzer_manual) {
      const litCount = LED_COUNT_FOR_LEVEL[Math.min(latest.level, 6)] ?? 0;
      setLeds(Array.from({ length: 6 }).map((_, i) => i < litCount));
    } else {
      setLeds([false, false, false, false, false, false]);
    }
    if (value > 100) {
      const k = `crit-${Math.floor(Date.now() / 5000)}`;
      toast.warning("Kritičan nivo buke detektovan", {
        id: k,
        description: `${value} dB — sistem aktivirao zaštitu.`,
      });
    }
  }, [series]);

  const buzzerActive = latest?.buzzer_should_fire ?? false;
  const buzzerFreq = buzzerActive ? BUZZER_FREQ[Math.min(latest?.level ?? 0, 5)] : 0;

  return (
    <div className="space-y-6">
      <PageHeader
        title="Kontrolna tabla"
        description="Pregled svih ključnih parametara laboratorije u realnom vremenu — kamera, buka, aktuatori i ambijent."
        right={
          <div className="flex items-center gap-2 px-3 h-10 rounded-xl bg-black/40 border border-white/5 text-xs">
            <span
              className={`h-2 w-2 rounded-full animate-pulse ${connected ? "bg-[color:var(--success)]" : "bg-[color:var(--danger)]"}`}
            />
            <span className="text-muted-foreground">
              {connected ? "Strim aktivan" : "Konekcija..."} · {new Date().toLocaleTimeString("sr-RS")}
            </span>
          </div>
        }
      />

      {/* Top row */}
      <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
        <div className="xl:col-span-2">
          <CameraPanel heightClass="h-[420px] sm:h-[480px]" />
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-1 gap-6">
          <GlassCard glow className="overflow-hidden">
            <CardTitle>Trenutna buka</CardTitle>
            <div className="flex items-end gap-2">
              <motion.div
                key={Math.floor(value / 5)}
                initial={{ scale: 0.96, opacity: 0.6 }}
                animate={{ scale: 1, opacity: 1 }}
                className="text-6xl font-bold tracking-tight"
                style={{ fontFamily: "'Space Grotesk', sans-serif" }}
              >
                <AnimatedNumber value={value} />
              </motion.div>
              <div className="text-lg text-muted-foreground pb-2">dB</div>
            </div>
            <div className="mt-3 flex items-center gap-2 text-xs text-muted-foreground">
              <Activity className="h-3.5 w-3.5 text-[color:var(--neon)]" />
              <span>Senzor KY-037 · uzorkovanje 500ms</span>
            </div>
          </GlassCard>
          <CategoryCard value={value} thresholds={thresholds} />
        </div>
      </div>

      {/* Mid row */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <GlassCard className="lg:col-span-2">
          <div className="flex items-center justify-between mb-3">
            <CardTitle>Nivo buke — poslednjih 40 očitavanja</CardTitle>
            <div className="text-xs text-muted-foreground">dB / vreme</div>
          </div>
          <div className="h-[260px]">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={series} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                <defs>
                  <linearGradient id="g1" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#00F5D4" stopOpacity={0.5} />
                    <stop offset="100%" stopColor="#00F5D4" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid stroke="rgba(255,255,255,0.05)" />
                <XAxis dataKey="time" stroke="#888" fontSize={10} tickLine={false} axisLine={false} interval={5} />
                <YAxis stroke="#888" fontSize={10} tickLine={false} axisLine={false} domain={[0, 140]} />
                <Tooltip
                  contentStyle={{
                    background: "#0a0a0a",
                    border: "1px solid rgba(0,245,212,0.4)",
                    borderRadius: 12,
                    fontSize: 12,
                  }}
                  labelStyle={{ color: "#CFCFCF" }}
                  formatter={(v: number) => [`${v} dB`, "Buka"]}
                />
                <Area type="monotone" dataKey="value" stroke="#00F5D4" strokeWidth={2} fill="url(#g1)" isAnimationActive />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </GlassCard>

        <GlassCard>
          <CardTitle>Merač buke</CardTitle>
          <NoiseGauge value={value} />
        </GlassCard>
      </div>

      {/* Bottom row */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <GlassCard>
          <LedPanel active={leds} />
        </GlassCard>

        <GlassCard>
          <div className="flex items-center gap-4">
            <div
              className="relative h-16 w-16 rounded-2xl flex items-center justify-center bg-black/40 border shrink-0 transition"
              style={{
                borderColor: buzzerActive ? "rgba(0,255,153,0.6)" : "rgba(255,255,255,0.08)",
                boxShadow: buzzerActive ? "0 0 24px -6px #00FF99" : "none",
              }}
            >
              {buzzerActive ? (
                <Volume2
                  className="h-7 w-7"
                  style={{ color: "#00FF99", filter: "drop-shadow(0 0 8px #00FF99)" }}
                />
              ) : (
                <VolumeX className="h-7 w-7 text-muted-foreground" />
              )}
            </div>
            <div className="flex-1">
              <div className="text-[11px] uppercase tracking-[0.18em] text-muted-foreground">Buzzer</div>
              <div
                className="text-lg font-semibold mt-1"
                style={{
                  fontFamily: "'Space Grotesk', sans-serif",
                  color: buzzerActive ? "#00FF99" : undefined,
                }}
              >
                {buzzerActive ? "Buzzer uključen" : "Buzzer isključen"}
              </div>
              {buzzerActive && buzzerFreq > 0 && (
                <div className="text-sm text-muted-foreground mt-1">{buzzerFreq} Hz</div>
              )}
            </div>
          </div>
        </GlassCard>
      </div>
    </div>
  );
}
