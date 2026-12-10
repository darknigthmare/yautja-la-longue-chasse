/** Delivery-only host for the real GameClient. No reducer, scene or save handler
 * is replaced. A split/minified bundle avoids loading the entire Vite module
 * graph into Chromium while checking full reloads on constrained QA machines.
 * This is not a Next production-build or framework-hydration qualification. */
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { createServer } from "node:http";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { build, stop } from "esbuild";
import postcss from "postcss";
import tailwind from "@tailwindcss/postcss";
import { readPublicAssetV252 } from "../lib/read-public-asset-v252.mjs";

export async function playerProstheticsBrowserHostV1(root, output) {
  const directory = path.join(output, "bundle");
  await mkdir(directory, { recursive: true });
  const entry = `import {createElement} from 'react';
import {createRoot} from 'react-dom/client';
import GameClient from './app/game/GameClient';
import './app/globals.css';
createRoot(document.getElementById('root')).render(createElement(GameClient));`;
  let built;
  try {
    built = await build({ absWorkingDir: root, stdin: { contents: entry, resolveDir: root, loader: "jsx" },
      bundle: true, write: true, format: "esm", splitting: true, platform: "browser", jsx: "automatic",
      minify: true, target: "es2022", outdir: directory, entryNames: "gameclient", chunkNames: "chunks/[name]-[hash]",
      metafile: true, logLevel: "error", external: ["/game/*"],
      alias: { "next/link": path.join(root, "desktop/LocalLink.tsx") },
      define: { "process.env.NODE_ENV": '"production"' }, plugins: [{ name: "original-global-css", setup(builder) {
        // The repository intentionally has BiomaskEditions.tsx and
        // biomaskEditions.ts. Bind the exact data import before esbuild probes
        // extensions with a case-insensitive directory lookup.
        builder.onResolve({ filter: /^\.\/biomaskEditions$/ }, args => ({ path: path.resolve(args.resolveDir, "biomaskEditions.ts") }));
        builder.onLoad({ filter: /\/app\/globals\.css$/ }, async args => ({ loader: "css", resolveDir: path.dirname(args.path),
          contents: (await postcss([tailwind({ base: root })]).process(await readFile(args.path, "utf8"), { from: args.path })).css }));
      } }],
    });
  } finally { stop(); }
  const sources = [...new Set(Object.keys(built.metafile.inputs)
    .map(file => file.replace(/ with \{[^}]*\}$/, ""))
    .filter(file => file.startsWith("app/") || file.startsWith("content/")))];
  const inputSha256 = Object.fromEntries(await Promise.all(sources.map(async file => [file,
    createHash("sha256").update(await readFile(path.resolve(root, file))).digest("hex")])));
  await writeFile(path.join(output, "source-binding.json"), JSON.stringify({
    runtime: "original GameClient, split/minified esbuild, production React, original PostCSS output",
    inputSha256, limitations: ["No Next routing, server rendering or hydration is exercised.",
      "The manual keyboard clan itinerary does not qualify Homeworld worker-driven navigation."],
  }, null, 2));
  const mime = { ".js": "text/javascript", ".css": "text/css", ".json": "application/json", ".png": "image/png",
    ".webp": "image/webp", ".jpg": "image/jpeg", ".svg": "image/svg+xml", ".woff2": "font/woff2", ".ogg": "audio/ogg", ".wav": "audio/wav" };
  const html = '<!doctype html><html lang="fr"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Yautja — reconstruction QA</title><link rel="stylesheet" href="/gameclient.css"></head><body><div id="root"></div><script type="module" src="/gameclient.js"></script></body></html>';
  const server = createServer(async (request, response) => {
    try {
      const pathname = decodeURIComponent(new URL(request.url ?? "/", "http://127.0.0.1").pathname);
      if (pathname === "/") { response.writeHead(200, { "Content-Type": "text/html; charset=utf-8" }).end(html); return; }
      if (pathname === "/favicon.ico") { response.writeHead(204).end(); return; }
      const base = pathname === "/gameclient.js" || pathname === "/gameclient.css" || pathname.startsWith("/chunks/")
        ? directory : path.join(root, "public");
      const file = path.resolve(base, `.${pathname}`);
      assert(file.startsWith(base + path.sep));
      // Sparse checkouts serve the exact tracked public blob when it is not
      // materialized locally. No stand-in texture or gameplay module is used.
      const bytes = base === directory ? await readFile(file) : readPublicAssetV252(root, pathname);
      if (!bytes) { response.writeHead(404).end(); return; }
      response.writeHead(200, { "Content-Type": mime[path.extname(file)] ?? "application/octet-stream", "Cache-Control": "no-store" })
        .end(bytes);
    } catch { response.writeHead(404).end(); }
  });
  await new Promise((resolve, reject) => { server.once("error", reject); server.listen(0, "127.0.0.1", resolve); });
  return { origin: `http://127.0.0.1:${server.address().port}`, close: () => new Promise((resolve, reject) => {
    server.closeAllConnections(); server.close(error => error ? reject(error) : resolve());
  }) };
}
