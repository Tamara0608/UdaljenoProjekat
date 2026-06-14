import { useState } from "react";
import { Link, Outlet, useLocation, useNavigate } from "@tanstack/react-router";
import { motion, AnimatePresence } from "framer-motion";
import {
  Activity, LayoutDashboard, LineChart, SlidersHorizontal,
  FileText, Settings, LogOut, Bell, Search, Menu, ChevronLeft, Wifi
} from "lucide-react";
import { toast } from "sonner";

const nav = [
  { to: "/dashboard", label: "Kontrolna tabla", icon: LayoutDashboard },
  { to: "/analitika", label: "Analitika", icon: LineChart },
  { to: "/upravljanje", label: "Upravljanje uređajem", icon: SlidersHorizontal },
  { to: "/izvestaji", label: "Izveštaji", icon: FileText },
  { to: "/podesavanja", label: "Podešavanja", icon: Settings },
] as const;

export function AppShell() {
  const [open, setOpen] = useState(true);
  const [mobileOpen, setMobileOpen] = useState(false);
  const location = useLocation();
  const navigate = useNavigate();

  const logout = () => {
    toast("Odjava uspešna", { description: "Vidimo se uskoro." });
    navigate({ to: "/" });
  };

  return (
    <div className="min-h-screen flex w-full text-foreground">
      {/* Sidebar (desktop) */}
      <motion.aside
        initial={false}
        animate={{ width: open ? 260 : 80 }}
        transition={{ type: "spring", stiffness: 220, damping: 26 }}
        className="hidden md:flex flex-col sticky top-0 h-screen border-r border-white/5 bg-[color:var(--surface)]/80 backdrop-blur-xl z-30"
      >
        <SidebarContent open={open} pathname={location.pathname} onLogout={logout} />
        <button
          onClick={() => setOpen((v) => !v)}
          className="absolute -right-3 top-20 h-7 w-7 rounded-full bg-[color:var(--surface-2)] border border-white/10 flex items-center justify-center hover:border-[color:var(--neon)] transition"
        >
          <ChevronLeft className={`h-3.5 w-3.5 transition-transform ${open ? "" : "rotate-180"}`} />
        </button>
      </motion.aside>

      {/* Mobile drawer */}
      <AnimatePresence>
        {mobileOpen && (
          <>
            <motion.div
              initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
              className="fixed inset-0 bg-black/70 backdrop-blur-sm z-40 md:hidden"
              onClick={() => setMobileOpen(false)}
            />
            <motion.aside
              initial={{ x: -280 }} animate={{ x: 0 }} exit={{ x: -280 }}
              transition={{ type: "spring", stiffness: 260, damping: 28 }}
              className="fixed left-0 top-0 h-screen w-[260px] z-50 md:hidden bg-[color:var(--surface)] border-r border-white/5"
            >
              <SidebarContent open={true} pathname={location.pathname} onLogout={() => { setMobileOpen(false); logout(); }} onNavigate={() => setMobileOpen(false)} />
            </motion.aside>
          </>
        )}
      </AnimatePresence>

      {/* Main */}
      <div className="flex-1 flex flex-col min-w-0">
        <TopBar onMenuClick={() => setMobileOpen(true)} />
        <main className="flex-1 p-4 sm:p-6 lg:p-8">
          <AnimatePresence mode="wait">
            <motion.div
              key={location.pathname}
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ duration: 0.35, ease: "easeOut" }}
            >
              <Outlet />
            </motion.div>
          </AnimatePresence>
        </main>
      </div>
    </div>
  );
}

