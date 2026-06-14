import { motion } from "framer-motion";

export function ServoPanel({ angle }: { angle: number }) {
  const r = 46;
  const c = 2 * Math.PI * r;
  const pct = Math.max(0, Math.min(1, angle / 180));
  return (
    <div className="flex items-center gap-4">
      <div className="relative h-28 w-28 shrink-0">
        <svg viewBox="0 0 120 120" className="h-full w-full -rotate-90">
          <circle cx="60" cy="60" r={r} stroke="rgba(255,255,255,0.08)" strokeWidth="10" fill="none" />
          <motion.circle
            cx="60" cy="60" r={r}
            stroke="#00F5D4" strokeWidth="10" fill="none" strokeLinecap="round"
            strokeDasharray={c}
            initial={false}
            animate={{ strokeDashoffset: c * (1 - pct) }}
            transition={{ type: "spring", stiffness: 80, damping: 16 }}
            style={{ filter: "drop-shadow(0 0 8px #00F5D4)" }}
          />
        </svg>
        <div className="absolute inset-0 flex flex-col items-center justify-center">
          <div className="text-2xl font-semibold" style={{ fontFamily: "'Space Grotesk', sans-serif" }}>{Math.round(angle)}°</div>
          <div className="text-[10px] uppercase tracking-widest text-muted-foreground">Servo</div>
        </div>
      </div>
      <div className="flex-1 min-w-0">
        <div className="text-[11px] uppercase tracking-[0.18em] text-muted-foreground mb-1">Servo motor</div>
        <div className="text-sm text-muted-foreground">Opseg: 0° – 180°</div>
        <div className="mt-3 h-1.5 w-full rounded-full bg-white/5 overflow-hidden">
          <motion.div
            className="h-full bg-[color:var(--neon)]"
            initial={false} animate={{ width: `${pct * 100}%` }}
            transition={{ type: "spring", stiffness: 80, damping: 16 }}
            style={{ boxShadow: "0 0 12px #00F5D4" }}
          />
        </div>
      </div>
    </div>
  );
}