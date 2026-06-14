import { useState } from "react";
import { motion } from "framer-motion";
import { User, Mail, Lock, Bell, Palette, Save } from "lucide-react";
import { GlassCard, CardTitle } from "@/components/ui/GlassCard";
import { PageHeader } from "@/components/ui/PageHeader";
import { toast } from "sonner";

export function SettingsPage() {
  const [name, setName] = useState("Admin Korisnik");
  const [email, setEmail] = useState("admin@noiselab.rs");
  const [pw, setPw] = useState("");
  const [notif, setNotif] = useState({ critical: true, daily: true, email: false, push: true });
  const [accent, setAccent] = useState("#00F5D4");

  const save = () => toast.success("Podešavanja sačuvana");

  return (
    <div className="space-y-6">
      <PageHeader eyebrow="Profil · Sigurnost · Obaveštenja" title="Podešavanja" description="Upravljajte profilom, sigurnošću i preferencijama sistema." />

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <GlassCard>
          <CardTitle><span className="inline-flex items-center gap-2"><User className="h-3.5 w-3.5" /> Profil</span></CardTitle>
          <div className="flex items-center gap-4 mb-5">
            <div className="h-14 w-14 rounded-2xl neon-border flex items-center justify-center bg-black/40 text-sm font-semibold">AK</div>
            <div>
              <div className="font-semibold">{name}</div>
              <div className="text-xs text-muted-foreground">Administrator sistema</div>
            </div>
          </div>
          <Field label="Ime i prezime"><input value={name} onChange={(e) => setName(e.target.value)} className="bg-transparent outline-none w-full py-2 text-sm" /></Field>
          <Field label="Email adresa" icon={<Mail className="h-4 w-4" />}><input value={email} onChange={(e) => setEmail(e.target.value)} className="bg-transparent outline-none w-full py-2 text-sm" /></Field>
        </GlassCard>

        <GlassCard>
          <CardTitle><span className="inline-flex items-center gap-2"><Lock className="h-3.5 w-3.5" /> Sigurnost</span></CardTitle>
          <Field label="Trenutna lozinka" icon={<Lock className="h-4 w-4" />}><input type="password" placeholder="••••••••" className="bg-transparent outline-none w-full py-2 text-sm" /></Field>
          <Field label="Nova lozinka" icon={<Lock className="h-4 w-4" />}><input type="password" value={pw} onChange={(e) => setPw(e.target.value)} placeholder="Minimum 8 karaktera" className="bg-transparent outline-none w-full py-2 text-sm" /></Field>
          <Field label="Potvrda lozinke" icon={<Lock className="h-4 w-4" />}><input type="password" placeholder="Ponovite novu lozinku" className="bg-transparent outline-none w-full py-2 text-sm" /></Field>
        </GlassCard>

        <GlassCard>
          <CardTitle><span className="inline-flex items-center gap-2"><Bell className="h-3.5 w-3.5" /> Obaveštenja</span></CardTitle>
          <div className="space-y-2">
            <Toggle label="Kritični nivo buke" desc="Trenutno obaveštenje kada buka pređe 100 dB" checked={notif.critical} onChange={(v) => setNotif({ ...notif, critical: v })} />
            <Toggle label="Dnevni izveštaj" desc="Sažetak merenja jednom dnevno" checked={notif.daily} onChange={(v) => setNotif({ ...notif, daily: v })} />
            <Toggle label="Email obaveštenja" desc="Šalji alerte na email adresu" checked={notif.email} onChange={(v) => setNotif({ ...notif, email: v })} />
            <Toggle label="Push obaveštenja" desc="Notifikacije u pregledaču" checked={notif.push} onChange={(v) => setNotif({ ...notif, push: v })} />
          </div>
        </GlassCard>

        <GlassCard>
          <CardTitle><span className="inline-flex items-center gap-2"><Palette className="h-3.5 w-3.5" /> Tema</span></CardTitle>
          <div className="text-xs text-muted-foreground mb-3">Akcentna boja</div>
          <div className="flex gap-2 flex-wrap">
            {["#00F5D4", "#4FFFE0", "#00FF99", "#FFC857", "#FF4D6D", "#A78BFA"].map((c) => (
              <button
                key={c}
                onClick={() => setAccent(c)}
                className="h-10 w-10 rounded-xl border-2 transition"
                style={{
                  background: c,
                  borderColor: accent === c ? "#fff" : "transparent",
                  boxShadow: `0 0 18px -2px ${c}`,
                }}
              />
            ))}
          </div>
          <div className="mt-5 text-xs text-muted-foreground">Tema: <span className="text-foreground font-semibold">Dark · Neon</span></div>
        </GlassCard>
      </div>

      <div className="flex justify-end">
        <motion.button whileHover={{ scale: 1.01 }} whileTap={{ scale: 0.98 }} onClick={save} className="px-5 h-11 rounded-xl bg-[color:var(--neon)] text-black font-semibold flex items-center gap-2 neon-glow">
          <Save className="h-4 w-4" /> Sačuvaj promene
        </motion.button>
      </div>
    </div>
  );
}

function Field({ label, icon, children }: { label: string; icon?: React.ReactNode; children: React.ReactNode }) {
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

function Toggle({ label, desc, checked, onChange }: { label: string; desc: string; checked: boolean; onChange: (v: boolean) => void }) {
  return (
    <button onClick={() => onChange(!checked)} className="w-full flex items-center justify-between p-3 rounded-xl bg-black/30 border border-white/5 hover:border-[color:var(--neon)]/30 transition text-left">
      <div>
        <div className="text-sm font-medium">{label}</div>
        <div className="text-xs text-muted-foreground">{desc}</div>
      </div>
      <span className="relative inline-flex h-6 w-11 rounded-full transition" style={{ background: checked ? "rgba(0,245,212,0.6)" : "rgba(255,255,255,0.1)" }}>
        <motion.span layout className="absolute top-0.5 h-5 w-5 rounded-full bg-white" animate={{ left: checked ? 22 : 2 }} transition={{ type: "spring", stiffness: 500, damping: 30 }} />
      </span>
    </button>
  );
}