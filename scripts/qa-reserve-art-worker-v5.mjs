/** Canonical, explicitly Node-prepared source capture for the art/intake recipe.
 * This is not a browser capture journey: the browser starts with its real,
 * persisted pending receipt, then operates the production admission panel. */
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import { homeworldSceneSsrV78 } from '../tests/helpers/homeworld-scene-ssr-v78.mjs';
import { reserveCaptureCampaignV2, playReserveCaptureV2, RESERVE_CAPTURE_FIXTURE_V2 } from '../tests/helpers/reserve-capture-runtime-v2.mjs';
import { RESERVE_INTAKE_FIXTURE_V1 } from '../tests/helpers/reserve-intake-campaign-v1.mjs';

const source = homeworldSceneSsrV78();
const campaign = reserveCaptureCampaignV2({ source, key: 'reserve-art-qa-v5-preparation' });
const played = playReserveCaptureV2(campaign, { source: 'hunt-legacy-v7', definitionId: 'colonial-marine' });
played.settle();
const restored = campaign.saves.loadSaveWithStatus(campaign.game.storage, campaign.game.key);
assert(restored.loaded && restored.source === 'primary', 'the canonical preparation survives the real parser');
const save = restored.save, view = campaign.domain.getReserveHuntView(save);
const pending = view.intake.pendingCaptures ?? (view.intake.pending ? [view.intake.pending] : []);
assert.equal(pending.length, 1, 'one actually captured Marine is pending');
assert(pending[0].available && !view.intake.issue, 'the source receipt is eligible for the real admission command');
assert.equal(pending[0].art.src, '/game/sprites/v7/enemies/humanoid-badblood/colonial-marine-sheet.png');
assert.equal(played.state.enemies[0].alive, true);
assert.equal(played.state.kills, 0);
assert(played.observed.wasRestrained && played.observed.securedAt !== null);
assert(played.report.reserveCaptureDeliveryV2, 'the native engine produced the delivery proof');
assert.equal(save.reserveCaptureIntakeV2.pending[0].captureId, pending[0].captureId);
const manifest = JSON.parse(await fs.readFile(new URL('../app/game/data/reserveLiveCapturePosesV5.json', import.meta.url), 'utf8'));
process.stdout.write(JSON.stringify({ version: 5, kind: 'canonical-node-preparation', save, manifest,
  expected: { captureId: pending[0].captureId, captiveCount: view.state.captives.length, pendingCount: pending.length },
  scope: 'Real native Canvas capture replay in Node, followed by browser art and admission checks. No GameClient or full browser capture journey is claimed.',
  prerequisites: { campaign: RESERVE_INTAKE_FIXTURE_V1, sourceCapture: RESERVE_CAPTURE_FIXTURE_V2,
    note: 'Rank, previous hunts, balance, survey and owned netgun are declared. Actual clan/ship reducers, native net/secure/boarding inputs, expedition settle and canonical writes produce this pending receipt; no receipt or body outcome is fabricated.' },
  preparationCommands: campaign.game.commands, captureCommands: played.commands,
  inputs: played.inputs, inputTraceScope: 'Native input transitions and observations sampled every 60 frames by the existing canonical driver.',
  observed: played.observed, terminalReport: played.report,
  terminalActor: { alive: played.state.enemies[0].alive, kills: played.state.kills },
  parser: { loaded: restored.loaded, source: restored.source } }));
