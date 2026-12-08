// Pure, server-authoritative game rules. No I/O; `now` is passed in.
import { blackCard, cardIds, listDecks, whiteText } from "./decks";
import {
  DISCONNECT_MS, HAND_SIZE, JUDGE_WAIT_MS, MAX_PLAYERS, MIN_PLAYERS, RESULT_MS, SEAT_HOLD_MS,
  type Action, type GameState, type GameView, type PlayerState, type Settings,
} from "./types";

export class GameError extends Error {}

export function shuffle<T>(arr: T[]): T[] {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    const t = a[i] as T;
    a[i] = a[j] as T;
    a[j] = t;
  }
  return a;
}

export function clampSettings(s: { [K in keyof Settings]?: Settings[K] | undefined }, base: Settings): Settings {
  const n = (v: unknown, d: number) => (typeof v === "number" && Number.isFinite(v) ? Math.round(v) : d);
  const valid = new Set(listDecks().map((d) => d.id));
  const decks = (s.deckIds ?? base.deckIds).filter((d) => valid.has(d));
  const minPlayers = Math.min(MAX_PLAYERS, Math.max(MIN_PLAYERS, n(s.minPlayers, base.minPlayers)));
  const maxPlayers = Math.min(MAX_PLAYERS, Math.max(minPlayers, n(s.maxPlayers, base.maxPlayers)));
  return {
    targetScore: Math.min(50, Math.max(1, n(s.targetScore, base.targetScore))),
    minPlayers,
    maxPlayers,
    deckIds: decks.length ? decks : base.deckIds,
    answerSeconds: Math.min(600, Math.max(0, n(s.answerSeconds, base.answerSeconds))),
    revealOneByOne: typeof s.revealOneByOne === "boolean" ? s.revealOneByOne : base.revealOneByOne,
  };
}

export function defaultSettings(): Settings {
  return {
    targetScore: 7,
    minPlayers: MIN_PLAYERS,
    maxPlayers: MAX_PLAYERS,
    deckIds: listDecks().map((d) => d.id),
    answerSeconds: 90,
    revealOneByOne: true,
  };
}

export function newGame(code: string, name: string, host: PlayerState, settings: Settings): GameState {
  return {
    code, name, hostId: host.id, settings, phase: "lobby", players: [host],
    whitePile: [], whiteDiscard: [], blackPile: [], round: null, roundCount: 0,
    lastJudgeId: null, championId: null,
  };
}

const isConnected = (p: PlayerState, now: number) => now - p.lastSeen < DISCONNECT_MS;
const connected = (s: GameState, now: number) => s.players.filter((p) => isConnected(p, now));
const byJoin = (s: GameState) => [...s.players].sort((a, b) => a.joinedAt - b.joinedAt);

function draw(s: GameState, count: number): string[] {
  const out: string[] = [];
  for (let i = 0; i < count; i++) {
    if (!s.whitePile.length) {
      s.whitePile = shuffle(s.whiteDiscard);
      s.whiteDiscard = [];
      if (!s.whitePile.length) break;
    }
    out.push(s.whitePile.pop() as string);
  }
  return out;
}

function refill(s: GameState) {
  for (const p of s.players) if (p.hand.length < HAND_SIZE) p.hand.push(...draw(s, HAND_SIZE - p.hand.length));
}

function nextJudge(s: GameState, now: number): string | null {
  const order = byJoin(s);
  const pool = order.filter((p) => isConnected(p, now));
  if (!pool.length) return null;
  if (!s.lastJudgeId) return (pool[Math.floor(Math.random() * pool.length)] as PlayerState).id;
  const idx = order.findIndex((p) => p.id === s.lastJudgeId);
  for (let k = 1; k <= order.length; k++) {
    const cand = order[(Math.max(idx, -1) + k) % order.length] as PlayerState;
    if (isConnected(cand, now)) return cand.id;
  }
  return (pool[0] as PlayerState).id;
}

function startRound(s: GameState, now: number) {
  refill(s);
  const judgeId = nextJudge(s, now);
  if (!judgeId) return;
  if (!s.blackPile.length) s.blackPile = shuffle(cardIds(s.settings.deckIds, "b"));
  const black = s.blackPile.pop() as string;
  s.roundCount += 1;
  s.lastJudgeId = judgeId;
  s.round = {
    n: s.roundCount, judgeId, black, submissions: [], order: [], revealed: 0, winnerId: null,
    voided: false,
    answerDeadline: s.settings.answerSeconds > 0 ? now + s.settings.answerSeconds * 1000 : null,
    resultDeadline: null, judgeAwaySince: null, continued: [],
  };
  s.phase = "answering";
}

