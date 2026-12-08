import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { toast } from "sonner";
import { Footer, Logo } from "@/components/game/Logo";
import { ProfileForm, useProfileDraft } from "@/components/game/ProfileForm";
import { Button } from "@/components/ui/button";
import { saveProfile } from "@/lib/identity";

export const Route = createFileRoute("/perfil")({
  validateSearch: (s: Record<string, unknown>): { next?: string } => (typeof s["next"] === "string" ? { next: s["next"] } : {}),
  head: () => ({
    meta: [
      { title: "Quem é você? — Rei do Caos" },
      { name: "description", content: "Escolha seu apelido e avatar para jogar Rei do Caos." },
      { property: "og:title", content: "Quem é você? — Rei do Caos" },
      { property: "og:description", content: "Escolha seu apelido e avatar." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: PerfilPage,
});

function PerfilPage() {
  const { next } = Route.useSearch();
  const navigate = useNavigate();
  const [p, setP] = useProfileDraft();
  return (
    <div className="min-h-screen flex flex-col">
      <main className="flex-1 mx-auto w-full max-w-xl px-5 py-10">
        <Logo size="md" />
        <h1 className="font-display uppercase text-3xl mt-8">Quem é você?</h1>
        <p className="mb-6">Fica salvo neste aparelho, pra voltar pra mesma cadeira se cair a conexão.</p>
        <ProfileForm value={p} onChange={setP} />
        <Button size="xl" className="mt-8" disabled={!p.name.trim()} onClick={() => {
          if (!saveProfile({ ...p, name: p.name.trim() })) toast.message("Sua foto não coube no aparelho; ela vale só nesta sessão.");
          if (next && next.startsWith("/") && !next.startsWith("//")) window.location.assign(next); else navigate({ to: "/" });
        }}>Salvar</Button>
      </main>
      <Footer />
    </div>
  );
}
