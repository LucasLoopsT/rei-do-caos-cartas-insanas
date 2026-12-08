import { Crown } from "lucide-react";
import { cn } from "@/lib/utils";

export function Logo({ className, size = "md" }: { className?: string; size?: "sm" | "md" | "lg" }) {
  const text = size === "lg" ? "text-6xl sm:text-8xl" : size === "md" ? "text-3xl" : "text-xl";
  return (
    <div className={cn("relative inline-flex flex-col leading-[0.82] font-display uppercase -rotate-3 select-none", text, className)}>
      <Crown className={cn("absolute -top-[0.55em] left-[0.1em] -rotate-12 fill-primary", size === "lg" ? "size-14 sm:size-20" : size === "md" ? "size-7" : "size-5")} strokeWidth={2.5} />
      <span>Rei do</span>
      <span className="relative">
        <span className="absolute inset-x-[-0.08em] bottom-[0.08em] h-[0.42em] bg-primary -z-10 -rotate-1" />
        Caos
      </span>
    </div>
  );
}

export function Footer() {
  return (
    <footer className="bg-secondary text-secondary-foreground text-xs sm:text-sm px-4 py-2.5 flex items-center justify-between gap-3">
      <span>⚠️ Apenas para maiores de 18 anos. Humor ácido e conteúdo adulto.</span>
      <span className="font-hand text-base hidden sm:inline">Rei do Caos • quem rir por último, perdeu</span>
    </footer>
  );
}
