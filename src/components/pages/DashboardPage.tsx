import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import { Activity, Thermometer, Droplets, Gauge as GaugeIcon } from "lucide-react";
import { CameraPanel } from "@/components/ui/CameraPanel";
import { NoiseGauge } from "@/components/ui/NoiseGauge";
import { LedPanel } from "@/components/ui/LedPanel";
import { ServoPanel } from "@/components/ui/ServoPanel";
import { BuzzerPanel, type BuzzerState } from "@/components/ui/BuzzerPanel";
import { CategoryCard } from "@/components/ui/CategoryCard";
import { AmbientCard } from "@/components/ui/AmbientCard";
import { GlassCard, CardTitle } from "@/components/ui/GlassCard";
import { AnimatedNumber } from "@/components/ui/AnimatedNumber";
import { PageHeader } from "@/components/ui/PageHeader";
import { ResponsiveContainer, AreaChart, Area, XAxis, YAxis, Tooltip, CartesianGrid } from "recharts";
import { generateSeries } from "@/lib/noise";
import { toast } from "sonner";

export function DashboardPage() {
  const [series, setSeries] = useState(() => generateSeries(40, 55));
  const [value, setValue] = useState(58);
  const [leds, setLeds] = useState<boolean[]>([true, true, true, false, false, false]);
  const [angle, setAngle] = useState(72);
  const [buzzer, setBuzzer] = useState<BuzzerState>("slow");

  useEffect(() => {
    const id = setInterval(() => {
      setValue((v) => {
        const next = Math.max(28, Math.min(118, v + (Math.random() - 0.45) * 14));
        return Math.round(next);
      });
    }, 1800);
    return () => clearInterval(id);
  }, []);

  useEffect(() => {
    setSeries((s) => [...s.slice(1), { time: new Date().toLocaleTimeString("sr-RS", { hour: "2-digit", minute: "2-digit" }), value }]);
    const lit = Math.min(6, Math.max(0, Math.round(value / 20)));
    setLeds(Array.from({ length: 6 }).map((_, i) => i < lit));
    setAngle(Math.round((value / 140) * 180));
    setBuzzer(value > 95 ? "fast" : value > 70 ? "slow" : "off");
    if (value > 100) {
      const k = `crit-${Math.floor(Date.now() / 5000)}`;
      toast.warning("Kritičan nivo buke detektovan", { id: k, description: `${value} dB — sistem aktivirao zaštitu.` });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [value]);

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="LAB-01 · Daljinski monitoring"
        title="Kontrolna tabla"
        description="Pregled svih ključnih parametara laboratorije u realnom vremenu — kamera, buka, aktuatori i ambijent."
        right={
          <div className="flex items-center gap-2 px-3 h-10 rounded-xl bg-black/40 border border-white/5 text-xs">
            <span className="h-2 w-2 rounded-full bg-[color:var(--success)] animate-pulse" />
            <span className="text-muted-foreground">Strim aktivan · {new Date().toLocaleTimeString("sr-RS")}</span>
          </div>
        }
      />

      {/* Top row: Camera dominates, with stats column */}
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
              <span>Senzor KY-038 · uzorkovanje 1s</span>
            </div>
          </GlassCard>
          <CategoryCard value={value} />
          <AmbientCard value={value} />
        </div>
      </div>

      {/* Mid row */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <GlassCard className="lg:col-span-2">
          <div className="flex items-center justify-between mb-3">
            <CardTitle>Nivo buke — poslednjih 40 min</CardTitle>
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
                  contentStyle={{ background: "#0a0a0a", border: "1px solid rgba(0,245,212,0.4)", borderRadius: 12, fontSize: 12 }}
                  labelStyle={{ color: "#CFCFCF" }}
                  formatter={(v: number) => [`${v} dB`, "Buka"]}
                />
                <Area type="monotone" dataKey="value" stroke="#00F5D4" strokeWidth={2} fill="url(#g1)" isAnimationActive />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </GlassCard>

        <GlassCard>
          <CardTitle>Mеrač buke</CardTitle>
          <NoiseGauge value={value} />
        </GlassCard>
      </div>

      {/* Bottom row */}
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-6">
        <GlassCard><LedPanel active={leds} /></GlassCard>
        <GlassCard><ServoPanel angle={angle} /></GlassCard>
        <GlassCard><BuzzerPanel state={buzzer} /></GlassCard>
        <GlassCard>
          <CardTitle>Ambijent</CardTitle>
          <div className="grid grid-cols-3 gap-3 text-center">
            <Env icon={<Thermometer className="h-4 w-4" />} label="Temp" value="23.4°C" />
            <Env icon={<Droplets className="h-4 w-4" />} label="Vlažnost" value="42%" />
            <Env icon={<GaugeIcon className="h-4 w-4" />} label="Pritisak" value="1013 hPa" />
          </div>
        </GlassCard>
      </div>
    </div>
  );
}

function Env({ icon, label, value }: { icon: React.ReactNode; label: string; value: string }) {
  return (
    <div className="p-3 rounded-xl bg-black/30 border border-white/5">
      <div className="flex items-center justify-center text-[color:var(--neon)]">{icon}</div>
      <div className="text-sm font-semibold mt-1.5" style={{ fontFamily: "'Space Grotesk', sans-serif" }}>{value}</div>
      <div className="text-[10px] uppercase tracking-widest text-muted-foreground mt-0.5">{label}</div>
    </div>
  );
}