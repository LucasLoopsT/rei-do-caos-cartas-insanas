import { createFileRoute } from "@tanstack/react-router";

export const Route = createFileRoute("/api/public/game")({
  server: {
    handlers: {
      OPTIONS: async ({ request }) => {
        const { handleGameRequest } = await import("@/lib/game-http.server");
        return handleGameRequest(request);
      },
      POST: async ({ request }) => {
        const { handleGameRequest } = await import("@/lib/game-http.server");
        return handleGameRequest(request);
      },
    },
  },
});