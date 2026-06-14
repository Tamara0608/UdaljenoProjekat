import { motion, type HTMLMotionProps } from "framer-motion";
import { cn } from "@/lib/utils";

type Props = HTMLMotionProps<"div"> & { glow?: boolean };

export function GlassCard({ className, glow, children, ...rest }: Props) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5, ease: "easeOut" }}
      whileHover={{ y: -2 }}
      className={cn(
        "relative glass p-5 transition",
        glow && "hover:border-[color:var(--neon)]/40 hover:shadow-[0_0_30px_-6px_color-mix(in_oklab,var(--neon)_45%,transparent)]",
        className
      )}
      {...rest}
    >
      {children}
    </motion.div>
  );
}

export function CardTitle({ children, className }: { children: React.ReactNode; className?: string }) {
  return (
    <div className={cn("text-[11px] uppercase tracking-[0.18em] text-muted-foreground mb-3", className)}>
      {children}
    </div>
  );
}