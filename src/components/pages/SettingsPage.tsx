import { useState } from "react";
import { motion } from "framer-motion";
import { User, Mail, Lock, Save } from "lucide-react";
import { GlassCard, CardTitle } from "@/components/ui/GlassCard";
import { PageHeader } from "@/components/ui/PageHeader";
import { toast } from "sonner";

export function SettingsPage() {
  const [name, setName] = useState("Admin Korisnik");
  const [editingName, setEditingName] = useState(false);
  const [email, setEmail] = useState("admin@noiselab.rs");
  const [currentPw, setCurrentPw] = useState("");
  const [newPw, setNewPw] = useState("");
  const [confirmPw, setConfirmPw] = useState("");

  const saveProfile = () => toast.success("Profil sačuvan");

  const changePassword = async () => {
    if (newPw.length < 8) {
      toast.error("Nova lozinka mora imati minimum 8 karaktera");
      return;
    }
    if (newPw !== confirmPw) {
      toast.error("Lozinke se ne poklapaju");
      return;
    }
    try {
      const res = await fetch("http://localhost:8000/api/auth/change-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ current: currentPw, new: newPw }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.detail ?? "Greška");
      toast.success("Lozinka uspešno promenjena");
      setCurrentPw("");
      setNewPw("");
      setConfirmPw("");
    } catch (e: unknown) {
      const msg = e instanceof Error ? e.message : "Greška pri promeni lozinke";
      toast.error(msg);
    }
  };

  return (
    <div className="space-y-6">
      <style>{`
        input:-webkit-autofill,
        input:-webkit-autofill:hover,
        input:-webkit-autofill:focus {
          -webkit-box-shadow: 0 0 0 1000px rgba(0,0,0,0.4) inset !important;
          -webkit-text-fill-color: #ffffff !important;
          caret-color: #ffffff;
          transition: background-color 5000s ease-in-out 0s;
        }
      `}</style>
      <PageHeader
        eyebrow="Profil · Sigurnost"
        title="Podešavanja"
        description="Upravljajte profilom i sigurnošću naloga."
      />

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <GlassCard>
          <CardTitle>
            <span className="inline-flex items-center gap-2">
              <User className="h-3.5 w-3.5" /> Profil
            </span>
          </CardTitle>
          <div className="flex items-center gap-4 mb-5">
            <div className="h-14 w-14 rounded-2xl neon-border flex items-center justify-center bg-black/40 text-sm font-semibold">
              AK
            </div>
            <div>
              <div className="font-semibold">{name}</div>
              <div className="text-xs text-muted-foreground">Administrator sistema</div>
            </div>
          </div>
          <div className="mb-3">
            <span className="text-xs text-muted-foreground">Ime i prezime</span>
            <div className="mt-1 flex items-center gap-2 px-3 rounded-xl bg-black/40 border border-white/10 focus-within:border-[color:var(--neon)] transition">
              <input
                value={name}
                autoComplete="off"
                readOnly={!editingName}
                onChange={(e) => setName(e.target.value)}
                className={`bg-transparent outline-none w-full py-2 text-sm ${!editingName ? "cursor-default text-muted-foreground" : ""}`}
              />
              {editingName ? (
                <motion.button
                  whileHover={{ scale: 1.05 }}
                  whileTap={{ scale: 0.95 }}
                  onClick={() => {
                  setEditingName(true);
                  setTimeout(() => {
                  const input = document.querySelector('input[autocomplete="off"]') as HTMLInputElement;
                  if (input) { input.focus(); input.setSelectionRange(input.value.length, input.value.length); }
                }, 10);
                }}
                  className="shrink-0 px-3 h-7 rounded-lg bg-[color:var(--neon)] text-black font-semibold text-xs neon-glow"
                >
                  Sačuvaj
                </motion.button>
              ) : (
                <span
                  onClick={() => setEditingName(true)}
                  className="shrink-0 text-xs text-muted-foreground cursor-pointer hover:text-[color:var(--neon)] transition px-1"
                >
                  Izmeni
                </span>
              )}
            </div>
          </div>
          <Field label="Email adresa" icon={<Mail className="h-4 w-4" />}>
            <input
              value={email}
              readOnly
              className="bg-transparent outline-none w-full py-2 text-sm text-muted-foreground cursor-default"
            />
          </Field>
        </GlassCard>

        <GlassCard>
          <CardTitle>
            <span className="inline-flex items-center gap-2">
              <Lock className="h-3.5 w-3.5" /> Sigurnost
            </span>
          </CardTitle>
          <Field label="Trenutna lozinka" icon={<Lock className="h-4 w-4" />}>
            <input
              type="password"
              value={currentPw}
              autoComplete="new-password"
              onChange={(e) => setCurrentPw(e.target.value)}
              placeholder="••••••••"
              className="bg-transparent outline-none w-full py-2 text-sm"
            />
          </Field>
          <Field label="Nova lozinka" icon={<Lock className="h-4 w-4" />}>
            <input
              type="password"
              value={newPw}
              autoComplete="new-password"
              onChange={(e) => setNewPw(e.target.value)}
              placeholder="Minimum 8 karaktera"
              className="bg-transparent outline-none w-full py-2 text-sm"
            />
          </Field>
          <Field label="Potvrda lozinke" icon={<Lock className="h-4 w-4" />}>
            <input
              type="password"
              value={confirmPw}
              autoComplete="new-password"
              onChange={(e) => setConfirmPw(e.target.value)}
              placeholder="Ponovite novu lozinku"
              className="bg-transparent outline-none w-full py-2 text-sm"
            />
          </Field>
          <div className="flex justify-end mt-4">
            <motion.button
              whileHover={{ scale: 1.01 }}
              whileTap={{ scale: 0.98 }}
              onClick={changePassword}
              className="px-4 h-9 rounded-xl border border-white/10 hover:border-[color:var(--neon)] hover:text-[color:var(--neon)] text-sm flex items-center gap-2 bg-black/30 transition"
            >
              <Lock className="h-3.5 w-3.5" /> Promeni lozinku
            </motion.button>
          </div>
        </GlassCard>
      </div>
    </div>
  );
}

function Field({
  label,
  icon,
  children,
}: {
  label: string;
  icon?: React.ReactNode;
  children: React.ReactNode;
}) {
  return (
    <label className="block mb-3">
      <span className="text-xs text-muted-foreground">{label}</span>
      <div className="mt-1 flex items-center gap-2 px-3 rounded-xl bg-black/40 border border-white/10 focus-within:border-[color:var(--neon)] transition">
        {icon && <span className="text-[color:var(--neon)]">{icon}</span>}
        {children}
      </div>
    </label>
  );
}