#!/usr/bin/env node
/** Continuous equipment filter on native Web Audio; no campaign/UI completion claim. */
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { dirname, extname, relative, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { build, stop } from 'esbuild';
import { chromium } from 'playwright-core';

const root = fileURLToPath(new URL('../', import.meta.url));
const output = resolve(process.env.QA_YAUTJA_LIVE_MASK_V283_OUT ??
  resolve(root, 'production/phg-mimicry-arsenal-20261210/v283/audio/native-live-mask.json'));
const sha = bytes => createHash('sha256').update(bytes).digest('hex'), sources = {}, errors = [];
const bundle = await build({ stdin: { contents: `
  export {GameAudio} from './app/game/sound';
  export {YautjaVocalAudio} from './app/game/systems/yautjaVocalAudio';
  export {attachHuntVocalReceipt, sampleHuntFace} from './app/game/huntFacePerformance';
`, resolveDir: root, loader: 'ts' }, bundle: true, write: false, format: 'iife', platform: 'browser',
  globalName: 'M', logLevel: 'silent', define: { 'process.env.NODE_ENV': '"production"' },
  plugins: [{ name: 'native-source-digests', setup(builder) {
    builder.onLoad({ filter: /\.(?:ts|json)$/ }, async args => {
      if (!args.path.startsWith(root) || args.path.includes('node_modules')) return;
      const contents = await readFile(args.path); sources[relative(root, args.path)] = sha(contents);
      return { contents, loader: extname(args.path).slice(1) };
    });
  } }],
});
stop(); sources['scripts/qa-yautja-live-mask-v283.mjs'] = sha(await readFile(fileURLToPath(import.meta.url)));
const report = { schemaVersion: 1, recordedAtUtc: new Date().toISOString(), sources,
  scope: 'Native YautjaVocalAudio and GameSceneAudio, unchanged GameAudio effects bus, real Web Audio after a trusted click; continuous mask, independent world filter and receipt-driven face. Controlled signal, not the Hunt/Isles UI.',
  signal: 'One diagnostic AudioBuffer containing 300 Hz and 5000 Hz tones exercises the native recorded-take path. It is not game or film audio and is not saved into the asset catalog. A separate growl exercises the existing original synthesis.',
  bundleSha256: sha(bundle.outputFiles[0].contents), checks: [], errors, passed: false };
let browser;
try {
  browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH ?? '/tmp/chromium',
    headless: true, args: ['--no-sandbox', '--disable-dev-shm-usage'] });
  report.browser = browser.version(); const page = await browser.newPage();
  page.on('pageerror', error => errors.push(error.message));
  const bootstrap = () => {
    const audio = new M.GameAudio({ manifestUrl: '/audio/manifest.json' });
    document.querySelector('button').onclick = () => audio.unlock();
    globalThis.proof = { audio, cold: { activated: navigator.userActivation.hasBeenActive, contextCreated: audio.context !== null } };
  };
  await page.route('**/*', route => {
    const url = new URL(route.request().url());
    if (url.pathname === '/audio/manifest.json') return route.fulfill({ contentType: 'application/json',
      body: JSON.stringify({ schemaVersion: 1, version: 'live-mask-diagnostic', entries: [] }) });
    if (url.pathname === '/') return route.fulfill({ contentType: 'text/html', body:
      '<!doctype html><html lang="fr"><meta charset="utf-8"><title>Masque et voix</title><button>Activer le son</button><script>' +
      bundle.outputFiles[0].text + '\n(' + bootstrap.toString() + ')();</script></html>' });
    return route.fulfill({ status: 404 });
  });
  await page.goto('http://yautja-live-mask-v283.invalid/'); report.cold = await page.evaluate(() => globalThis.proof.cold);
  await page.getByRole('button', { name: 'Activer le son', exact: true }).click();
  await page.waitForFunction(() => globalThis.proof.audio.context?.state === 'running');
  report.observed = await page.evaluate(async () => {
    const { audio } = globalThis.proof, context = audio.context;
    const wait = ms => new Promise(resolve => setTimeout(resolve, ms));
    const buffer = context.createBuffer(1, context.sampleRate * 4, context.sampleRate), values = buffer.getChannelData(0);
    for (let i = 0; i < values.length; i++) values[i] = .2 * (Math.sin(2 * Math.PI * 300 * i / context.sampleRate) + Math.sin(2 * Math.PI * 5000 * i / context.sampleRate));
    const channel = new M.YautjaVocalAudio({ graph: () => context.state === 'running' ? { context, effects: audio.effects } : null,
      unlock: () => audio.unlock(), sample: id => id === 'yautja-roar-01' ? buffer : null });
    const analyser = context.createAnalyser(); analyser.fftSize = 4096; analyser.smoothingTimeConstant = 0;
    const sink = context.createGain(); sink.gain.value = 0; analyser.connect(sink); sink.connect(context.destination);
    audio.effects.connect(analyser);
    const identity = () => [...channel.voices].map(voice => voice.source);
    const sameSources = expected => { const current = identity(); return current.length === expected.length && current.every((source, i) => source === expected[i]); };
    const spectrum = () => {
      const bins = new Float32Array(analyser.frequencyBinCount); analyser.getFloatFrequencyData(bins);
      const energy = hz => {
        const k = Math.round(hz / context.sampleRate * analyser.fftSize);
        return Math.max(...bins.slice(k - 2, k + 3).map(value => 10 ** (value / 20)));
      };
      const pcm = new Float32Array(analyser.fftSize); analyser.getFloatTimeDomainData(pcm);
      return { low300: energy(300), high5000: energy(5000), rms: Math.sqrt(pcm.reduce((s, v) => s + v * v, 0) / pcm.length) };
    };
    const faceOwner = {}, receipt = channel.cue('roar', { maskClosed: false, variant: 0, gain: .6, pan: 0, lowpassHz: null });
    M.attachHuntVocalReceipt(faceOwner, receipt); const recordedSources = identity();
    const sample = () => ({ ...spectrum(), age: receipt.time(), sourceCount: channel.voices.size,
      sameSources: sameSources(recordedSources), maskCutoff: channel.spatialOutput?.voiceLowpass?.frequency.value ?? context.sampleRate / 2,
      wallCutoff: channel.spatialOutput?.lowpass?.frequency.value ?? null,
      face: M.sampleHuntFace(faceOwner, { now: performance.now() / 1000, morph: 'classic', reduceMotion: true }).cue });
    sample(); await wait(160); const open = sample();
    channel.setMaskClosed(true); await wait(160); const closed = sample();
    channel.setMaskClosed(false); await wait(160); const reopened = sample();
    channel.setSpatial(.6, 0, 1100); channel.setMaskClosed(true); await wait(160); const both = sample();
    channel.setMaskClosed(false); await wait(160); const wallOnly = sample();
    channel.setSpatial(.6, 0, null); await wait(160); const cleared = sample();
    const sameBuffer = recordedSources[0].buffer === buffer;
    channel.stop(); await wait(150); const stopped = { age: receipt.time(), voices: channel.voices.size, rms: spectrum().rms };
    channel.setMaskClosed(true); channel.setMaskClosed(false); const afterSilentChange = channel.voices.size;
    const growl = channel.cue('growl', { maskClosed: false }), growlSources = identity();
    M.attachHuntVocalReceipt(faceOwner, growl); await wait(100);
    channel.setMaskClosed(true); await wait(100);
    const synth = { source: growl.source, age: growl.time(), sourceCount: growlSources.length,
      sameSources: sameSources(growlSources), cutoff: channel.spatialOutput?.voiceLowpass?.frequency.value,
      rms: spectrum().rms, face: M.sampleHuntFace(faceOwner, { now: performance.now() / 1000, morph: 'classic', reduceMotion: true }).cue };
    channel.dispose(); channel.setMaskClosed(false); audio.dispose(); analyser.disconnect(); sink.disconnect();
    return { sampleRate: context.sampleRate, source: receipt.source, sameBuffer, open, closed, reopened, both, wallOnly, cleared,
      stopped, afterSilentChange, synth, disposedAge: growl.time(), disposedVoices: channel.voices.size };
  });
  const r = report.observed, check = (name, pass) => report.checks.push({ name, pass: !!pass });
  check('native audio requires the real activation click', !report.cold.activated && !report.cold.contextCreated);
  check('the recorded diagnostic signal is audible and keeps its actual source buffer', r.source === 'recording' && r.sameBuffer && r.open.low300 > 1e-4 && r.open.high5000 > 1e-4);
  check('putting on a mask attenuates the measured high-frequency component', r.closed.maskCutoff === 1050 && r.closed.high5000 < r.open.high5000 * .1 && r.closed.low300 > r.open.low300 * .65);
  check('removing the same mask restores the measured high frequencies within the same take', r.reopened.maskCutoff === r.sampleRate / 2 && r.reopened.high5000 > r.closed.high5000 * 5 && r.reopened.high5000 > r.open.high5000 * .8);
  check('mask changes keep the same native source, receipt duration and advancing face', [r.open, r.closed, r.reopened, r.both, r.wallOnly, r.cleared].every(v => v.sameSources && v.sourceCount === 1 && v.face === 'roar') && r.open.age < r.closed.age && r.closed.age < r.reopened.age && r.reopened.age < r.cleared.age);
  check('taking off the mask leaves world obstruction in place', r.both.maskCutoff === 1050 && r.both.wallCutoff === 1100 && r.wallOnly.maskCutoff === r.sampleRate / 2 && r.wallOnly.wallCutoff === 1100 && r.wallOnly.high5000 < r.reopened.high5000 * .1);
  check('opening the path restores the voice independently of the mask', r.cleared.wallCutoff === r.sampleRate / 2 && r.cleared.high5000 > r.wallOnly.high5000 * 5);
  check('stop consumes the recording and silent equipment changes never replay it', r.stopped.age === null && r.stopped.voices === 0 && r.stopped.rms < 1e-8 && r.afterSilentChange === 0);
  check('original growl synthesis also accepts a mask without restarting any source', r.synth.source === 'synth' && r.synth.sourceCount > 1 && r.synth.sameSources && r.synth.cutoff === 1050 && r.synth.age > .1 && r.synth.rms > 1e-7 && r.synth.face === 'growl');
  check('disposal consumes the final receipt and releases every native source', r.disposedAge === null && r.disposedVoices === 0);
  report.changedDuringRun = [];
  for (const [file, hash] of Object.entries(sources)) if (sha(await readFile(resolve(root, file))) !== hash) report.changedDuringRun.push(file);
  check('all measured source bytes stayed stable and the browser reported no error', !report.changedDuringRun.length && !errors.length);
  report.passed = report.checks.every(v => v.pass);
} catch (error) { report.failure = String(error.stack ?? error); }
finally { await browser?.close(); await mkdir(dirname(output), { recursive: true }); await writeFile(output, JSON.stringify(report, null, 2) + '\n'); }
console.log(JSON.stringify({ output, passed: report.passed, checks: report.checks, failure: report.failure }, null, 2));
assert.ok(report.passed, 'native live-mask qualification failed; inspect retained evidence');
