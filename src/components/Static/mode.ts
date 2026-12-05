/*
 * Film or text. An inline script in <head> (MODE_SCRIPT) decides before the
 * first paint and writes it to <html data-mode>, so the static version never
 * flashes in or out; the engine can still fall back to "lite" later, when the
 * Intro runs too slowly. No data-mode at all means no JavaScript: the static
 * version simply shows.
 */
export type SiteMode = "film" | "lite";
export type LiteReason = "asked" | "save-data" | "slow" | "webgl";

/**
 * ?lite=1 asks for text; ?film=1 asks for the film whatever Save-Data says
 * (and keeps the speed check from switching it off). Without WebGL 2 there is no film.
 */
export const MODE_SCRIPT = `(function(){var d=document.documentElement,q=new URLSearchParams(location.search),m="film",w="";
try{if(q.get("lite")==="1"){m="lite";w="asked"}else{var c=navigator.connection;if(q.get("film")!=="1"&&c&&c.saveData){m="lite";w="save-data"}else{var g=document.createElement("canvas").getContext("webgl2");if(!g){m="lite";w="webgl"}else{var x=g.getExtension("WEBGL_lose_context");x&&x.loseContext()}}}}catch(e){m="lite";w="webgl"}
d.dataset.mode=m;if(w)d.dataset.lite=w})();`;

const fns = new Set<() => void>();

export const siteMode = {
  get: (): SiteMode | null => (document.documentElement.dataset.mode as SiteMode | undefined) ?? null,
  /** On the server, and while hydrating: undecided. */
  getServer: (): SiteMode | null => null,
  reason: (): LiteReason | null => (document.documentElement.dataset.lite as LiteReason | undefined) ?? null,
  subscribe(fn: () => void): () => void {
    fns.add(fn);
    return () => fns.delete(fn);
  },
  /** Give up on the film for this visit. */
  toLite(reason: LiteReason): void {
    const d = document.documentElement;
    if (d.dataset.mode === "lite") return;
    d.dataset.mode = "lite";
    d.dataset.lite = reason;
    fns.forEach((f) => f());
  },
};

/** The film was asked for by name: no speed check, no Save-Data. */
export const filmForced = (): boolean => new URLSearchParams(location.search).get("film") === "1";
