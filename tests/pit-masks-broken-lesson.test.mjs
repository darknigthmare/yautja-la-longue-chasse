import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";
import {
  advancePitMasksBrokenLesson, getPitMasksBrokenLessonFrames, INITIAL_PIT_MASKS_LESSON,
  PIT_MASKS_LESSON_SUBJECT, PIT_MASKS_LESSON_SURFACE,
} from "../app/game/systems/pitMasksBrokenLesson.ts";

const read = path => readFile(new URL("../" + path, import.meta.url));
const poses = JSON.parse(await read("content/the-pit/les-masques-brises/poses.v209.json"));
const frames = getPitMasksBrokenLessonFrames(poses);
const advance = (state, event) => advancePitMasksBrokenLesson(state, event, frames.length);

test("the lesson uses the nine native Silex poses and the designed armement/estoc/rappel sequence", async () => {
  const catalog = JSON.parse(await read("content/the-pit/les-masques-brises/extension.v1.json"));
  const silex = catalog.fighters.find(fighter => fighter.id === PIT_MASKS_LESSON_SUBJECT);
  const move = silex.moves.find(entry => entry.id === "lmb-silex-special-1");
  assert.equal(frames.length, 9);
  assert.deepEqual(frames.map(frame => frame.src.split("/").at(-1)), [
    "idle_00.png", "idle_01.png", "walk_00.png", "walk_01.png", "guard_00.png", "guard_01.png",
    "special_1_00.png", "special_1_01.png", "special_1_02.png",
  ]);
  assert.deepEqual(frames.slice(6).map(frame => frame.phase.toLowerCase()), move.animationSequence);
  assert.equal(silex.implementation.runtimeIntegrated, false);
  assert.equal(silex.implementation.playableVerified, false);
  assert.equal(catalog.productionState.humanArtReviewComplete, false);
  for (const [index, frame] of frames.entries()) {
    assert.ok(frame.src.startsWith(`${poses.directory}/lmb-silex/`));
    const png = await read("public" + frame.src);
    assert.equal(png.subarray(0, 8).toString("hex"), "89504e470d0a1a0a");
    assert.equal(png.readUInt32BE(16), frame.width);
    assert.equal(png.readUInt32BE(20), frame.height);
    assert.equal(frame.width, index < 6 ? 256 : 384);
    assert.equal(frame.height, 384);
  }
  assert.deepEqual(PIT_MASKS_LESSON_SURFACE, { width: 384, height: 384, groundY: poses.groundY });
  assert.deepEqual(getPitMasksBrokenLessonFrames({ ...poses, subjects: ["lmb-cendre"] }), []);
});

test("elapsed ticks cannot start an idle or manually stepped lesson", () => {
  let state = INITIAL_PIT_MASKS_LESSON;
  for (let tick = 0; tick < 20; tick++) state = advance(state, { type: "tick" });
  assert.deepEqual(state, { index: 0, status: "idle" });
  state = advance(state, { type: "next" });
  assert.deepEqual(state, { index: 1, status: "paused" });
  state = advance(state, { type: "tick" });
  assert.deepEqual(state, { index: 1, status: "paused" });
});

test("pause and suspension freeze the current pose until an explicit resume", () => {
  let state = advance(INITIAL_PIT_MASKS_LESSON, { type: "play" });
  state = advance(state, { type: "tick" });
  state = advance(state, { type: "pause" });
  assert.deepEqual(state, { index: 1, status: "paused" });
  for (let tick = 0; tick < 40; tick++) state = advance(state, { type: "tick" });
  assert.deepEqual(state, { index: 1, status: "paused" });
  state = advance(state, { type: "play" });
  assert.deepEqual(state, { index: 1, status: "playing" });
  assert.deepEqual(advance(state, { type: "tick" }), { index: 2, status: "playing" });
});

test("one playback reaches the final rappel and stops without looping", () => {
  let state = advance(INITIAL_PIT_MASKS_LESSON, { type: "play" });
  const visited = [state.index];
  for (let tick = 0; tick < frames.length - 1; tick++) {
    state = advance(state, { type: "tick" });
    visited.push(state.index);
  }
  assert.deepEqual(visited, [0, 1, 2, 3, 4, 5, 6, 7, 8]);
  assert.deepEqual(state, { index: 8, status: "playing" });
  state = advance(state, { type: "tick" });
  assert.deepEqual(state, { index: 8, status: "complete" });
  for (let tick = 0; tick < 20; tick++) state = advance(state, { type: "tick" });
  assert.deepEqual(state, { index: 8, status: "complete" });
  assert.deepEqual(advance(state, { type: "play" }), { index: 0, status: "playing" });
});

test("manual navigation interrupts playback and keeps every step inside the source sequence", () => {
  let state = advance(INITIAL_PIT_MASKS_LESSON, { type: "play" });
  state = advance(state, { type: "select", index: 6 });
  assert.deepEqual(state, { index: 6, status: "paused" });
  assert.equal(frames[state.index].phase, "Armement");
  state = advance(state, { type: "next" });
  assert.equal(frames[state.index].phase, "Estoc");
  state = advance(state, { type: "next" });
  assert.deepEqual(state, { index: 8, status: "complete" });
  assert.equal(frames[state.index].phase, "Rappel");
  assert.deepEqual(advance(state, { type: "next" }), state);
  state = advance(state, { type: "previous" });
  assert.deepEqual(state, { index: 7, status: "paused" });
  for (let step = 0; step < 20; step++) state = advance(state, { type: "previous" });
  assert.deepEqual(state, { index: 0, status: "paused" });
});
