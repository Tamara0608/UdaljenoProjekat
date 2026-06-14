import { useMemo, useState, useEffect } from "react";
import { motion } from "framer-motion";
import { TrendingUp, TrendingDown, BarChart3, AlertTriangle, Clock } from "lucide-react";
import { GlassCard, CardTitle } from "@/components/ui/GlassCard";
import { AnimatedNumber } from "@/components/ui/AnimatedNumber";
import { PageHeader } from "@/components/ui/PageHeader";
import { ResponsiveContainer, LineChart, Line, XAxis, YAxis, Tooltip, CartesianGrid, BarChart, Bar, Cell } from "recharts";
import { generateSeries, histogram, CATEGORIES } from "@/lib/noise";

export function AnalyticsPage() {
  const [series, setSeries] = useState(() => generateSeries(60, 60));

  useEffect(() => {
    const id = setInterval(() => {
      setSeries((s) => [...s.slice(1), {
        time: new Date().toLocaleTimeString("sr-RS", { hour: "2-digit", minute: "2-digit" }),
        value: Math.max(25, Math.min(120, s[s.length - 1].value + Math.round((Math.random() - 0.5) * 18))),
      }]);
    }, 2200);
    return () => clearInterval(id);
  }, []);

  const stats = useMemo(() => {
    const vals = series.map((s) => s.value);
    return {
      max: Math.max(...vals),
      min: Math.min(...vals),
      avg: Math.round(vals.reduce((a, b) => a + b, 0) / vals.length),
      last: vals[vals.length - 1],
      critical: series.filter((s) => s.value >= 100).length,
      criticalMinutes: series.filter((s) => s.value >= 100).length,
    };
  }, [series]);

  const hist = useMemo(() => histogram(series), [series]);

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Statistika · Trendovi · Događaji"
        title="Analitika"
        description="Detaljan pregled merenja buke, raspodela po nivoima i kritični događaji u toku poslednjeg perioda."
      />

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <StatBox label="Maksimalna buka" value={stats.max} unit="dB" icon={<TrendingUp className="h-4 w-4" />} accent="#FF4D6D" />
        <StatBox label="Minimalna buka" value={stats.min} unit="dB" icon={<TrendingDown className="h-4 w-4" />} accent="#00FF99" />
        <StatBox label="Prosečna buka" value={stats.avg} unit="dB" icon={<BarChart3 className="h-4 w-4" />} accent="#00F5D4" />
        <StatBox label="Poslednje očitavanje" value={stats.last} unit="dB" icon={<Clock className="h-4 w-4" />} accent="#FFC857" />
      </div>

      <GlassCard>
        <div className="flex items-center justify-between mb-3 flex-wrap gap-2">
          <div>
            <CardTitle>Buka u realnom vremenu</CardTitle>
            <div className="text-xs text-muted-foreground">Poslednjih 60 očitavanja · jedinica: dB</div>
          </div>
          <div className="flex items-center gap-3 text-xs text-muted-foreground">
            <Legend color="#00F5D4" label="dB" />
            <Legend color="#FF4D6D" label="Prag kritično (100 dB)" dashed />
          </div>
        </div>
        <div className="h-[320px]">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={series} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
              <CartesianGrid stroke="rgba(255,255,255,0.05)" />
              <XAxis dataKey="time" stroke="#888" fontSize={10} tickLine={false} axisLine={false} interval={7} />
              <YAxis stroke="#888" fontSize={10} tickLine={false} axisLine={false} domain={[0, 140]} />
              <Tooltip contentStyle={{ background: "#0a0a0a", border: "1px solid rgba(0,245,212,0.4)", borderRadius: 12, fontSize: 12 }} formatter={(v: number) => [`${v} dB`, "Buka"]} />
              <Line type="monotone" dataKey="value" stroke="#00F5D4" strokeWidth={2.5} dot={false} isAnimationActive />
              <Line type="monotone" dataKey={() => 100} stroke="#FF4D6D" strokeWidth={1.5} strokeDasharray="6 6" dot={false} />
            </LineChart>
          </ResponsiveContainer>
        </div>
      </GlassCard>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <GlassCard className="lg:col-span-2">
          <CardTitle>Histogram — vreme provedeno po nivou</CardTitle>
          <div className="h-[280px]">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={hist} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                <CartesianGrid stroke="rgba(255,255,255,0.05)" vertical={false} />
                <XAxis dataKey="label" stroke="#888" fontSize={10} tickLine={false} axisLine={false} />
                <YAxis stroke="#888" fontSize={10} tickLine={false} axisLine={false} />
                <Tooltip contentStyle={{ background: "#0a0a0a", border: "1px solid rgba(0,245,212,0.4)", borderRadius: 12, fontSize: 12 }} formatter={(v: number) => [`${v} min`, "Trajanje"]} />
                <Bar dataKey="count" radius={[8, 8, 0, 0]}>
                  {hist.map((d, i) => <Cell key={i} fill={d.color} />)}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </GlassCard>

        <GlassCard className="border-[color:var(--danger)]/30">
          <div className="flex items-center gap-2 mb-3">
            <div className="h-9 w-9 rounded-xl bg-[color:var(--danger)]/15 border border-[color:var(--danger)]/40 flex items-center justify-center">
              <AlertTriangle className="h-4 w-4 text-[color:var(--danger)]" />
            </div>
            <div>
              <div className="text-sm font-semibold">Kritična zona</div>
              <div className="text-xs text-muted-foreground">Događaji preko 100 dB</div>
            </div>
          </div>
          <div className="space-y-3">
            <RowStat label="Broj kritičnih događaja" value={`${stats.critical}`} />
            <RowStat label="Vreme u kritičnoj zoni" value={`${stats.criticalMinutes} min`} />
            <RowStat label="Poslednji kritičan događaj" value={new Date(Date.now() - 1000 * 60 * 7).toLocaleTimeString("sr-RS")} />
          </div>
          <div className="mt-4 grid grid-cols-6 gap-1">
            {CATEGORIES.map((c) => (
              <div key={c.label} className="h-2 rounded" style={{ background: c.hex, opacity: 0.85 }} title={c.label} />
            ))}
          </div>
        </GlassCard>
      </div>
    </div>
  );
}

