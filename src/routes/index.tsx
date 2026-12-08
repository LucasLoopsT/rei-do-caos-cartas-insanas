import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { Gavel, Layers, Users, Zap } from "lucide-react";
import { Footer, Logo } from "@/components/game/Logo";
import { Button } from "@/components/ui/button";
import { ageConfirmed, confirmAge } from "@/lib/identity";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Rei do Caos — jogo de cartas online entre amigos (18+)" },
      { name: "description", content: "Combine cartas brancas com cartas pretas, crie frases absurdas e dispute quem será o Rei do Caos. Sem cadastro, direto no navegador." },
      { property: "og:title", content: "Rei do Caos — jogo de cartas online (18+)" },
      { property: "og:description", content: "Crie uma sala, mande o código pros amigos e vire o Rei do Caos." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Landing,
});

function Landing() {
  const [ok, setOk] = useState(false);
  const navigate = useNavigate();
  useEffect(() => setOk(ageConfirmed()), []);
  const go = (to: "/criar" | "/entrar") => { confirmAge(); setOk(true); navigate({ to }); };

  return (
    <div className="min-h-screen flex flex-col">
      <main className="flex-1 mx-auto w-full max-w-6xl px-5 py-10 sm:py-16 grid gap-12 lg:grid-cols-[1.1fr_1fr] items-center">
        <section>
          <Logo size="lg" />
          <p className="mt-8 text-xl sm:text-2xl font-semibold max-w-lg text-balance">
            O jogo de cartas mais sem noção da internet. Junte a galera, complete frases absurdas e dispute a coroa.
          </p>
          <p className="font-hand text-2xl mt-3 -rotate-1">sem cadastro, sem vergonha, sem limites.</p>
          <div className="mt-8 rounded-2xl bg-card ink-box p-4 max-w-md">
            <p className="text-sm"><b>Conteúdo adulto.</b> Humor ácido, palavrões e piadas pesadas. Ao continuar, você confirma ter 18 anos ou mais.</p>
            <div className="mt-4 flex flex-wrap gap-3">
              <Button size="xl" onClick={() => go("/criar")}>{ok ? "Criar sala" : "Tenho 18+ • Criar sala"}</Button>
              <Button size="lg" variant="outline" className="h-14" onClick={() => go("/entrar")}>Entrar com código</Button>
            </div>
          </div>
        </section>
        <section className="relative h-80 sm:h-96 hidden sm:block" aria-hidden>
          <div className="absolute left-4 top-4 w-64 h-80 rounded-2xl bg-secondary text-secondary-foreground ink-box-lg p-6 -rotate-6 font-extrabold text-2xl leading-snug">
            <span className="inline-block w-32 border-b-[3px] border-secondary-foreground" />
          </div>
          <div className="absolute left-56 top-16 w-52 h-64 rounded-2xl bg-card ink-box-lg p-5 rotate-6 font-bold text-xl">?</div>
          <div className="absolute left-40 top-36 w-52 h-64 rounded-2xl bg-primary ink-box-lg p-5 -rotate-2 font-bold text-xl">?</div>
          <span className="absolute right-0 top-0 font-hand text-2xl rotate-6">a resposta é sua!</span>
        </section>
      </main>
      <section className="mx-auto w-full max-w-6xl px-5 pb-14 grid gap-4 sm:grid-cols-4">
        {[
          { i: Users, t: "Crie uma sala", d: "De 3 a 10 jogadores, cada um no seu celular." },
          { i: Layers, t: "Monte o absurdo", d: "Use suas cartas brancas para completar a carta preta." },
          { i: Gavel, t: "O juiz decide", d: "Respostas anônimas. A mais engraçada leva 1 ponto." },
          { i: Zap, t: "Vire o Rei", d: "Quem chegar primeiro na pontuação leva a coroa." },
        ].map(({ i: Icon, t, d }) => (
          <div key={t} className="rounded-2xl border-2 border-foreground bg-card/70 p-4">
            <Icon className="size-7" />
            <h3 className="font-display uppercase mt-2">{t}</h3>
            <p className="text-sm mt-1">{d}</p>
          </div>
        ))}
      </section>
      <p className="text-center pb-6 text-sm"><Link to="/perfil" className="underline">Editar meu apelido e avatar</Link></p>
      <Footer />
    </div>
  );
}
