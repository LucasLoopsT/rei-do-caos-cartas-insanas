import { Dog, Glasses, Laugh, Smile, Sparkles, Flower2 } from "lucide-react";
import type { LucideIcon } from "lucide-react";
import { cn } from "@/lib/utils";

// Placeholder characters; the illustrations will replace the icons later.
export const PRESETS: { id: string; label: string; icon: LucideIcon; tone: string }[] = [
  { id: "preset:ze", label: "Zé", icon: Laugh, tone: "bg-primary" },
  { id: "preset:tonho", label: "Tonho", icon: Glasses, tone: "bg-destructive text-destructive-foreground" },
  { id: "preset:beto", label: "Beto", icon: Smile, tone: "bg-card" },
  { id: "preset:rita", label: "Rita", icon: Flower2, tone: "bg-muted" },
  { id: "preset:lu", label: "Lu", icon: Sparkles, tone: "bg-primary" },
  { id: "preset:caramelo", label: "Caramelo", icon: Dog, tone: "bg-destructive text-destructive-foreground" },
];

export function Avatar({ avatar, name, size = 48, className }: { avatar: string | null; name: string; size?: number; className?: string }) {
  const preset = PRESETS.find((p) => p.id === avatar);
  const base = "shrink-0 rounded-full border-[2.5px] border-foreground overflow-hidden grid place-items-center";
  if (avatar && avatar.startsWith("data:image")) {
    return <img src={avatar} alt={name} width={size} height={size} className={cn(base, "object-cover", className)} style={{ width: size, height: size }} />;
  }
  if (preset) {
    const Icon = preset.icon;
    return (
      <span className={cn(base, preset.tone, className)} style={{ width: size, height: size }} aria-label={name}>
        <Icon style={{ width: size * 0.55, height: size * 0.55 }} strokeWidth={2.2} />
      </span>
    );
  }
  const initials = name.split(/\s+/).map((w) => w[0] ?? "").join("").slice(0, 2).toUpperCase() || "?";
  return (
    <span className={cn(base, "bg-card font-display", className)} style={{ width: size, height: size, fontSize: size * 0.36 }} aria-label={name}>
      {initials}
    </span>
  );
}
