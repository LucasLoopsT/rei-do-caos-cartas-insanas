import { useEffect, useRef, useState } from "react";
import { ImagePlus } from "lucide-react";
import { toast } from "sonner";
import { Avatar, PRESETS } from "./avatars";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { cn } from "@/lib/utils";
import { compressImage, getProfile, type Profile } from "@/lib/identity";

export function useProfileDraft() {
  const [p, setP] = useState<Profile>({ name: "", avatar: PRESETS[0]?.id ?? null });
  useEffect(() => { const s = getProfile(); if (s) setP(s); }, []);
  return [p, setP] as const;
}

export function ProfileForm({ value, onChange }: { value: Profile; onChange: (p: Profile) => void }) {
  const file = useRef<HTMLInputElement>(null);
  const photo = value.avatar?.startsWith("data:") ? value.avatar : null;
  return (
    <div className="grid gap-5">
      <div className="grid gap-1.5">
        <Label htmlFor="nick">Seu apelido</Label>
        <Input id="nick" maxLength={24} value={value.name} placeholder="Ex.: Zé do Caos" onChange={(e) => onChange({ ...value, name: e.target.value })} className="bg-card border-2 h-12 text-lg" />
      </div>
      <div>
        <span className="text-sm font-medium">Escolha seu avatar</span>
        <div className="mt-2 grid grid-cols-4 sm:grid-cols-7 gap-3">
          {PRESETS.map((a) => (
            <button key={a.id} type="button" onClick={() => onChange({ ...value, avatar: a.id })} aria-pressed={value.avatar === a.id} className={cn("flex flex-col items-center gap-1 rounded-xl p-1.5 transition", value.avatar === a.id && "bg-primary ink-box")}>
              <Avatar avatar={a.id} name={a.label} size={52} />
              <span className="text-xs font-semibold">{a.label}</span>
            </button>
          ))}
          <button type="button" onClick={() => file.current?.click()} aria-pressed={!!photo} className={cn("flex flex-col items-center gap-1 rounded-xl p-1.5", photo && "bg-primary ink-box")}>
            {photo ? <Avatar avatar={photo} name="Foto" size={52} /> : <span className="size-[52px] rounded-full border-[2.5px] border-dashed border-foreground grid place-items-center"><ImagePlus className="size-6" /></span>}
            <span className="text-xs font-semibold">Sua foto</span>
          </button>
        </div>
        <input ref={file} type="file" accept="image/*" className="hidden" onChange={async (e) => {
          const f = e.target.files?.[0];
          if (!f) return;
          try { onChange({ ...value, avatar: await compressImage(f) }); }
          catch { toast.error("Não consegui ler essa imagem."); }
        }} />
      </div>
    </div>
  );
}
