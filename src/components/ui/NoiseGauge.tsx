import { motion } from "framer-motion";
import { CATEGORIES } from "@/lib/noise";

export function NoiseGauge({ value }: { value: number }) {
  const min = 0, max = 140;
  const pct = Math.max(0, Math.min(1, (value - min) / (max - min)));
  const angle = -180 + pct * 180;

  const r = 110;
  const cx = 140;
  const cy = 140;

  const polar = (a: number, radius = r) => {
    const rad = (a * Math.PI) / 180;
    return { x: cx + radius * Math.cos(rad), y: cy + radius * Math.sin(rad) };
  };

  const arcPath = (a1: number, a2: number, radius = r) => {
    const p1 = polar(a1, radius);
    const p2 = polar(a2, radius);
    const largeArc = a2 - a1 > 180 ? 1 : 0;
    return `M ${p1.x} ${p1.y} A ${radius} ${radius} 0 ${largeArc} 1 ${p2.x} ${p2.y}`;
  };

  const arcs = CATEGORIES.map((c) => {
    const a1 = -180 + ((c.min - min) / (max - min)) * 180;
    const a2 = -180 + ((c.max - min) / (max - min)) * 180;
    return { ...c, a1, a2 };
  });

  const needle = polar(angle, r - 18);

  return (
    <div className="relative w-full flex flex-col items-center">
      <svg viewBox="0 0 280 170" className="w-full max-w-[320px]">
        {arcs.map((a) => (
          <path
            key={a.label}
            d={arcPath(a.a1, a.a2)}
            stroke={a.hex}
            strokeOpacity={0.9}
            strokeWidth={16}
            fill="none"
            style={{ filter: `drop-shadow(0 0 8px ${a.hex}55)` }}
          />
        ))}
        <circle cx={cx} cy={cy} r={6} fill="#00F5D4" style={{ filter: "drop-shadow(0 0 10px #00F5D4)" }} />
        <motion.line
          x1={cx} y1={cy}
          x2={needle.x} y2={needle.y}
          stroke="#FFFFFF"
          strokeWidth={3}
          strokeLinecap="round"
          initial={false}
          animate={{ x2: needle.x, y2: needle.y }}
          transition={{ type: "spring", stiffness: 80, damping: 14 }}
          style={{ filter: "drop-shadow(0 0 6px #00F5D4)" }}
        />
      </svg>
      <div className="-mt-2 text-center">
        <div className="text-4xl font-semibold tracking-tight" style={{ fontFamily: "'Space Grotesk', sans-serif" }}>
          {Math.round(value)} <span className="text-base text-muted-foreground">dB</span>
        </div>
        <div className="text-xs text-muted-foreground mt-0.5">Trenutni nivo buke</div>
      </div>
    </div>
  );
}