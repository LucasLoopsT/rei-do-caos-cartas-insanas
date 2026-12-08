import { useEffect, useRef, useState } from "react";
import { Crown, Play, X, Home } from "lucide-react";
import { Avatar } from "./avatars";
import { SettingsForm } from "./SettingsForm";
import { Button } from "@/components/ui/button";
import type { Action, GameView, Settings } from "@/lib/game/types";

export function Lobby({ v, act, acting }: { v: GameView; act: (a: Action) => void; acting: boolean }) {
  const [draft, setDraft] = useState<Settings>(v.settings);
  const t = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => { if (!v.me.isHost) setDraft(v.settings); }, [v.settings, v.me.isHost]);
  const change = (s: Settings) => {
    setDraft(s);
    clearTimeout(t.current);
    t.current = setTimeout(() => act({ type: "settings", settings: s }), 500);
  };
  const enough = v.connectedCount >= v.settings.minPlayers;
  return (
    <div className="mx-auto w-full max-w-5xl px-4 py-6 sm:py-10 grid gap-8 lg:grid-cols-[1.2fr_1fr]">
      <section>
        <p className="font-hand text-xl -rotate-2">o caos vai começar em…</p>
        <h1 className="font-display uppercase text-4xl sm:text-5xl leading-none mt-1 break-words">{v.name}</h1>
        <div className="mt-5 inline-flex flex-col rounded-2xl bg-primary ink-box-lg px-5 py-3 -rotate-1">
          <span className="text-xs font-bold uppercase">Código de convite</span>
          <span className="font-display text-4xl tracking-[0.2em]">{v.code}</span>
        </div>
        <h2 className="mt-8 font-display uppercase text-lg">Jogadores <span className="text-muted-foreground">({v.players.length}/{v.settings.maxPlayers})</span></h2>
        <ul className="mt-3 grid sm:grid-cols-2 gap-2.5">
          {v.players.map((p) => (
            <li key={p.id} className="flex items-center gap-3 rounded-2xl bg-card ink-box p-2.5 animate-card-in">
              <Avatar avatar={p.avatar} name={p.name} size={44} />
              <div className="min-w-0 flex-1">
                <p className="font-bold truncate">{p.name}{p.id === v.me.id && <span className="text-xs font-normal"> (você)</span>}</p>
                <p className="text-xs flex items-center gap-1">
                  {p.isHost ? <><Home className="size-3.5" />Anfitrião</> : p.connected ? "Pronto" : "Reconectando…"}
                </p>
              </div>
              {v.me.isHost && p.id !== v.me.id && (
                <Button variant="ghost" size="icon" aria-label={`Remover ${p.name}`} onClick={() => act({ type: "kick", playerId: p.id })}><X /></Button>
              )}
            </li>
          ))}
        </ul>
        <div className="mt-8">
          {v.me.isHost ? (
            <>
              <Button size="xl" disabled={!enough || acting} onClick={() => act({ type: "start" })}><Play className="fill-current" />Iniciar partida</Button>
              {!enough && <p className="mt-2 text-sm">Precisa de pelo menos {v.settings.minPlayers} jogadores conectados. Mande o código pra galera!</p>}
            </>
          ) : (
            <p className="font-hand text-2xl flex items-center gap-2"><Crown className="size-6 animate-wiggle" />Esperando o anfitrião iniciar…</p>
          )}
        </div>
      </section>
      <section className="rounded-2xl bg-muted/60 border-2 border-foreground p-5 h-fit">
        <h2 className="font-display uppercase text-lg mb-4">Regras da sala</h2>
        <SettingsForm value={v.me.isHost ? draft : v.settings} onChange={change} decks={v.decks} disabled={!v.me.isHost} />
      </section>
    </div>
  );
}
