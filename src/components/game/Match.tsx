import { useEffect, useState } from "react";
import { ArrowRight, Eye, Gavel, Hourglass, RefreshCw, Send, Trophy, PauseCircle } from "lucide-react";
import { BlackCard, WhiteCard } from "./Cards";
import { Avatar } from "./avatars";
import { useCountdown } from "./useRoom";
import { Button } from "@/components/ui/button";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from "@/components/ui/alert-dialog";
import { cn } from "@/lib/utils";
import { fillBlack, type Action, type GameView } from "@/lib/game/types";

type P = { v: GameView; act: (a: Action) => void; acting: boolean; offset: number };

function Timer({ deadline, offset, label }: { deadline: number | null; offset: number; label: string }) {
  const s = useCountdown(deadline, offset);
  if (s === null) return null;
  return (
    <span className={cn("inline-flex items-center gap-1.5 rounded-full border-2 border-foreground px-3 py-1 text-sm font-bold bg-card", s <= 10 && "bg-destructive text-destructive-foreground")}>
      <Hourglass className="size-4" />{label} {s}s
    </span>
  );
}

export function Match(props: P) {
  const { v } = props;
  const r = v.round;
  if (v.phase === "paused" || !r) {
    return (
      <div className="flex-1 grid place-items-center p-6 text-center">
        <div>
          <PauseCircle className="size-16 mx-auto" />
          <h2 className="font-display uppercase text-3xl mt-3">Partida pausada</h2>
          <p className="mt-2">Precisamos de pelo menos 3 jogadores conectados. Assim que alguém voltar, a próxima rodada começa sozinha.</p>
          <p className="font-hand text-xl mt-4">cadê a galera?</p>
        </div>
      </div>
    );
  }
  const judge = v.players.find((p) => p.id === r.judgeId);
  const stateLabel = r.voided ? "Rodada anulada" : v.phase === "answering" ? "Respondendo" : v.phase === "judging" ? "Juiz escolhendo" : "Resultado";
  const winnerEntry = r.winnerIndex !== null ? r.entries[r.winnerIndex] : undefined;
  const filled = v.phase === "result" ? winnerEntry?.cards : v.me.submitted ?? undefined;

  return (
    <div className="flex-1 flex flex-col min-h-0">
      <div className="flex-1 grid gap-6 p-4 sm:p-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] items-start">
        <section className="w-full max-w-lg mx-auto lg:mx-0 lg:justify-self-end">
          <div className="flex flex-wrap items-center gap-2 mb-3">
            <span className="rounded-lg bg-primary ink-box px-3 py-1 font-display uppercase">Rodada {r.n}</span>
            <span className="inline-flex items-center gap-1.5 text-sm font-bold rounded-lg bg-card border-2 border-foreground px-2.5 py-1">
              <Gavel className="size-4" />{v.me.isJudge ? "Você é o juiz!" : `Juiz: ${judge?.name ?? "?"}`}
            </span>
            <span className="text-sm font-semibold">{stateLabel}</span>
          </div>
          <BlackCard text={r.black.text} pick={r.black.pick} filled={filled} className="min-h-64 sm:min-h-80" />
          <div className="mt-3 flex flex-wrap gap-2 items-center">
            {v.phase === "answering" && <Timer deadline={r.answerDeadline} offset={props.offset} label="Tempo:" />}
            {v.phase === "answering" && <span className="text-sm font-semibold">{r.submittedCount}/{r.expectedCount} responderam</span>}
          </div>
        </section>
        <section className="w-full max-w-xl mx-auto lg:mx-0">
          {v.phase === "answering" && <AnsweringSide {...props} />}
          {v.phase === "judging" && <JudgingSide {...props} />}
          {v.phase === "result" && <ResultSide {...props} />}
        </section>
      </div>
      {v.phase === "answering" && !v.me.isJudge && !v.me.submitted && <Hand {...props} />}
    </div>
  );
}

