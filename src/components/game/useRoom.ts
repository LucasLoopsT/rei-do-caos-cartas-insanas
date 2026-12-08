import { useEffect, useRef, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { doAction, getView, joinRoom } from "@/lib/game.functions";
import { getIdentity, meFor } from "@/lib/identity";
import type { Action, GameView } from "@/lib/game/types";

export function useRoom(code: string) {
  const qc = useQueryClient();
  const fetchView = useServerFn(getView);
  const join = useServerFn(joinRoom);
  const [needProfile, setNeedProfile] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [ready, setReady] = useState(false);
  const joining = useRef(false);
  useEffect(() => setReady(true), []);

  const key = ["room", code];
  const q = useQuery({
    queryKey: key,
    enabled: ready,
    refetchInterval: 4000,
    refetchIntervalInBackground: true,
    queryFn: async (): Promise<GameView | null> => {
      const id = getIdentity();
      const res = await fetchView({ data: { code, playerId: id.playerId, token: id.token } });
      if (res.ok) { setError(null); return res.data; }
      if (res.error === "NOT_IN_ROOM") {
        const me = meFor();
        if (!me) { setNeedProfile(true); return null; }
        if (joining.current) return null;
        joining.current = true;
        try {
          const j = await join({ data: { me, code } });
          if (!j.ok) { setError(j.error); return null; }
          const again = await fetchView({ data: { code, playerId: id.playerId, token: id.token } });
          if (again.ok) return again.data;
          setError(again.error);
          return null;
        } finally { joining.current = false; }
      }
      setError(res.error);
      return null;
    },
  });

  // Realtime doorbell: any change in the room refetches this player's private view.
  useEffect(() => {
    if (!ready) return;
    let t: ReturnType<typeof setTimeout> | undefined;
    const ch = supabase
      .channel(`room-${code}-${Math.random().toString(36).slice(2)}`)
      .on("postgres_changes", { event: "*", schema: "public", table: "room_pings", filter: `code=eq.${code}` }, () => {
        clearTimeout(t);
        t = setTimeout(() => qc.invalidateQueries({ queryKey: ["room", code] }), 120);
      })
      .subscribe();
    return () => { clearTimeout(t); supabase.removeChannel(ch); };
  }, [code, qc, ready]);

  const run = useServerFn(doAction);
  const m = useMutation({
    mutationFn: async (action: Action) => {
      const id = getIdentity();
      const r = await run({ data: { code, playerId: id.playerId, token: id.token, action } });
      if (!r.ok) throw new Error(r.error);
      return r.data;
    },
    onError: (e) => toast.error(e instanceof Error ? e.message : "Erro"),
    onSettled: () => qc.invalidateQueries({ queryKey: ["room", code] }),
  });

  // Clock offset so countdowns use server time.
  const offset = q.data ? q.data.serverNow - q.dataUpdatedAt : 0;
  return { view: q.data ?? null, loading: !ready || q.isLoading, error, needProfile, act: m.mutate, acting: m.isPending, offset };
}

export function useCountdown(deadline: number | null, offset: number) {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    if (!deadline) return;
    const i = setInterval(() => setNow(Date.now()), 500);
    return () => clearInterval(i);
  }, [deadline]);
  if (!deadline) return null;
  return Math.max(0, Math.ceil((deadline - (now + offset)) / 1000));
}