function SidebarContent({
  open, pathname, onLogout, onNavigate,
}: { open: boolean; pathname: string; onLogout: () => void; onNavigate?: () => void }) {
  return (
    <div className="flex flex-col h-full">
      <div className="flex items-center gap-3 px-4 h-16 border-b border-white/5">
        <div className="relative h-9 w-9 rounded-xl neon-border flex items-center justify-center bg-black/40 shrink-0">
          <Activity className="h-4.5 w-4.5 text-[color:var(--neon)]" />
        </div>
        <AnimatePresence>
          {open && (
            <motion.div initial={{ opacity: 0, x: -8 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -8 }} className="min-w-0">
              <div className="text-sm font-semibold tracking-wide truncate" style={{ fontFamily: "'Space Grotesk', sans-serif" }}>
                NOISE <span className="neon-text">LAB</span>
              </div>
              <div className="text-[10px] tracking-[0.2em] uppercase text-muted-foreground">Control Center</div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      <nav className="flex-1 px-2 py-4 space-y-1 overflow-y-auto">
        {nav.map((item) => {
          const active = pathname === item.to || pathname.startsWith(item.to + "/");
          const Icon = item.icon;
          return (
            <Link
              key={item.to}
              to={item.to}
              onClick={onNavigate}
              className={`relative flex items-center gap-3 px-3 h-11 rounded-xl text-sm transition group
                ${active
                  ? "text-foreground bg-[color:var(--neon)]/10 border border-[color:var(--neon)]/40 neon-glow"
                  : "text-muted-foreground hover:text-foreground hover:bg-white/5 border border-transparent"
                }`}
            >
              {active && (
                <motion.span
                  layoutId="active-bar"
                  className="absolute left-0 top-1/2 -translate-y-1/2 w-0.5 h-6 rounded-r bg-[color:var(--neon)]"
                />
              )}
              <Icon className={`h-4.5 w-4.5 shrink-0 ${active ? "text-[color:var(--neon)]" : ""}`} />
              <AnimatePresence>
                {open && (
                  <motion.span initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="truncate">
                    {item.label}
                  </motion.span>
                )}
              </AnimatePresence>
            </Link>
          );
        })}
      </nav>

      <div className="p-3 border-t border-white/5 space-y-2">
        {open && (
          <div className="px-3 py-2 rounded-xl bg-black/40 border border-white/5 flex items-center gap-2">
            <Wifi className="h-4 w-4 text-[color:var(--success)]" />
            <div className="text-xs">
              <div className="text-foreground">ESP32 povezan</div>
              <div className="text-muted-foreground">Signal: -52 dBm</div>
            </div>
          </div>
        )}
        <button
          onClick={onLogout}
          className="w-full flex items-center gap-3 px-3 h-11 rounded-xl text-sm text-muted-foreground hover:text-[color:var(--danger)] hover:bg-[color:var(--danger)]/10 transition"
        >
          <LogOut className="h-4.5 w-4.5 shrink-0" />
          {open && <span>Odjava</span>}
        </button>
      </div>
    </div>
  );
}

function TopBar({ onMenuClick }: { onMenuClick: () => void }) {
  return (
    <header className="sticky top-0 z-20 h-16 px-4 sm:px-6 lg:px-8 flex items-center gap-3 border-b border-white/5 bg-[color:var(--background)]/70 backdrop-blur-xl">
      <button onClick={onMenuClick} className="md:hidden p-2 rounded-lg hover:bg-white/5">
        <Menu className="h-5 w-5" />
      </button>
      <div className="flex-1 max-w-md hidden sm:flex items-center gap-2 px-3 h-10 rounded-xl bg-black/30 border border-white/5 focus-within:border-[color:var(--neon)]/40 transition">
        <Search className="h-4 w-4 text-muted-foreground" />
        <input className="flex-1 bg-transparent outline-none text-sm" placeholder="Pretraži uređaje, događaje, izveštaje..." />
        <kbd className="hidden md:inline text-[10px] px-1.5 py-0.5 rounded bg-white/5 text-muted-foreground">⌘K</kbd>
      </div>
      <div className="flex-1 sm:hidden" />
      <div className="flex items-center gap-2">
        <StatusPill color="var(--success)" label="Sistem aktivan" />
        <button className="relative p-2 rounded-lg hover:bg-white/5">
          <Bell className="h-5 w-5" />
          <span className="absolute top-1.5 right-1.5 h-2 w-2 rounded-full bg-[color:var(--neon)] animate-pulse" />
        </button>
        <div className="h-9 w-9 rounded-full neon-border flex items-center justify-center bg-black/40 text-xs font-semibold">AD</div>
      </div>
    </header>
  );
}

function StatusPill({ color, label }: { color: string; label: string }) {
  return (
    <div className="hidden md:flex items-center gap-2 px-3 h-9 rounded-full bg-black/30 border border-white/5 text-xs">
      <span className="relative flex h-2 w-2">
        <span className="absolute inset-0 rounded-full animate-ping" style={{ background: color, opacity: 0.6 }} />
        <span className="relative h-2 w-2 rounded-full" style={{ background: color }} />
      </span>
      <span className="text-muted-foreground">{label}</span>
    </div>
  );
}