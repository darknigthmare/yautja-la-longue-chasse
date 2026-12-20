#!/usr/bin/env node
// Offline build step. One HGT in memory at a time, never an assembled world raster.
import { createHash } from 'node:crypto';
import { closeSync, openSync, readFileSync, readdirSync, renameSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { basename, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { parseArgs } from 'node:util';
import { readHGT } from '../app/game/spee/hgt.ts';

const cells = 120, halo = 8, side = cells + 1 + 2 * halo;
const defaultOutput = fileURLToPath(new URL('../app/game/spee/data/planetDEM.json', import.meta.url));

function files(path) {
  if (!statSync(path).isDirectory()) return [path];
  return readdirSync(path, { withFileTypes: true })
    .filter(entry => entry.isDirectory() || (entry.isFile() && /\.hgt$/i.test(entry.name)))
    .flatMap(entry => files(join(path, entry.name)));
}

// A zero varint introduces a run of unchanged heights. Otherwise subtract
// one and undo zigzag to obtain the signed difference from the previous post.
function block(raw, size, x, y) {
  const bytes = Buffer.allocUnsafe(side * side * 3);
  let length = 0, last = 0, repeat = 0;
  function put(n) {
    while (n >= 128) {
      bytes[length++] = 128 | (n & 127);
      n >>>= 7;
    }
    bytes[length++] = n;
  }
  for (let j = 0; j < side; j++) {
    const row = Math.max(0, Math.min(size - 1, y + j - halo)) * size;
    for (let i = 0; i < side; i++) {
      const col = Math.max(0, Math.min(size - 1, x + i - halo));
      const height = raw.readInt16BE((row + col) * 2);
      if (height === last) { repeat++; continue; }
      if (repeat) { put(0); put(repeat); repeat = 0; }
      const delta = height - last;
      put(((delta << 1) ^ (delta >> 31)) + 1);
      last = height;
    }
  }
  if (repeat) { put(0); put(repeat); }
  return bytes.toString('base64', 0, length);
}

function tile(path, seen) {
  const raw = readFileSync(path);
  const buffer = raw.byteLength === raw.buffer.byteLength ? raw.buffer : Uint8Array.from(raw).buffer;
  const { id } = readHGT(buffer, basename(path));
  const south = Number(id.slice(1, 3)) * (id[0] === 'N' ? 1 : -1);
  const west = Number(id.slice(4)) * (id[3] === 'E' ? 1 : -1);
  const key = south * 360 + west;
  if (seen.has(key)) throw new Error('Dalle HGT en double pour ' + id);
  seen.add(key);
  const samplesPerDegree = Math.sqrt(raw.length / 2) - 1;
  const sha256 = createHash('sha256').update(raw).digest('hex');
  const blocks = [];
  for (let y = 0; y < samplesPerDegree; y += cells) {
    for (let x = 0; x < samplesPerDegree; x += cells) {
      blocks.push(block(raw, samplesPerDegree + 1, x, y));
    }
  }
  return { id, south, west, samplesPerDegree, sha256, blocks };
}

export function packDEM(args) {
  const { values, positionals } = parseArgs({
    args,
    options: {
      output: { type: 'string', default: defaultOutput },
      source: { type: 'string', default: 'HGT' },
      credit: { type: 'string', default: '' },
      datum: { type: 'string', default: 'EGM96' },
      empty: { type: 'boolean' },
    },
    allowPositionals: true,
  });
  const targets = positionals.flatMap(files).sort();
  const output = resolve(values.output);
  if (!/\.json$/i.test(output)) throw new Error('Destination .json attendue');
  if (values.empty ? positionals.length : !targets.length) {
    throw new Error('Indiquer un dossier de fichiers .hgt ou --empty seul');
  }
  const credit = values.credit.trim(), source = values.source.trim(), datum = values.datum;
  if (!source || (!credit && targets.length)) throw new Error('Source et --credit obligatoires pour les tuiles HGT');
  if (!['EGM96', 'EGM2008'].includes(datum)) throw new Error('Datum attendu EGM96 ou EGM2008');
  const meta = { format: 'spee-dem-v1', cells, halo, source, datum, credit };
  const temp = output + '.' + process.pid + '.tmp';
  const file = openSync(temp, 'wx');
  const seen = new Set();
  try {
    try {
      writeFileSync(file, JSON.stringify(meta).slice(0, -1) + ',"tiles":[');
      for (const path of targets) {
        const separator = seen.size ? ',\n' : '';
        writeFileSync(file, separator + JSON.stringify(tile(path, seen)));
      }
      writeFileSync(file, ']}\n');
    } finally {
      closeSync(file);
    }
    renameSync(temp, output);
    return targets.length + ' dalle(s) HGT, ' + statSync(output).size + ' octets dans ' + output;
  } finally {
    rmSync(temp, { force: true });
  }
}

if (import.meta.main) {
  try {
    console.log(packDEM(process.argv.slice(2)));
  } catch (error) {
    console.error(error.message);
    process.exitCode = 1;
  }
}
