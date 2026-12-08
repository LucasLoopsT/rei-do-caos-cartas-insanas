import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import type { Action, GameView } from "./game/types";

const identity = z.object({
  playerId: z.string().uuid(),
  token: z.string().uuid(),
  name: z.string().trim().min(1).max(24),
  avatar: z.string().max(200_000).nullable(),
});
const codeSchema = z.string().trim().toUpperCase().regex(/^[A-Z0-9]{4,8}$/);
const settingsSchema = z.object({
  targetScore: z.number().optional(),
  minPlayers: z.number().optional(),
  maxPlayers: z.number().optional(),
  deckIds: z.array(z.string()).optional(),
  answerSeconds: z.number().optional(),
  revealOneByOne: z.boolean().optional(),
});

type Res<T> = { ok: true; data: T } | { ok: false; error: string };

async function guard<T>(fn: () => Promise<T>): Promise<Res<T>> {
  try {
    return { ok: true, data: await fn() };
  } catch (e) {
    const { GameError } = await import("./game/engine");
    if (e instanceof GameError) return { ok: false, error: e.message };
    console.error(e);
    return { ok: false, error: "Algo deu errado no servidor. Tente de novo." };
  }
}

export const listDeckInfo = createServerFn({ method: "GET" }).handler(async () => {
  const { listDecks } = await import("./game/decks");
  return listDecks();
});

export const createRoom = createServerFn({ method: "POST" })
  .inputValidator((d) =>
    z.object({ me: identity, roomName: z.string().trim().min(1).max(40), settings: settingsSchema }).parse(d),
  )
  .handler(async ({ data }) =>
    guard(async () => {
      const { clampSettings, defaultSettings, newGame } = await import("./game/engine");
      const { cleanupExpired, insertRoom } = await import("./game.server");
      await cleanupExpired();
      const now = Date.now();
      const settings = clampSettings(data.settings, defaultSettings());
      const alphabet = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
      for (let i = 0; i < 8; i++) {
        let code = "";
        for (let k = 0; k < 5; k++) code += alphabet[Math.floor(Math.random() * alphabet.length)];
        const state = newGame(code, data.roomName, {
          id: data.me.playerId, token: data.me.token, name: data.me.name, avatar: data.me.avatar,
          score: 0, hand: [], joinedAt: now, lastSeen: now, swapUsed: false,
        }, settings);
        if (await insertRoom(state)) return { code };
      }
      throw new Error("Could not allocate room code");
    }),
  );

export const joinRoom = createServerFn({ method: "POST" })
  .inputValidator((d) => z.object({ me: identity, code: codeSchema }).parse(d))
  .handler(async ({ data }) =>
    guard(async () => {
      const { join, tick } = await import("./game/engine");
      const { mutateRoom } = await import("./game.server");
      return mutateRoom(data.code, (s, now) => {
        tick(s, now);
        join(s, { id: data.me.playerId, token: data.me.token, name: data.me.name, avatar: data.me.avatar, lastSeen: now }, now);
        return { result: { code: s.code }, save: true, ping: true };
      });
    }),
  );

const auth = z.object({ code: codeSchema, playerId: z.string().uuid(), token: z.string().uuid() });

export const getView = createServerFn({ method: "POST" })
  .inputValidator((d) => auth.parse(d))
  .handler(async ({ data }): Promise<Res<GameView>> =>
    guard(async () => {
      const { heartbeat, tick, viewFor, GameError } = await import("./game/engine");
      const { mutateRoom } = await import("./game.server");
      return mutateRoom(data.code, (s, now) => {
        const p = s.players.find((x) => x.id === data.playerId);
        if (!p || p.token !== data.token) throw new GameError("NOT_IN_ROOM");
        const stale = now - p.lastSeen > 4000;
        const back = heartbeat(s, data.playerId, now);
        const changed = tick(s, now);
        return { result: viewFor(s, data.playerId, now), save: stale || back || changed, ping: back || changed };
      });
    }),
  );

const actionSchema = z.discriminatedUnion("type", [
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

export const doAction = createServerFn({ method: "POST" })
  .inputValidator((d) => auth.extend({ action: actionSchema }).parse(d))
  .handler(async ({ data }) =>
    guard(async () => {
      const { act, tick, GameError } = await import("./game/engine");
      const { mutateRoom } = await import("./game.server");
      return mutateRoom(data.code, (s, now) => {
        const p = s.players.find((x) => x.id === data.playerId);
        if (!p || p.token !== data.token) throw new GameError("Você não está nesta sala.");
        tick(s, now);
        act(s, data.playerId, data.action as Action, now);
        tick(s, now);
        return { result: true, save: true, ping: true };
      });
    }),
  );
