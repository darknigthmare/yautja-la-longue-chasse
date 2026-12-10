import assert from 'node:assert/strict';
import test from 'node:test';
import { updateRtsIceSoundMemoryV243, RTS_ICE_CRACK_SOUND_V243 } from '../app/game/systems/clanWarRtsIceAudioV243.ts';

const frame = (time, cracks = [], rest = {}) => ({ missionId: 'W3-RTS17', time, cracks, enabled: true, running: true, ...rest });
const crack = (id, at, heardByUnitIds = ['guide-1']) => ({ id, at, heardByUnitIds });

test('new heard fractures emit once; seeing a plate is not an audio prerequisite', () => {
  const initial = updateRtsIceSoundMemoryV243(null, frame(1));
  const next = updateRtsIceSoundMemoryV243(initial.memory, frame(1.1, [crack('a', 1.05), crack('a', 1.05), crack('unheard', 1.06, [])]));
  assert.deepEqual(next.audibleIds, ['a']);
  assert.deepEqual(updateRtsIceSoundMemoryV243(next.memory, frame(1.2, [crack('a', 1.05)])).audibleIds, []);
});

test('initial load, rewind, scenario switch and forward seek discard historical sounds', () => {
  const archived = updateRtsIceSoundMemoryV243(null, frame(50, [crack('old', 49.9)]));
  assert.deepEqual(archived.audibleIds, []);
  for (const changed of [frame(2, [crack('rewind', 1.9)]), frame(90, [crack('seek', 89.9)]), frame(50.1, [crack('other', 50.05)], { missionId: 'W3-RTS18' })]) {
    assert.deepEqual(updateRtsIceSoundMemoryV243(archived.memory, changed).audibleIds, []);
  }
});

test('mute or inactive page consumes the event and does not replay it on resume', () => {
  for (const blocked of [{ enabled: false }, { running: false }]) {
    const start = updateRtsIceSoundMemoryV243(null, frame(1));
    const stopped = updateRtsIceSoundMemoryV243(start.memory, frame(1.1, [crack('a', 1.05)], blocked));
    assert.deepEqual(stopped.audibleIds, []);
    assert.deepEqual(updateRtsIceSoundMemoryV243(stopped.memory, frame(1.2, [crack('a', 1.05)])).audibleIds, []);
  }
});

test('future, stale and invalid timestamps do not leak a scheduled fracture', () => {
  const start = updateRtsIceSoundMemoryV243(null, frame(1));
  const next = updateRtsIceSoundMemoryV243(start.memory, frame(1.4, [crack('future', 2), crack('stale', 1.05), crack('invalid', NaN)]));
  assert.deepEqual(next.audibleIds, []);
  assert.equal(Object.keys(RTS_ICE_CRACK_SOUND_V243).sort().join(','), 'noises,tones');
  assert(RTS_ICE_CRACK_SOUND_V243.noises.every(layer => layer.gain <= .055 && layer.duration < .5));
});
