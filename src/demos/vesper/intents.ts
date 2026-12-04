/*
 * The Vesper demo's "understanding": a keyword matcher, scripted and local.
 * No model, no network. Destructive requests are checked first, so anything
 * that deletes always goes through the Guardian.
 */

export type DestructiveTarget = "downloads" | "trash" | "desktop" | "files";

export type Intent =
  | { kind: "greeting" }
  | { kind: "what" }
  | { kind: "who" }
  | { kind: "open"; app: string }
  | { kind: "day" }
  | { kind: "destructive"; target: DestructiveTarget }
  | { kind: "music" }
  | { kind: "unknown" };

const DESTRUCTIVE = /\b(delete|remove|clear|clean|empty|wipe|erase|trash|rm)\b/;
const FILLER = /\b(please|the|my|app|application|for me|up|now|can you|could you|vesper)\b/g;

const titleCase = (s: string) => s.replace(/\b\w/g, (c) => c.toUpperCase());

export function matchIntent(input: string): Intent {
  const t = input.toLowerCase().replace(/[’']/g, "'").replace(/[^\w\s'~/.-]/g, " ").replace(/\s+/g, " ").trim();
  if (!t) return { kind: "unknown" };
  if (DESTRUCTIVE.test(t)) {
    const target: DestructiveTarget = /download/.test(t) ? "downloads" : /\btrash|bin\b/.test(t) ? "trash" : /desktop/.test(t) ? "desktop" : "files";
    return { kind: "destructive", target };
  }
  if (/\b(play|music|song|songs|playlist|spotify|album)\b/.test(t)) return { kind: "music" };
  const open = /\b(open|launch|start|run)\b(.*)$/.exec(t);
  if (open) {
    const app = open[2].replace(FILLER, " ").replace(/\s+/g, " ").trim();
    return { kind: "open", app: app ? titleCase(app) : "" };
  }
  if (/\b(summar\w*|my day|schedule|calendar|agenda|today|plans?)\b/.test(t)) return { kind: "day" };
  if (/\bwho\b.*\b(built|made|created|wrote|designed)\b|\b(creator|maker|author)\b/.test(t)) return { kind: "who" };
  if (/\b(what|who) (are|r) (you|u)\b|\bwhat('s| is) vesper\b|\bwhat can you do\b/.test(t)) return { kind: "what" };
  if (/^(hi|hello|hey|hiya|yo|good (morning|afternoon|evening))\b/.test(t)) return { kind: "greeting" };
  return { kind: "unknown" };
}
