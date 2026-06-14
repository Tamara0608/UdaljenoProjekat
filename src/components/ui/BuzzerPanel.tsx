import { motion } from "framer-motion";
import { Volume2, VolumeX } from "lucide-react";

export type BuzzerState = "off" | "slow" | "fast";

const labels: Record<BuzzerState, string> = {
  off: "Isključen",
  slow: "Sporo pišti",
  fast: "Brzo pišti",
};

export function BuzzerPanel({ state }: { state: BuzzerState }) {
  const speed = state === "fast" ? 0.5 : state === "slow" ? 1.4 : 0;
  return (
    <div className="flex items-center gap-4">
      <div className="relative h-16 w-16 rounded-2xl flex items-center justify-center bg-black/40 border border-white/5 shrink-0">
        {state === "off" ? (
          <VolumeX className="h-7 w-7 text-muted-foreground" />
        ) : (
          <>
            <Volume2 className="h-7 w-7 text-[color:var(--neon)]" style={{ filter: "drop-shadow(0 0 8px #00F5D4)" }} />
            {[0, 1, 2].map((i) => (
              <motion.span
                key={i}
                className="absolute inset-0 rounded-2xl border border-[color:var(--neon)]"
                animate={{ scale: [1, 1.4], opacity: [0.6, 0] }}
                transition={{ duration: speed, repeat: Infinity, delay: i * (speed / 3) }}
              />
            ))}
          </>
        )}
      </div>
      <div className="flex-1">
        <div className="text-[11px] uppercase tracking-[0.18em] text-muted-foreground">Buzzer</div>
        <div className="text-lg font-semibold mt-1" style={{ fontFamily: "'Space Grotesk', sans-serif" }}>{labels[state]}</div>
      </div>
    </div>
  );
}