function AnsweringSide({ v }: P) {
  if (v.me.isJudge) {
    return (
      <div className="text-center lg:text-left py-4">
        <p className="font-hand text-2xl sm:text-3xl -rotate-2">Os outros estão quebrando a cabeça…</p>
        <p className="mt-2">Você é o juiz desta rodada: relaxa e espera as respostas chegarem. Elas chegam anônimas.</p>
        <div className="mt-5 flex flex-wrap gap-2 justify-center lg:justify-start">
          {v.players.filter((p) => !p.isJudge).map((p) => (
            <span key={p.id} className={cn("h-24 w-16 rounded-lg border-[2.5px] border-foreground transition-all", p.submitted ? "bg-card shadow-ink -rotate-3" : "border-dashed opacity-40")} aria-label={p.submitted ? "Resposta recebida" : "Aguardando"} />
          ))}
        </div>
      </div>
    );
  }
  if (v.me.submitted) {
    return (
      <div className="py-4 text-center lg:text-left">
        <p className="font-hand text-2xl -rotate-1">Resposta enviada!</p>
        <div className="mt-3 grid gap-2 max-w-xs mx-auto lg:mx-0">
          {v.me.submitted.map((t, i) => <div key={i} className="bg-card rounded-xl ink-box p-4 font-bold">{t}</div>)}
        </div>
        <p className="mt-3 text-sm">Esperando o resto da galera…</p>
      </div>
    );
  }
  return (
    <div className="hidden lg:block py-4">
      <p className="font-hand text-3xl -rotate-2">Escolha {v.round?.black.pick === 1 ? "a carta mais sem noção" : `${v.round?.black.pick} cartas, na ordem`}</p>
      <p className="mt-1">Toque nas cartas da sua mão aqui embaixo e confirme o envio.</p>
    </div>
  );
}

function Hand({ v, act, acting }: P) {
  const pick = v.round?.black.pick ?? 1;
  const [sel, setSel] = useState<string[]>([]);
  useEffect(() => setSel([]), [v.round?.n]);
  const toggle = (id: string) =>
    setSel((s) => (s.includes(id) ? s.filter((x) => x !== id) : s.length >= pick ? (pick === 1 ? [id] : s) : [...s, id]));
  const ok = sel.length === pick;
  const canSwap = !v.me.swapUsed && v.me.score >= 1;
  return (
    <section className="sticky bottom-0 z-10 bg-background/95 border-t-[2.5px] border-foreground pt-6 pb-3">
      <div className="flex gap-3 overflow-x-auto snap-x snap-mandatory no-scrollbar px-4 sm:px-6 pb-2 pt-4">
        {v.me.hand.map((c, i) => (
          <WhiteCard
            key={c.id}
            text={c.text}
            selected={sel.includes(c.id)}
            order={pick > 1 && sel.includes(c.id) ? sel.indexOf(c.id) + 1 : undefined}
            onClick={() => toggle(c.id)}
            className="snap-center shrink-0 w-40 h-48 sm:w-44 sm:h-56 animate-card-in"
            style={{ animationDelay: `${i * 30}ms` }}
          />
        ))}
      </div>
      <div className="px-4 sm:px-6 mt-2 flex flex-wrap items-center gap-3">
        <span className="font-bold text-sm">{sel.length}/{pick} selecionada{pick > 1 ? "s" : ""}</span>
        <AlertDialog>
          <AlertDialogTrigger asChild>
            <Button variant="outline" size="sm" disabled={!canSwap || acting} title={v.me.swapUsed ? "Você já trocou a mão" : "Custa 1 ponto"}>
              <RefreshCw />Trocar mão (−1 pt)
            </Button>
          </AlertDialogTrigger>
          <AlertDialogContent className="ink-box-lg">
            <AlertDialogHeader>
              <AlertDialogTitle>Trocar todas as cartas?</AlertDialogTitle>
              <AlertDialogDescription>Custa 1 ponto e só pode ser feito uma vez por partida.</AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel>Cancelar</AlertDialogCancel>
              <AlertDialogAction onClick={() => act({ type: "swap" })}>Trocar</AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
        <Button size="lg" className="ml-auto" disabled={!ok || acting} onClick={() => act({ type: "submit", cards: sel })}>
          <Send />Enviar resposta
        </Button>
      </div>
    </section>
  );
}

