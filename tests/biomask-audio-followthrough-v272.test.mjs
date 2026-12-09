import assert from "node:assert/strict";
import { test } from "node:test";
import {
  advanceBiomaskAnalysisV270, biomaskAudioGlyphV272, biomaskAudioPhaseV270,
  sampleBiomaskAudioTraceV270,
} from "../app/game/systems/biomaskAudioCaptureV270.ts";

test("La réduction de trace conserve une attaque située entre les anciennes colonnes ponctuelles", () => {
  for (const columns of [24, 72, 256]) {
    for (let impulse = 0; impulse < 768; impulse += 1) {
      const peaks = Array(768).fill(0);
      peaks[impulse] = 0.9;
      const trace = sampleBiomaskAudioTraceV270({ duration: 2, peaks }, 2, columns, 2);
      assert.equal(Math.max(...trace), 0.9, `impulsion ${impulse}, ${columns} colonnes`);
    }
  }
});

test("La fenêtre ne dévoile pas le pic d’un intervalle PCM encore partiellement entendu", () => {
  const envelope = { duration: 1, peaks: [0, 1, 0, 0, 0, 0, 0, 0, 0, 0] };
  assert.ok(sampleBiomaskAudioTraceV270(envelope, 0.19).every(value => value === 0));
  assert.equal(Math.max(...sampleBiomaskAudioTraceV270(envelope, 0.2)), 1);
  assert.ok(sampleBiomaskAudioTraceV270(envelope, 0).every(value => value === 0));
  assert.ok(sampleBiomaskAudioTraceV270({ duration: NaN, peaks: [1] }, 1).every(value => value === 0));
  assert.ok(sampleBiomaskAudioTraceV270({ duration: Infinity, peaks: [1] }, 1).every(value => value === 0));
});

test("Une seule colonne et un signal hors fenêtre gardent leurs vraies amplitudes", () => {
  const envelope = { duration: 4, peaks: [0, 0.3, 0.8, 0] };
  assert.deepEqual(sampleBiomaskAudioTraceV270(envelope, 4, 1, 4), [0.8]);
  assert.deepEqual(sampleBiomaskAudioTraceV270(envelope, 4, 8, 0.5), Array(8).fill(0));
  assert.ok(sampleBiomaskAudioTraceV270({ duration: 1, peaks: [NaN, -3, 4, Infinity] }, 1).every(value => Number.isFinite(value) && value >= 0 && value <= 1));
});

test("Attente et recherche restent des états sans capture ni analyse autonome", () => {
  for (const intent of ["capture", "playback"]) {
    for (const media of ["buffering", "seeking"]) {
      const state = { intent, media, confirmed: true, analysisMs: 900 };
      assert.equal(biomaskAudioPhaseV270(state), media);
      assert.equal(biomaskAudioPhaseV270({ ...state, suspended: true }), "paused");
      assert.equal(advanceBiomaskAnalysisV270(210, 100, media, false), 210);
    }
  }
});

test("Les glyphes suivent le temps média, et se reconstruisent à l’identique après pause ou seek", () => {
  assert.equal(biomaskAudioGlyphV272(0), 0);
  assert.equal(biomaskAudioGlyphV272(0.3), 1);
  assert.equal(biomaskAudioGlyphV272(0.6), 2);
  assert.equal(biomaskAudioGlyphV272(0.9), 3);
  assert.equal(biomaskAudioGlyphV272(1.13), 0);
  const paused = biomaskAudioGlyphV272(3.55);
  for (let frame = 0; frame < 100; frame += 1) assert.equal(biomaskAudioGlyphV272(3.55), paused);
  assert.equal(biomaskAudioGlyphV272(NaN), 0);
  assert.equal(biomaskAudioGlyphV272(-2), 0);
});

test("L’analyse verrouille successivement quatre glyphes dans ses 720 ms et se fige en suspension", () => {
  for (const [ms, glyph] of [[0, 0], [180, 1], [360, 2], [540, 3], [720, 3]]) {
    assert.equal(biomaskAudioGlyphV272(99, ms), glyph);
    assert.equal(biomaskAudioGlyphV272(99, advanceBiomaskAnalysisV270(ms, 5000, "ended", true)), glyph);
  }
});
