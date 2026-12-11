import { z } from "zod";
import type { DeckInfo, GameView } from "./game/types";

export const identity = z.object({
  playerId: z.string().uuid(),
  token: z.string().uuid(),
  name: z.string().trim().min(1).max(24),
  avatar: z.string().max(200_000).nullable(),
});
export const codeSchema = z.string().trim().toUpperCase().regex(/^[A-Z0-9]{4,8}$/);
export const settingsSchema = z.object({
  targetScore: z.number().optional(),
  minPlayers: z.number().optional(),
  maxPlayers: z.number().optional(),
  deckIds: z.array(z.string()).optional(),
  answerSeconds: z.number().optional(),
  revealOneByOne: z.boolean().optional(),
});

export const auth = z.object({ code: codeSchema, playerId: z.string().uuid(), token: z.string().uuid() });

export const actionSchema = z.discriminatedUnion("type", [
  z.object({ type: z.literal("start") }),
  z.object({ type: z.literal("settings"), settings: settingsSchema }),
  z.object({ type: z.literal("submit"), cards: z.array(z.string()).max(5) }),
  z.object({ type: z.literal("reveal") }),
  z.object({ type: z.literal("pick"), index: z.number().int().min(0) }),
  z.object({ type: z.literal("continue") }),
  z.object({ type: z.literal("swap") }),
  z.object({ type: z.literal("leave") }),
  z.object({ type: z.literal("kick"), playerId: z.string().uuid() }),
  z.object({ type: z.literal("restart") }),
]);

export const createInput = z.object({ me: identity, roomName: z.string().trim().min(1).max(40), settings: settingsSchema });
export const joinInput = z.object({ me: identity, code: codeSchema });
export const actionInput = auth.extend({ action: actionSchema });
export type Res<T> = { ok: true; data: T } | { ok: false; error: string };
export interface GameInputs {
  decks: Record<string, never>;
  create: z.infer<typeof createInput>;
  join: z.infer<typeof joinInput>;
  view: z.infer<typeof auth>;
  action: z.infer<typeof actionInput>;
}
export interface GameOutputs {
  decks: DeckInfo[];
  create: Res<{ code: string }>;
  join: Res<{ code: string }>;
  view: Res<GameView>;
  action: Res<boolean>;
}
export const GAME_BASE = "/rei-do-caos-cartas-insanas/";
export const GAME_PATH = `${GAME_BASE}api/public/game`;
export const GAME_ORIGIN = "https://rei-do-caos-cartas-insanas.lovable.app";
export const PAGES_ORIGIN = "https://lucasloopst.github.io";

export function gameApiUrl(origin: string): string {
  return new URL(GAME_PATH, origin === PAGES_ORIGIN ? GAME_ORIGIN : origin).href;
}
export function roomShareUrl(origin: string, code: string): string {
  return new URL(`${GAME_BASE}sala/${encodeURIComponent(code)}`, origin).href;
}
