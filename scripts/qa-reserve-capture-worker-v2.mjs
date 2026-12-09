/** Short-lived pure preparation/reference process. Only JSON crosses its
 * boundary; the browser runner retains no TypeScript loader or Canvas module. */
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const kind = process.argv[2], root = fileURLToPath(new URL('../', import.meta.url));
assert(kind === 'prepare' || kind === 'skip', 'expected a preparation or skip-reference operation');
const { homeworldSceneSsrV78 } = await import('../tests/helpers/homeworld-scene-ssr-v78.mjs');
const source = homeworldSceneSsrV78(root);
let result;
if (kind === 'prepare') {
  const { reserveCaptureCampaignV2, RESERVE_CAPTURE_FIXTURE_V2 } = await import('../tests/helpers/reserve-capture-runtime-v2.mjs');
  const campaign = reserveCaptureCampaignV2({ source });
  const ready = { save: structuredClone(campaign.game.save), commands: structuredClone(campaign.game.commands), foundation: campaign.game.foundation };
  const bindings = source.load('app/game/systems/controlBindings.ts').normalizeControlBindings(ready.save.settings.controlBindings).bindings;
  const controls = Object.fromEntries(['moveLeft', 'moveRight', 'jump', 'aim', 'interact', 'useGearOne', 'useGearTwo', 'pause']
    .map(action => [action, bindings['hunt.' + action][0]]));
  result = { version: 1, kind, nodeVersion: process.version, ready, controls, fixture: RESERVE_CAPTURE_FIXTURE_V2 };
} else {
  // This is the exact durable pre-skip field observed in the real browser.
  // No position, timeline, body, geometry or gameplay value is substituted.
  const field = JSON.parse(readFileSync(0, 'utf8'));
  const { skipReserveHuntDeploymentV1 } = source.load('app/game/systems/reserveHuntSimulationV2.ts');
  result = { version: 1, kind, nodeVersion: process.version, field: skipReserveHuntDeploymentV1(field) };
}
process.stdout.write(JSON.stringify(result));
