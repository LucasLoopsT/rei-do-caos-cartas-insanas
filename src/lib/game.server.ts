import { supabaseAdmin } from "@/integrations/supabase/client.server";
import type { GameState } from "./game/types";
import { GameError } from "./game/engine";

const ROOM_TTL_MS = 3 * 60 * 60_000;

export async function loadRoom(code: string): Promise<{ state: GameState; version: number } | null> {
  const { data, error } = await supabaseAdmin.from("rooms").select("state, version").eq("code", code).maybeSingle();
  if (error) throw new Error(error.message);
  if (!data) return null;
  return { state: data.state as unknown as GameState, version: data.version };
}

export async function insertRoom(state: GameState): Promise<boolean> {
  const { error } = await supabaseAdmin.from("rooms").insert({ code: state.code, state: state as never, version: 1 });
  if (error) return false;
  await supabaseAdmin.from("room_pings").upsert({ code: state.code, version: 1 });
  return true;
}

export async function cleanupExpired() {
  const cutoff = new Date(Date.now() - ROOM_TTL_MS).toISOString();
  const { data } = await supabaseAdmin.from("rooms").delete().lt("updated_at", cutoff).select("code");
  const codes = (data ?? []).map((r) => r.code);
  if (codes.length) await supabaseAdmin.from("room_pings").delete().in("code", codes);
}

/**
 * Optimistic-concurrency update: re-reads and retries when another request won the race,
 * so two simultaneous actions never overwrite each other.
 */
export async function mutateRoom<T>(
  code: string,
  fn: (s: GameState, now: number) => { result: T; save: boolean; ping: boolean },
): Promise<T> {
  for (let attempt = 0; attempt < 6; attempt++) {
    const row = await loadRoom(code);
    if (!row) throw new GameError("Sala não encontrada ou expirada.");
    const now = Date.now();
    const out = fn(row.state, now);
    if (!out.save) return out.result;
    if (!row.state.players.length) {
      await supabaseAdmin.from("rooms").delete().eq("code", code);
      await supabaseAdmin.from("room_pings").delete().eq("code", code);
      return out.result;
    }
    const { data, error } = await supabaseAdmin
      .from("rooms")
      .update({ state: row.state as never, version: row.version + 1, updated_at: new Date(now).toISOString() })
      .eq("code", code)
      .eq("version", row.version)
      .select("code");
    if (error) throw new Error(error.message);
    if (data && data.length) {
      if (out.ping) await supabaseAdmin.from("room_pings").upsert({ code, version: row.version + 1 });
      return out.result;
    }
  }
  throw new GameError("Muita gente clicando ao mesmo tempo. Tente de novo.");
}
