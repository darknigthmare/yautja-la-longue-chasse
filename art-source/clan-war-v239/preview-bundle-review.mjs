import { build } from 'esbuild';
import { createHash } from 'node:crypto';
import { writeFile } from 'node:fs/promises';
import path from 'node:path';

// Reproducible, memory-only UI compilation. No preview server or browser is started.
const root = process.cwd();
const result = await build({
  absWorkingDir: root,
  stdin: { resolveDir: root, sourcefile: 'v239-preview-entry.tsx', contents: [
    "export { default as Rts } from './app/game/ClanWarRts25dV234';",
    "export { default as Gallery } from './app/game/ClanWarArtGalleryV235';",
    "export { default as Operations } from './app/game/ClanWarOperationsV115';",
  ].join('\n') },
  bundle: true, write: false, platform: 'browser', format: 'esm', target: 'es2022',
  outdir: 'unused-preview-output', jsx: 'automatic', external: ['/game/*'], logLevel: 'silent',
});
const proof = {
  command: 'node art-source/clan-war-v239/preview-bundle-review.mjs',
  scope: 'Browser UI bundle in memory; no server started, no browser/Canvas/FPS claim, not a Next production build',
  warnings: result.warnings.map(item => ({ text: item.text, location: item.location })),
  outputs: result.outputFiles.map(file => ({
    name: path.basename(file.path), bytes: file.contents.byteLength,
    sha256: createHash('sha256').update(file.contents).digest('hex'),
  })),
};
await writeFile(path.join(root, 'art-source/clan-war-v239/validation-preview-build.json'), JSON.stringify(proof, null, 2) + '\n');
console.log(JSON.stringify(proof));
