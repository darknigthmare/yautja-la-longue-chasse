/** Contact sheets of the SPEE catalogue in Chromium.
 * Usage: SPEE_QA_CHROMIUM_PATH=… SPEE_QA_CAPTURE=<dir> node scripts/qa-spee-lineages.mjs <beast|people|plant|snare|titan|landmark|city|work|film|campagne|guerre> [first] [count] [columns] [step] [pose JSON] */
import {mkdir} from 'node:fs/promises';
import {join, resolve} from 'node:path';
import {build} from 'esbuild';
import {chromium} from 'playwright-core';

const [kingdom = 'beast', first = '0', count = '24', columns = '6', step = '1', pose = '{}'] = process.argv.slice(2), output = resolve(process.env.SPEE_QA_CAPTURE || 'work/spee-lineages');
await mkdir(output, {recursive: true});
const {outputFiles} = await build({entryPoints: ['tests/browser/spee-lineages.fixture.ts'], bundle: true, write: false, format: 'iife', target: 'es2022'});
const browser = await chromium.launch({executablePath: process.env.SPEE_QA_CHROMIUM_PATH, args: ['--disable-dev-shm-usage', '--enable-unsafe-swiftshader']});
try {
  const page = await browser.newPage({viewport: {width: 1600, height: 1000}}), errors = [];
  page.on('pageerror', e => errors.push(e.message)); page.on('console', m => { if (m.type() === 'error') errors.push(m.text().slice(0, 1500)); });
  await page.setContent('<!doctype html><body></body>'); await page.addScriptTag({content: outputFiles[0].text});
  const film = kingdom === 'film';
  const made = film ? await page.evaluate(p => window.film(['rodeur', 'griffeur', 'dresse', 'octopode', 'ondoyant', 'bossu', 'galopeur'].map(plan => window.ids('beast').find(id => id.startsWith('beast/' + plan) || id.includes(plan))).filter(Boolean), 300, p), JSON.parse(pose)) : await page.evaluate(([k, a, n, c, s, p]) => { const ids = window.ids(k).filter((_, i) => i >= a && (i - a) % s === 0).slice(0, n); return window.sheet(ids, c, 1600 / c, p); },
    [kingdom, +first, +count, +columns, +step, JSON.parse(pose)]);
  if (errors.length) throw new Error(errors.join('\n'));
  await page.locator('canvas').screenshot({path: join(output, `${kingdom}-${first}.jpg`), type: 'jpeg', quality: 88});
  for (const m of made) console.log(m.id.padEnd(24), String(m.triangles).padStart(6), String(m.took).padStart(6) + ' ms', m.name, '—', m.note);
} finally { await browser.close(); }