function toJudging(s: GameState, now: number) {
  const r = s.round;
  if (!r) return;
  if (!r.submissions.length) return voidRound(s, now);
  r.order = shuffle(r.submissions.map((x) => x.playerId));
  r.revealed = s.settings.revealOneByOne ? 0 : r.order.length;
  r.answerDeadline = null;
  s.phase = "judging";
}

function voidRound(s: GameState, now: number) {
  const r = s.round;
  if (!r) return;
  // Devolve as cartas enviadas para as mãos.
  for (const sub of r.submissions) {
    const p = s.players.find((x) => x.id === sub.playerId);
    if (p) p.hand.push(...sub.cards);
    else s.whiteDiscard.push(...sub.cards);
  }
  r.submissions = [];
  r.voided = true;
  r.answerDeadline = null;
  r.resultDeadline = now + RESULT_MS;
  s.phase = "result";
}

function finishResult(s: GameState, now: number) {
  const r = s.round;
  if (r) for (const sub of r.submissions) s.whiteDiscard.push(...sub.cards);
  const champ = s.players.find((p) => p.score >= s.settings.targetScore);
  if (champ) {
    s.phase = "finished";
    s.championId = champ.id;
    return;
  }
  if (connected(s, now).length < MIN_PLAYERS) {
    s.phase = "paused";
    s.round = null;
    return;
  }
  startRound(s, now);
}

function expectedSubmitters(s: GameState, now: number) {
  const r = s.round;
  return s.players.filter((p) => p.id !== r?.judgeId && isConnected(p, now));
}

function removePlayer(s: GameState, id: string, now: number) {
  const p = s.players.find((x) => x.id === id);
  if (!p) return;
  s.whiteDiscard.push(...p.hand);
  s.players = s.players.filter((x) => x.id !== id);
  const r = s.round;
  if (r) {
    const sub = r.submissions.find((x) => x.playerId === id);
    if (sub && s.phase === "answering") {
      s.whiteDiscard.push(...sub.cards);
      r.submissions = r.submissions.filter((x) => x.playerId !== id);
    }
    if (r.judgeId === id && (s.phase === "answering" || s.phase === "judging")) voidRound(s, now);
  }
  if (s.hostId === id) passHost(s, now);
}

function passHost(s: GameState, now: number) {
  const order = byJoin(s).filter((p) => p.id !== s.hostId);
  const next = order.find((p) => isConnected(p, now)) ?? order[0];
  if (next) s.hostId = next.id;
}

/** Time-based transitions. Returns true when something visible changed. */
export function tick(s: GameState, now: number): boolean {
  const before = JSON.stringify([s.phase, s.hostId, s.players.length, s.round?.n, s.round?.voided, s.round?.revealed, s.round?.submissions.length]);
  // Cadeiras abandonadas há mais de 3 min.
  for (const p of [...s.players]) if (now - p.lastSeen > SEAT_HOLD_MS) removePlayer(s, p.id, now);
  if (!s.players.length) return true;
  const host = s.players.find((p) => p.id === s.hostId);
  if (host && !isConnected(host, now) && connected(s, now).length) passHost(s, now);

  const live = connected(s, now).length;
  const r = s.round;
  if ((s.phase === "answering" || s.phase === "judging") && r) {
    if (live < MIN_PLAYERS) {
      voidRound(s, now);
      s.phase = "paused";
      s.round = null;
    } else {
      const judge = s.players.find((p) => p.id === r.judgeId);
      const judgeOk = judge && isConnected(judge, now);
      if (judgeOk) r.judgeAwaySince = null;
      else {
        r.judgeAwaySince ??= now;
        if (now - r.judgeAwaySince >= JUDGE_WAIT_MS) voidRound(s, now);
      }
      if (s.phase === "answering") {
        const exp = expectedSubmitters(s, now);
        const all = exp.length > 0 && exp.every((p) => r.submissions.some((x) => x.playerId === p.id));
        if (all || (r.answerDeadline !== null && now >= r.answerDeadline)) toJudging(s, now);
      }
    }
  } else if (s.phase === "result" && r) {
    const live2 = connected(s, now);
    const allContinued = live2.length > 0 && live2.every((p) => r.continued.includes(p.id));
    if (allContinued || (r.resultDeadline !== null && now >= r.resultDeadline)) finishResult(s, now);
  } else if (s.phase === "paused" && live >= MIN_PLAYERS) {
    startRound(s, now);
  }
  const after = JSON.stringify([s.phase, s.hostId, s.players.length, s.round?.n, s.round?.voided, s.round?.revealed, s.round?.submissions.length]);
  return before !== after;
}

