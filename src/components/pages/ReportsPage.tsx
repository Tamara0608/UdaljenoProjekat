import { useState, useEffect } from "react";
import jsPDF from "jspdf";
import { motion } from "framer-motion";
import { FileDown, Calendar, CheckSquare, Square } from "lucide-react";
import { GlassCard, CardTitle } from "@/components/ui/GlassCard";
import { PageHeader } from "@/components/ui/PageHeader";
import { toast } from "sonner";

const OPTIONS = [
  "Grafikon buke",
  "Maksimalna buka",
  "Minimalna buka",
  "Prosecna buka",
  "Histogram",
  "Kriticna zona",
  "Statistika uredjaja",
];

function getDateRange(range: "daily" | "weekly" | "monthly") {
  const to = new Date();
  to.setHours(23, 59, 59, 999);
  const from = new Date();
  if (range === "daily") {
    from.setHours(0, 0, 0, 0);
  } else if (range === "weekly") {
    from.setDate(from.getDate() - 6);
    from.setHours(0, 0, 0, 0);
  } else {
    from.setDate(from.getDate() - 29);
    from.setHours(0, 0, 0, 0);
  }
  return {
    from: from.toISOString().slice(0, 10),
    to: to.toISOString().slice(0, 10),
  };
}

export function ReportsPage() {
  const [range, setRange] = useState<"daily" | "weekly" | "monthly">("daily");
  const [from, setFrom] = useState(() => getDateRange("daily").from);
  const [to, setTo] = useState(() => getDateRange("daily").to);
  const [selected, setSelected] = useState<string[]>(OPTIONS.slice(0, 5));
  const [generating, setGenerating] = useState(false);

  // Kad se promijeni tip izvjestaja, automatski postavi datume
  useEffect(() => {
    const r = getDateRange(range);
    setFrom(r.from);
    setTo(r.to);
  }, [range]);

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

      if (!statsRes.ok || !histRes.ok) throw new Error("Greska pri dohvatanju podataka");

      const stats: { avg_db?: number; max_db?: number; min_db?: number; last_db?: number; total_samples?: number; critical_samples?: number } =
        await statsRes.json();
      const hist: Array<{ category: string; count: number; color_hex: string }> = await histRes.json();

      let readings: Array<{ time: string; db_value: number }> = [];
      if (selected.includes("Grafikon buke")) {
        const rRes = await fetch(`http://localhost:8000/api/readings?from=${fromISO}&to=${toISO}&limit=500`);
        if (rRes.ok) readings = await rRes.json();
      }

      const doc = new jsPDF({ orientation: "portrait", unit: "mm", format: "a4" });
      doc.setFillColor(255, 255, 255);
      doc.rect(0, 0, 210, 297, "F");

      const ML = 14;
      const W = 182;
      let y = 0;

      // Header
      doc.setFillColor(0, 130, 100);
      doc.rect(0, 0, 210, 26, "F");
      doc.setTextColor(255, 255, 255);
      doc.setFontSize(17);
      doc.setFont("helvetica", "bold");
      doc.text("NOISE LAB", ML, 12);
      doc.setFontSize(9);
      doc.setFont("helvetica", "normal");
      const rangeLabel = range === "daily" ? "Dnevni izvestaj" : range === "weekly" ? "Nedeljni izvestaj" : "Mesecni izvestaj";
      doc.text(rangeLabel, ML, 19);
      doc.text(`${from} - ${to}`, 210 - ML, 19, { align: "right" });
      y = 32;

      // Meta
      doc.setFontSize(8);
      doc.setTextColor(130, 130, 130);
      doc.text(
        `Generisano: ${new Date().toLocaleString("sr-RS")}  Uredjaj: ESP32-LAB-01`,
        ML, y
      );
      y += 5;
      doc.setDrawColor(210, 210, 210);
      doc.setLineWidth(0.3);
      doc.line(ML, y, ML + W, y);
      y += 7;

      // Statistika
      const statsItems: Array<[string, string]> = [];
      if (selected.includes("Maksimalna buka"))
        statsItems.push(["Maksimalna buka", stats.max_db != null ? `${stats.max_db.toFixed(1)} dB` : "N/A"]);
      if (selected.includes("Minimalna buka"))
        statsItems.push(["Minimalna buka", stats.min_db != null ? `${stats.min_db.toFixed(1)} dB` : "N/A"]);
      if (selected.includes("Prosecna buka"))
        statsItems.push(["Prosecna buka", stats.avg_db != null ? `${Math.round(stats.avg_db)} dB` : "N/A"]);
      statsItems.push(["Poslednje ocitavanje", stats.last_db != null ? `${stats.last_db.toFixed(1)} dB` : "N/A"]);
      if (selected.includes("Kriticna zona"))
        statsItems.push(["Kriticnih dogadjaja", `${stats.critical_samples ?? 0}`]);
      if (selected.includes("Statistika uredjaja"))
        statsItems.push(["Ukupno uzoraka", `${stats.total_samples ?? 0}`]);

      if (statsItems.length > 0) {
        doc.setFont("helvetica", "bold");
        doc.setFontSize(11);
        doc.setTextColor(0, 130, 100);
        doc.text("Statistika", ML, y);
        y += 6;

        const colW = W / 2;
        const rows = Math.ceil(statsItems.length / 2);
        for (let r = 0; r < rows; r++) {
          const rowY = y + r * 10;
          doc.setFillColor(r % 2 === 0 ? 245 : 255, r % 2 === 0 ? 250 : 255, r % 2 === 0 ? 248 : 255);
          doc.rect(ML, rowY - 4, W, 9, "F");
          for (let c = 0; c < 2; c++) {
            const idx = r * 2 + c;
            if (idx >= statsItems.length) break;
            const cellX = ML + c * colW;
            doc.setFont("helvetica", "normal");
            doc.setFontSize(9);
            doc.setTextColor(90, 90, 90);
            doc.text(statsItems[idx][0], cellX + 2, rowY);
            doc.setFont("helvetica", "bold");
            doc.setTextColor(20, 20, 20);
            doc.text(statsItems[idx][1], cellX + colW - 3, rowY, { align: "right" });
          }
        }
        y += rows * 10 + 6;
        doc.setDrawColor(210, 210, 210);
        doc.setLineWidth(0.3);
        doc.line(ML, y - 2, ML + W, y - 2);
        y += 5;
      }

      // Histogram
      if (selected.includes("Histogram") && hist.length > 0) {
        doc.setFont("helvetica", "bold");
        doc.setFontSize(11);
        doc.setTextColor(0, 130, 100);
        doc.text("Histogram nivoa buke", ML, y);
        y += 7;

        const maxCount = Math.max(...hist.map((h) => h.count), 1);
        const labelW = 36;
        const barAreaW = W - labelW - 16;
        const barH = 7;
        const gap = 3;

        for (const bucket of hist) {
          const barW = (bucket.count / maxCount) * barAreaW;
          const hex = bucket.color_hex.replace("#", "");
          const cr = parseInt(hex.slice(0, 2), 16);
          const cg = parseInt(hex.slice(2, 4), 16);
          const cb = parseInt(hex.slice(4, 6), 16);

          doc.setFont("helvetica", "normal");
          doc.setFontSize(8);
          doc.setTextColor(50, 50, 50);
          doc.text(bucket.category, ML, y + barH - 1);

          doc.setFillColor(230, 230, 230);
          doc.rect(ML + labelW, y, barAreaW, barH, "F");

          if (bucket.count > 0) {
            doc.setFillColor(cr, cg, cb);
            doc.roundedRect(ML + labelW, y, barW, barH, 1, 1, "F");
          }

          doc.setFont("helvetica", "bold");
          doc.setFontSize(7);
          doc.setTextColor(50, 50, 50);
          doc.text(`${bucket.count}`, ML + labelW + barAreaW + 3, y + barH - 1);
          y += barH + gap;
        }
        y += 6;
        doc.setDrawColor(210, 210, 210);
        doc.line(ML, y - 2, ML + W, y - 2);
        y += 5;
      }

      // Grafikon
      if (selected.includes("Grafikon buke") && readings.length >= 2) {
        if (y > 195) { doc.addPage(); y = 18; }

        doc.setFont("helvetica", "bold");
        doc.setFontSize(11);
        doc.setTextColor(0, 130, 100);
        doc.text("Graf nivoa buke", ML, y);
        y += 7;

        const chartX = ML + 12;
        const chartY = y;
        const chartW = W - 14;
        const chartH = 55;

        doc.setFillColor(248, 250, 249);
        doc.rect(chartX, chartY, chartW, chartH, "F");
        doc.setDrawColor(210, 210, 210);
        doc.setLineWidth(0.3);
        doc.rect(chartX, chartY, chartW, chartH, "S");

        doc.setFont("helvetica", "normal");
        doc.setFontSize(6);
        for (const db of [0, 35, 70, 105, 140]) {
          const lineY = chartY + chartH - (db / 140) * chartH;
          doc.setDrawColor(220, 220, 220);
          doc.setLineWidth(0.2);
          doc.line(chartX, lineY, chartX + chartW, lineY);
          doc.setTextColor(110, 110, 110);
          doc.text(`${db}`, chartX - 1, lineY + 1.5, { align: "right" });
        }

        const ref100Y = chartY + chartH - (100 / 140) * chartH;
        doc.setDrawColor(200, 60, 60);
        doc.setLineWidth(0.5);
        doc.line(chartX, ref100Y, chartX + chartW, ref100Y);
        doc.setFontSize(5.5);
        doc.setTextColor(200, 60, 60);
        doc.text("100 dB", chartX + chartW + 1, ref100Y + 1.5);

        const sorted = [...readings].reverse();
        const n = sorted.length;
        doc.setDrawColor(0, 160, 120);
        doc.setLineWidth(0.7);
        for (let i = 1; i < n; i++) {
          const x1 = chartX + ((i - 1) / (n - 1)) * chartW;
          const y1_ = chartY + chartH - (Math.min(sorted[i - 1].db_value, 140) / 140) * chartH;
          const x2 = chartX + (i / (n - 1)) * chartW;
          const y2_ = chartY + chartH - (Math.min(sorted[i].db_value, 140) / 140) * chartH;
          doc.line(x1, y1_, x2, y2_);
        }

        doc.setFont("helvetica", "normal");
        doc.setFontSize(5.5);
        doc.setTextColor(110, 110, 110);
        const step = Math.max(1, Math.floor(n / 7));
        for (let i = 0; i < n; i += step) {
          const xPos = chartX + (i / Math.max(n - 1, 1)) * chartW;
          const timeStr = new Date(sorted[i].time).toLocaleTimeString("sr-RS", {
            hour: "2-digit", minute: "2-digit",
          });
          doc.text(timeStr, xPos, chartY + chartH + 4, { align: "center" });
        }
        y = chartY + chartH + 12;
      }

      // Footer
      doc.setFillColor(0, 130, 100);
      doc.rect(0, 287, 210, 10, "F");
      doc.setFont("helvetica", "normal");
      doc.setFontSize(7);
      doc.setTextColor(255, 255, 255);
      doc.text("NoiseLab · Sistem za monitoring buke · Automatski generisan izvestaj", ML, 293);
      doc.text("1 / 1", 210 - ML, 293, { align: "right" });

      const dateStr = new Date().toISOString().slice(0, 10);
      doc.save(`noiselab-izvestaj-${range}-${dateStr}.pdf`);
      toast.success("Izvestaj generisan", {
        description: `PDF · ${selected.length} sekcija · period ${from} - ${to}`,
      });
    } catch {
      toast.error("Greska pri generisanju PDF izvestaja");
    } finally {
      setGenerating(false);
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="PDF · Eksport · Arhiva"
        title="Izvestaji"
        description="Generisajte profesionalne PDF izvestaje sa odabranim sekcijama i vremenskim opsegom."
      />

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <GlassCard className="lg:col-span-2 space-y-5">
          <div>
            <CardTitle>Tip izvestaja</CardTitle>
            <div className="grid grid-cols-3 gap-2">
              {(
                [
                  ["daily", "Dnevni"],
                  ["weekly", "Nedeljni"],
                  ["monthly", "Mesecni"],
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
                    {l} izvestaj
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
            <CardTitle>Sadrzaj izvestaja</CardTitle>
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
            <div className="text-xs text-muted-foreground">NOISE LAB · Izvestaj</div>
            <div className="text-lg font-semibold" style={{ fontFamily: "'Space Grotesk', sans-serif" }}>
              {range === "daily" ? "Dnevni" : range === "weekly" ? "Nedeljni" : "Mesecni"} izvestaj
            </div>
            <div className="text-xs text-muted-foreground">{from} - {to}</div>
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
            <FileDown className="h-4 w-4" /> {generating ? "Generisanje..." : "Generisi PDF"}
          </motion.button>
        </GlassCard>
      </div>
    </div>
  );
}

function DateField({ label, value, onChange }: { label: string; value: string; onChange: (v: string) => void }) {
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