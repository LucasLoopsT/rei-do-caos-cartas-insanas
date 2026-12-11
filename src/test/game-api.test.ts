import { beforeEach, describe, expect, it, vi } from "vitest";
import { GAME_PATH, GAME_ORIGIN, PAGES_ORIGIN, gameApiUrl, roomShareUrl } from "@/lib/game-api";
import { handleGameRequest } from "@/lib/game-http.server";
import { createRoom as clientCreate } from "@/lib/game-client";
import type { GameState } from "@/lib/game/types";

const store = vi.hoisted(() => ({ rooms: new Map<string, GameState>() }));
vi.mock("@/lib/game.server", () => ({
  cleanupExpired: async () => {},
  insertRoom: async (s: GameState) => { store.rooms.set(s.code, structuredClone(s)); return true; },
  mutateRoom: async (code: string, fn: (s: GameState, now: number) => { result: unknown; save: boolean }) => {
    const s = structuredClone(store.rooms.get(code));
    if (!s) throw new Error("Missing test room");
    const out = fn(s, Date.now());
    if (out.save) store.rooms.set(code, s);
    return out.result;
  },
}));

const id = "a9370aaa-3a13-4a33-a9d4-a11bcb1ba00a";
const token = "28f7bf69-0e52-4195-a998-bc345c9a2b55";
const otherToken = "67faaa17-07a5-4e50-a216-fdc52fbd72fb";
const me = { playerId: id, name: "Teste", avatar: null };
function request(operation: string, data: unknown, credential: string | null = token, origin = PAGES_ORIGIN) {
  return new Request(`https://rei-do-caos-cartas-insanas.lovable.app${GAME_PATH}`, {
    method: "POST",
    headers: { "Origin": origin, "Content-Type": "application/json", ...(credential ? { Authorization: `Bearer ${credential}` } : {}) },
    body: JSON.stringify({ operation, data }),
  });
}
async function room() {
  const response = await handleGameRequest(request("create", { me, roomName: "Teste HTTP", settings: {} }));
  const result = await response.json();
  expect(result.ok).toBe(true);
  return result.data.code as string;
}
beforeEach(() => { store.rooms.clear(); vi.restoreAllMocks(); vi.unstubAllGlobals(); });

describe("GitHub Pages transport", () => {
  it("sends Pages operations to Lovable, never to a static serverFn URL", () => {
    expect(gameApiUrl(PAGES_ORIGIN)).toBe(`${GAME_ORIGIN}${GAME_PATH}`);
    expect(gameApiUrl("http://localhost:8080")).toBe(`http://localhost:8080${GAME_PATH}`);
  });
  it("keeps room invitations under the repository subpath", () => {
    expect(roomShareUrl(PAGES_ORIGIN, "ABC23")).toBe(`${PAGES_ORIGIN}/rei-do-caos-cartas-insanas/sala/ABC23`);
  });
  it("sends seat credentials in the header, not the URL or JSON body", async () => {
    const fetchMock = vi.fn().mockResolvedValue(Response.json({ ok: true, data: { code: "ABC23" } }));
    vi.stubGlobal("fetch", fetchMock);
    await clientCreate({ data: { me: { ...me, token }, roomName: "Teste", settings: {} } });
    const [url, options] = fetchMock.mock.calls[0]!;
    expect(url).not.toContain(token);
    expect(options.headers.Authorization).toBe(`Bearer ${token}`);
    expect(options.body).not.toContain(token);
    expect(options.credentials).toBe("omit");
  });
  it("reports an unavailable service instead of accepting a static HTML fallback", async () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(new Response("<html>404</html>", { status: 404, headers: { "Content-Type": "text/html" } })));
    await expect(clientCreate({ data: { me: { ...me, token }, roomName: "Teste", settings: {} } })).rejects.toThrow("É necessário publicar o serviço pela Lovable");
  });
});

describe("Public game endpoint", () => {
  it("accepts GitHub Pages preflight and rejects unrelated browser origins", async () => {
    const preflight = await handleGameRequest(new Request(`${GAME_ORIGIN}${GAME_PATH}`, { method: "OPTIONS", headers: { Origin: PAGES_ORIGIN } }));
    expect(preflight.status).toBe(204);
    expect(preflight.headers.get("access-control-allow-origin")).toBe(PAGES_ORIGIN);
    const denied = await handleGameRequest(request("decks", {}, null, "https://unrelated.example"));
    expect(denied.status).toBe(403);
    expect(denied.headers.has("access-control-allow-origin")).toBe(false);
  });
  it("returns only deck metadata without requiring a seat", async () => {
    const response = await handleGameRequest(request("decks", {}, null));
    const decks = await response.json();
    expect(decks[0].black).toBe(245);
    expect(decks[0].white).toBe(632);
    expect(decks[0]).not.toHaveProperty("whiteCards");
  });
  it("rejects missing credentials on writes and keeps CORS on errors", async () => {
    const response = await handleGameRequest(request("create", { me, roomName: "Teste", settings: {} }, null));
    expect(response.status).toBe(401);
    expect(store.rooms.size).toBe(0);
    expect(response.headers.get("access-control-allow-origin")).toBe(PAGES_ORIGIN);
  });
  it("validates malformed operations before mutating a room", async () => {
    const response = await handleGameRequest(request("create", { me, roomName: "", settings: {} }));
    expect(response.status).toBe(400);
    expect(store.rooms.size).toBe(0);
  });
  it("creates and loads a sanitized private view with the same seat", async () => {
    const code = await room();
    const response = await handleGameRequest(request("view", { code, playerId: id }));
    const view = await response.json();
    expect(view.ok).toBe(true);
    expect(view.data.me.id).toBe(id);
    expect(view.data.players[0]).not.toHaveProperty("token");
    expect(view.data.players[0]).not.toHaveProperty("hand");
    expect(JSON.stringify(view)).not.toContain(token);
    expect(response.headers.get("cache-control")).toBe("no-store");
  });
  it("does not return the private view to someone with another token", async () => {
    const code = await room();
    const result = await (await handleGameRequest(request("view", { code, playerId: id }, otherToken))).json();
    expect(result).toEqual({ ok: false, error: "NOT_IN_ROOM" });
  });
  it("does not execute an action under another player's seat", async () => {
    const code = await room();
    const result = await (await handleGameRequest(request("action", { code, playerId: id, action: { type: "leave" } }, otherToken))).json();
    expect(result.ok).toBe(false);
    expect(store.rooms.get(code)?.players).toHaveLength(1);
  });
  it("prevents joining an existing seat with a different credential", async () => {
    const code = await room();
    const result = await (await handleGameRequest(request("join", { code, me }, otherToken))).json();
    expect(result.ok).toBe(false);
    expect(store.rooms.get(code)?.players[0]?.token).toBe(token);
  });
});