import { motion } from "framer-motion";
import { categoryFor } from "@/lib/noise";

type Thresholds = {
  veoma_tiho:   [number, number];
  tiho:         [number, number];
  umereno:      [number, number];
  glasno:       [number, number];
  veoma_glasno: [number, number];
  kriticno:     [number, number];
} | null;

function categoryFromThresholds(value: number, thresholds: Thresholds) {
  if (!thresholds) return categoryFor(value);

  const levels = [
    { key: "veoma_tiho",   label: "Veoma tiho",   hex: "#00F5D4" },
    { key: "tiho",         label: "Tiho",          hex: "#00FF99" },
    { key: "umereno",      label: "Umereno",       hex: "#7FE7C4" },
    { key: "glasno",       label: "Glasno",        hex: "#FFC857" },
    { key: "veoma_glasno", label: "Veoma glasno",  hex: "#FF4D6D" },
    { key: "kriticno",     label: "Kritično",      hex: "#FF0000" },
  ] as const;

  for (const l of levels) {
    const [min, max] = thresholds[l.key];
    if (value >= min && value < max) {
      return { label: l.label, hex: l.hex, min, max };
    }
  }
  // Iznad svega — kritično
  const [min, max] = thresholds.kriticno;
  return { label: "Kritično", hex: "#FF0000", min, max };
}

export function CategoryCard({ value, thresholds = null }: { value: number; thresholds?: Thresholds }) {
  const c = categoryFromThresholds(value, thresholds);
  return (
    <motion.div
      layout
      className="relative h-full p-5 rounded-2xl border overflow-hidden"
      style={{
        borderColor: `${c.hex}66`,
        background: `linear-gradient(180deg, ${c.hex}1a, transparent 80%)`,
        boxShadow: `0 0 30px -8px ${c.hex}66`,
      }}
    >
      <div className="text-[11px] uppercase tracking-[0.18em] text-muted-foreground">Kategorija buke</div>
      <div className="mt-3 text-2xl font-semibold" style={{ fontFamily: "'Space Grotesk', sans-serif", color: c.hex }}>
        {c.label}
      </div>
      <div className="mt-1 text-xs text-muted-foreground">Opseg: {c.min}–{c.max} dB</div>
      <div className="absolute -bottom-8 -right-8 h-32 w-32 rounded-full pointer-events-none" style={{ background: `radial-gradient(circle, ${c.hex}44, transparent 70%)` }} />
    </motion.div>
  );
}
