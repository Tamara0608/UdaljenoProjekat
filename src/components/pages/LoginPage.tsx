import { useState } from "react";
import { motion } from "framer-motion";
import { useNavigate } from "@tanstack/react-router";
import { Activity, Lock, Mail, ShieldCheck } from "lucide-react";
import { toast } from "sonner";

export function LoginPage() {
  const navigate = useNavigate();
  const [email, setEmail] = useState("admin@noiselab.rs");
  const [password, setPassword] = useState("••••••••");
  const [remember, setRemember] = useState(true);
  const [loading, setLoading] = useState(false);

  const onSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setTimeout(() => {
      setLoading(false);
      toast.success("Prijava uspešna", { description: "Dobrodošli u NOISE LAB kontrolni centar." });
      navigate({ to: "/dashboard" });
    }, 900);
  };

  return (
    <div className="relative min-h-screen overflow-hidden">
      {/* Animated background */}
      <div className="absolute inset-0 grid-bg opacity-30" />
      <motion.div
        className="absolute -top-40 -left-40 w-[520px] h-[520px] rounded-full"
        style={{ background: "radial-gradient(circle, color-mix(in oklab, var(--neon) 35%, transparent), transparent 60%)" }}
        animate={{ scale: [1, 1.15, 1], opacity: [0.6, 0.9, 0.6] }}
        transition={{ duration: 8, repeat: Infinity }}
      />
      <motion.div
        className="absolute -bottom-32 -right-32 w-[460px] h-[460px] rounded-full"
        style={{ background: "radial-gradient(circle, color-mix(in oklab, var(--neon) 25%, transparent), transparent 60%)" }}
        animate={{ scale: [1.1, 1, 1.1], opacity: [0.5, 0.8, 0.5] }}
        transition={{ duration: 10, repeat: Infinity }}
      />

      <div className="relative z-10 min-h-screen flex items-center justify-center px-4 py-10">
        <motion.div
          initial={{ opacity: 0, y: 24, scale: 0.98 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          transition={{ duration: 0.6, ease: "easeOut" }}
          className="w-full max-w-md glass-strong p-8 sm:p-10"
        >
          <div className="flex items-center gap-3 mb-8">
            <div className="relative h-12 w-12 rounded-xl neon-border flex items-center justify-center bg-black/40">
              <Activity className="h-6 w-6 text-[color:var(--neon)]" />
              <div className="absolute inset-0 rounded-xl animate-pulse-glow pointer-events-none" />
            </div>
            <div>
              <h1 className="text-xl font-semibold tracking-wide" style={{ fontFamily: "'Space Grotesk', sans-serif" }}>
                NOISE <span className="neon-text">LAB</span>
              </h1>
              <p className="text-xs text-muted-foreground tracking-[0.2em] uppercase">Remote Monitoring</p>
            </div>
          </div>

          <h2 className="text-2xl font-semibold mb-1" style={{ fontFamily: "'Space Grotesk', sans-serif" }}>
            Prijava na sistem
          </h2>
          <p className="text-sm text-muted-foreground mb-8">
            Daljinska laboratorija za monitoring buke i upravljanje uređajima.
          </p>

          <form onSubmit={onSubmit} className="space-y-5">
            <Field icon={<Mail className="h-4 w-4" />} label="Email adresa">
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full bg-transparent outline-none text-sm py-2"
                placeholder="ime@noiselab.rs"
              />
            </Field>
            <Field icon={<Lock className="h-4 w-4" />} label="Lozinka">
              <input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full bg-transparent outline-none text-sm py-2"
                placeholder="••••••••"
              />
            </Field>

            <div className="flex items-center justify-between text-sm">
              <label className="flex items-center gap-2 cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={remember}
                  onChange={(e) => setRemember(e.target.checked)}
                  className="accent-[color:var(--neon)] h-4 w-4"
                />
                <span className="text-muted-foreground">Zapamti me</span>
              </label>
              <a href="#" className="text-[color:var(--neon)] hover:underline">Zaboravljena lozinka?</a>
            </div>

            <motion.button
              type="submit"
              whileHover={{ scale: 1.01 }}
              whileTap={{ scale: 0.98 }}
              disabled={loading}
              className="relative w-full py-3 rounded-xl font-semibold text-black bg-[color:var(--neon)] neon-glow transition disabled:opacity-70"
            >
              {loading ? "Povezivanje..." : "Prijavi se"}
            </motion.button>

            <div className="flex items-center gap-2 text-xs text-muted-foreground pt-2">
              <ShieldCheck className="h-3.5 w-3.5 text-[color:var(--neon)]" />
              <span>Zaštićena enkriptovana veza · ESP32 IoT mreža</span>
            </div>
          </form>
        </motion.div>
      </div>
    </div>
  );
}

function Field({ icon, label, children }: { icon: React.ReactNode; label: string; children: React.ReactNode }) {
  return (
    <label className="block group">
      <span className="text-xs uppercase tracking-wider text-muted-foreground">{label}</span>
      <div className="mt-1.5 flex items-center gap-3 px-3 rounded-xl border border-white/10 bg-black/30 focus-within:border-[color:var(--neon)] focus-within:shadow-[0_0_0_3px_color-mix(in_oklab,var(--neon)_25%,transparent)] transition">
        <span className="text-[color:var(--neon)]">{icon}</span>
        {children}
      </div>
    </label>
  );
}