import { Link } from "@tanstack/react-router";
import { Copy, Crown, Gavel, Share2, Users, Check, Settings2, WifiOff, LogOut } from "lucide-react";
import { toast } from "sonner";
import { Avatar } from "./avatars";
import { Logo } from "./Logo";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { cn } from "@/lib/utils";
import type { GameView, PublicPlayer } from "@/lib/game/types";
import { roomShareUrl } from "@/lib/game-api";

export function leaderId(v: GameView): string | null {
  const top = Math.max(0, ...v.players.map((p) => p.score));
  if (top === 0) return null;
  const leaders = v.players.filter((p) => p.score === top);
  return leaders.length === 1 ? (leaders[0]?.id ?? null) : null;
}

function share(code: string) {
  const url = roomShareUrl(window.location.origin, code);
  if (navigator.share) navigator.share({ title: "Rei do Caos", text: `Bora jogar Rei do Caos! Código: ${code}`, url }).catch(() => {});
  else { navigator.clipboard.writeText(url); toast.success("Link copiado!"); }
}

export function RoomHeader({ v, onLeave }: { v: GameView; onLeave: () => void }) {
  return (
    <header className="flex items-center gap-3 px-3 sm:px-6 py-3 border-b-[2.5px] border-foreground/80">
      <Link to="/" className="shrink-0" aria-label="Início"><Logo size="sm" className="sm:hidden" /><Logo size="md" className="hidden sm:inline-flex" /></Link>
      <div className="flex min-w-0 items-stretch rounded-xl border-[2.5px] border-foreground bg-card text-sm">
        <span className="hidden md:flex items-center px-3 min-w-0"><b className="mr-1">Sala:</b><span className="truncate">{v.name}</span></span>
        <button
          className="flex items-center gap-1.5 px-3 py-1.5 md:border-l-[2.5px] border-foreground hover:bg-muted"
          onClick={() => { navigator.clipboard.writeText(v.code); toast.success("Código copiado!"); }}
          aria-label="Copiar código"
        >
          <Copy className="size-4" /><b className="font-display tracking-widest">{v.code}</b>
        </button>
        <button className="px-2.5 border-l-[2.5px] border-foreground hover:bg-muted" onClick={() => share(v.code)} aria-label="Compartilhar">
          <Share2 className="size-4" />
        </button>
      </div>
      <div className="ml-auto flex items-center gap-3 text-sm font-semibold">
        <span className="hidden sm:flex items-center gap-1.5"><Users className="size-5" />{v.connectedCount} jogadores</span>
        <span className="flex items-center gap-1.5"><span className="size-2.5 rounded-full bg-success animate-pulse" /><span className="hidden sm:inline">Ao vivo</span></span>
        <SettingsDialog v={v} onLeave={onLeave} />
      </div>
    </header>
  );
}

function SettingsDialog({ v, onLeave }: { v: GameView; onLeave: () => void }) {
  const s = v.settings;
  return (
    <Dialog>
      <DialogTrigger asChild>
        <Button variant="outline" size="icon" aria-label="Configurações da partida"><Settings2 /></Button>
      </DialogTrigger>
      <DialogContent className="ink-box-lg bg-background">
        <DialogHeader><DialogTitle className="font-display uppercase text-2xl">Configurações</DialogTitle></DialogHeader>
        <dl className="grid grid-cols-[1fr_auto] gap-y-2 text-sm">
          <dt>Pontos para vencer</dt><dd className="font-bold">{s.targetScore}</dd>
          <dt>Jogadores</dt><dd className="font-bold">{s.minPlayers}–{s.maxPlayers}</dd>
          <dt>Tempo para responder</dt><dd className="font-bold">{s.answerSeconds ? `${s.answerSeconds}s` : "Sem limite"}</dd>
          <dt>Revelação</dt><dd className="font-bold">{s.revealOneByOne ? "Uma por vez" : "Todas de uma vez"}</dd>
          <dt>Baralhos</dt><dd className="font-bold text-right">{v.decks.filter((d) => s.deckIds.includes(d.id)).map((d) => d.name).join(", ")}</dd>
        </dl>
        <p className="text-xs text-muted-foreground">Regras só podem ser alteradas pelo anfitrião no lobby.</p>
        <Button variant="destructive" onClick={onLeave}><LogOut />Sair da sala</Button>
      </DialogContent>
    </Dialog>
  );
}

function Status({ p, phase }: { p: PublicPlayer; phase: GameView["phase"] }) {
  if (!p.connected) return <span className="flex items-center gap-1 text-destructive"><WifiOff className="size-3.5" />reconectando…</span>;
  if (p.isJudge && (phase === "answering" || phase === "judging")) return <span>julgando</span>;
  if (phase === "answering") return p.submitted ? <span className="flex items-center gap-1"><Check className="size-3.5" />respondeu</span> : <span className="text-muted-foreground">pensando…</span>;
  if (phase === "result") return p.continued ? <span>pronto</span> : null;
  return null;
}

export function PlayersPanel({ v }: { v: GameView }) {
  const lead = leaderId(v);
  return (
    <aside className="hidden lg:flex flex-col gap-2 w-72 shrink-0 border-r-[2.5px] border-foreground/80 p-4 overflow-y-auto">
      <h2 className="font-display uppercase text-sm mb-1">Jogadores</h2>
      {v.players.map((p) => (
        <div key={p.id} className={cn("flex items-center gap-3 rounded-2xl p-2.5 transition-colors", p.isJudge && v.phase !== "finished" ? "bg-primary ink-box" : "", !p.connected && "opacity-55")}>
          <div className="relative">
            <Avatar avatar={p.avatar} name={p.name} size={52} />
            {p.isJudge && v.phase !== "finished" && <Gavel className="absolute -bottom-1 -right-1 size-6 p-1 rounded-full bg-secondary text-secondary-foreground" aria-label="Juiz" />}
          </div>
          <div className="min-w-0 flex-1">
            <p className="font-bold flex items-center gap-1 truncate">
              {p.name}{p.id === v.me.id && <span className="text-xs font-normal">(você)</span>}
              {lead === p.id && <Crown className="size-4 fill-primary shrink-0" aria-label="Líder" />}
            </p>
            <p className="text-sm">{p.score} ponto{p.score === 1 ? "" : "s"}</p>
            <div className="text-xs"><Status p={p} phase={v.phase} /></div>
          </div>
        </div>
      ))}
    </aside>
  );
}

export function PlayersStrip({ v }: { v: GameView }) {
  const lead = leaderId(v);
  return (
    <div className="lg:hidden flex gap-3 overflow-x-auto no-scrollbar px-3 py-2 border-b-2 border-foreground/30">
      {v.players.map((p) => (
        <div key={p.id} className={cn("flex flex-col items-center w-14 shrink-0", !p.connected && "opacity-50")}>
          <div className="relative">
            <Avatar avatar={p.avatar} name={p.name} size={44} className={cn(p.isJudge && "ring-3 ring-primary")} />
            {p.isJudge && <Gavel className="absolute -bottom-1 -right-1 size-5 p-0.5 rounded-full bg-secondary text-secondary-foreground" />}
            {lead === p.id && <Crown className="absolute -top-2 -left-1 size-4 fill-primary -rotate-12" />}
            {v.phase === "answering" && p.submitted && <Check className="absolute -top-1 -right-1 size-4 p-0.5 rounded-full bg-success text-card" />}
          </div>
          <span className="text-[11px] font-semibold truncate w-full text-center">{p.name}</span>
          <span className="text-[11px] font-display">{p.score}</span>
        </div>
      ))}
    </div>
  );
}
