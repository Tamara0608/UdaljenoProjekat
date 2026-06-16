import { useState, useEffect } from "react";
import { motion } from "framer-motion";
import { TrendingUp, TrendingDown, BarChart3, AlertTriangle, Clock } from "lucide-react";
import { GlassCard, CardTitle } from "@/components/ui/GlassCard";
import { AnimatedNumber } from "@/components/ui/AnimatedNumber";
import { PageHeader } from "@/components/ui/PageHeader";
import {
  ResponsiveContainer, LineChart, Line, XAxis, YAxis, Tooltip, CartesianGrid,
  BarChart, Bar, Cell,
} from "recharts";
import { useNoiseWebSocket } from "@/hooks/useNoiseWebSocket";

const FALLBACK_COLORS = ["#00F5D4","#00FF99","#7FE7C4","#FFC857","#FF4D6D","#FF0000"];
const DAYS_SR = ["Ned","Pon","Uto","Sre","Čet","Pet","Sub"];

interface StatsData { avg_db: number; max_db: number; min_db: number; last_db: number; total_samples: number; critical_samples: number; }
interface HistPoint { label: string; count: number; color: string; }
interface AlertItem { time: string; [key: string]: unknown; }
interface AggPoint { bucket: string; avg_db: number; max_db: number; min_db: number; }
type ThreshMap = Record<string, [number, number]>;

function todayRange() {
  const from = new Date(); from.setHours(0,0,0,0);
  const to = new Date(); to.setHours(23,59,59,999);
  return { from: from.toISOString(), to: to.toISOString() };
}
function last24hRange() {
  return { from: new Date(Date.now() - 24*60*60*1000).toISOString(), to: new Date().toISOString() };
}
function last7dRange() {
  return { from: new Date(Date.now() - 7*24*60*60*1000).toISOString(), to: new Date().toISOString() };
}
function last30dRange() {
  return { from: new Date(Date.now() - 30*24*60*60*1000).toISOString(), to: new Date().toISOString() };
}

