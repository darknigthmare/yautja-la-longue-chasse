import assert from 'node:assert/strict';
import test from 'node:test';
import { homeworldSceneSsrV78 } from './helpers/homeworld-scene-ssr-v78.mjs';

const source = homeworldSceneSsrV78();
const { createReserveHuntGamepadV3, reserveHuntControlPromptV3 } = source.load('app/game/systems/reserveHuntControlsV3.ts');
const { createReserveHuntControlPulseV2, consumeReserveHuntDivePressV2 } = source.load('app/game/ReserveHuntFieldV2.tsx');
const { DEFAULT_HUNT_GAMEPAD_V112, HUNT_GAMEPAD_LABELS_V112 } = source.load('app/game/systems/huntAccessibilityV112.ts');
const { DEFAULT_CONTROL_BINDINGS } = source.load('app/game/systems/controlBindings.ts');
const mapping = DEFAULT_HUNT_GAMEPAD_V112;

// Render-frequency samples feed the production pulse buffer; the sampler's
// model is the browser's standard Gamepad API, not a physical-controller claim.
function pad(buttons = [], axes = [0, 0], identity = { index: 0, id: 'QA standard controller' }) {
  return { ...identity, mapping: 'standard', connected: true, axes,
    buttons: Array.from({ length: 17 }, (_, index) => ({ pressed: buttons.includes(index), touched: buttons.includes(index), value: buttons.includes(index) ? 1 : 0 })) };
}
function controls() {
  const sampler = createReserveHuntGamepadV3(), pulses = createReserveHuntControlPulseV2();
  let orders = 0, latest = new Set();
  const poll = (value, accepting = true, bindings = mapping) => {
    const sample = sampler.poll(value, bindings, accepting); latest = sample.held;
    for (const action of sample.pressed) { if (action === 'order') orders += 1; else pulses.press(action); }
    return sample;
  };
  poll(pad());
  return { poll, tick: () => pulses.sample(latest), sampler, pulses, get orders() { return orders; } };
}

test('un appui manette aperçu entre deux ticks reste consommé une seule fois', () => {
  const input = controls();
  // Two RAFs occur before the next 30 Hz physics step.
  assert(input.poll(pad([mapping.jump])).pressed.has('jump'));
  input.poll(pad());
  assert(input.tick().has('jump'));
  assert(!input.tick().has('jump'));
});

test('deux fronts courts restent séparés et un maintien conserve la capture', () => {
  const input = controls();
  for (let press = 0; press < 2; press += 1) { input.poll(pad([mapping.interact])); input.poll(pad()); }
  assert(input.tick().has('interact'));
  assert(!input.tick().has('interact'));
  assert(input.tick().has('interact'));
  assert(!input.tick().has('interact'));
  input.poll(pad([mapping.interact]));
  for (let frame = 0; frame < 50; frame += 1) assert(input.tick().has('interact'), 'Une capture maintenue ne reçoit aucune interruption artificielle.');
});

test('un ordre bref est mémorisé sans répétition pendant le maintien', () => {
  const input = controls();
  input.poll(pad([mapping.weaponNext]));
  input.poll(pad([mapping.weaponNext]));
  assert.equal(input.orders, 1);
  input.poll(pad()); input.poll(pad([mapping.weaponNext])); input.poll(pad());
  assert.equal(input.orders, 2);
});

test('direction et attaque brèves conservent leur accord de chute', () => {
  const input = controls();
  input.poll(pad([13, mapping.melee])); input.poll(pad());
  const tick = input.tick();
  assert(tick.has('down') && tick.has('stun'));
  assert.deepEqual(consumeReserveHuntDivePressV2([], false, tick.has('down') && tick.has('stun') ? 'stun' : undefined), { requested: true, dive: 'stun' });
  assert.equal(input.tick().size, 0);
});

test('suspension et reprise exigent un neutre avant toute action maintenue', () => {
  const input = controls();
  input.poll(pad([mapping.jump])); input.sampler.suspend(); input.pulses.clear();
  input.poll(pad([mapping.jump]), false);
  assert.equal(input.tick().size, 0);
  input.poll(pad([mapping.jump]), true);
  assert.equal(input.tick().size, 0);
  input.poll(pad()); input.poll(pad([mapping.jump]));
  assert(input.tick().has('jump'));
});

