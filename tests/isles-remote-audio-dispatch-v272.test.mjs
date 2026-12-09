import assert from 'node:assert/strict';
import test from 'node:test';
import {build} from 'esbuild';

const compiled = await build({stdin: {contents: `
  export * from "./app/game/isles/islesRealtimeV1";
  export * from "./app/game/isles/islesNetClientV1";
  export * from "./app/game/isles/islesRoomV1";
  export * from "./app/game/isles/islesHunterPresentationV269";
  export * from "./app/game/isles/islesRemoteAudioV270";
  export * from "./app/game/systems/yautjaVocalAudio";
`, resolveDir: process.cwd(), loader: 'ts'}, bundle: true, write: false, platform: 'node', format: 'esm', logLevel: 'silent'});
const M = await import('data:text/javascript;base64,' + Buffer.from(compiled.outputFiles[0].text).toString('base64'));
const near = (actual, expected) => assert.ok(Math.abs(actual - expected) < 1e-7, `${actual} ≈ ${expected}`);
const profile = M.buildIslesHunterAppearanceV269({appearance: {presetId: 'custom', bodyMorphId: 'classic', headStyleId: 'reference',
  skinId: 'ochre-mottle', biomaskId: 'jungle', dreadStyleId: 'classic', dreadTintId: 'obsidian', armorStyleId: 'classic',
  armorTintId: 'bronze', trophyAdornmentId: 'skull-spine', laserColorId: 'crimson'},
  loadout: {armorId: 'hunter', weaponIds: ['wristblades', 'plasma-caster'], gearIds: ['audio-decoy', 'motion-sensor']}, gauntletVariantId: 'jungle-hunter'});
assert.ok(profile);
const pose = {pose: 'idle', phase: 0, speed: 0, verticalVelocity: 0, maskWorn: true, weaponSlot: 0,
  aiming: false, aimAngle: 0, bladeExtension: 0, cloakProfile: 'classic-1987', cloakAmount: 0};
const onset = {action: 'start', cue: 'growl', variant: 0, duration: 1.6, maskClosed: true};

/** Only hardware scheduling is recorded. Production YautjaVocalAudio owns every
 * receipt, offset, expiry and stop; no codec, store or admission result is mocked. */
function hardwareRecorder(clock) {
  const sources = [];
  const parameter = value => ({value, setValueAtTime(value) { this.value = value; }, linearRampToValueAtTime(value) { this.value = value; },
    exponentialRampToValueAtTime(value) { assert.ok(value > 0); this.value = value; }, cancelScheduledValues() {}});
  const node = () => ({connect(to) { return to; }, disconnect() {}});
  const source = kind => { const value = {...node(), kind, starts: [], stops: [], onended: null,
    start(...args) { this.starts.push(args); }, stop(at) { this.stops.push(at); }}; sources.push(value); return value; };
  const context = {get currentTime() { return clock() / 1000; }, sampleRate: 8000, state: 'running',
    createGain: () => ({...node(), gain: parameter(1)}), createStereoPanner: () => ({...node(), pan: parameter(0)}),
    createBiquadFilter: () => ({...node(), frequency: parameter(350), Q: parameter(1)}),
    createOscillator: () => ({...source('oscillator'), frequency: parameter(440)}),
    createBufferSource: () => ({...source('buffer'), buffer: null, loop: false}),
    createBuffer: (_channels, length, rate) => ({duration: length / rate, getChannelData: () => new Float32Array(length)})};
  const graph = {context, effects: context.createGain()};
  return {sources, owner: {graph: () => graph, sample: () => null, unlock: async () => {}}};
}

/** Transport-only relays deliver real serialized client packets. The local
 * relay supplies membership snapshots, not room admission/age decisions: those
 * are exercised by separate Room tests. Every receiver uses its real parser. */
