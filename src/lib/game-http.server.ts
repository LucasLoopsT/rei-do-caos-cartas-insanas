import { z } from "zod";
import { actionInput, auth, createInput, joinInput, PAGES_ORIGIN } from "./game-api";

function cors(request: Request): Headers | null {
  const origin = request.headers.get("origin");
  if (origin && origin !== PAGES_ORIGIN && origin !== new URL(request.url).origin) return null;
  const headers = new Headers({
    "Cache-Control": "no-store",
    "Vary": "Origin",
    "Access-Control-Allow-Methods": "POST, OPTIONS",
    "Access-Control-Allow-Headers": "Content-Type, Authorization",
    "Access-Control-Max-Age": "600",
  });
  if (origin) headers.set("Access-Control-Allow-Origin", origin);
  return headers;
}

export async function handleGameRequest(request: Request): Promise<Response> {
  const headers = cors(request);
  if (!headers) return Response.json({ ok: false, error: "Origem não permitida." }, { status: 403 });
  if (request.method === "OPTIONS") return new Response(null, { status: 204, headers });
  if (request.method !== "POST") return Response.json({ ok: false, error: "Método não permitido." }, { status: 405, headers });
  try {
    const envelope = z.object({ operation: z.enum(["decks", "create", "join", "view", "action"]), data: z.record(z.string(), z.unknown()) }).parse(await request.json());
    const service = await import("./game-service.server");
    if (envelope.operation === "decks") return Response.json(await service.listDeckInfo(), { headers });

    // The anonymous seat credential is never in a URL; existing room operations
    // verify it against the stored player before returning a private view or acting.
    const token = request.headers.get("authorization")?.match(/^Bearer (.+)$/)?.[1];
    if (!z.string().uuid().safeParse(token).success) return Response.json({ ok: false, error: "Identidade inválida." }, { status: 401, headers });
    const data = envelope.data;
    let result;
    switch (envelope.operation) {
      case "create": {
        const me = z.record(z.string(), z.unknown()).parse(data["me"]);
        result = await service.createRoom(createInput.parse({ ...data, me: { ...me, token } }));
        break;
      }
      case "join": {
        const me = z.record(z.string(), z.unknown()).parse(data["me"]);
        result = await service.joinRoom(joinInput.parse({ ...data, me: { ...me, token } }));
        break;
      }
      case "view": result = await service.getView(auth.parse({ ...data, token })); break;
      case "action": result = await service.doAction(actionInput.parse({ ...data, token })); break;
    }
    return Response.json(result, { headers });
  } catch (error) {
    if (error instanceof z.ZodError || error instanceof SyntaxError) return Response.json({ ok: false, error: "Dados inválidos." }, { status: 400, headers });
    console.error("Game HTTP request failed");
    return Response.json({ ok: false, error: "Algo deu errado no servidor. Tente de novo." }, { status: 500, headers });
  }
}