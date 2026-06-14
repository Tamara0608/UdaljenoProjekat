import { motion } from "framer-motion";
import { ambientLabel } from "@/lib/noise";

const palette: Record<string, string> = {
  "TIHO": "#00FF99",
  "UMERENO": "#00F5D4",
  "BUČNO": "#FFC857",
  "VEOMA BUČNO": "#FF4D6D",
};

export function AmbientCard({ value }: { value: number }) {
  const label = ambientLabel(value);
  const color = palette[label];
  return (
    <motion.div
      layout
      className="relative h-full p-5 rounded-2xl border overflow-hidden flex flex-col justify-between"
      style={{
        borderColor: `${color}66`,
        background: `linear-gradient(135deg, ${color}1c, transparent 70%)`,
        boxShadow: `0 0 32px -8px ${color}55`,
      }}
    >
      <div className="text-[11px] uppercase tracking-[0.18em] text-muted-foreground">Ambijent</div>
      <div className="mt-2 relative z-10">
        <div className="text-4xl font-bold tracking-tight" style={{ color, textShadow: `0 0 18px ${color}99`, fontFamily: "'Space Grotesk', sans-serif" }}>
          {label}
        </div>
        <div className="text-xs text-muted-foreground mt-2">Status okoline u realnom vremenu</div>
      </div>
      <motion.div
        className="absolute -top-10 -right-10 h-40 w-40 rounded-full pointer-events-none"
        animate={{ scale: [1, 1.1, 1] }}
        transition={{ duration: 4, repeat: Infinity }}
        style={{ background: `radial-gradient(circle, ${color}55, transparent 70%)` }}
      />
    </motion.div>
  );
}