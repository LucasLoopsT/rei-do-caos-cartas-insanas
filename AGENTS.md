<!-- LOVABLE:BEGIN -->
> [!IMPORTANT]
> This project is connected to [Lovable](https://lovable.dev). Avoid rewriting
> published git history — force pushing, or rebasing/amending/squashing commits
> that are already pushed — as it rewrites history on Lovable's side and the
> user will likely lose their project history.
>
> Commits you push to the connected branch sync back to Lovable and show up in
> the editor, so keep the branch in a working state.

## What Lovable manages

Rules outside this block are the project's own. Change the pieces below in
Lovable, not by hand. With the [Lovable MCP](https://mcp.lovable.dev)
connected, `send_message` asks Lovable to do it; otherwise ask the user to
use the editor.

- **Database.** Do not add or edit `supabase/migrations/` or `drizzle/`.
  Ask Lovable to change the schema.
- **Generated files.** Do not edit a file whose header says it is automatically
  generated.
- **AI gateway.** Keep model calls on Lovable's gateway, and keep
  `LOVABLE_API_KEY` out of browser code.
- **Connectors.** Lovable provides native connectors. `list_connectors` shows
  which are enabled; `add_connector` only returns the dashboard link. When a
  connector is enabled, calls go through the connector gateway and need
  `LOVABLE_API_KEY`. When Lovable does not provide one, users can bring their
  own key and store it in Secrets.
- **Secrets.** Lovable manages them. Do not put secret values in the repo.
<!-- LOVABLE:END -->

## Project rules
- Game rules live in pure `src/lib/game/engine.ts` (tested in src/test/engine.test.ts); server functions only load/save. Why: one authoritative, testable rule set.
- Room state is one JSON row in `rooms` (service role only, holds private hands); clients get a per-player sanitized view via `getView`. Why: hands and answer authors must never reach other clients.
- Writes use optimistic concurrency on `rooms.version` with retries. Why: simultaneous actions must not overwrite each other.
- Live updates: `room_pings` (public, version only) via realtime + 4s polling heartbeat; timers advance lazily in `tick` on every request. Why: no background workers on this stack.
- Decks: every JSON in `src/decks/` is auto-registered (same format as the original); card ids are `deckId|b|i` / `deckId|w|i`. Why: adding a deck needs no logic change. Deck JSON is imported only server-side.
- GitHub Pages calls the published Lovable `/api/public/game` HTTP route via `game-client.ts`; other hosts use the same-origin route. Why: static hosting cannot execute TanStack server functions.
- Both HTTP and RPC delegate to `game-service.server.ts`; HTTP validates input, restricts browser origins and carries anonymous seat tokens in Authorization, with private views still verified by the service. Why: one authoritative game service without exposing room state or privileged keys.
