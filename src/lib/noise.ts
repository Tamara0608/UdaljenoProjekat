export type NoiseCategory = {
  label: string;
  shortLabel: string;
  min: number;
  max: number;
  color: string;
  hex: string;
};

export const CATEGORIES: NoiseCategory[] = [
  { label: "Veoma tiho", shortLabel: "Veoma tiho", min: 0, max: 30, color: "var(--neon)", hex: "#00F5D4" },
  { label: "Tiho", shortLabel: "Tiho", min: 30, max: 50, color: "var(--success)", hex: "#00FF99" },
  { label: "Umereno", shortLabel: "Umereno", min: 50, max: 65, color: "#7FE7C4", hex: "#7FE7C4" },
  { label: "Glasno", shortLabel: "Glasno", min: 65, max: 80, color: "var(--warning)", hex: "#FFC857" },
  { label: "Veoma glasno", shortLabel: "Veoma glasno", min: 80, max: 100, color: "var(--danger)", hex: "#FF4D6D" },
  { label: "Kriticno", shortLabel: "Kriticno", min: 100, max: 140, color: "var(--critical)", hex: "#FF0000" },
];

export function categoryFor(db: number): NoiseCategory {
  return CATEGORIES.find((c) => db >= c.min && db < c.max) ?? CATEGORIES[CATEGORIES.length - 1];
}

export function ambientLabel(db: number): string {
  if (db < 45) return "TIHO";
  if (db < 65) return "UMERENO";
  if (db < 85) return "BUČNO";
  return "VEOMA BUČNO";
}

export function generateSeries(n = 40, base = 55) {
  const now = Date.now();
  return Array.from({ length: n }).map((_, i) => {
    const t = now - (n - i) * 60000;
    const v = Math.max(20, Math.min(120,
      base + Math.sin(i / 3) * 10 + Math.cos(i / 7) * 6 + (Math.random() - 0.5) * 12
    ));
    return { time: new Date(t).toLocaleTimeString("sr-RS", { hour: "2-digit", minute: "2-digit" }), value: Math.round(v) };
  });
}

export function histogram(series: { value: number }[]) {
  return CATEGORIES.map((c) => ({
    label: c.shortLabel,
    color: c.hex,
    count: series.filter((p) => p.value >= c.min && p.value < c.max).length,
  }));
}