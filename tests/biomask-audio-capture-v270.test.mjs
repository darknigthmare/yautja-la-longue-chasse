import assert from "node:assert/strict";
import { test } from "node:test";
import {
  advanceBiomaskAnalysisV270, BIOMASK_AUDIO_ANALYSIS_MS_V270, biomaskAudioOverviewV270,
  biomaskAudioPhaseV270, buildBiomaskAudioEnvelopeV270, sampleBiomaskAudioTraceV270,
} from "../app/game/systems/biomaskAudioCaptureV270.ts";
import { congoCapturedFrequencyV270, CONGO_VOICES, congoVoiceRecorded } from "../app/game/systems/earthCongoVoice.ts";
import { ADJUTANT_FIELD_CONTRACTS } from "../app/game/systems/earthFieldAdjutant.ts";
import { advanceEarthField, createEarthFieldView, earthFieldGoal } from "../app/game/systems/earthFieldContracts.ts";

test("La trace vient du PCM, respecte silence/durée et ne fabrique pas un signal absent", () => {
  const pcm = new Float32Array(4000);
  for (let i = 2000; i < 3000; i += 1) pcm[i] = Math.sin(i / 10) * 0.6;
  const envelope = buildBiomaskAudioEnvelopeV270([pcm], 1000, 100);
  assert.equal(envelope.duration, 4);
  assert.ok(envelope.peaks.slice(0, 50).every(value => value === 0));
  assert.ok(envelope.peaks.slice(50, 75).every(value => value > 0.5));
  assert.ok(envelope.peaks.slice(75).every(value => value === 0));
  assert.ok(sampleBiomaskAudioTraceV270(envelope, 1, 72).every(value => value === 0));
  assert.ok(sampleBiomaskAudioTraceV270(envelope, 2.8, 72).some(value => value > 0.5));
  assert.deepEqual(sampleBiomaskAudioTraceV270(null, 2), Array(72).fill(0));
  assert.deepEqual(biomaskAudioOverviewV270(null), Array(72).fill(0));
  assert.ok(biomaskAudioOverviewV270(envelope).every(Number.isFinite));
  assert.deepEqual(buildBiomaskAudioEnvelopeV270([pcm], 0).peaks, Array(768).fill(0));
});

test("Pause et seek suivent le même temps média sans fabriquer une nouvelle capture", () => {
  const pcm = new Float32Array(1000).fill(0.4);
  const envelope = buildBiomaskAudioEnvelopeV270([pcm], 1000);
  const first = sampleBiomaskAudioTraceV270(envelope, 0.5);
  assert.deepEqual(sampleBiomaskAudioTraceV270(envelope, 0.5), first);
  assert.notDeepEqual(sampleBiomaskAudioTraceV270(envelope, 0.2), first);
  assert.equal(biomaskAudioPhaseV270({ intent: "playback", media: "ended", confirmed: true, analysisMs: 2000 }), "finished");
  assert.equal(biomaskAudioPhaseV270({ intent: "playback", media: "failed", confirmed: true, analysisMs: 2000 }), "unavailable");
});

test("La capture à mouvements réduits révèle seulement la portion déjà entendue", () => {
  const envelope = { duration: 8, peaks: [0.2, 0.4, 0.6, 0.8, 1, 0.5, 0.3, 0.1] };
  assert.deepEqual(biomaskAudioOverviewV270(envelope, 8, 0), Array(8).fill(0));
  assert.deepEqual(biomaskAudioOverviewV270(envelope, 8, 2), [0.2, 0.4, 0, 0, 0, 0, 0, 0]);
  assert.deepEqual(biomaskAudioOverviewV270(envelope, 8, 5), [0.2, 0.4, 0.6, 0.8, 1, 0, 0, 0]);
  assert.deepEqual(biomaskAudioOverviewV270(envelope, 8, 99), envelope.peaks);
  assert.deepEqual(biomaskAudioOverviewV270(envelope, 8), envelope.peaks, "a stored phrase may display its complete overview");
  assert.deepEqual(biomaskAudioOverviewV270(envelope, 8, NaN), Array(8).fill(0));
});

test("Mémorisé dépend du journal confirmé, jamais du seul chronomètre ou du chargement audio", () => {
  const input = { intent: "capture", media: "ended", confirmed: false, analysisMs: 5000 };
  assert.equal(biomaskAudioPhaseV270(input), "analysing");
  assert.equal(biomaskAudioPhaseV270({ ...input, confirmed: true }), "stored");
  assert.equal(biomaskAudioPhaseV270({ ...input, media: "playing", confirmed: true }), "capturing");
  assert.equal(biomaskAudioPhaseV270({ ...input, media: "stopped", confirmed: true }), "interrupted");
  assert.equal(biomaskAudioPhaseV270({ ...input, media: "failed", confirmed: true }), "stored");
  assert.equal(biomaskAudioPhaseV270({ ...input, media: "paused", confirmed: true }), "paused");
});

test("L’analyse gèle en pause/onglet caché et limite le rattrapage d’une trame suspendue", () => {
  assert.equal(advanceBiomaskAnalysisV270(100, 5000, "ended", true), 100);
  assert.equal(advanceBiomaskAnalysisV270(100, 5000, "ended", false), 200);
  assert.equal(advanceBiomaskAnalysisV270(100, 50, "playing", false), 100);
  assert.equal(advanceBiomaskAnalysisV270(700, 50, "ended", false), BIOMASK_AUDIO_ANALYSIS_MS_V270);
  assert.equal(advanceBiomaskAnalysisV270(100, NaN, "ended", false), 100);
});

test("Le raccord réel n’annonce rien sur un ordre rejeté ou un échec d’enregistrement", () => {
  const contract = ADJUTANT_FIELD_CONTRACTS.find(row => row.id === "T-CT-07A");
  let view = createEarthFieldView(contract);
  assert.equal(advanceEarthField(contract, view, { kind: "interact" }), null);
  assert.equal(congoCapturedFrequencyV270(contract.id, earthFieldGoal(contract, view).id, "interact", false), null);
  for (const command of [
    { kind: "move", direction: "right" }, { kind: "move", direction: "right" }, { kind: "move", direction: "down" },
    { kind: "mode", mode: "em" }, { kind: "crouch" },
  ]) view = advanceEarthField(contract, view, command);
  const goal = earthFieldGoal(contract, view);
  const next = advanceEarthField(contract, view, { kind: "interact" });
  assert.ok(next);
  assert.equal(congoCapturedFrequencyV270(contract.id, goal.id, "interact", false), null, "save failure must not start presentation");
  assert.equal(congoCapturedFrequencyV270(contract.id, goal.id, "interact", true), "A");
  assert.equal(congoCapturedFrequencyV270(contract.id, goal.id, "move", true), null);
  assert.equal(congoCapturedFrequencyV270("another-contract", goal.id, "interact", true), null);
  assert.equal(congoCapturedFrequencyV270(contract.id, "imitation", "interact", true), null);
  assert.deepEqual(CONGO_VOICES.filter(voice => congoVoiceRecorded(voice, next.completed)).map(voice => voice.id), ["releve"]);
});
