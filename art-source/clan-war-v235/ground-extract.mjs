import sharp from 'sharp';
import { createHash } from 'node:crypto';
import { readFile, mkdir, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';

// Reproduce only the four exact geometric crops. No resizing, retouching,
// recoloring, mirroring, alpha conversion or compositing is performed.
const source = new URL('./ground-atlas-v235.png', import.meta.url);
const runtime = new URL('../../public/game/clan-war/v235/ground/', import.meta.url);
const original = await readFile(source);
const metadata = await sharp(original).metadata();
const { width, height } = metadata;
if (!width || !height || width !== height || width % 2 || height % 2) throw new Error('Expected an even square atlas for four exact quadrants.');
if (metadata.hasAlpha) throw new Error('The requested atlas must be opaque RGB; preserve and inspect any unexpected alpha instead of changing it.');
const hash = (buffer, algorithm = 'sha256') => createHash(algorithm).update(buffer).digest('hex');
const blobSha = buffer => hash(Buffer.concat([Buffer.from(`blob ${buffer.length}\0`), buffer]), 'sha1');
const halfWidth = width / 2, halfHeight = height / 2;
const quadrants = [
  { id: 'ridge', left: 0, top: 0 },
  { id: 'volcanic', left: halfWidth, top: 0 },
  { id: 'ice', left: 0, top: halfHeight },
  { id: 'vessel', left: halfWidth, top: halfHeight },
];
await mkdir(runtime, { recursive: true });
const entries = [], files = [];
for (const { id, left, top } of quadrants) {
  const rectangle = { left, top, width: halfWidth, height: halfHeight };
  const target = new URL(`${id}.png`, runtime);
  await sharp(original).extract(rectangle).png({ compressionLevel: 9 }).toFile(fileURLToPath(target));
  const encoded = await readFile(target), actual = await sharp(encoded).metadata();
  const expectedPixels = await sharp(original).extract(rectangle).raw().toBuffer();
  const actualPixels = await sharp(encoded).raw().toBuffer();
  if (!expectedPixels.equals(actualPixels)) throw new Error(`${id}: crop pixels differ from the original rectangle.`);
  if (actual.width !== halfWidth || actual.height !== halfHeight || actual.hasAlpha) throw new Error(`${id}: unexpected dimensions or transparency.`);
  const file = `public/game/clan-war/v235/ground/${id}.png`;
  const src = `/game/clan-war/v235/ground/${id}.png`;
  entries.push({ id, src, width: halfWidth, height: halfHeight });
  files.push({ id, file, sourceRect: [left, top, halfWidth, halfHeight], width: actual.width, height: actual.height,
    channels: actual.channels, opaque: !actual.hasAlpha, bytes: encoded.length, sha256: hash(encoded), gitBlobSha1: blobSha(encoded),
    cropPixelsEqualSource: true });
}
const sourceAtlas = 'art-source/clan-war-v235/ground-atlas-v235.png';
const manifest = { schema: 'yautja.clan-war-ground-art.v235', sourceAtlas, sourceSize: [width, height], sourceSha256: hash(original),
  projection: 'orthographic-top-down', classification: 'original-project-ground-materials', pixelProcessing: 'geometric-crops-only',
  humanArtValidated: false, canonCertified: false, seamlessRequested: true, seamlessCertified: false, entries };
await writeFile(new URL('../../app/game/data/clanWarGroundArtV235.json', import.meta.url), JSON.stringify(manifest, null, 2) + '\n');
const audit = { generated_on: '2026-12-04', generator: 'built-in image_gen.imagegen',
  source: { file: sourceAtlas, width, height, channels: metadata.channels, opaque: !metadata.hasAlpha, bytes: original.length,
    sha256: hash(original), gitBlobSha1: blobSha(original) },
  promptFile: 'art-source/clan-war-v235/ground-generation-prompt.json',
  extractionScript: 'art-source/clan-war-v235/ground-extract.mjs', extractionEngine: `sharp ${sharp.versions.sharp}`,
  extraction: 'exact four quadrants at the 50-percent axes', pixelRetouching: false, resizing: false, mirroring: false,
  recoloring: false, compositing: false, alphaConversion: false,
  visualInspection: { status: 'agent-inspected', finding: 'Four distinct flat overhead material fields: dusty ridge stone, dark basalt ash, pale frozen tundra, and subtle dark metal plating. No units, props, text, frame or perspective observed.',
    repeatability: 'Each quadrant was requested to repeat independently. Opposing-edge pixel equality and human seam validation are not certified.' },
  humanArtValidated: false, canonCertified: false, files };
await writeFile(new URL('./ground-extraction-audit.json', import.meta.url), JSON.stringify(audit, null, 2) + '\n');
console.log(JSON.stringify(audit, null, 2));
