import assert from 'node:assert/strict';
import test from 'node:test';
import { homeworldSceneSsrV78 } from './helpers/homeworld-scene-ssr-v78.mjs';

const modules = homeworldSceneSsrV78();
const { reserveCaptivityCueV6 } = modules.load('app/game/systems/reserveCaptivityCueV6.ts');
const { drawReserveHuntArtV5 } = modules.load('app/game/systems/reserveHuntArtCanvasV5.ts');
const { reserveCaptureDefinitionV2 } = modules.load('app/game/systems/reserveCaptureCatalogueV2.ts');
const profile = reserveCaptureDefinitionV2('hunt-ecology-v8', 'oseris-iv--amber-jaw-stalker');
const nativeImage = Object.freeze({ complete: true, naturalWidth: 1536, naturalHeight: 192 });
const body = Object.freeze({ x: 90, y: 80, width: 120, height: 94, alpha: .8 });
const bank = Object.freeze({ [profile.art.src]: nativeImage });
const input = (pose, extra = {}) => ({ art: profile.art, pose, facing: 1, tick: 40, ...extra });
function context() {
  const calls = [], stack = [];
  const ctx = { calls, globalAlpha: .5, shadowColor: '#123456', shadowBlur: 7, shadowOffsetX: 2, shadowOffsetY: 3,
    globalCompositeOperation: 'source-over', getTransform: () => ({ a: 2, b: 0, c: 0, d: 2 }),
    save() { stack.push({ globalAlpha: this.globalAlpha, shadowColor: this.shadowColor, shadowBlur: this.shadowBlur,
      shadowOffsetX: this.shadowOffsetX, shadowOffsetY: this.shadowOffsetY }); calls.push(['save']); },
    restore() { Object.assign(this, stack.pop()); calls.push(['restore']); },
    translate(...args) { calls.push(['translate', ...args]); }, scale(...args) { calls.push(['scale', ...args]); },
    drawImage(...args) { calls.push(['drawImage', args, { alpha: this.globalAlpha, color: this.shadowColor,
      blur: this.shadowBlur, offset: [this.shadowOffsetX, this.shadowOffsetY], composite: this.globalCompositeOperation }]); },
  };
  return ctx;
}

test('only restrained and stasis poses receive a fixed presentation cue', () => {
  for (const pose of ['idle', 'walk', 'attack', 'hurt', 'dead', 'unknown']) assert.equal(reserveCaptivityCueV6(pose), null);
  for (const pose of ['restrained', 'stasis']) {
    assert.equal(reserveCaptivityCueV6(pose).state, pose);
    assert.equal(reserveCaptivityCueV6(pose, false), null, 'sensor-only or hidden callers can deny the cue');
  }
});

test('the captive cue draws its exact source once with unchanged crop, proportions and feet', () => {
  for (const pose of ['restrained', 'stasis']) for (const facing of [-1, 1]) {
    const request = Object.freeze(input(pose, { facing })), before = JSON.stringify(request);
    const original = drawReserveHuntArtV5(context(), { ...request, captivityCue: false }, bank, body);
    const ctx = context(), actual = drawReserveHuntArtV5(ctx, request, bank, body);
    assert.deepEqual({ ...actual, captivityCue: null }, original);
    assert.equal(actual.captivityCue, pose);
    assert.equal(actual.frameIndex, 4, 'living captivity never selects death');
    assert.equal(ctx.calls.filter(call => call[0] === 'drawImage').length, 1);
    const [, args, style] = ctx.calls.find(call => call[0] === 'drawImage');
    assert.equal(args[0], nativeImage);
    assert.deepEqual(args.slice(1, 5), [1024, 0, 256, 192]);
    assert.equal(style.alpha, .4, 'the caller’s visibility alpha is multiplied, never overridden');
    assert.equal(style.composite, 'source-over');
    assert.deepEqual(style.offset, [0, 0]);
    assert.equal(style.blur, reserveCaptivityCueV6(pose).radius * 4, 'the two-times device transform is respected');
    assert.equal(JSON.stringify(request), before);
  }
});

test('a sensor outline opt-out keeps the prior Canvas rendering and the cue does not leak to later actors', () => {
  const ctx = context(), before = { alpha: ctx.globalAlpha, color: ctx.shadowColor, blur: ctx.shadowBlur,
    x: ctx.shadowOffsetX, y: ctx.shadowOffsetY };
  drawReserveHuntArtV5(ctx, input('stasis'), bank, body);
  assert.deepEqual({ alpha: ctx.globalAlpha, color: ctx.shadowColor, blur: ctx.shadowBlur,
    x: ctx.shadowOffsetX, y: ctx.shadowOffsetY }, before);
  for (const request of [input('stasis', { captivityCue: false }), input('idle'), input('dead')]) {
    const result = drawReserveHuntArtV5(ctx, request, bank, body);
    assert.equal(result.captivityCue, null);
    assert.equal(ctx.calls.filter(call => call[0] === 'drawImage').at(-1)[2].color, before.color);
  }
});

test('an absent source and server render do not fabricate a captive outline', () => {
  const ctx = context();
  assert.equal(drawReserveHuntArtV5(ctx, input('stasis'), {}, body), null);
  assert.deepEqual(ctx.calls, []);
  const html = modules.render('app/game/ReserveHuntActorArtV5.tsx', input('stasis'));
  assert.doesNotMatch(html, /data-reserve-captive-cue=/, 'the original image must actually decode before its alpha receives the cue');
  assert.doesNotMatch(html, /drop-shadow/);
});

test('pause/reduced-motion ticks cannot pulse or change the captive cue', () => {
  const requests = [0, 15, 30, 600].flatMap(tick => [false, true].map(reducedMotion => input('stasis', { tick, reducedMotion })));
  const reports = requests.map(request => drawReserveHuntArtV5(context(), request, bank, body));
  for (const report of reports) assert.deepEqual(report, reports[0]);
});
