import { gameApiUrl, type GameInputs, type GameOutputs } from "./game-api";

async function call<K extends keyof GameInputs>(operation: K, data: GameInputs[K]): Promise<GameOutputs[K]> {
  const input = data as unknown as Record<string, unknown>;
  const me = input["me"] as Record<string, unknown> | undefined;
  const token = (me?.["token"] ?? input["token"]) as string | undefined;
  const { token: _token, ...safeData } = input;
  if (me) {
    const { token: _seatToken, ...safeMe } = me;
    safeData["me"] = safeMe;
  }
  const headers: Record<string, string> = { "Content-Type": "application/json" };
  if (token) headers["Authorization"] = `Bearer ${token}`;
  let response: Response;
  try {
    response = await fetch(gameApiUrl(window.location.origin), {
      method: "POST", headers, credentials: "omit", cache: "no-store",
      body: JSON.stringify({ operation, data: safeData }),
    });
  } catch {
    throw new Error("Não foi possível conectar ao serviço de partidas. Tente novamente.");
  }
  if (!response.headers.get("content-type")?.includes("application/json")) {
    throw new Error("O serviço de partidas está indisponível. É necessário publicar o serviço pela Lovable.");
  }
  const result = await response.json();
  if (!response.ok) throw new Error(typeof result?.error === "string" ? result.error : "Não foi possível acessar a partida.");
  return result as GameOutputs[K];
}

export const listDeckInfo = () => call("decks", {});
export const createRoom = ({ data }: { data: GameInputs["create"] }) => call("create", data);
export const joinRoom = ({ data }: { data: GameInputs["join"] }) => call("join", data);
export const getView = ({ data }: { data: GameInputs["view"] }) => call("view", data);
export const doAction = ({ data }: { data: GameInputs["action"] }) => call("action", data);