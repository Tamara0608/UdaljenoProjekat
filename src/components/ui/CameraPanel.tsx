import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import { Camera, Maximize2, Image as ImageIcon, CircleDot } from "lucide-react";
import { toast } from "sonner";

const CAMERA_IP = "192.168.1.69:8080";
const STREAM_URL = `http://${CAMERA_IP}/video`;
const SNAPSHOT_URL = `http://${CAMERA_IP}/shot.jpg`;

export function CameraPanel({ heightClass = "h-[460px]" }: { heightClass?: string }) {
  const [now, setNow] = useState(new Date());
  const [streamError, setStreamError] = useState(false);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const id = setInterval(() => setNow(new Date()), 1000);
    return () => clearInterval(id);
  }, []);

  // MJPEG stream-ovi često ne triggeruju onLoad pouzdano u browseru —
  // slika se prikazuje, ali loading indikator ostaje zaglavljen. Ako
  // stream ne javi error u kratkom roku, pretpostavljamo da radi i
  // gasimo loading prikaz.
  useEffect(() => {
    const timeout = setTimeout(() => {
      setLoading((prev) => (streamError ? prev : false));
    }, 1500);
    return () => clearTimeout(timeout);
  }, [streamError]);

  return (
    <div className={`relative w-full ${heightClass} rounded-2xl overflow-hidden glass-strong scan-line`}>
      <div className="absolute inset-0 bg-black">
        {/* Live MJPEG stream from IP Webcam */}
        {!streamError && (
          <img
            src={STREAM_URL}
            alt="Kamera uživo"
            className="absolute inset-0 w-full h-full object-cover"
            onLoad={() => setLoading(false)}
            onError={() => { setStreamError(true); setLoading(false); }}
          />
        )}

        {/* Loading shimmer */}
        {loading && !streamError && (
          <div className="absolute inset-0 flex flex-col items-center justify-center gap-3">
            <div className="absolute inset-0 grid-bg opacity-20" />
            <div className="h-8 w-8 rounded-full border-2 border-[color:var(--neon)] border-t-transparent animate-spin" />
            <span className="text-xs text-[color:var(--neon)] uppercase tracking-widest">Povezivanje...</span>
          </div>
        )}

        {/* Error / offline fallback */}
        {streamError && (
          <div className="absolute inset-0 flex flex-col items-center justify-center gap-4"
            style={{ background: "linear-gradient(180deg, #050505, #0e0e0e)" }}>
            <div className="absolute inset-0 grid-bg opacity-20" />
            <svg viewBox="0 0 800 460" preserveAspectRatio="xMidYMid slice" className="absolute inset-0 w-full h-full opacity-30">
              <defs>
                <linearGradient id="cg" x1="0" x2="1">
                  <stop offset="0" stopColor="#00F5D4" stopOpacity="0.0" />
                  <stop offset="0.5" stopColor="#00F5D4" stopOpacity="0.5" />
                  <stop offset="1" stopColor="#00F5D4" stopOpacity="0.0" />
                </linearGradient>
              </defs>
              <g stroke="url(#cg)" strokeWidth="1.2" fill="none">
                <rect x="120" y="80" width="560" height="300" rx="6" />
                <line x1="120" y1="230" x2="680" y2="230" />
                <line x1="400" y1="80" x2="400" y2="380" />
                <circle cx="400" cy="230" r="80" />
                <circle cx="400" cy="230" r="140" strokeDasharray="3 6" />
              </g>
            </svg>
            <Camera className="relative h-10 w-10 text-[color:var(--neon)] opacity-40" />
            <div className="relative text-center">
              <p className="text-sm font-semibold text-white/60 uppercase tracking-widest">Signal izgubljen</p>
              <p className="text-xs text-white/30 mt-1">{CAMERA_IP}</p>
            </div>
            <button
              onClick={() => { setStreamError(false); setLoading(true); }}
              className="relative px-4 py-2 rounded-lg border border-[color:var(--neon)]/30 hover:border-[color:var(--neon)] text-[color:var(--neon)] text-xs uppercase tracking-widest transition-colors"
            >
              Ponovi konekciju
            </button>
          </div>
        )}

        {/* Subtle scan line overlay on top of stream */}
        {!streamError && !loading && (
          <motion.div
            className="absolute left-0 right-0 h-px bg-[color:var(--neon)] pointer-events-none"
            animate={{ top: ["5%", "95%", "5%"] }}
            transition={{ duration: 8, repeat: Infinity, ease: "easeInOut" }}
            style={{ boxShadow: "0 0 12px #00F5D4", opacity: 0.6 }}
          />
        )}
      </div>

      <div className="relative z-10 flex items-start justify-between p-4 sm:p-5">
        <div className="flex items-center gap-2">
          <span className="relative flex h-2.5 w-2.5">
            <span className="absolute inset-0 rounded-full bg-[color:var(--critical)] animate-ping opacity-60" />
            <span className="relative h-2.5 w-2.5 rounded-full bg-[color:var(--critical)]" />
          </span>
          <span className="text-xs uppercase tracking-[0.2em]">UŽIVO</span>
          <span className="hidden sm:inline text-xs text-muted-foreground ml-2">• Kamera #01 — LAB-A</span>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={() => {
              const a = document.createElement("a");
              a.href = SNAPSHOT_URL;
              a.target = "_blank";
              a.click();
              toast.success("Snimak otvoren", { description: "Slika kamere preuzeta." });
            }}
            className="px-2.5 h-9 rounded-lg border border-white/10 hover:border-[color:var(--neon)] hover:text-[color:var(--neon)] flex items-center gap-1.5 text-xs bg-black/40"
          >
            <ImageIcon className="h-4 w-4" /> Snimak
          </button>
          <button
            onClick={() => toast("Pun ekran nije dostupan u pregledu")}
            className="px-2.5 h-9 rounded-lg border border-white/10 hover:border-[color:var(--neon)] hover:text-[color:var(--neon)] flex items-center gap-1.5 text-xs bg-black/40"
          >
            <Maximize2 className="h-4 w-4" /> Pun ekran
          </button>
        </div>
      </div>

      <div className="absolute left-0 right-0 bottom-0 z-10 p-4 sm:p-5 flex items-end justify-between gap-3 text-xs">
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 sm:gap-3 flex-1">
          <HudStat label="Rezolucija" value="1920×1080" />
          <HudStat label="FPS" value="30" />
          <HudStat label="Datum" value={now.toLocaleDateString("sr-RS")} />
          <HudStat label="Vreme" value={now.toLocaleTimeString("sr-RS")} />
        </div>
        <div className="hidden md:flex items-center gap-2 text-muted-foreground">
          <Camera className="h-4 w-4" />
          <CircleDot className="h-4 w-4 text-[color:var(--critical)]" />
        </div>
      </div>
    </div>
  );
}

function HudStat({ label, value }: { label: string; value: string }) {
  return (
    <div className="px-3 py-2 rounded-lg bg-black/50 backdrop-blur border border-white/5">
      <div className="text-[10px] uppercase tracking-widest text-muted-foreground">{label}</div>
      <div className="text-sm font-semibold mt-0.5" style={{ fontFamily: "'JetBrains Mono', monospace" }}>{value}</div>
    </div>
  );
}