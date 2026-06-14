import { motion } from "framer-motion";
import { categoryFor } from "@/lib/noise";

export function CategoryCard({ value }: { value: number }) {
  const c = categoryFor(value);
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