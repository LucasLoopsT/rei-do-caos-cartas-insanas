import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import type { DeckInfo, Settings } from "@/lib/game/types";
import { MAX_PLAYERS, MIN_PLAYERS } from "@/lib/game/types";

export function SettingsForm({ value, onChange, decks, disabled }: { value: Settings; onChange: (s: Settings) => void; decks: DeckInfo[]; disabled?: boolean }) {
  const set = (p: Partial<Settings>) => onChange({ ...value, ...p });
  const num = (v: string, d: number) => (v === "" ? d : Number(v));
  return (
    <fieldset disabled={disabled} className="grid gap-5 disabled:opacity-80">
      <div className="grid gap-1.5">
        <Label htmlFor="target">Pontos para vencer</Label>
        <Input id="target" type="number" min={1} max={50} value={value.targetScore} onChange={(e) => set({ targetScore: num(e.target.value, 1) })} className="bg-card border-2 w-28" />
      </div>
      <div className="grid grid-cols-2 gap-3 max-w-xs">
        <div className="grid gap-1.5">
          <Label htmlFor="minp">Mín. jogadores</Label>
          <Input id="minp" type="number" min={MIN_PLAYERS} max={MAX_PLAYERS} value={value.minPlayers} onChange={(e) => set({ minPlayers: num(e.target.value, MIN_PLAYERS) })} className="bg-card border-2" />
        </div>
        <div className="grid gap-1.5">
          <Label htmlFor="maxp">Máx. jogadores</Label>
          <Input id="maxp" type="number" min={MIN_PLAYERS} max={MAX_PLAYERS} value={value.maxPlayers} onChange={(e) => set({ maxPlayers: num(e.target.value, MAX_PLAYERS) })} className="bg-card border-2" />
        </div>
      </div>
      <div className="grid gap-2">
        <div className="flex items-center gap-3">
          <Switch id="timer" checked={value.answerSeconds > 0} onCheckedChange={(c) => set({ answerSeconds: c ? 90 : 0 })} />
          <Label htmlFor="timer">Tempo para responder</Label>
        </div>
        {value.answerSeconds > 0 && (
          <div className="flex items-center gap-2">
            <Input aria-label="Segundos para responder" type="number" min={15} max={600} value={value.answerSeconds} onChange={(e) => set({ answerSeconds: num(e.target.value, 90) })} className="bg-card border-2 w-24" />
            <span className="text-sm">segundos</span>
          </div>
        )}
      </div>
      <div className="flex items-start gap-3">
        <Checkbox id="reveal" checked={value.revealOneByOne} onCheckedChange={(c) => set({ revealOneByOne: c === true })} className="mt-0.5 border-2 size-5" />
        <Label htmlFor="reveal" className="leading-snug">
          Revelar respostas uma por vez
          <span className="block text-xs font-normal text-muted-foreground">Todos assistem ao vivo o juiz abrindo cada carta. Desmarcado, todas aparecem juntas.</span>
        </Label>
      </div>
      <div className="grid gap-2">
        <span className="text-sm font-medium">Baralhos</span>
        {decks.map((d) => (
          <label key={d.id} className="flex items-start gap-3 rounded-xl border-2 border-foreground bg-card p-3 cursor-pointer">
            <Checkbox
              checked={value.deckIds.includes(d.id)}
              onCheckedChange={(c) => set({ deckIds: c === true ? [...value.deckIds, d.id] : value.deckIds.filter((x) => x !== d.id) })}
              className="mt-0.5 border-2 size-5"
            />
            <span className="text-sm"><b>{d.name}</b><span className="block text-xs text-muted-foreground">{d.black} pretas • {d.white} brancas</span></span>
          </label>
        ))}
      </div>
    </fieldset>
  );
}
