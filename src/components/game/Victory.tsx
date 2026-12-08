import { Link } from "@tanstack/react-router";
import { Crown, RotateCcw } from "lucide-react";
import { Avatar } from "./avatars";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import type { Action, GameView } from "@/lib/game/types";

export function Victory({ v, act }: { v: GameView; act: (a: Action) => void }) {
  const ranking = [...v.players].sort((a, b) => b.score - a.score);
  const champ = v.players.find((p) => p.id === v.championId);
  return (
    <div className="mx-auto max-w-2xl w-full px-4 py-10 text-center">
      <p className="font-hand text-2xl -rotate-2">e o novo</p>
      <h1 className="font-display uppercase text-5xl sm:text-7xl leading-none">Rei do Caos</h1>
      {champ && (
        <div className="mt-6 inline-flex flex-col items-center animate-pop">
          <Crown className="size-16 fill-primary -mb-3 animate-wiggle" strokeWidth={2.5} />
          <Avatar avatar={champ.avatar} name={champ.name} size={120} className="shadow-ink-lg" />
          <p className="mt-3 font-display text-3xl uppercase">{champ.name}</p>
          <p className="font-bold">{champ.score} pontos</p>
        </div>
      )}
      <ol className="mt-8 grid gap-2 text-left">
        {ranking.map((p, i) => (
          <li key={p.id} className={cn("flex items-center gap-3 rounded-2xl bg-card border-2 border-foreground p-3", i === 0 && "bg-primary ink-box")}>
            <span className="font-display text-xl w-8 text-center">{i + 1}º</span>
            <Avatar avatar={p.avatar} name={p.name} size={40} />
            <span className="font-bold flex-1 truncate">{p.name}</span>
            <span className="font-display">{p.score}</span>
          </li>
        ))}
      </ol>
      <div className="mt-8 flex flex-wrap justify-center gap-3">
        {v.me.isHost ? (
          <Button size="xl" onClick={() => act({ type: "restart" })}><RotateCcw />Jogar de novo</Button>
        ) : (
          <p className="font-hand text-xl">O anfitrião pode começar outra partida.</p>
        )}
        <Button variant="outline" size="lg" asChild><Link to="/">Sair</Link></Button>
      </div>
    </div>
  );
}
