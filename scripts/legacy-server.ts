/**
 * Serves legacy/ (read-only reference) over HTTP so its deck can be driven next to the new one.
 * Used by scripts/parity.ts and, run directly, by the Playwright suite's webServer:
 *
 *   pnpm exec tsx scripts/legacy-server.ts    # port LEGACY_PORT, default 4310
 */
import { readFile } from "node:fs/promises";
import { createServer, type Server } from "node:http";
import { extname, join, normalize, resolve } from "node:path";

const DIR = join(resolve(__dirname, ".."), "legacy");
const TYPES: Record<string, string> = { ".html": "text/html; charset=utf-8", ".js": "text/javascript", ".css": "text/css" };

export function serveLegacy(port: number): Promise<Server> {
  const server = createServer(async (req, res) => {
    const path = normalize(decodeURIComponent((req.url ?? "/").split("?")[0]));
    const file = join(DIR, path === "/" ? "index.html" : path);
    if (!file.startsWith(DIR)) {
      res.writeHead(403).end();
      return;
    }
    try {
      const body = await readFile(file);
      res.writeHead(200, { "content-type": TYPES[extname(file)] ?? "application/octet-stream" }).end(body);
    } catch {
      res.writeHead(404).end();
    }
  });
  return new Promise((ok) => server.listen(port, () => ok(server)));
}

if (require.main === module) {
  const port = Number(process.env.LEGACY_PORT ?? 4310);
  void serveLegacy(port).then(() => console.log(`legacy deck on http://localhost:${port}/index.html`));
}