async function setup(transport) {
  const clocks = {a: 10000, b: 2000}, sockets = new Map(), clients = new Map(), observers = new Map(), presence = new Map();
  const sent = [], deliveries = [], queued = [];
  let currentPeer = 'b', delivering = null, hold = null, snapshotTick = 0;
  const previousPerformance = Object.getOwnPropertyDescriptor(globalThis, 'performance');
  const previousSocket = Object.getOwnPropertyDescriptor(globalThis, 'WebSocket');
  const withPeer = (id, run) => { const previous = currentPeer; currentPeer = id; try { return run(); } finally { currentPeer = previous; } };
  const packetOf = wire => transport === 'realtime' ? wire.payload?.payload?.packet : wire.packet;
  const dispatch = entry => withPeer(entry.to, () => {
    const previous = delivering; delivering = entry;
    try { deliveries.push({...entry, now: clocks[entry.to]}); sockets.get(entry.to).emit('message', {data: JSON.stringify(entry.wire)}); }
    finally { delivering = previous; }
  });
  const deliver = (to, wire, kind, from = null) => {
    if (sockets.get(to)?.readyState !== 1) return;
    const entry = {to, from, wire, kind, packet: packetOf(wire)};
    if (to === 'b' && from === 'a' && hold === kind) queued.push(entry); else dispatch(entry);
  };
  const broadcast = (from, wire, kind) => { for (const id of sockets.keys()) if (id !== from) deliver(id, wire, kind, from); };
  const snapshot = () => {
    const players = [...presence].map(([id, meta]) => ({id, name: id, x: id === 'a' ? 1 : 0, y: 0, z: 0,
      facing: 0, cloaked: false, kills: 0, presentationSession: meta.presentationSession}));
    const wire = {t: 'snapshot', tick: ++snapshotTick, time: snapshotTick / 15, players,
      prey: {id: 'prey', x: 100, z: 100, facing: 0, health: 100, alive: true, killedBy: null}};
    for (const id of sockets.keys()) deliver(id, wire, 'snapshot');
  };
  const openSocket = id => {
    const handlers = new Map();
    const socket = {id, readyState: 1, topic: 'realtime:isles:K7M2QX', onopen: null, onmessage: null, onclose: null, onerror: null,
      addEventListener(type, fn) { const list = handlers.get(type) ?? []; list.push(fn); handlers.set(type, list); },
      emit(type, event) { this['on' + type]?.(event); for (const fn of handlers.get(type) ?? []) fn(event); },
      send(raw) {
        const wire = JSON.parse(raw);
        if (transport === 'realtime') {
          if (wire.event === 'phx_join') { this.topic = wire.topic; deliver(id, {topic: this.topic, event: 'phx_reply', ref: wire.ref, payload: {status: 'ok'}}, 'join'); }
          else if (wire.event === 'presence') {
            presence.set(id, wire.payload.payload);
            const state = Object.fromEntries([...presence].map(([key, meta]) => [key, {metas: [meta]}]));
            deliver(id, {topic: this.topic, event: 'presence_state', payload: state}, 'membership');
            broadcast(id, {topic: this.topic, event: 'presence_diff', payload: {joins: {[id]: state[id]}, leaves: {}}}, 'membership');
          } else if (wire.event === 'broadcast') {
            sent.push({from: id, kind: wire.payload.event, packet: wire.payload.payload.packet, wire});
            broadcast(id, {topic: this.topic, event: 'broadcast', payload: wire.payload}, wire.payload.event);
          }
        } else {
          const message = M.parseIslesClientMessageV1(raw); assert.ok(message, 'actual local client emits valid wire data');
          if (message.t === 'hello') {
            presence.set(id, message);
            deliver(id, {t: 'welcome', id, protocol: 1, spawn: {x: id === 'a' ? 1 : 0, z: 0}, maxPlayers: 8, snapshotHz: 15}, 'join'); snapshot();
          } else if (['appearance', 'presentation', 'vocal'].includes(message.t)) {
            const serverWire = {t: message.t, id, packet: message.packet}; sent.push({from: id, kind: message.t, packet: message.packet, wire: serverWire});
            broadcast(id, serverWire, message.t);
          } else if (message.t === 'input') snapshot();
        }
      },
      close() {
        if (this.readyState === 3) return;
        this.readyState = 3; presence.delete(id);
        if (transport === 'realtime') broadcast(id, {topic: this.topic, event: 'presence_diff', payload: {joins: {}, leaves: {[id]: {}}}}, 'membership');
        else broadcast(id, {t: 'left', id}, 'membership');
        withPeer(id, () => this.emit('close', {}));
      }};
    sockets.set(id, socket); queueMicrotask(() => withPeer(id, () => socket.emit('open', {}))); return socket;
  };
  if (transport === 'local') {
    Object.defineProperty(globalThis, 'performance', {configurable: true, value: {now: () => clocks[currentPeer]}});
    Object.defineProperty(globalThis, 'WebSocket', {configurable: true, value: class { static OPEN = 1; constructor() { return openSocket(currentPeer); } }});
  }
  const makeClient = (id, onChange) => {
    const client = withPeer(id, () => transport === 'realtime'
      ? M.createIslesRealtimeClientV1({projectUrl: 'https://example.supabase.co', publishableKey: 'test', code: 'K7M2QX', id, name: id,
        clock: () => clocks[id], open: () => openSocket(id), onChange, setInterval: () => 0, clearInterval: () => {}})
      : M.createIslesNetClientV1('ws://127.0.0.1:9876/isles', id, onChange));
    clients.set(id, client); return client;
  };
  const makeObserver = id => {
    const hardware = hardwareRecorder(() => clocks[id]), changes = [];
    const audio = M.createIslesRemoteAudioV270({nowMs: () => clocks[id], createChannel: () => new M.YautjaVocalAudio(hardware.owner)});
    const observer = {audio, hardware, changes, automatic: true, flags: {}, stopped: false, client: null,
      update() { if (!this.client || this.stopped) return; return withPeer(id, () => {
        const now = clocks[id];
        const visible = transport === 'realtime' ? this.client.remotes(now).filter(peer => peer.state.inside === null)
          : this.client.view(150).players.map(state => ({id: state.id, state}));
        const peers = visible.map(peer => ({id: peer.id, state: peer.state,
          presentation: this.client.presentation(peer.id, now), vocal: this.client.vocal(peer.id, now)}));
        audio.update({nowMs: now, listener: {x: 0, y: 0, z: 0, yaw: 0}, peers, ...this.flags});
      }); }};
    observers.set(id, observer);
    observer.client = makeClient(id, () => {
      if (!observer.client || observer.stopped) return;
      const now = clocks[id], p = observer.client.presentation('a', now), v = observer.client.vocal('a', now);
      changes.push({kind: delivering?.kind ?? 'close', now, speed: p?.frame?.speed, vocalSeq: v?.seq, hasVoice: !!v?.voice});
      if (observer.automatic) observer.update();
    });
    return observer;
  };
  const close = () => {
    for (const observer of observers.values()) { observer.stopped = true; observer.audio.dispose(); }
    for (const [id, client] of clients) withPeer(id, () => client.close());
    if (transport === 'local') {
      if (previousPerformance) Object.defineProperty(globalThis, 'performance', previousPerformance); else delete globalThis.performance;
      if (previousSocket) Object.defineProperty(globalThis, 'WebSocket', previousSocket); else delete globalThis.WebSocket;
    }
  };
  const send = (method, ...args) => withPeer('a', () => clients.get('a')[method](...args));
  const state = () => transport === 'realtime'
    ? send('send', {type: 'state', t: clocks.a / 1000, state: {x: 1, y: 0, z: 0, facing: 0, cloaked: false, health: 100, riding: null, inside: null}})
    : send('sendInput', {x: 1, y: 0, z: 0, facing: 0, cloaked: false});
  try {
    makeClient('a', () => {}); const observer = makeObserver('b'); await new Promise(resolve => setTimeout(resolve, 0));
    assert.ok(send('sendAppearance', profile)); assert.ok(send('sendPresentation', pose)); state();
    assert.equal(observer.audio.stats().peers[0].ready, true);
    return {observer, clocks, sent, deliveries, queued, send, state, close,
      at(a, b) { const delta = b - clocks.b; for (const id of Object.keys(clocks)) if (!['a', 'b'].includes(id)) clocks[id] += delta; clocks.a = a; clocks.b = b; },
      hold(kind) { hold = kind; }, flush() { const entry = queued.shift(); assert.ok(entry); dispatch(entry); return entry; },
      latest(kind) { return sent.findLast(entry => entry.from === 'a' && entry.kind === kind); },
      redeliver(to, entry) { const wire = transport === 'realtime' ? {topic: sockets.get(to).topic, event: 'broadcast', payload: entry.wire.payload} : entry.wire;
        dispatch({to, from: entry.from, kind: entry.kind, packet: entry.packet, wire}); },
      closeClient(id) { withPeer(id, () => clients.get(id).close()); },
      async addObserver(id, now) { clocks[id] = now; const value = makeObserver(id); await new Promise(resolve => setTimeout(resolve, 0)); return value; }};
  } catch (error) { close(); throw error; }
}
function firstVoice(s) {
  s.at(10080, 2080); assert.ok(s.send('sendPresentation', pose)); assert.ok(s.send('sendVocal', onset));
  assert.equal(s.observer.audio.stats().started, 1, 'the real network callback starts the first live voice without a rendered frame');
  assert.ok(s.observer.audio.receipt('a')); assert.ok(s.observer.hardware.sources.some(source => source.starts.length));
}