export function AnalyticsPage() {
  const { data: liveData } = useNoiseWebSocket(60);

  const [stats, setStats] = useState<StatsData | null>(null);
  const [hist, setHist] = useState<HistPoint[]>([]);
  const [lastAlert, setLastAlert] = useState<string>("—");
  const [loading, setLoading] = useState(true);
  const [thresholds, setThresholds] = useState<Record<string, [number,number]>>({});
  const [todaySeries, setTodaySeries] = useState<{time: string; value: number}[]>([]);
  const [week7, setWeek7] = useState<{day: string; avg: number; max: number; min: number}[]>([]);
  const [month30, setMonth30] = useState<{day: string; avg: number; max: number; min: number}[]>([]);

  async function fetchAll() {
    const { from: f24, to: t24 } = last24hRange();
    const { from: fToday, to: tToday } = todayRange();
    const { from: f7, to: t7 } = last7dRange();
    const { from: f30, to: t30 } = last30dRange();

    // Pragovi iz bekanda
    try {
      const res = await fetch("http://localhost:8000/api/actuators/state");
      if (res.ok) {
        const s = await res.json();
        if (s.thresholds) setThresholds(s.thresholds as ThreshMap);
      }
    } catch {}

    // Stats
    try {
      const res = await fetch(`http://localhost:8000/api/stats?from=${f24}&to=${t24}`);
      if (res.ok) setStats(await res.json());
    } catch {}

    // Histogram
    try {
      const res = await fetch(`http://localhost:8000/api/histogram?from=${f24}&to=${t24}`);
      if (res.ok) {
        const data = await res.json();
        setHist(data.map((h: {category: string; count: number; color_hex: string}) => ({
          label: h.category, count: h.count, color: h.color_hex,
        })));
      }
    } catch {}

    // Poslednji alert
    try {
      const res = await fetch(`http://localhost:8000/api/alerts?limit=1`);
      if (res.ok) {
        const data: AlertItem[] = await res.json();
        setLastAlert(data.length > 0 ? new Date(data[0].time).toLocaleTimeString("sr-RS") : "—");
      }
    } catch {}

    // Danas
    try {
      const res = await fetch(`http://localhost:8000/api/readings/aggregated?bucket=minute&from=${fToday}&to=${tToday}`);
      if (res.ok) {
        const data: AggPoint[] = await res.json();
        const sorted = [...data].reverse();
        setTodaySeries(sorted.map(r => ({
          time: new Date(r.bucket).toLocaleTimeString("sr-RS", { hour: "2-digit", minute: "2-digit" }),
          value: Math.round(Math.min(r.avg_db, 140)),
        })));
      }
    } catch {}

    // 7 dana
    try {
      const res = await fetch(`http://localhost:8000/api/readings/aggregated?bucket=day&from=${f7}&to=${t7}`);
      if (res.ok) {
        const data: AggPoint[] = await res.json();
        const sorted = [...data].reverse();
        setWeek7(sorted.map(r => ({
          day: DAYS_SR[new Date(r.bucket).getDay()],
          avg: Math.round(Math.min(r.avg_db, 140)),
          max: Math.round(Math.min(r.max_db, 140)),
          min: Math.round(Math.min(r.min_db, 140)),
        })));
      }
    } catch {}

    // 30 dana
    try {
      const res = await fetch(`http://localhost:8000/api/readings/aggregated?bucket=day&from=${f30}&to=${t30}`);
      if (res.ok) {
        const data: AggPoint[] = await res.json();
        const sorted = [...data].reverse();
        setMonth30(sorted.map(r => ({
          day: new Date(r.bucket).toLocaleDateString("sr-RS", { day: "2-digit", month: "2-digit" }),
          avg: Math.round(Math.min(r.avg_db, 140)),
          max: Math.round(Math.min(r.max_db, 140)),
          min: Math.round(Math.min(r.min_db, 140)),
        })));
      }
    } catch {}

    setLoading(false);
  }

  useEffect(() => {
    fetchAll();
    const id = setInterval(fetchAll, 30_000);
    return () => clearInterval(id);
  }, []);

  const maxDb = Math.min(stats?.max_db ?? 0, 140);
  const minDb = stats?.min_db ?? 0;
  const avgDb = stats ? Math.round(stats.avg_db) : 0;
  const lastDb = stats?.last_db ?? 0;
  const criticalCount = stats?.critical_samples ?? 0;
  const categoryColors = hist.length > 0 ? hist.map(h => h.color) : FALLBACK_COLORS;

  const tooltipStyle = {
    background: "rgba(10,10,20,0.92)",
    border: "1px solid rgba(0,245,212,0.4)",
    borderRadius: 12,
    fontSize: 12,
    color: "#e0e0e0",
  };

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Statistika · Trendovi · Događaji"
        title="Analitika"
        description="Detaljan pregled merenja buke, raspodela po nivoima i kriticni dogadjaji u toku poslednjeg perioda."
      />

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <StatBox label="Maksimalna buka" value={maxDb} unit="dB" icon={<TrendingUp className="h-4 w-4" />} accent="#FF4D6D" />
        <StatBox label="Minimalna buka" value={minDb} unit="dB" icon={<TrendingDown className="h-4 w-4" />} accent="#00FF99" />
        <StatBox label="Prosecna buka" value={avgDb} unit="dB" icon={<BarChart3 className="h-4 w-4" />} accent="#00F5D4" />
        <StatBox label="Poslednje ocitavanje" value={lastDb} unit="dB" icon={<Clock className="h-4 w-4" />} accent="#FFC857" />
      </div>

      {/* Real-time */}
      <GlassCard>
        <div className="flex items-center justify-between mb-3 flex-wrap gap-2">
          <div>
            <CardTitle>Buka u realnom vremenu</CardTitle>
            <div className="text-xs text-muted-foreground">Poslednjih 60 ocitavanja · jedinica: dB</div>
          </div>
          <div className="flex items-center gap-3 text-xs text-muted-foreground">
            <Legend color="#00F5D4" label="dB" />
            <Legend color="#FF4D6D" label="Prag kriticno (100 dB)" dashed />
          </div>
        </div>
        <div className="h-[260px]">
          {liveData.length === 0 ? (
            <div className="h-full flex items-center justify-center text-muted-foreground text-sm">Cekanje na podatke...</div>
          ) : (
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={liveData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                <CartesianGrid stroke="rgba(255,255,255,0.05)" />
                <XAxis dataKey="time" stroke="#888" fontSize={10} tickLine={false} axisLine={false} interval={7} />
                <YAxis stroke="#888" fontSize={10} tickLine={false} axisLine={false} domain={[0, 140]} />
                <Tooltip contentStyle={tooltipStyle} formatter={(v: number) => [`${v} dB`, "Buka"]} />
                <Line type="monotone" dataKey="value" stroke="#00F5D4" strokeWidth={2.5} dot={false} isAnimationActive />
                <Line type="monotone" dataKey={() => 100} stroke="#FF4D6D" strokeWidth={1.5} strokeDasharray="6 6" dot={false} />
              </LineChart>
            </ResponsiveContainer>
          )}
        </div>
      </GlassCard>

      {/* Danas */}
      <GlassCard>
        <div className="mb-3">
          <CardTitle>Danas</CardTitle>
          <div className="text-xs text-muted-foreground">Sva ocitavanja za danasnji dan · prosek po minutu</div>
        </div>
        <div className="h-[240px]">
          {loading ? (
            <div className="h-full flex items-center justify-center text-muted-foreground text-sm">Ucitavanje...</div>
          ) : todaySeries.length === 0 ? (
            <div className="h-full flex items-center justify-center text-muted-foreground text-sm">Nema podataka za danasnji dan</div>
          ) : (
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={todaySeries} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                <CartesianGrid stroke="rgba(255,255,255,0.05)" />
                <XAxis dataKey="time" stroke="#888" fontSize={10} tickLine={false} axisLine={false} interval={Math.floor(todaySeries.length / 8)} />
                <YAxis stroke="#888" fontSize={10} tickLine={false} axisLine={false} domain={[0, 140]} />
                <Tooltip contentStyle={tooltipStyle} formatter={(v: number) => [`${v} dB`, "Prosek"]} />
                <Line type="monotone" dataKey="value" stroke="#00F5D4" strokeWidth={2} dot={false} />
              </LineChart>
            </ResponsiveContainer>
          )}
        </div>
      </GlassCard>

      {/* Histogram + Kriticna zona */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <GlassCard className="lg:col-span-2">
          <CardTitle>Histogram — raspodela ocitavanja</CardTitle>
          <div className="h-[240px]">
            {loading ? (
              <div className="h-full flex items-center justify-center text-muted-foreground text-sm">Ucitavanje...</div>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={hist} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                  <CartesianGrid stroke="rgba(255,255,255,0.05)" vertical={false} />
                  <XAxis dataKey="label" stroke="#888" fontSize={10} tickLine={false} axisLine={false} />
                  <YAxis stroke="#888" fontSize={10} tickLine={false} axisLine={false} />
                  <Tooltip content={<CustomHistTooltip thresholds={thresholds} />} cursor={{ fill: "rgba(255,255,255,0.04)" }} />
                  <Bar dataKey="count" radius={[8, 8, 0, 0]}>
                    {hist.map((d, i) => (
                      <Cell
                        key={i}
                        fill={d.color}
                        style={{ filter: `drop-shadow(0 0 8px ${d.color}99)`, transition: "all 0.25s ease" }}
                      />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            )}
          </div>
        </GlassCard>

        <GlassCard className="border-[color:var(--danger)]/30">
          <div className="flex items-center gap-2 mb-3">
            <div className="h-9 w-9 rounded-xl bg-[color:var(--danger)]/15 border border-[color:var(--danger)]/40 flex items-center justify-center">
              <AlertTriangle className="h-4 w-4 text-[color:var(--danger)]" />
            </div>
            <div>
              <div className="text-sm font-semibold">Kriticna zona</div>
              <div className="text-xs text-muted-foreground">Dogadjaji preko 100 dB</div>
            </div>
          </div>
          <div className="space-y-3">
            <RowStat label="Broj kriticnih dogadjaja" value={`${criticalCount}`} />
            <RowStat label="Poslednji kriticni dogadjaj" value={lastAlert} />
          </div>
          <div className="mt-4 grid grid-cols-6 gap-1">
            {categoryColors.slice(0, 6).map((color, i) => (
              <div key={i} className="h-2 rounded" style={{ background: color, opacity: 0.85 }} />
            ))}
          </div>
        </GlassCard>
      </div>

      {/* 7 dana */}
      <GlassCard>
        <div className="mb-3">
          <CardTitle>Poslednjih 7 dana</CardTitle>
          <div className="text-xs text-muted-foreground">Prosecni nivo buke po danu · dB</div>
        </div>
        <div className="h-[240px]">
          {loading ? (
            <div className="h-full flex items-center justify-center text-muted-foreground text-sm">Ucitavanje...</div>
          ) : week7.length === 0 ? (
            <div className="h-full flex items-center justify-center text-muted-foreground text-sm">Nema podataka za poslednjih 7 dana</div>
          ) : (
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={week7} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                <CartesianGrid stroke="rgba(255,255,255,0.05)" />
                <XAxis dataKey="day" stroke="#888" fontSize={10} tickLine={false} axisLine={false} />
                <YAxis stroke="#888" fontSize={10} tickLine={false} axisLine={false} domain={[0, 140]} />
                <Tooltip content={<CustomLineTooltip />} />
                <Line type="monotone" dataKey="avg" name="Prosek" stroke="#00F5D4" strokeWidth={2} dot={false} />
                <Line type="monotone" dataKey="max" name="Max" stroke="#FF4D6D" strokeWidth={1.5} dot={false} strokeDasharray="4 4" />
                <Line type="monotone" dataKey="min" name="Min" stroke="#00FF99" strokeWidth={1.5} dot={false} strokeDasharray="4 4" />
              </LineChart>
            </ResponsiveContainer>
          )}
        </div>
      </GlassCard>

      {/* 30 dana */}
      <GlassCard>
        <div className="mb-3">
          <CardTitle>Poslednjih 30 dana</CardTitle>
          <div className="text-xs text-muted-foreground">Prosecni nivo buke po datumu · dB</div>
        </div>
        <div className="h-[240px]">
          {loading ? (
            <div className="h-full flex items-center justify-center text-muted-foreground text-sm">Ucitavanje...</div>
          ) : month30.length === 0 ? (
            <div className="h-full flex items-center justify-center text-muted-foreground text-sm">Nema podataka za poslednjih 30 dana</div>
          ) : (
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={month30} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                <CartesianGrid stroke="rgba(255,255,255,0.05)" />
                <XAxis dataKey="day" stroke="#888" fontSize={10} tickLine={false} axisLine={false} interval={Math.floor(month30.length / 8)} />
                <YAxis stroke="#888" fontSize={10} tickLine={false} axisLine={false} domain={[0, 140]} />
                <Tooltip content={<CustomLineTooltip />} />
                <Line type="monotone" dataKey="avg" name="Prosek" stroke="#00F5D4" strokeWidth={2} dot={false} />
                <Line type="monotone" dataKey="max" name="Max" stroke="#FF4D6D" strokeWidth={1.5} dot={false} strokeDasharray="4 4" />
                <Line type="monotone" dataKey="min" name="Min" stroke="#00FF99" strokeWidth={1.5} dot={false} strokeDasharray="4 4" />
              </LineChart>
            </ResponsiveContainer>
          )}
        </div>
      </GlassCard>
    </div>
  );
}


function CustomLineTooltip({ active, payload, label }: { active?: boolean; payload?: Array<{name: string; value: number; stroke: string}>; label?: string }) {
  if (!active || !payload || payload.length === 0) return null;
  const max = payload.find(p => p.name === "Max");
  const avg = payload.find(p => p.name === "Prosek");
  const min = payload.find(p => p.name === "Min");
  return (
    <div style={{
      background: "rgba(10,10,20,0.92)",
      backdropFilter: "blur(12px)",
      border: "1px solid rgba(0,245,212,0.4)",
      borderRadius: 12,
      padding: "10px 14px",
      boxShadow: "0 4px 24px -6px rgba(0,245,212,0.3)",
      minWidth: 120,
    }}>
      <div style={{ color: "#e0e0e0", fontWeight: 700, fontSize: 12, marginBottom: 6 }}>{label}</div>
      {max && <div style={{ color: "#FF4D6D", fontSize: 12 }}>{max.value} dB</div>}
      {avg && <div style={{ color: "#00F5D4", fontSize: 12 }}>{avg.value} dB</div>}
      {min && <div style={{ color: "#00FF99", fontSize: 12 }}>{min.value} dB</div>}
    </div>
  );
}

function CustomHistTooltip({
  active,
  payload,
  thresholds,
}: {
  active?: boolean;
  payload?: Array<{ payload: { label: string; count: number; color: string } }>;
  thresholds: ThreshMap;
}) {
  if (!active || !payload || payload.length === 0) return null;
  const d = payload[0].payload;

  const KEY_MAP: Record<string, string> = {
    "Veoma tiho":   "veoma_tiho",
    "Tiho":         "tiho",
    "Umereno":      "umereno",
    "Glasno":       "glasno",
    "Veoma glasno": "veoma_glasno",
    "Kritično":     "kriticno",
  };

  const key = KEY_MAP[d.label];
  const t = thresholds[key];
  const range = t ? `${t[0]} – ${t[1]} dB` : "";

  return (
    <div style={{
      background: "rgba(10, 10, 20, 0.88)",
      backdropFilter: "blur(12px)",
      border: `1px solid ${d.color}88`,
      borderRadius: 14,
      padding: "10px 14px",
      boxShadow: `0 4px 24px -6px ${d.color}66, 0 2px 8px rgba(0,0,0,0.4)`,
      minWidth: 140,
    }}>
      <div style={{ color: d.color, fontWeight: 700, fontSize: 13, marginBottom: 3 }}>{d.label}</div>
      <div style={{ color: "#888", fontSize: 11, marginBottom: 6 }}>{range}</div>
      <div style={{ color: "#e0e0e0", fontSize: 12 }}>
        <span style={{ color: d.color, fontWeight: 600 }}>{d.count}</span> merenja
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