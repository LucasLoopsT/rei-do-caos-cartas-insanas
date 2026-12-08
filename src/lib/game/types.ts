// Shared, client-safe game types and constants.
export const HAND_SIZE = 10;
export const DISCONNECT_MS = 20_000; // sem sinal por 20s = desconectado
export const SEAT_HOLD_MS = 3 * 60_000; // cadeira guardada por 3 min
export const JUDGE_WAIT_MS = 60_000; // espera pelo juiz antes de anular a rodada
export const RESULT_MS = 60_000; // tela de resultado
export const MIN_PLAYERS = 3;
export const MAX_PLAYERS = 10;

export type Phase = "lobby" | "answering" | "judging" | "result" | "paused" | "finished";

export interface Settings {
  targetScore: number;
  minPlayers: number;
  maxPlayers: number;
  deckIds: string[];
  answerSeconds: number; // 0 = sem timer
  revealOneByOne: boolean;
}

export interface PlayerState {
  id: string;
  token: string;
  name: string;
  avatar: string | null;
  score: number;
  hand: string[];
  joinedAt: number;
  lastSeen: number;
  swapUsed: boolean;
}

export interface Submission {
  playerId: string;
  cards: string[];
}

export interface RoundState {
  n: number;
  judgeId: string;
  black: string;
  submissions: Submission[];
  order: string[]; // ordem embaralhada (playerIds) mostrada ao juiz
  revealed: number;
  winnerId: string | null;
  voided: boolean;
  answerDeadline: number | null;
  resultDeadline: number | null;
  judgeAwaySince: number | null;
  continued: string[];
}

export interface GameState {
  code: string;
  name: string;
  hostId: string;
  settings: Settings;
  phase: Phase;
  players: PlayerState[];
  whitePile: string[];
  whiteDiscard: string[];
  blackPile: string[];
  round: RoundState | null;
  roundCount: number;
  lastJudgeId: string | null;
  championId: string | null;
}

export interface BlackCard {
  text: string;
  pick: number;
}

export interface DeckInfo {
  id: string;
  name: string;
  description: string;
  black: number;
  white: number;
}

export interface PublicPlayer {
  id: string;
  name: string;
  avatar: string | null;
  score: number;
  connected: boolean;
  isHost: boolean;
  isJudge: boolean;
  submitted: boolean;
  continued: boolean;
  swapUsed: boolean;
}

export interface RevealedEntry {
  index: number;
  cards: string[];
  playerId: string | null; // só preenchido no resultado
}

export interface GameView {
  code: string;
  name: string;
  phase: Phase;
  serverNow: number;
  settings: Settings;
  decks: DeckInfo[];
  me: {
    id: string;
    isHost: boolean;
    isJudge: boolean;
    score: number;
    hand: { id: string; text: string }[];
    submitted: string[] | null;
    swapUsed: boolean;
    continued: boolean;
  };
  players: PublicPlayer[];
  round: {
    n: number;
    judgeId: string;
    black: BlackCard;
    submittedCount: number;
    expectedCount: number;
    total: number;
    revealed: number;
    entries: RevealedEntry[];
    winnerId: string | null;
    winnerIndex: number | null;
    voided: boolean;
    answerDeadline: number | null;
    resultDeadline: number | null;
  } | null;
  championId: string | null;
  connectedCount: number;
}

export type Action =
  | { type: "start" }
  | { type: "settings"; settings: { [K in keyof Settings]?: Settings[K] | undefined } }
  | { type: "submit"; cards: string[] }
  | { type: "reveal" }
  | { type: "pick"; index: number }
  | { type: "continue" }
  | { type: "swap" }
  | { type: "leave" }
  | { type: "kick"; playerId: string }
  | { type: "restart" };

export function fillBlack(text: string, answers: string[]): string {
  const clean = answers.map((a) => a.replace(/\.$/, ""));
  let i = 0;
  if (!text.includes("____")) return `${text} ${clean.join(" / ")}`;
  return text.replace(/_{2,}/g, () => clean[i++] ?? "____");
}