for (const transport of ['realtime', 'local']) {
  test(`${transport}: a voice received at 244.9ms starts in onChange; waiting 16ms loses admission without replay`, async () => {
    for (const immediate of [true, false]) {
      const s = await setup(transport);
      try {
        firstVoice(s); s.at(10300, 2300); assert.ok(s.send('sendPresentation', pose));
        s.at(10356.9, 2356.9); s.hold('vocal'); assert.ok(s.send('sendVocal', onset));
        s.at(10601.8, 2601.8); s.observer.automatic = immediate;
        const before = s.observer.changes.length; s.flush();
        assert.equal(s.observer.changes.length, before + 1);
        assert.equal(s.observer.changes.at(-1).vocalSeq, 2, 'callback observes the new store sequence');
        const vocal = s.observer.client.vocal('a', s.clocks.b), presentation = s.observer.client.presentation('a', s.clocks.b);
        near(s.clocks.b - vocal.voice.startedAt * 1000, 244.9); near(presentation.ageMs, 301.8);
        if (immediate) {
          assert.equal(s.observer.audio.stats().started, 2); near(s.observer.audio.receipt('a').time(), .2449);
        } else {
          assert.equal(s.observer.audio.stats().started, 1); s.at(10617.8, 2617.8); s.observer.update();
          assert.equal(s.observer.audio.stats().started, 1); assert.equal(s.observer.audio.stats().suppressed, 1);
          assert.equal(s.observer.audio.receipt('a'), null);
        }
        const started = s.observer.audio.stats().started;
        s.at(10630, 2630); s.observer.update(); s.redeliver('b', s.latest('vocal'));
        assert.equal(s.observer.audio.stats().started, started, 'neither a later frame nor a duplicate packet starts it again');
      } finally { s.close(); }
    }
  });

  test(`${transport}: stop and a newer refused future event notify after their tombstone and silence the owned receipt`, async () => {
    const s = await setup(transport);
    try {
      firstVoice(s); const first = s.observer.audio.receipt('a');
      s.at(10180, 2180); assert.ok(s.send('sendVocal', {action: 'stop'}));
      assert.equal(s.observer.changes.at(-1).hasVoice, false); assert.equal(first.time(), null); assert.equal(s.observer.audio.receipt('a'), null);
      s.at(10200, 2200); assert.ok(s.send('sendVocal', onset)); const second = s.observer.audio.receipt('a'); assert.ok(second);
      const count = s.observer.changes.length;
      s.at(11050, 2210); assert.ok(s.send('sendVocal', onset));
      assert.equal(s.observer.changes.length, count + 1, 'a parsed newer event still notifies when its true mapped time is inadmissible');
      assert.equal(s.observer.changes.at(-1).vocalSeq, 4); assert.equal(s.observer.changes.at(-1).hasVoice, false);
      assert.equal(second.time(), null); assert.equal(s.observer.audio.receipt('a'), null);
      const refused = s.latest('vocal');
      s.at(11100, 3100); assert.ok(s.send('sendPresentation', pose)); s.redeliver('b', refused);
      assert.equal(s.observer.audio.receipt('a'), null); assert.equal(s.observer.audio.stats().started, 2, 'a rejected sequence cannot be repaired after time catches up');
    } finally { s.close(); }
  });

  test(`${transport}: accepted coalesced presentation notifies even when the actual store says publishable=false`, async () => {
    const s = await setup(transport);
    try {
      firstVoice(s);
      const appearance = s.latest('appearance').packet, mirror = M.createIslesPresentationStoreV269();
      mirror.sync([{id: 'a', presentationSession: appearance.session}]); assert.ok(mirror.appearance('a', appearance, 0));
      for (const entry of s.deliveries.filter(entry => entry.to === 'b' && entry.from === 'a' && entry.kind === 'presentation'))
        assert.ok(mirror.receivePresentation('a', entry.packet, entry.now).accepted);
      s.hold('presentation'); s.at(10400, 2400); assert.ok(s.send('sendPresentation', {...pose, pose: 'run', speed: 4}));
      s.at(10490, 2490); assert.ok(s.send('sendPresentation', {...pose, pose: 'run', speed: 5}));
      s.at(10500, 2500); const old = s.flush(); assert.deepEqual(mirror.receivePresentation('a', old.packet, 2500), {accepted: true, publishable: true});
      const count = s.observer.changes.length;
      s.at(10501, 2501); const fresh = s.flush(); assert.deepEqual(mirror.receivePresentation('a', fresh.packet, 2501), {accepted: true, publishable: false});
      assert.equal(s.observer.changes.length, count + 1); assert.equal(s.observer.changes.at(-1).speed, 5);
      near(s.observer.client.presentation('a', s.clocks.b).ageMs, 11);
      assert.equal(s.observer.audio.stats().lastUpdateMs, 2501); assert.equal(s.observer.audio.stats().started, 1);
    } finally { s.close(); }
  });

  test(`${transport}: pause and hidden callbacks consume their events and the first resumed event, then accept a new cue`, async () => {
    for (const flag of ['paused', 'hidden']) {
      const s = await setup(transport);
      try {
        firstVoice(s); const old = s.observer.audio.receipt('a');
        s.observer.flags[flag] = true; s.observer.audio.suspend();
        s.at(10180, 2180); assert.ok(s.send('sendVocal', onset));
        assert.equal(old.time(), null); assert.equal(s.observer.audio.stats().peers[0].ready, false);
        s.observer.flags[flag] = false;
        s.at(10280, 2280); assert.ok(s.send('sendVocal', onset));
        assert.equal(s.observer.audio.stats().started, 1); assert.equal(s.observer.audio.receipt('a'), null);
        s.at(10380, 2380); assert.ok(s.send('sendVocal', onset)); const resumed = s.observer.audio.receipt('a');
        assert.ok(resumed); assert.equal(s.observer.audio.stats().started, 2);
        s.redeliver('b', s.latest('vocal')); assert.strictEqual(s.observer.audio.receipt('a'), resumed);
        assert.equal(s.observer.audio.stats().started, 2);
      } finally { s.close(); }
    }
  });

  test(`${transport}: departure and closure callbacks release their voice; a late message cannot restart a closed client`, async () => {
    const s = await setup(transport);
    try {
      firstVoice(s); const receipt = s.observer.audio.receipt('a'), last = s.latest('vocal');
      s.closeClient('a'); assert.equal(receipt.time(), null); assert.equal(s.observer.audio.stats().slots, 0);
      s.closeClient('b'); const callbacks = s.observer.changes.length;
      s.redeliver('b', last); assert.equal(s.observer.changes.length, callbacks);
      assert.equal(s.observer.audio.stats().started, 1); assert.equal(s.observer.audio.stats().active, 0);
    } finally { s.close(); }
  });
}

test('a real Realtime join reannounces only a silent baseline; a later live cue reaches both existing observers once', async () => {
  const s = await setup('realtime');
  try {
    firstVoice(s); s.at(10200, 2200);
    const before = s.sent.filter(entry => entry.kind === 'vocal').length, newcomer = await s.addObserver('c', 5000);
    s.state(); assert.ok(s.send('sendPresentation', pose));
    assert.equal(s.sent.filter(entry => entry.kind === 'vocal').length, before, 'membership reannounce emits no old vocal');
    assert.equal(newcomer.client.vocal('a', s.clocks.c).voice, null); assert.equal(newcomer.audio.stats().started, 0);
    assert.equal(newcomer.audio.stats().peers[0].ready, true);
    s.at(10300, 2300); assert.ok(s.send('sendVocal', onset));
    assert.equal(s.observer.audio.stats().started, 2); assert.equal(newcomer.audio.stats().started, 1);
    const receipt = newcomer.audio.receipt('a'); s.redeliver('c', s.latest('vocal'));
    assert.strictEqual(newcomer.audio.receipt('a'), receipt); assert.equal(newcomer.audio.stats().started, 1);
  } finally { s.close(); }
});
