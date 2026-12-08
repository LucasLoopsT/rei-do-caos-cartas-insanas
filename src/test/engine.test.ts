import { describe, expect, it } from "vitest";
import { act, defaultSettings, join, newGame, tick, viewFor } from "@/lib/game/engine";
import { blackCard } from "@/lib/game/decks";
import type { GameState } from "@/lib/game/types";

const ids = ["11111111-1111-4111-8111-111111111111", "22222222-2222-4222-8222-222222222222", "33333333-3333-4333-8333-333333333333"];
function setup(n = 3): { s: GameState; t: number } {
  const t = 1_000_000;
  const p = (id: string) => ({ id, token: id, name: id.slice(0, 3), avatar: null, lastSeen: t });
  const s = newGame("ABCDE", "Teste", { ...p(ids[0]!), score: 0, hand: [], joinedAt: t, swapUsed: false }, defaultSettings());
  join(s, p(ids[1]!), t + 1);
  join(s, p(ids[2]!), t + 2);
  if (n > 3) join(s, p("44444444-4444-4444-8444-444444444444"), t + 2);
  act(s, ids[0]!, { type: "start" }, t + 3);
  return { s, t: t + 3 };
}
const others = (s: GameState) => s.players.filter((p) => p.id !== s.round!.judgeId);

describe("rodada", () => {
  it("deals 10 cards and picks a judge", () => {
    const { s } = setup();
    expect(s.phase).toBe("answering");
    expect(s.players.every((p) => p.hand.length === 10)).toBe(true);
  });
  it("the judge cannot answer and wrong card counts are refused", () => {
    const { s, t } = setup();
    const judge = s.players.find((p) => p.id === s.round!.judgeId)!;
    expect(() => act(s, judge.id, { type: "submit", cards: judge.hand.slice(0, 1) }, t)).toThrow();
    const pl = others(s)[0]!;
    const pick = blackCard(s.round!.black).pick;
    expect(() => act(s, pl.id, { type: "submit", cards: pl.hand.slice(0, pick + 1) }, t)).toThrow();
  });
  it("refuses a duplicate submission and hides authors from the judge", () => {
    const { s, t } = setup();
    const pick = blackCard(s.round!.black).pick;
    const [a, b] = others(s);
    act(s, a!.id, { type: "submit", cards: a!.hand.slice(0, pick) }, t);
    expect(() => act(s, a!.id, { type: "submit", cards: a!.hand.slice(0, pick) }, t)).toThrow();
    act(s, b!.id, { type: "submit", cards: b!.hand.slice(0, pick) }, t);
    tick(s, t);
    expect(s.phase).toBe("judging");
    const v = viewFor(s, s.round!.judgeId, t);
    expect(v.round!.entries.every((e) => e.playerId === null)).toBe(true);
  });
  it("winner gets 1 point and hands refill", () => {
    const { s, t } = setup();
    s.settings.revealOneByOne = false;
    const pick = blackCard(s.round!.black).pick;
    for (const p of others(s)) act(s, p.id, { type: "submit", cards: p.hand.slice(0, pick) }, t);
    tick(s, t);
    const judge = s.round!.judgeId;
    act(s, judge, { type: "pick", index: 0 }, t);
    const winner = s.players.find((p) => p.id === s.round!.winnerId)!;
    expect(winner.score).toBe(1);
    for (const p of s.players) act(s, p.id, { type: "continue" }, t);
    tick(s, t);
    expect(s.round!.n).toBe(2);
    expect(s.round!.judgeId).not.toBe(judge);
    expect(s.players.every((p) => p.hand.length === 10)).toBe(true);
  });
  it("swapping the hand costs 1 point, once per game", () => {
    const { s, t } = setup();
    const p = others(s)[0]!;
    expect(() => act(s, p.id, { type: "swap" }, t)).toThrow();
    p.score = 2;
    act(s, p.id, { type: "swap" }, t);
    expect(p.score).toBe(1);
    expect(() => act(s, p.id, { type: "swap" }, t)).toThrow();
  });
  it("pauses when fewer than 3 players are connected", () => {
    const { s, t } = setup();
    s.players[0]!.lastSeen = t - 30_000;
    tick(s, t);
    expect(s.phase).toBe("paused");
  });
  it("voids the round after the judge is away for 60s", () => {
    const { s, t } = setup(4);
    const judge = s.players.find((p) => p.id === s.round!.judgeId)!;
    const keep = (now: number) => s.players.forEach((p) => { if (p !== judge) p.lastSeen = now; });
    judge.lastSeen = t;
    keep(t + 25_000); tick(s, t + 25_000);
    expect(s.round!.voided).toBe(false);
    keep(t + 86_000); tick(s, t + 86_000);
    expect(s.round!.voided).toBe(true);
  });
});
