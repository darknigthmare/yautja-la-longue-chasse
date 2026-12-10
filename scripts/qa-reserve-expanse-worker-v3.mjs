/** Campaign preparation in a short-lived process, before browser bundling. */
import assert from 'node:assert/strict';
import { homeworldSceneSsrV78 } from '../tests/helpers/homeworld-scene-ssr-v78.mjs';
import { reserveIntakeCampaignV1, RESERVE_INTAKE_FIXTURE_V1 } from '../tests/helpers/reserve-intake-campaign-v1.mjs';
const source = homeworldSceneSsrV78();
const campaign = reserveIntakeCampaignV1(source);
const captureId = campaign.capture(); campaign.commit(campaign.admissionProposal());
const { recruitExpeditionMember, assignExpeditionMember } = source.load('app/game/systems/planetInsertion.ts');
const shipId = campaign.domain.getReserveHuntView(campaign.game.save).context.shipId;
assert(shipId, 'The physically acquired departure hull is required.');
const roster = assignExpeditionMember(recruitExpeditionMember(null, campaign.game.save.createdAt, 'karhek'), campaign.game.save.createdAt, shipId, 'karhek');
const candidate = { ...campaign.game.save, expeditionRoster: roster,
  inventory: { ...campaign.game.save.inventory, unlockedGearIds: [...campaign.game.save.inventory.unlockedGearIds, 'netgun'] },
  loadout: { ...campaign.game.save.loadout, gearIds: ['netgun', 'motion-sensor'] },
  appearance: { ...campaign.game.save.appearance, presetId: 'custom', dreadStyleId: 'ringed', armorTintId: 'bronze' },
  settings: { ...campaign.game.save.settings, masterVolume: .7, effectsVolume: .7, musicVolume: 0 } };
const written = campaign.saves.writeSaveWithStatus(candidate, campaign.game.storage, campaign.game.key);
assert(written.persisted, written.failure); campaign.game.save = written.save;
const humanOffer = campaign.domain.getReserveHuntView(campaign.game.save).offers.find(offer => offer.definitionId === 'sere-voss' || offer.id.endsWith(':sere-voss'));
assert(humanOffer?.available); campaign.reserve({ type: 'buy', offerId: humanOffer.id });
const humanId = campaign.domain.getReserveHuntView(campaign.game.save).captives.find(prey => prey.definitionId === 'sere-voss').id;
campaign.reserve({ type: 'configure', draft: { ...campaign.domain.getReserveHuntView(campaign.game.save).state.draft,
  worldId: 'vharuun-expanse-v3', preyIds: [captureId, humanId], doctrine: 'clan', headStartSeconds: 0, dropZoneId: 'near', allyIds: ['karhek'] } });
assert.deepEqual(campaign.domain.getReserveHuntView(campaign.game.save).launchIssues, [], 'Declared preparation must be eligible before a browser launch.');
process.stdout.write(JSON.stringify({ save: campaign.game.save, fixture: RESERVE_INTAKE_FIXTURE_V1,
  preparation: 'Real clan foundation, V161 ship acquisition, Endgame capture and stasis admission reducers. Rank, earlier hunts, owned netgun, cosmetic appearance, audio mix and recruited acolyte are declared prerequisites; the human caisson is bought through the actual Reserve reducer; no field exists before the UI launch.',
  commands: campaign.game.commands, foundation: campaign.game.foundation }));
