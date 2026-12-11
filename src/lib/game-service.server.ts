import type { Action, GameView } from "./game/types";
import type { GameInputs, Res } from "./game-api";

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

export async function listDeckInfo() {
  const { listDecks } = await import("./game/decks");
  return listDecks();
}

export async function createRoom(data: GameInputs["create"]) {
  return guard(async () => {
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
    });
}

export async function joinRoom(data: GameInputs["join"]) {
  return guard(async () => {
      const { join, tick } = await import("./game/engine");
      const { mutateRoom } = await import("./game.server");
      return mutateRoom(data.code, (s, now) => {
        tick(s, now);
        join(s, { id: data.me.playerId, token: data.me.token, name: data.me.name, avatar: data.me.avatar, lastSeen: now }, now);
        return { result: { code: s.code }, save: true, ping: true };
      });
    });
}

export async function getView(data: GameInputs["view"]) : Promise<Res<GameView>> {
  return guard(async () => {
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
    });
}

export async function doAction(data: GameInputs["action"]) {
  return guard(async () => {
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
    });
}
