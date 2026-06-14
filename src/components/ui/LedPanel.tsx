import { motion } from "framer-motion";

export function LedPanel({ active }: { active: boolean[] }) {
  const count = active.filter(Boolean).length;
  return (
    <div>
      <div className="flex items-center justify-between mb-3">
        <div>
          <div className="text-[11px] uppercase tracking-[0.18em] text-muted-foreground">LED indikatori</div>
          <div className="text-xs text-muted-foreground mt-1">
            Aktivnih: <span className="text-foreground font-semibold">{count}/6</span>
          </div>
        </div>
      </div>
      <div className="grid grid-cols-6 gap-2">
        {active.map((on, i) => (
          <div key={i} className="flex flex-col items-center gap-1">
            <motion.div
              animate={on ? { scale: [1, 1.08, 1] } : { scale: 1 }}
              transition={{ duration: 1.4, repeat: on ? Infinity : 0 }}
              className="relative h-6 w-6 rounded-full border"
              style={{
                borderColor: on ? "#FFC857" : "rgba(255,255,255,0.1)",
                background: on
                  ? "radial-gradient(circle at 30% 30%, #FFE29A, #FFC857 70%)"
                  : "radial-gradient(circle at 30% 30%, #222, #0a0a0a)",
                boxShadow: on ? "0 0 14px #FFC857, 0 0 2px #fff inset" : "inset 0 0 4px rgba(0,0,0,0.8)",
              }}
            />
            <span className="text-[10px] text-muted-foreground">L{i + 1}</span>
          </div>
        ))}
      </div>
    </div>
  );
}