export function join(s: GameState, p: Omit<PlayerState, "score" | "hand" | "swapUsed" | "joinedAt">, now: number): boolean {
  const existing = s.players.find((x) => x.id === p.id);
  if (existing) {
    if (existing.token !== p.token) throw new GameError("Essa cadeira pertence a outra pessoa.");
    existing.name = p.name;
    existing.avatar = p.avatar;
    existing.lastSeen = now;
    return true;
  }
  if (s.phase === "finished") throw new GameError("Essa partida já terminou.");
  if (s.players.length >= s.settings.maxPlayers) throw new GameError("A sala está cheia.");
  const player: PlayerState = { ...p, score: 0, hand: [], swapUsed: false, joinedAt: now, lastSeen: now };
  s.players.push(player);
  if (s.phase !== "lobby") player.hand = draw(s, HAND_SIZE);
  return true;
}

export function heartbeat(s: GameState, playerId: string, now: number): boolean {
  const p = s.players.find((x) => x.id === playerId);
  if (!p) return false;
  const wasOff = !isConnected(p, now);
  p.lastSeen = now;
  return wasOff;
}

export function act(s: GameState, playerId: string, a: Action, now: number) {
  const me = s.players.find((p) => p.id === playerId);
  if (!me) throw new GameError("Você não está nesta sala.");
  me.lastSeen = now;
  const r = s.round;
  const isHost = s.hostId === me.id;
  switch (a.type) {
    case "settings": {
      if (!isHost || s.phase !== "lobby") throw new GameError("Só o anfitrião muda as regras no lobby.");
      s.settings = clampSettings(a.settings, s.settings);
      return;
    }
    case "start": {
      if (!isHost) throw new GameError("Só o anfitrião pode iniciar.");
      if (s.phase !== "lobby") throw new GameError("A partida já começou.");
      if (connected(s, now).length < s.settings.minPlayers)
        throw new GameError(`Precisa de pelo menos ${s.settings.minPlayers} jogadores conectados.`);
      s.whitePile = shuffle(cardIds(s.settings.deckIds, "w"));
      s.blackPile = shuffle(cardIds(s.settings.deckIds, "b"));
      s.whiteDiscard = [];
      for (const p of s.players) { p.score = 0; p.hand = []; p.swapUsed = false; }
      startRound(s, now);
      return;
    }
    case "submit": {
      if (s.phase !== "answering" || !r) throw new GameError("Não é hora de enviar respostas.");
      if (r.judgeId === me.id) throw new GameError("O juiz não responde nesta rodada.");
      if (r.submissions.some((x) => x.playerId === me.id)) throw new GameError("Você já enviou sua resposta.");
      const pick = blackCard(r.black).pick;
      const cards = a.cards;
      if (cards.length !== pick || new Set(cards).size !== cards.length)
        throw new GameError(`Escolha exatamente ${pick} carta${pick > 1 ? "s" : ""}.`);
      if (!cards.every((c) => me.hand.includes(c))) throw new GameError("Essas cartas não estão na sua mão.");
      me.hand = me.hand.filter((c) => !cards.includes(c));
      r.submissions.push({ playerId: me.id, cards });
      return;
    }
    case "reveal": {
      if (s.phase !== "judging" || !r || r.judgeId !== me.id) throw new GameError("Só o juiz revela as respostas.");
      r.revealed = Math.min(r.order.length, r.revealed + 1);
      return;
    }
    case "pick": {
      if (s.phase !== "judging" || !r || r.judgeId !== me.id) throw new GameError("Só o juiz escolhe a vencedora.");
      if (r.revealed < r.order.length) throw new GameError("Revele todas as respostas antes de escolher.");
      const winnerId = r.order[a.index];
      if (!winnerId) throw new GameError("Resposta inválida.");
      r.winnerId = winnerId;
      const w = s.players.find((p) => p.id === winnerId);
      if (w) w.score += 1;
      r.resultDeadline = now + RESULT_MS;
      s.phase = "result";
      return;
    }
    case "continue": {
      if (s.phase !== "result" || !r) return;
      if (!r.continued.includes(me.id)) r.continued.push(me.id);
      return;
    }
    case "swap": {
      if (s.phase !== "answering" || !r) throw new GameError("Só dá para trocar a mão enquanto as respostas estão abertas.");
      if (r.judgeId === me.id) throw new GameError("O juiz não troca a mão na própria rodada.");
      if (r.submissions.some((x) => x.playerId === me.id)) throw new GameError("Você já enviou sua resposta.");
      if (me.swapUsed) throw new GameError("Você já trocou a mão nesta partida.");
      if (me.score < 1) throw new GameError("Trocar a mão custa 1 ponto, e você ainda não tem.");
      me.score -= 1;
      me.swapUsed = true;
      s.whiteDiscard.push(...me.hand);
      me.hand = draw(s, HAND_SIZE);
      return;
    }
    case "kick": {
      if (!isHost || a.playerId === me.id) throw new GameError("Ação não permitida.");
      removePlayer(s, a.playerId, now);
      return;
    }
    case "leave": {
      removePlayer(s, me.id, now);
      return;
    }
    case "restart": {
      if (!isHost || s.phase !== "finished") throw new GameError("Só o anfitrião reinicia ao final.");
      s.phase = "lobby";
      s.round = null;
      s.championId = null;
      s.roundCount = 0;
      s.lastJudgeId = null;
      for (const p of s.players) { p.score = 0; p.hand = []; p.swapUsed = false; }
      return;
    }
  }
}

