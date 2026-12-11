import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { useMutation, useQuery } from "@tanstack/react-query";
import { toast } from "sonner";
import { Footer, Logo } from "@/components/game/Logo";
import { ProfileForm, useProfileDraft } from "@/components/game/ProfileForm";
import { SettingsForm } from "@/components/game/SettingsForm";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { createRoom, listDeckInfo } from "@/lib/game-client";
import { getIdentity, saveProfile } from "@/lib/identity";
import { MAX_PLAYERS, MIN_PLAYERS, type Settings } from "@/lib/game/types";

export const Route = createFileRoute("/criar")({
  head: () => ({
    meta: [
      { title: "Criar sala — Rei do Caos" },
      { name: "description", content: "Crie uma sala privada de Rei do Caos e convide os amigos com um código." },
      { property: "og:title", content: "Criar sala — Rei do Caos" },
      { property: "og:description", content: "Crie uma sala privada e convide os amigos." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: CriarPage,
});

const NAMES = ["Trapalhões do Zap", "Churrasco do Caos", "Grupo da Família", "Firma Sem Futuro"];

function CriarPage() {
  const navigate = useNavigate();
  const decksFn = listDeckInfo;
  const decks = useQuery({ queryKey: ["decks"], queryFn: () => decksFn() });
  const [p, setP] = useProfileDraft();
  const [roomName, setRoomName] = useState("");
  const [s, setS] = useState<Settings>({ targetScore: 7, minPlayers: MIN_PLAYERS, maxPlayers: MAX_PLAYERS, deckIds: [], answerSeconds: 90, revealOneByOne: true });
  useEffect(() => { if (decks.data) setS((x) => ({ ...x, deckIds: decks.data.map((d) => d.id) })); }, [decks.data]);
  useEffect(() => setRoomName(NAMES[Math.floor(Math.random() * NAMES.length)] ?? "Sala do Caos"), []);
  const create = createRoom;
  const m = useMutation({
    mutationFn: async () => {
      saveProfile({ ...p, name: p.name.trim() });
      const r = await create({ data: { me: { ...getIdentity(), name: p.name.trim(), avatar: p.avatar }, roomName: roomName.trim(), settings: s } });
      if (!r.ok) throw new Error(r.error);
      return r.data.code;
    },
    onSuccess: (code) => navigate({ to: "/sala/$code", params: { code } }),
    onError: (e) => toast.error(e instanceof Error ? e.message : "Erro ao criar sala"),
  });
  const valid = p.name.trim() && roomName.trim() && s.deckIds.length > 0;
  return (
    <div className="min-h-screen flex flex-col">
      <main className="flex-1 mx-auto w-full max-w-5xl px-5 py-8 sm:py-12">
        <Logo size="md" />
        <h1 className="font-display uppercase text-4xl mt-8">Criar sala</h1>
        <div className="mt-6 grid gap-8 lg:grid-cols-2">
          <section className="grid gap-6 h-fit">
            <h2 className="font-display uppercase text-lg">1. Você</h2>
            <ProfileForm value={p} onChange={setP} />
            <div className="grid gap-1.5">
              <Label htmlFor="room">Nome da sala</Label>
              <Input id="room" maxLength={40} value={roomName} onChange={(e) => setRoomName(e.target.value)} className="bg-card border-2 h-12 text-lg" />
            </div>
          </section>
          <section className="rounded-2xl bg-muted/60 border-2 border-foreground p-5">
            <h2 className="font-display uppercase text-lg mb-4">2. Regras</h2>
            <SettingsForm value={s} onChange={setS} decks={decks.data ?? []} />
            {decks.error && <p role="alert" className="mt-4 text-sm text-destructive">{decks.error.message}</p>}
          </section>
        </div>
        <Button size="xl" className="mt-8" disabled={!valid || m.isPending} onClick={() => m.mutate()}>
          {m.isPending ? "Criando…" : "Criar sala"}
        </Button>
      </main>
      <Footer />
    </div>
  );
}
