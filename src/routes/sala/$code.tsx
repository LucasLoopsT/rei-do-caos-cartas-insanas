import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useEffect } from "react";
import { Lobby } from "@/components/game/Lobby";
import { Footer, Logo } from "@/components/game/Logo";
import { Match } from "@/components/game/Match";
import { PlayersPanel, PlayersStrip, RoomHeader } from "@/components/game/RoomChrome";
import { useRoom } from "@/components/game/useRoom";
import { Victory } from "@/components/game/Victory";
import { Button } from "@/components/ui/button";

export const Route = createFileRoute("/sala/$code")({
  head: ({ params }) => ({
    meta: [
      { title: `Sala ${params.code.toUpperCase()} — Rei do Caos` },
      { name: "description", content: "Você foi convidado para uma partida de Rei do Caos." },
      { property: "og:title", content: "Bora jogar Rei do Caos?" },
      { property: "og:description", content: `Entre na sala ${params.code.toUpperCase()} e dispute a coroa.` },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: SalaPage,
});

function SalaPage() {
  const { code: raw } = Route.useParams();
  const code = raw.toUpperCase();
  const navigate = useNavigate();
  const { view, loading, error, needProfile, act, acting, offset } = useRoom(code);

  useEffect(() => {
    if (needProfile) navigate({ to: "/perfil", search: { next: `/sala/${code}` } });
  }, [needProfile, code, navigate]);

  if (!view) {
    return (
      <div className="min-h-screen flex flex-col">
        <div className="flex-1 grid place-items-center p-6 text-center">
          <div>
            <Logo size="md" />
            {error ? (
              <>
                <p className="mt-8 text-xl font-bold">{error}</p>
                <Button asChild className="mt-4"><Link to="/entrar">Tentar outro código</Link></Button>
              </>
            ) : (
              <p className="mt-8 font-hand text-2xl animate-pulse">{loading ? "embaralhando o caos…" : "entrando na sala…"}</p>
            )}
          </div>
        </div>
        <Footer />
      </div>
    );
  }

  const leave = () => { act({ type: "leave" }); navigate({ to: "/" }); };
  return (
    <div className="min-h-screen flex flex-col">
      <RoomHeader v={view} onLeave={leave} />
      {view.phase === "lobby" ? (
        <main className="flex-1"><Lobby v={view} act={act} acting={acting} /></main>
      ) : view.phase === "finished" ? (
        <main className="flex-1"><Victory v={view} act={act} /></main>
      ) : (
        <>
          <PlayersStrip v={view} />
          <div className="flex-1 flex min-h-0">
            <PlayersPanel v={view} />
            <main className="flex-1 flex flex-col min-w-0"><Match v={view} act={act} acting={acting} offset={offset} /></main>
          </div>
        </>
      )}
      <Footer />
    </div>
  );
}