test('une nouvelle manette déjà enfoncée ne devient pas une commande du joueur', () => {
  const input = controls(), second = { index: 1, id: 'QA replacement controller' };
  const swapped = input.poll(pad([mapping.jump], [1, 0], second));
  assert(swapped.changed); assert.equal(swapped.held.size, 0); assert.equal(swapped.pressed.size, 0);
  input.poll(pad([mapping.jump], [1, 0], second)); assert.equal(input.tick().size, 0);
  input.poll(pad([], [0, 0], second)); input.poll(pad([mapping.jump], [0, 0], second));
  assert(input.tick().has('jump'));
  const disconnected = input.poll(null); assert(disconnected.changed); assert(!disconnected.connected);
  assert(!input.poll(null).changed, 'Le même débranchement ne repause pas à chaque rendu.');
});

test('une première connexion en cours d’appui attend son relâchement', () => {
  const sampler = createReserveHuntGamepadV3();
  assert.equal(sampler.poll(pad([mapping.weapon]), mapping, true).held.size, 0);
  assert.equal(sampler.poll(pad([mapping.weapon]), mapping, true).held.size, 0);
  sampler.poll(pad(), mapping, true);
  assert(sampler.poll(pad([mapping.weapon]), mapping, true).pressed.has('lethal'));
});

test('Start reste un front distinct dans la pause et ne se répète pas', () => {
  const input = controls();
  assert(input.poll(pad([mapping.pause]), false).pausePressed);
  assert(!input.poll(pad([mapping.pause]), false).pausePressed);
  input.poll(pad(), false);
  assert(input.poll(pad([mapping.pause]), false).pausePressed);
});

test('les boutons remappés commandent et nomment les mêmes gestes', () => {
  const input = controls(), rebound = { ...mapping, jump: mapping.melee, melee: mapping.jump };
  assert(input.poll(pad([rebound.jump]), true, rebound).changed);
  assert.equal(input.tick().size, 0, 'Un remapping ne transforme pas le bouton enfoncé en nouveau saut.');
  input.poll(pad(), true, rebound); input.poll(pad([rebound.jump]), true, rebound);
  const tick = input.tick(); assert(tick.has('jump')); assert(!tick.has('stun'));
  assert.equal(reserveHuntControlPromptV3('jump', 'gamepad', DEFAULT_CONTROL_BINDINGS, rebound), HUNT_GAMEPAD_LABELS_V112[rebound.jump]);
  assert.equal(reserveHuntControlPromptV3('stun', 'gamepad', DEFAULT_CONTROL_BINDINGS, rebound), HUNT_GAMEPAD_LABELS_V112[rebound.melee]);
  assert.equal(reserveHuntControlPromptV3('order', 'gamepad', DEFAULT_CONTROL_BINDINGS, rebound), HUNT_GAMEPAD_LABELS_V112[rebound.weaponNext]);
});

test('les invites clavier personnalisées et tactiles gardent leur propre modalité', () => {
  const bindings = { ...DEFAULT_CONTROL_BINDINGS, 'hunt.interact': ['KeyF'] };
  assert.equal(reserveHuntControlPromptV3('interact', 'keyboard', bindings, mapping), 'F');
  assert.equal(reserveHuntControlPromptV3('interact', 'touch', bindings, mapping), 'Interagir');
  assert.equal(reserveHuntControlPromptV3('down', 'gamepad', bindings, mapping), 'Stick ↓');
  assert.equal(reserveHuntControlPromptV3('pause', 'gamepad', bindings, mapping), HUNT_GAMEPAD_LABELS_V112[mapping.pause]);
});

test('les axes invalides et contrôleurs non standard ne créent pas de mouvement', () => {
  const input = controls();
  assert.equal(input.poll(pad([], [NaN, Infinity])).held.size, 0);
  assert.equal(input.tick().size, 0);
  assert(!input.poll({ ...pad([mapping.jump]), mapping: '' }).connected);
  assert.equal(input.tick().size, 0);
});
