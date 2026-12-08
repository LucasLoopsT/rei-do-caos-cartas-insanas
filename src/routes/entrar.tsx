import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import { Footer, Logo } from "@/components/game/Logo";
import { ProfileForm, useProfileDraft } from "@/components/game/ProfileForm";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { saveProfile } from "@/lib/identity";

export const Route = createFileRoute("/entrar")({
  head: () => ({
    meta: [
      { title: "Entrar na sala — Rei do Caos" },
      { name: "description", content: "Digite o código da sala para jogar Rei do Caos com os amigos." },
      { property: "og:title", content: "Entrar na sala — Rei do Caos" },
      { property: "og:description", content: "Digite o código e caia no caos." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: EntrarPage,
});

function EntrarPage() {
  const navigate = useNavigate();
  const [p, setP] = useProfileDraft();
  const [code, setCode] = useState("");
  const clean = code.toUpperCase().replace(/[^A-Z0-9]/g, "");
  return (
    <div className="min-h-screen flex flex-col">
      <main className="flex-1 mx-auto w-full max-w-xl px-5 py-8 sm:py-12">
        <Logo size="md" />
        <h1 className="font-display uppercase text-4xl mt-8">Entrar na sala</h1>
        <form className="mt-6 grid gap-6" onSubmit={(e) => {
          e.preventDefault();
          saveProfile({ ...p, name: p.name.trim() });
          navigate({ to: "/sala/$code", params: { code: clean } });
        }}>
          <div className="grid gap-1.5">
            <Label htmlFor="code">Código da sala</Label>
            <Input id="code" value={clean} maxLength={8} onChange={(e) => setCode(e.target.value)} placeholder="EX: K7P2Q" autoCapitalize="characters" className="bg-card border-2 h-16 text-3xl font-display tracking-[0.3em] uppercase" />
          </div>
          <ProfileForm value={p} onChange={setP} />
          <Button size="xl" type="submit" disabled={clean.length < 4 || !p.name.trim()}>Entrar</Button>
        </form>
      </main>
      <Footer />
    </div>
  );
}
