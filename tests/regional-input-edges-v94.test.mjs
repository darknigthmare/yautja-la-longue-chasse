import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { runInNewContext } from 'node:vm';
import test from 'node:test';
import ts from 'typescript';
import {homeworldSceneSsrV78} from './helpers/homeworld-scene-ssr-v78.mjs';
const {homeworldYouthDirectionV74} = homeworldSceneSsrV78().load('app/game/systems/homeworldYouthMotionV74.ts');
import { createHomeworldGamepadState, stepHomeworldGamepad } from '../app/game/systems/homeworldInput.ts';

// Execute each production RAF callback with the real input model. The world-step
// boundary records consumed inputs; this does not pretend to traverse a village.
async function productionLoop(kind) {
  const path = `../app/game/${kind === 'passage' ? 'HomeworldPassageV67' : 'HomeworldRegionV68'}.tsx`;
  const source = await readFile(new URL(path, import.meta.url), 'utf8');
  const tree = ts.createSourceFile(path, source, ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX);
  const callbacks = []; let publisher;
  function visit(node) {
    if (ts.isVariableDeclaration(node) && node.name.getText(tree) === 'publishState') publisher = node.initializer.arguments[0];
    if (ts.isCallExpression(node) && node.expression.getText(tree) === 'useEffect' &&
        node.arguments[0]?.getText(tree).includes('stepHomeworldGamepad')) callbacks.push(node.arguments[0]);
    ts.forEachChild(node, visit);
  }
  visit(tree); assert.equal(callbacks.length, 1, 'exactly one live polling effect');
  if (kind === 'region') assert(publisher, 'Execute the real motion/state publication callback');
  return ts.transpileModule(`${kind === 'region' ? `const publishState = ${publisher.getText(tree)};` : ''} const effect = ${callbacks[0].getText(tree)}; effect;`, {
    compilerOptions: { target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.None },
  }).outputText;
}
const callbacks = { passage: await productionLoop('passage'), region: await productionLoop('region') };
function fixture(kind) {
  const actor = { x: 10, y: 10 }, current = { current: { tick: 1, actor, status: kind === 'passage' ? 'travelling' : 'walking', zone: 'passage' } };
  const paused = { current: false }, padState = { current: createHomeworldGamepadState() };
  const controller = { id: 'qa-pad', index: 0, connected: true, axes: [0, 0], buttons: Array.from({length:16},()=>({pressed:false})) };
  const inputs = [], published = [], motion = [], frames = new Map(); let nextId = 0;
  const interact = { current: false }, held = { current: new Set() }, touch = { current: new Set() };
  // The region loop also queues the Speeder's cargo control.
  const cargo = { current: false }, padCargoHeld = { current: false };
  const clear = () => { interact.current = cargo.current = padCargoHeld.current = false; held.current.clear(); touch.current.clear(); padState.current = createHomeworldGamepadState(); };
  const step = (value, input) => { inputs.push({ ...input }); return { ...value, tick: value.tick + 1 }; };
  const env = {
    createHomeworldGamepadState, stepHomeworldGamepad, homeworldYouthDirectionV74, regionId: 'ash-marches',
    youthTravel: { current: { distance: 0, direction: 'e' } },
    setYouthMotion(value) { motion.push(value); },
    navigator: { getGamepads: () => [controller] },
    document: { hidden: false, hasFocus: () => true, querySelector: () => null },
    requestAnimationFrame: cb => { frames.set(++nextId, cb); return nextId; },
    cancelAnimationFrame: id => frames.delete(id),
    latest: { current: { suspended: false, save: { settings: { controlBindings: {} } } } },
    readyRef: { current: true }, codexRef: { current: false },
    stateRef: current, current, pausedRef: paused, pauseRef: paused, pad: padState, gamepad: padState,
    held, touch, interact, cargo, padCargoHeld, matchesControlAction: () => false,
    canEnterHomeworldPassageV67: () => ({allowed:true}), canEnterHomeworldRegionV68: () => ({allowed:true}),
    stepHomeworldPassageV67: step, stepHomeworldRegionV68: step,
    homeworldRegionInteractionV68: () => null, bibleCulturalNearbyV86: () => false,
    nearestVillageActivityV70: () => null, nearestHomeworldVillageResidentV69: () => null,
    regionInteractionDialogueV68: () => '', setState(value) { published.push(value); }, persist: () => true,
    field: () => true, freeze: clear, leave: clear, openBible: clear,
    pause: () => { clear(); paused.current = true; }, resume: () => { clear(); paused.current = false; },
  };
  const cleanup = runInNewContext(callbacks[kind], env)();
  return { env, controller, inputs, published, motion, clear, cleanup,
    tick(now) { const batch = [...frames]; frames.clear(); for (const [, cb] of batch) cb(now); assert.equal(frames.size, 1); },
    confirms() { return inputs.filter(i => i.interact).length; },
  };
}
for (const kind of ['passage', 'region']) {
  test(`${kind}: an A edge between simulation ticks is queued until the next step`, () => {
    const f=fixture(kind);try {
      f.tick(1); f.controller.buttons[0].pressed=true; f.tick(7);
      assert.equal(f.inputs.length,0,'no physics step on the high-frequency frame');
      f.controller.buttons[0].pressed=false; f.tick(21);f.tick(41);
      assert.equal(f.confirms(),1,'the short gamepad press is not discarded');
    }finally{f.cleanup();}
  });
  test(`${kind}: one A press is not repeated in multiple catch-up steps`, () => {
    const f=fixture(kind);try {
      f.tick(1); f.controller.buttons[0].pressed=true; f.tick(51);
      assert(f.inputs.length>=2,'low refresh frame executes several simulation steps');
      assert.equal(f.confirms(),1);f.tick(101);assert.equal(f.confirms(),1,'held A never repeats');
    }finally{f.cleanup();}
  });
  test(`${kind}: a queued interaction is discarded when the scene is suspended`, () => {
    const f=fixture(kind);try {
      f.tick(1);f.controller.buttons[0].pressed=true;f.tick(7);
      f.env.latest.current.suspended=true;f.tick(8);
      f.env.latest.current.suspended=false;f.controller.buttons[0].pressed=false;f.tick(28);f.tick(48);
      assert.equal(f.confirms(),0);f.controller.buttons[0].pressed=true;f.tick(68);assert.equal(f.confirms(),1);
    }finally{f.cleanup();}
  });
  test(`${kind}: keyboard and gamepad on the same step coalesce as one interaction`, () => {
    const f=fixture(kind);try {
      f.tick(1);f.env.interact.current=true;f.controller.buttons[0].pressed=true;f.tick(51);
      assert.equal(f.confirms(),1);assert.equal(f.env.interact.current,false);
    }finally{f.cleanup();}
  });
  test(`${kind}: denied controller polling still runs the fixed-step keyboard/touch path`, () => {
    const f=fixture(kind);try {
      f.env.navigator.getGamepads=()=>{throw new DOMException('denied','SecurityError');};
      f.env.touch.current.add('right');f.env.interact.current=true;f.tick(1);f.tick(21);
      assert.equal(f.inputs.at(-1).x,1);assert.equal(f.confirms(),1);
    }finally{f.cleanup();}
  });
}
for (const kind of ['passage','region']) for (const loss of ['hidden','unfocused']) {
 test(`${kind}: ${loss} sampling pauses before simulation even if the browser event is delayed`,()=>{
  const f=fixture(kind);try{
   f.tick(1);f.env.touch.current.add('right');f.env.interact.current=true;
   if(loss==='hidden')f.env.document.hidden=true;else f.env.document.hasFocus=()=>false;
   f.tick(51);assert.equal(f.inputs.length,0);assert.equal(f.env.interact.current,false);assert.equal(f.env.pausedRef.current,true);
   f.env.document.hidden=false;f.env.document.hasFocus=()=>true;f.tick(101);assert.equal(f.inputs.length,0,'focus return alone does not resume');
  }finally{f.cleanup();}
 });
}

test('region: RAF publication copies the current motion before publishing its matching state', () => {
  const f = fixture('region'); try {
    f.env.youthTravel.current = { distance: 42, direction: 'nw' };
    f.tick(1); f.tick(21);
    assert.equal(f.published.at(-1), f.env.current.current);
    assert.deepEqual({ ...f.motion.at(-1) }, { distance: 42, direction: 'nw' });
    f.env.youthTravel.current.direction = 's';
    assert.equal(f.motion.at(-1).direction, 'nw', 'The rendered motion frame is a copy, not a mutable motor ref');
  } finally { f.cleanup(); }
});

test('region: a held cargo button transfers once, and only beside a Speeder crossing', () => {
  const run = speeder => {
    const f = fixture('region');
    try {
      Object.assign(f.env.current.current, speeder && { speeder: { cargo: null, trained: false } });
      f.tick(1); f.controller.buttons[2].pressed = true; f.tick(51); f.tick(101);
      return f.inputs.filter(input => input.cargo).length;
    } finally { f.cleanup(); }
  };
  assert.equal(run(true), 1);
  assert.equal(run(false), 0);
});
