import assert from "node:assert/strict";
import { access } from "node:fs/promises";
import { createRequire } from "node:module";
import test from "node:test";
import { fileURLToPath } from "node:url";
import { runInNewContext } from "node:vm";
import { build } from "esbuild";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";

test("le registre terrestre présente les protocoles de l’Adjutant sans émettre de commande", async () => {
  const compiled = await build({
    stdin: {
      contents: 'export { EarthFieldRegistry } from "./EarthFieldPanel"; export { createEarthFieldJournal } from "./systems/earthFieldJournal";',
      resolveDir: fileURLToPath(new URL("../app/game/", import.meta.url)),
    },
    bundle: true, write: false, platform: "node", format: "cjs", jsx: "automatic",
    outfile: "earth-manual-qa.cjs", external: ["react", "react/jsx-runtime", "/game/*"],
    logLevel: "silent",
  });
  const mod = { exports: {} };
  runInNewContext(compiled.outputFiles.find(file => file.path.endsWith(".cjs")).text, {
    module: mod, exports: mod.exports, require: createRequire(import.meta.url), TextEncoder, TextDecoder,
  });
  const { EarthFieldRegistry, createEarthFieldJournal } = mod.exports;
  for (const rank of ["blooded", "adjutant", "elite", "elder"]) {
    const html = renderToStaticMarkup(createElement(EarthFieldRegistry, {
      admission: { rank, era: "E3" }, journal: createEarthFieldJournal(), priorSurveys: [], blocked: false,
      onOrder: () => { assert.fail("le manuel a envoyé un ordre"); },
    }));
    const manual = html.match(/<details[^>]*data-earth-field-manual[^>]*>([\s\S]*?)<\/details>/)?.[1];
    if (rank === "blooded") { assert.equal(manual, undefined); continue; }
    assert.ok(manual);
    assert.doesNotMatch(manual, /<(button|input|meter)\b/);
    const paths = [...manual.matchAll(/src="(\/game\/interface\/v211\/terre-protocoles\/[^"]+)"/g)].map(match => match[1]);
    assert.deepEqual(paths.map(path => path.split("/").at(-1)), [
      "suivre.webp", "attendre.webp", "encercler.webp", "cacher.webp", "cocon.webp", "reine.webp", "propagation.webp",
    ]);
    await Promise.all(paths.map(path => access(new URL("../public" + path, import.meta.url))));
  }
});