function StatBox({ label, value, unit, icon, accent }: { label: string; value: number; unit: string; icon: React.ReactNode; accent: string }) {
  return (
    <motion.div whileHover={{ y: -2 }} className="relative p-5 rounded-2xl glass overflow-hidden">
      <div className="flex items-center justify-between">
        <div className="text-[11px] uppercase tracking-[0.18em] text-muted-foreground">{label}</div>
        <div className="h-8 w-8 rounded-lg border border-white/10 flex items-center justify-center" style={{ color: accent, borderColor: `${accent}55` }}>
          {icon}
        </div>
      </div>
      <div className="mt-3 text-3xl font-semibold tracking-tight" style={{ fontFamily: "'Space Grotesk', sans-serif" }}>
        <AnimatedNumber value={value} /> <span className="text-base text-muted-foreground">{unit}</span>
      </div>
      <div className="absolute -bottom-6 -right-6 h-20 w-20 rounded-full opacity-30 pointer-events-none" style={{ background: `radial-gradient(circle, ${accent}, transparent 70%)` }} />
    </motion.div>
  );
}

function RowStat({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-center justify-between p-3 rounded-xl bg-black/30 border border-white/5">
      <span className="text-xs text-muted-foreground">{label}</span>
      <span className="text-sm font-semibold" style={{ fontFamily: "'JetBrains Mono', monospace" }}>{value}</span>
    </div>
  );
}

function Legend({ color, label, dashed }: { color: string; label: string; dashed?: boolean }) {
  return (
    <div className="flex items-center gap-1.5">
      <span className="inline-block w-5 h-0.5 rounded" style={{ background: color, borderTop: dashed ? `2px dashed ${color}` : undefined, height: dashed ? 0 : 2 }} />
      <span>{label}</span>
    </div>
  );
}