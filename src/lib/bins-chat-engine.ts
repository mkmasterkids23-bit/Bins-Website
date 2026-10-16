import { INTENTS_A, FALLBACK_ANSWER, type ChatIntent } from "@/data/bins-knowledge";
import { INTENTS_B } from "@/data/bins-knowledge-b";
import { INTENTS_C } from "@/data/bins-knowledge-c";
import { INTENTS_D } from "@/data/bins-knowledge-d";

const ALL: ChatIntent[] = [...INTENTS_A, ...INTENTS_B, ...INTENTS_C, ...INTENTS_D];

function norm(s: string) {
  return s.toLowerCase().replace(/[^a-z0-9\s]/g, " ").replace(/\s+/g, " ").trim();
}

export function findAnswer(input: string): ChatIntent | null {
  const q = norm(input);
  if (!q) return null;
  let best: ChatIntent | null = null;
  let bestScore = 0;
  for (const intent of ALL) {
    let score = 0;
    for (const k of intent.keywords) {
      const key = norm(k);
      if (!key) continue;
      if (q === key) score += 20;
      else if (q.includes(key)) score += key.length >= 6 ? 10 : 5;
      else {
        const words = key.split(" ");
        const hits = words.filter((w) => w.length > 2 && q.includes(w)).length;
        if (words.length > 1 && hits === words.length) score += 8;
        else if (hits > 0) score += hits;
      }
    }
    if (score > bestScore) { bestScore = score; best = intent; }
  }
  if (!best || bestScore < 4) {
    if (/(price|cost|pilot|demo|book|call|contact|whatsapp|email|phone)/.test(q)) {
      return ALL.find((i) => i.id === "contact") ?? null;
    }
    return null;
  }
  return best;
}

export function getBotReply(input: string): { text: string; actions?: ChatIntent["actions"] } {
  const hit = findAnswer(input);
  if (!hit) return { text: FALLBACK_ANSWER };
  return { text: hit.answer, actions: hit.actions };
}
