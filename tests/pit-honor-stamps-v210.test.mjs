import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";
import test from "node:test";
import { build } from "esbuild";

const root = fileURLToPath(new URL("../", import.meta.url));
const fixture = await build({
  stdin: {
    contents: `
      import React from "react";
      import { renderToStaticMarkup } from "react-dom/server";
      import PitHonorStamp from "./app/game/PitHonorStamp";
      import { buildPitRewardSlotsV1 } from "./app/game/systems/pitContentAccessV1";
      import { createPitHonorGalleryFixtureV1, PIT_HONORS_QA_OWNER } from "./tests/fixtures/pit-honors-gallery-v1";
      export const slots = (kind) => buildPitRewardSlotsV1(createPitHonorGalleryFixtureV1(kind), PIT_HONORS_QA_OWNER).entries;
      export const picture = (access) => renderToStaticMarkup(React.createElement(PitHonorStamp, { access }));
    `,
    resolveDir: root, loader: "tsx",
  },
  bundle: true, write: false, format: "cjs", platform: "node", jsx: "automatic",
  external: ["react", "react-dom/server", "react/jsx-runtime"],
  plugins: [{ name: "css", setup(builder) {
    builder.onLoad({ filter: /\.module\.css$/ }, () => ({ contents: "export default {};", loader: "js" }));
  } }],
});
const exported = { exports: {} };
new Function("module", "exports", "require", fixture.outputFiles[0].text)(exported, exported.exports, createRequire(import.meta.url));
const { slots, picture } = exported.exports;

test("each chapter and Arcade distinction has its own valid sealed image", () => {
  const seen = new Set();
  for (const { access } of slots("empty")) {
    const markup = picture(access);
    assert.match(markup, /data-display="silhouette"/);
    assert.match(markup, /data-pit-honor-seal="sealed"/);
    const [, src] = markup.match(/<img[^>]* src="([^"]+)"/);
    assert(!seen.has(src));
    seen.add(src);
    const image = readFileSync(root + "public" + src);
    assert.equal(image.subarray(8, 12).toString("ascii"), "WEBP");
  }
  assert.equal(seen.size, 18);
});

test("an earned Arcade distinction opens only that engraving and closed discovery never loads an identifying image", () => {
  const earned = slots("earned");
  assert.equal(earned.filter(({ access }) => picture(access).includes('data-display="revealed"')).length, 1);
  const hunter = earned.find(({ honor }) => honor.earned).access;
  assert.match(picture(hunter), /pit-palette-jungle-hunter-judgment\.webp/);
  assert.match(picture(hunter), /data-pit-honor-seal="open"/);
  for (const discovery of ["secret", "hinted"]) {
    const hidden = picture({ ...hunter, discovery, visual: discovery === "secret" ? "neutral-emblem" : "silhouette", mark: "sealed-clasp" });
    assert.match(hidden, /data-display="neutral-emblem"/);
    assert.doesNotMatch(hidden, /<img|jungle-hunter/);
  }
});