export function viewFor(s: GameState, playerId: string, now: number): GameView {
  const me = s.players.find((p) => p.id === playerId);
  if (!me) throw new GameError("Você não está nesta sala.");
  const r = s.round;
  const showOwners = s.phase === "result" || s.phase === "finished";
  const mySub = r?.submissions.find((x) => x.playerId === me.id);
  const entries = r && (s.phase === "judging" || showOwners)
    ? r.order.slice(0, showOwners ? r.order.length : r.revealed).map((pid, index) => ({
        index,
        cards: (r.submissions.find((x) => x.playerId === pid)?.cards ?? []).map(whiteText),
        playerId: showOwners ? pid : null,
      }))
    : [];
  return {
    code: s.code,
    name: s.name,
    phase: s.phase,
    serverNow: now,
    settings: s.settings,
    decks: listDecks(),
    me: {
      id: me.id,
      isHost: s.hostId === me.id,
      isJudge: !!r && r.judgeId === me.id && s.phase !== "finished",
      score: me.score,
      hand: me.hand.map((id) => ({ id, text: whiteText(id) })),
      submitted: mySub ? mySub.cards.map(whiteText) : null,
      swapUsed: me.swapUsed,
      continued: !!r?.continued.includes(me.id),
    },
    players: byJoin(s).map((p) => ({
      id: p.id, name: p.name, avatar: p.avatar, score: p.score,
      connected: isConnected(p, now),
      isHost: s.hostId === p.id,
      isJudge: !!r && r.judgeId === p.id,
      submitted: !!r?.submissions.some((x) => x.playerId === p.id),
      continued: !!r?.continued.includes(p.id),
      swapUsed: p.swapUsed,
    })),
    round: r ? {
      n: r.n, judgeId: r.judgeId, black: blackCard(r.black),
      submittedCount: r.submissions.length,
      expectedCount: s.phase === "answering" ? expectedSubmitters(s, now).length : r.submissions.length,
      total: r.order.length, revealed: r.revealed, entries,
      winnerId: showOwners ? r.winnerId : null,
      winnerIndex: showOwners && r.winnerId ? r.order.indexOf(r.winnerId) : null,
      voided: r.voided, answerDeadline: r.answerDeadline, resultDeadline: r.resultDeadline,
    } : null,
    championId: s.championId,
    connectedCount: connected(s, now).length,
  };
}
