/** Declared campaign prerequisites followed by canonical commands and writes.
 * Browser checkpoints never assign an actor position, injury or outcome. */
import assert from 'node:assert/strict';
import { homeworldSceneSsrV78 } from '../tests/helpers/homeworld-scene-ssr-v78.mjs';
import { reserveIntakeCampaignV1, RESERVE_INTAKE_FIXTURE_V1 } from '../tests/helpers/reserve-intake-campaign-v1.mjs';
import { reserveRescueCampaignV1, playReserveRescueInjuryV1 } from '../tests/helpers/reserve-rescue-campaign-v1.mjs';

const source = homeworldSceneSsrV78(), c = reserveIntakeCampaignV1(source);
const captured = c.capture(); c.commit(c.admissionProposal());
const insertion = source.load('app/game/systems/planetInsertion.ts');
const dogs = source.load('app/game/systems/huntingHoundsV147.ts');
const shipId = c.domain.getReserveHuntView(c.game.save).context.shipId;
let roster = null;
for (const id of ['karhek', 'saketh']) roster = insertion.assignExpeditionMember(
  insertion.recruitExpeditionMember(roster, c.game.save.createdAt, id), c.game.save.createdAt, shipId, id);
const dog = dogs.recruitHoundV147(dogs.emptyHuntingHoundsV147(), { id: 'hound-qa-return-v4', name: 'Brèche', catalogueId: 'breche' });
assert(dog.ok, dog.reason);
const prepared = c.saves.writeSaveWithStatus({ ...c.game.save, expeditionRoster: roster, houndsV147: dog.state,
  appearance: { ...c.game.save.appearance, presetId: 'custom', dreadStyleId: 'ringed', armorTintId: 'bronze' },
  inventory: { ...c.game.save.inventory, unlockedGearIds: [...c.game.save.inventory.unlockedGearIds, 'netgun'] },
  loadout: { ...c.game.save.loadout, gearIds: ['netgun', 'motion-sensor'] } }, c.game.storage, c.game.key);
assert(prepared.persisted, prepared.failure); c.game.save = prepared.save;
const purchased = [];
for (let i = 0; i < 2; i++) {
  const offer = c.domain.getReserveHuntView(c.game.save).offers.find(item => item.available && item.cargo === 1);
  assert(offer, 'A finite, eligible lightweight market occupant is required.');
  c.reserve({ type: 'buy', offerId: offer.id });
  purchased.push(c.game.save.reserveHuntV1.captives.at(-1).id);
}
c.reserve({ type: 'configure', draft: { ...c.domain.getReserveHuntView(c.game.save).state.draft,
  worldId: 'vharuun', preyIds: [captured, ...purchased], doctrine: 'clan', headStartSeconds: 0,
  dropZoneId: 'near', allyIds: ['karhek', 'saketh'], houndId: 'hound-qa-return-v4' } });
assert.deepEqual(c.domain.getReserveHuntView(c.game.save).launchIssues, []);
const group = { save: c.game.save, context: null, commands: c.game.commands,
  preparation: 'Rank/earlier planetary successes, two recruited acolytes, one owned hound and cosmetics are declared. Actual clan/ship/source capture/stasis/market/configure reducers precede the browser departure.',
  fixture: RESERVE_INTAKE_FIXTURE_V1 };

const rescue = reserveRescueCampaignV1(source, { presentationRules: 'loadout-v1' });
playReserveRescueInjuryV1(rescue);
const injured = { save: structuredClone(rescue.game.save), context: rescue.game.context, commands: structuredClone(rescue.game.commands),
  preparation: 'Established Elite/acolyte/ship prerequisites are declared. Every injury, capture and position after launch is produced by replayed field inputs and the real writer. Browser resumes beside the injured acolyte.' };
const extraction = rescue.worlds.reserveHuntWorldV2(rescue.game.save.reserveHuntV1.active.worldId).extraction;
rescue.advance(field => field.hybrid.sceneId !== extraction.sceneId ? rescue.pilot.travel(field, extraction.sceneId)
  : rescue.pilot.toward(field, extraction), field => field.hybrid.sceneId === extraction.sceneId
    && field.hybrid.player.grounded && rescue.pilot.distance(field.player, extraction) < extraction.radius - 6, 1000);
assert.equal(rescue.game.save.reserveHuntV1.active.supports[0].status, 'down');
assert.equal(rescue.game.save.reserveHuntV1.active.phase, 'hunt');
const abandon = { save: rescue.game.save, context: rescue.game.context, commands: rescue.game.commands,
  preparation: injured.preparation + ' The canonical pilot then walks to the shuttle without extracting or rescuing.' };
process.stdout.write(JSON.stringify({ group, injured, abandon }));
