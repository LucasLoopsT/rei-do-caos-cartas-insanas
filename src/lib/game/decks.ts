// Deck registry: every JSON file in src/decks/ is a deck (same format as the original).
// Adding a deck = dropping a file there; no game logic changes.
import type { BlackCard, DeckInfo } from "./types";

interface DeckFile {
  name: string;
  nameId: string;
  description?: string;
  blackCards: BlackCard[];
  whiteCards: string[];
}

const files = import.meta.glob<DeckFile>("../../decks/*.json", { eager: true, import: "default" });

export const DECKS: Record<string, DeckFile> = {};
for (const f of Object.values(files)) DECKS[f.nameId] = f;

export function listDecks(): DeckInfo[] {
  return Object.values(DECKS).map((d) => ({
    id: d.nameId,
    name: d.name,
    description: d.description ?? "",
    black: d.blackCards.length,
    white: d.whiteCards.length,
  }));
}

// Card ids: "<deckId>|b|<index>" or "<deckId>|w|<index>"
export function cardIds(deckIds: string[], kind: "b" | "w"): string[] {
  const out: string[] = [];
  for (const id of deckIds) {
    const d = DECKS[id];
    if (!d) continue;
    const n = kind === "b" ? d.blackCards.length : d.whiteCards.length;
    for (let i = 0; i < n; i++) out.push(`${id}|${kind}|${i}`);
  }
  return out;
}

export function whiteText(cardId: string): string {
  const [deck, , idx] = cardId.split("|");
  return DECKS[deck ?? ""]?.whiteCards[Number(idx)] ?? "?";
}

export function blackCard(cardId: string): BlackCard {
  const [deck, , idx] = cardId.split("|");
  return DECKS[deck ?? ""]?.blackCards[Number(idx)] ?? { text: "?", pick: 1 };
}
