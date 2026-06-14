import { useState } from "react";
import { motion } from "framer-motion";
import { FileDown, Calendar, CheckSquare, Square } from "lucide-react";
import { GlassCard, CardTitle } from "@/components/ui/GlassCard";
import { PageHeader } from "@/components/ui/PageHeader";
import { toast } from "sonner";

const OPTIONS = [
  "Grafikon buke",
  "Maksimalna buka",
  "Minimalna buka",
  "Prosečna buka",
  "Histogram",
  "Kritična zona",
  "Slika kamere",
  "Statistika uređaja",
];

export function ReportsPage() {
  const [range, setRange] = useState<"daily" | "weekly" | "monthly">("daily");
  const [from, setFrom] = useState(new Date(Date.now() - 7 * 86400000).toISOString().slice(0, 10));
  const [to, setTo] = useState(new Date().toISOString().slice(0, 10));
  const [selected, setSelected] = useState<string[]>(OPTIONS.slice(0, 5));
  const [generating, setGenerating] = useState(false);

  const toggle = (o: string) =>
    setSelected((s) => (s.includes(o) ? s.filter((x) => x !== o) : [...s, o]));

  const generate = async () => {
    setGenerating(true);
    try {
      const fromISO = new Date(from + "T00:00:00").toISOString();
      const toISO = new Date(to + "T23:59:59").toISOString();

      const [statsRes, histRes] = await Promise.all([
        fetch(`http://localhost:8000/api/stats?from=${fromISO}&to=${toISO}`),
        fetch(`http://localhost:8000/api/histogram?from=${fromISO}&to=${toISO}`),
      ]);

      if (!statsRes.ok || !histRes.ok) throw new Error("Greška pri dohvatanju podataka");

      const stats: { avg_db?: number; max_db?: number; min_db?: number; total_samples?: number; critical_samples?: number } =
        await statsRes.json();
      const hist: Array<{ category: string; count: number; color_hex: string }> = await histRes.json();

      const { jsPDF } = await import("jspdf");
      const doc = new jsPDF({ orientation: "portrait", unit: "mm", format: "a4" });

      let y = 18;

      // Header
      doc.setFontSize(18);
      doc.setTextColor(0, 200, 160);
      doc.text("NOISE LAB · Izveštaj", 14, y);
      y += 8;
      doc.setFontSize(10);
      doc.setTextColor(160, 160, 160);
      doc.text(`${from} → ${to}`, 14, y);
      y += 6;
      doc.setDrawColor(60, 60, 60);
      doc.line(14, y, 196, y);
      y += 8;

      doc.setTextColor(220, 220, 220);

      if (selected.includes("Maksimalna buka")) {
        doc.setFontSize(12);
        doc.text(`Maksimalna buka: ${stats.max_db ?? "N/A"} dB`, 14, y);
        y += 7;
      }
      if (selected.includes("Minimalna buka")) {
        doc.setFontSize(12);
        doc.text(`Minimalna buka: ${stats.min_db ?? "N/A"} dB`, 14, y);
        y += 7;
      }
      if (selected.includes("Prosečna buka")) {
        doc.setFontSize(12);
        const avg = stats.avg_db != null ? Math.round(stats.avg_db) : "N/A";
        doc.text(`Prosečna buka: ${avg} dB`, 14, y);
        y += 7;
      }
      if (selected.includes("Kritična zona")) {
        doc.setFontSize(12);
        doc.text(`Kritičnih događaja: ${stats.critical_samples ?? 0}`, 14, y);
        y += 7;
      }

      if (selected.includes("Histogram") && hist.length > 0) {
        y += 4;
        doc.setFontSize(13);
        doc.setTextColor(0, 200, 160);
        doc.text("Histogram nivoa buke", 14, y);
        y += 7;
        doc.setFontSize(10);
        doc.setTextColor(220, 220, 220);
        for (const b of hist) {
          doc.text(`${b.category}: ${b.count} uzoraka`, 18, y);
          y += 5.5;
        }
      }

      const dateStr = new Date().toISOString().slice(0, 10);
      doc.save(`noiselab-izvestaj-${dateStr}.pdf`);
      toast.success("Izveštaj generisan", {
        description: `PDF — ${selected.length} sekcija · period ${from} → ${to}`,
      });
    } catch {
      toast.error("Greška pri generisanju PDF izveštaja");
    } finally {
      setGenerating(false);
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="PDF · Eksport · Arhiva"
        title="Izveštaji"
        description="Generišite profesionalne PDF izveštaje sa odabranim sekcijama i vremenskim opsegom."
      />

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <GlassCard className="lg:col-span-2 space-y-5">
          <div>
            <CardTitle>Tip izveštaja</CardTitle>
            <div className="grid grid-cols-3 gap-2">
              {(
                [
                  ["daily", "Dnevni"],
                  ["weekly", "Nedeljni"],
                  ["monthly", "Mesečni"],
                ] as const
              ).map(([k, l]) => {
                const active = range === k;
                return (
                  <button
                    key={k}
                    onClick={() => setRange(k)}
                    className="py-3 rounded-xl border text-sm font-semibold transition"
                    style={{
                      borderColor: active ? "rgba(0,245,212,0.6)" : "rgba(255,255,255,0.08)",
                      background: active
                        ? "linear-gradient(180deg, rgba(0,245,212,0.15), transparent)"
                        : "rgba(0,0,0,0.3)",
                      color: active ? "#00F5D4" : "#CFCFCF",
                      boxShadow: active ? "0 0 22px -8px #00F5D4" : "none",
                    }}
                  >
                    {l} izveštaj
                  </button>
                );
              })}
            </div>
          </div>

          <div>
            <CardTitle>Vremenski opseg</CardTitle>
            <div className="grid grid-cols-2 gap-3">
              <DateField label="Od" value={from} onChange={setFrom} />
              <DateField label="Do" value={to} onChange={setTo} />
            </div>
          </div>

          <div>
            <CardTitle>Sadržaj izveštaja</CardTitle>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {OPTIONS.map((o) => {
                const checked = selected.includes(o);
                return (
                  <button
                    key={o}
                    onClick={() => toggle(o)}
                    className="flex items-center gap-3 p-3 rounded-xl border text-sm text-left transition"
                    style={{
                      borderColor: checked ? "rgba(0,245,212,0.45)" : "rgba(255,255,255,0.08)",
                      background: checked ? "rgba(0,245,212,0.08)" : "rgba(0,0,0,0.3)",
                    }}
                  >
                    {checked ? (
                      <CheckSquare className="h-4 w-4 text-[color:var(--neon)]" />
                    ) : (
                      <Square className="h-4 w-4 text-muted-foreground" />
                    )}
                    <span>{o}</span>
                  </button>
                );
              })}
            </div>
          </div>
        </GlassCard>

        <GlassCard glow className="flex flex-col">
          <CardTitle>Pregled</CardTitle>
          <div className="flex-1 rounded-xl border border-white/5 bg-black/40 p-5 space-y-3 min-h-[260px]">
            <div className="text-xs text-muted-foreground">NOISE LAB · Izveštaj</div>
            <div
              className="text-lg font-semibold"
              style={{ fontFamily: "'Space Grotesk', sans-serif" }}
            >
              {range === "daily" ? "Dnevni" : range === "weekly" ? "Nedeljni" : "Mesečni"} izveštaj
            </div>
            <div className="text-xs text-muted-foreground">
              {from} → {to}
            </div>
            <div className="border-t border-white/5 pt-3 space-y-1.5">
              {selected.length === 0 ? (
                <div className="text-xs text-muted-foreground">Izaberite barem jednu sekciju.</div>
              ) : (
                selected.map((s) => (
                  <div key={s} className="text-xs flex items-center gap-2">
                    <span className="h-1 w-1 rounded-full bg-[color:var(--neon)]" /> {s}
                  </div>
                ))
              )}
            </div>
          </div>
          <motion.button
            whileHover={{ scale: 1.01 }}
            whileTap={{ scale: 0.98 }}
            disabled={generating || selected.length === 0}
            onClick={generate}
            className="mt-4 py-3 rounded-xl bg-[color:var(--neon)] text-black font-semibold flex items-center justify-center gap-2 neon-glow disabled:opacity-50"
          >
            <FileDown className="h-4 w-4" /> {generating ? "Generisanje..." : "Generiši PDF"}
          </motion.button>
        </GlassCard>
      </div>
    </div>
  );
}

function DateField({
  label,
  value,
  onChange,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
}) {
  return (
    <label className="block">
      <span className="text-xs text-muted-foreground">{label}</span>
      <div className="mt-1 flex items-center gap-2 px-3 h-11 rounded-xl bg-black/40 border border-white/10 focus-within:border-[color:var(--neon)]">
        <Calendar className="h-4 w-4 text-[color:var(--neon)]" />
        <input
          type="date"
          value={value}
          onChange={(e) => onChange(e.target.value)}
          className="bg-transparent outline-none text-sm w-full"
        />
      </div>
    </label>
  );
}
