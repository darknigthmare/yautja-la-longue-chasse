import assert from 'node:assert/strict';
import test from 'node:test';
import { homeworldSceneSsrV78 } from './helpers/homeworld-scene-ssr-v78.mjs';
import { reserveIntakeCampaignV1 } from './helpers/reserve-intake-campaign-v1.mjs';

const source = homeworldSceneSsrV78();
const neverDispatch = () => { throw new Error('Rendering must never acquire or admit a captive'); };
const button = (html, marker) => {
  const found = html.match(new RegExp('<button\\b[^>]*' + marker + '[^>]*>'))?.[0];
  assert(found, 'the requested action is rendered: ' + marker);
  return found;
};
function renderEndgame(c, save = c.game.save) {
  const view = c.domain.getReserveHuntView(save);
  return source.render('app/game/EndgamePanelV213.tsx', {
    state: save.endgameV213, ctx: c.campaign.endgameContextFromSaveV213(save), disabled: false,
    intake: view.intake, intakeRevision: view.state.revision,
    onCommand: neverDispatch, onIntakeCommand: neverDispatch,
  });
}
function renderIntake(c, blocked = false) {
  return source.render('app/game/ReserveHuntIntakePanelV1.tsx', {
    intake: c.domain.getReserveHuntView(c.game.save).intake, blocked, onAdmit: neverDispatch,
  });
}

test('les anciennes prises ne deviennent pas des admissions et les deux destinations sont explicites', () => {
  const c = reserveIntakeCampaignV1(source, { legacyHold: ['cryostalker', 'cryostalker'] });
  const before = JSON.stringify(c.game.save), html = renderEndgame(c);
  assert.match(html, /Traquer pour la stase · Cryostalker/);
  assert.match(html, /Captures pour la réserve du clan de la Roche-Voilée/);
  assert.doesNotMatch(button(html, 'data-reserve-intake-start-v1="origin"'), /disabled/);
  assert.doesNotMatch(button(html, 'data-reserve-intake-start-v1="mission"'), /disabled/);
  assert.doesNotMatch(html, /data-reserve-intake-admit|data-reserve-intake-capture/);
  assert.equal(renderIntake(c), '');
  assert.equal(JSON.stringify(c.game.save), before);
  assert.equal(c.game.save.endgameV213.captureIntakeV1, undefined);
});

test('la nouvelle traque montre le Cryostalker natif, son filet et une sortie vivante à chaque étape', () => {
  const c = reserveIntakeCampaignV1(source);
  c.startCapture();
  let html = renderEndgame(c);
  assert.match(html, /data-earth-duel-native-target="\/game\/sprites\/cryostalker.webp"/);
  assert.match(html, />Abandonner la traque</);
  assert.doesNotMatch(html, /data-reserve-intake-admit|>Laisser repartir vivant</);
  c.captureToDecision();
  html = renderEndgame(c);
  assert.match(html, /data-earth-duel-net/);
  assert.match(html, /Filet de capture autour de Cryostalker, toujours en vie/);
  assert.match(html, />Assurer le filet et embarquer vivant</);
  assert.match(html, />Laisser repartir vivant</);
  assert.doesNotMatch(html, />Abandonner la traque<|>Conclure l’affrontement<|data-reserve-intake-admit/);
  const legacy = c.endgame.actEndgameV213(c.beforeCapture.endgameV213,
    { type: 'capture-start', captive: 'cryostalker' }, c.campaign.endgameContextFromSaveV213(c.beforeCapture));
  assert(legacy.ok, legacy.message);
  const oldHtml = renderEndgame(c, { ...c.beforeCapture, endgameV213: legacy.state });
  assert.doesNotMatch(oldHtml, /data-earth-duel-native-target|>Abandonner la traque</);
});

