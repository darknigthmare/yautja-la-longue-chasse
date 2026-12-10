import assert from "node:assert/strict";
import { test } from "node:test";
import {
  EMPTY_WRISTCOMP, WRISTCOMP_JOURNAL_LIMIT, changeWristcompPin, isWristcompState, recordWristcompReading,
  surveyWristcompTrack,
} from "../app/game/systems/huntWristcomp.ts";

const contact = (id, x) => ({ id: `contact:${id}`, kind: "contact", label: id, x, y: 80, observedAt: 9 });

test("recordings deduplicate contacts; a pin stays at the measured position and survives trimming", () => {
  const first = contact("scout", 30);
  const initial = recordWristcompReading(EMPTY_WRISTCOMP, "signatures", [first, first]);
  assert.equal(initial.reading.count, 1);
  const pinned = changeWristcompPin(initial, first.id);
  const repeat = recordWristcompReading(pinned, "signatures", [contact("scout", 110)]);
  assert.equal(repeat.journal.length, 1);
  assert.equal(repeat.journal[0].x, 110);
  assert.equal(repeat.pin.x, 30);
  const packed = recordWristcompReading(repeat, "signatures",
    Array.from({ length: WRISTCOMP_JOURNAL_LIMIT + 4 }, (_, i) => contact(`unit-${i}`, i + 10)));
  assert.equal(packed.journal.length, WRISTCOMP_JOURNAL_LIMIT);
  assert.equal(packed.journal.some(entry => entry.id === first.id), false);
  const restored = JSON.parse(JSON.stringify(packed));
  assert.ok(isWristcompState(restored, 12));
  assert.deepEqual(restored.pin, first);
  assert.equal(changeWristcompPin(restored, "contact:unknown"), restored);
  assert.equal(changeWristcompPin(restored, null).pin, null);
  assert.equal(isWristcompState({ ...restored, pin: { ...first, observedAt: 99 } }, 12), false);
  assert.equal(isWristcompState({ ...restored, journal: [first, first] }, 12), false);
});

test("the survey reads the freshest reachable foreign footprint without inferring a live position", () => {
  const track = (ownerId, x, createdAtSeconds) => ({
    ownerId, ownerLabel: ownerId, x, y: 80, createdAtSeconds, lifetimeSeconds: 8, directionX: -1,
  });
  const tracks = [track("hunter", 32, 11.9), track("expired", 33, 4), track("future", 39, 20),
    track("distant", 290, 11.8), track("blocked", 48, 11.7),
    track("nearby", 60, 10), track("fresh", 150, 11)];
  const result = surveyWristcompTrack(tracks, { x: 30, y: 80 }, 12, point => point.x === 48);
  assert.deepEqual(result, { id: "track:fresh", kind: "track", label: "fresh", x: 150, y: 80, observedAt: 11, heading: -1 });
  assert.equal(surveyWristcompTrack(tracks, { x: 700, y: 80 }, 12, () => false), null);
  assert.deepEqual(recordWristcompReading(EMPTY_WRISTCOMP, "tracks", []).reading, { mode: "tracks", count: 0 });
});
