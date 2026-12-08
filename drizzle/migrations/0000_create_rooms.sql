CREATE TABLE public.rooms (
  code text PRIMARY KEY,
  state jsonb NOT NULL,
  version integer NOT NULL DEFAULT 0,
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT ALL ON public.rooms TO service_role;
ALTER TABLE public.rooms ENABLE ROW LEVEL SECURITY;

CREATE TABLE public.room_pings (
  code text PRIMARY KEY,
  version integer NOT NULL DEFAULT 0
);
GRANT SELECT ON public.room_pings TO anon, authenticated;
GRANT ALL ON public.room_pings TO service_role;
ALTER TABLE public.room_pings ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Anyone can read room pings" ON public.room_pings FOR SELECT TO anon, authenticated USING (true);
ALTER TABLE public.room_pings REPLICA IDENTITY FULL;
ALTER PUBLICATION supabase_realtime ADD TABLE public.room_pings;