test('le reçu joué donne une seule admission lisible, suspend les nouveaux départs puis disparaît après confirmation', () => {
  const c = reserveIntakeCampaignV1(source, { legacyHold: ['cryostalker'] }), id = c.capture(true);
  const before = JSON.stringify(c.game.save), card = renderIntake(c), html = renderEndgame(c);
  assert(card.includes('data-reserve-intake-capture="' + id + '"'));
  assert.match(card, /PRISE VIVANTE À BORD|Capture au filet · Nivalis-K/);
  assert.match(card, /href="\/game\/sprites\/cryostalker.webp"/);
  assert.match(card, /Cette prise reste à bord tant que son admission n’est pas confirmée/);
  assert.doesNotMatch(button(card, 'data-reserve-intake-admit='), /disabled/);
  assert.match(button(renderIntake(c, true), 'data-reserve-intake-admit='), /disabled/);
  assert.match(button(html, 'data-reserve-intake-start-v1="origin"'), /disabled/);
  assert.match(button(html, 'data-reserve-intake-start-v1="mission"'), /disabled/);
  assert.equal((html.match(/data-reserve-intake-admit=/g) ?? []).length, 1);
  assert.equal(JSON.stringify(c.game.save), before);
  c.commit(c.admissionProposal());
  assert.equal(renderIntake(c), '');
  assert.doesNotMatch(renderEndgame(c), /data-reserve-intake-admit|data-reserve-intake-capture/);
  assert.deepEqual(c.game.save.endgameV213.hold, ['cryostalker']);
  assert.equal(c.game.save.reserveHuntV1.captives.filter(captive => captive.id === id).length, 1);
});

test('une stase pleine conserve la prise visible et une intégrité refusée ne propose aucune admission', () => {
  const c = reserveIntakeCampaignV1(source);
  c.fillStasis(); const id = c.capture();
  c.game.save = c.restored();
  const before = JSON.stringify(c.game.save), card = renderIntake(c);
  assert(card.includes('data-reserve-intake-capture="' + id + '"'));
  assert.match(card, /Stase pleine — la prise reste à bord/);
  assert.match(card, /Admission en attente/);
  assert.match(button(card, 'data-reserve-intake-admit='), /disabled/);
  assert.equal(JSON.stringify(c.game.save), before);
  const invalid = structuredClone(c.game.save);
  invalid.endgameV213.captureIntakeV1.closedThrough += 1;
  const readout = c.domain.getReserveHuntView(invalid).intake;
  assert(readout.issue);
  const refused = source.render('app/game/ReserveHuntIntakePanelV1.tsx', { intake: readout, onAdmit: neverDispatch });
  assert.match(refused, /role="alert"/);
  assert.doesNotMatch(refused, /data-reserve-intake-admit/);
  assert.match(button(renderEndgame(c, invalid), 'data-reserve-intake-start-v1="origin"'), /disabled/);
});

test('le dossier désactive ses rubriques et son retour seulement pendant une écriture de capture en attente', () => {
  const c = reserveIntakeCampaignV1(source), before = JSON.stringify(c.game.save);
  const props = { save: c.game.save, onClose: neverDispatch };
  const normal = source.render('app/game/ClanChroniclePanel.tsx', props);
  const locked = source.render('app/game/ClanChroniclePanel.tsx', { ...props, navigationLocked: true });
  for (const [html, disabled] of [[normal, false], [locked, true]]) {
    const navigation = html.match(/<nav\b[^>]*aria-label="Rubriques du dossier"[^>]*>[\s\S]*?<\/nav>/)?.[0];
    assert(navigation, 'the real dossier navigation is rendered');
    const tabs = navigation.match(/<button\b[^>]*>/g) ?? [];
    assert.equal(tabs.length, 4, 'all four sections participate in the navigation lock');
    for (const tab of tabs) assert.equal(/\bdisabled(?:=|\s|>)/.test(tab), disabled);
    const back = html.match(/<button\b[^>]*>Retour<\/button>/)?.[0];
    assert(back, 'the real return action is rendered');
    assert.equal(/\bdisabled(?:=|\s|>)/.test(back), disabled);
  }
  assert.doesNotMatch(normal, /data-reserve-capture-navigation-locked/);
  assert.match(locked, /data-reserve-capture-navigation-locked/);
  assert.equal(JSON.stringify(c.game.save), before, 'the lock only changes navigation controls');
});