function JudgingSide({ v, act, acting }: P) {
  const [chosen, setChosen] = useState<number | null>(null);
  const r = v.round;
  if (!r) return null;
  const allOpen = r.revealed >= r.total;
  return (
    <div>
      <p className="font-hand text-2xl -rotate-1 mb-3">
        {v.me.isJudge ? (allOpen ? "Escolha a melhor resposta!" : "Revele as respostas") : `O juiz está ${allOpen ? "escolhendo…" : "revelando as respostas…"}`}
      </p>
      <div className="grid gap-3 sm:grid-cols-2">
        {r.entries.map((e) => (
          <button
            key={e.index}
            disabled={!v.me.isJudge || !allOpen}
            onClick={() => setChosen(e.index)}
            className={cn("text-left rounded-xl bg-card ink-box p-4 font-bold animate-card-in transition-all disabled:cursor-default", v.me.isJudge && allOpen && "hover:-translate-y-1", chosen === e.index && "bg-primary shadow-ink-lg -translate-y-1")}
          >
            {e.cards.map((c, i) => <p key={i} className={cn(i > 0 && "mt-2 pt-2 border-t-2 border-dashed border-foreground/40")}>{c}</p>)}
          </button>
        ))}
        {Array.from({ length: r.total - r.revealed }).map((_, i) => (
          <div key={`h${i}`} className="rounded-xl bg-secondary ink-box h-24 grid place-items-center text-secondary-foreground font-display">?</div>
        ))}
      </div>
      {v.me.isJudge && (
        <div className="mt-4 flex gap-3">
          {!allOpen ? (
            <Button size="lg" disabled={acting} onClick={() => act({ type: "reveal" })}><Eye />Revelar próxima ({r.revealed}/{r.total})</Button>
          ) : (
            <Button size="lg" disabled={chosen === null || acting} onClick={() => chosen !== null && act({ type: "pick", index: chosen })}>
              Escolher a melhor resposta<ArrowRight />
            </Button>
          )}
        </div>
      )}
    </div>
  );
}

function ResultSide({ v, act, offset }: P) {
  const r = v.round;
  if (!r) return null;
  const winner = v.players.find((p) => p.id === r.winnerId);
  return (
    <div className="animate-pop">
      {r.voided ? (
        <div className="rounded-2xl bg-card ink-box-lg p-5">
          <h2 className="font-display uppercase text-2xl">Rodada anulada</h2>
          <p className="mt-1">O juiz sumiu ou ninguém respondeu a tempo. As cartas voltaram para as mãos.</p>
        </div>
      ) : (
        <div className="rounded-2xl bg-primary ink-box-lg p-5">
          <div className="flex items-center gap-3">
            {winner && <Avatar avatar={winner.avatar} name={winner.name} size={56} />}
            <div>
              <p className="text-sm font-bold uppercase flex items-center gap-1"><Trophy className="size-4" />Venceu a rodada</p>
              <p className="font-display text-2xl uppercase">{winner?.name ?? "Alguém que saiu"}</p>
            </div>
          </div>
          <p className="font-hand text-lg mt-2">+1 ponto pro caos</p>
        </div>
      )}
      {!r.voided && (
        <ul className="mt-4 grid gap-2">
          {r.entries.map((e) => {
            const p = v.players.find((x) => x.id === e.playerId);
            return (
              <li key={e.index} className={cn("rounded-xl border-2 border-foreground bg-card p-3 text-sm", e.index === r.winnerIndex && "ink-box")}>
                <span className="font-bold">{p?.name ?? "?"}:</span> {fillBlack(r.black.text, e.cards)}
              </li>
            );
          })}
        </ul>
      )}
      <div className="mt-4 flex flex-wrap items-center gap-3">
        <Button size="lg" disabled={v.me.continued} onClick={() => act({ type: "continue" })}>
          {v.me.continued ? "Esperando os outros…" : <>Próxima rodada<ArrowRight /></>}
        </Button>
        <Timer deadline={r.resultDeadline} offset={offset} label="Segue em" />
      </div>
    </div>
  );
}
