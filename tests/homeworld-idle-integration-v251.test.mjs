import test from 'node:test';
import assert from 'node:assert/strict';
import { createElement } from 'react';
import { homeworldSceneSsrV78 } from './helpers/homeworld-scene-ssr-v78.mjs';

const qa = homeworldSceneSsrV78();
const clans = qa.load('app/game/systems/homeworldClanCastingV115.ts');
const regions = qa.load('app/game/systems/homeworldRegionsV68.ts');
const interiors = qa.load('app/game/systems/homeworldInteriorsV64.ts');
const cntlip = qa.load('app/game/systems/homeworldCntlipPhysicalV77.ts');
const fallback = createElement('span', { 'data-original-body': 'retained' });
const image = html => Object.fromEntries([...html.match(/<img\b([^>]*)>/)[1].matchAll(/([\w:-]+)="([^"]*)"/g)].map(([, key, value]) => [key, value]));
const style = html => image(html).style;

test('V251: clan chiefs breathe on the scene clock while preserving identity, native direction and ground pivot', () => {
  for (const source of clans.HOMEWORLD_CLAN_NPC_SOURCES_V115) {
    const props = { npcId: source.npcId, regionId: source.regionId, height: 100, seconds: 0 };
    const first = qa.render('app/game/HomeworldClanNpcSpriteV115.tsx', props);
    const second = qa.render('app/game/HomeworldClanNpcSpriteV115.tsx', { ...props, seconds: 1.2 });
    assert.notEqual(style(first), style(second));
    assert.equal(image(first).src, source.src);
    assert.equal(image(second)['data-native-facing'], '1');
    assert.equal(image(second)['data-native-animation-status'], 'single-pose-static', 'source is still one authored drawing');
    const scale = 100 / source.bodyHeightPixels;
    assert.ok(style(second).includes(`transform-origin:${source.pivot.x * scale}px ${source.pivot.y * scale}px`));
    const reduced = qa.render('app/game/HomeworldClanNpcSpriteV115.tsx', { ...props, reducedMotion: true });
    assert.equal(reduced, qa.render('app/game/HomeworldClanNpcSpriteV115.tsx', { ...props, seconds: 900, reducedMotion: true }));
  }
});

test('V251: the preserved regional guard receives idle motion without becoming a fake walking sheet', () => {
  const definition = regions.HOMEWORLD_REGIONS_V68['storm-chain'];
  const query = { regionId: 'storm-chain', clanName: definition.clan,
    resident: definition.residents.find(item => item.id === 'watcher-b') };
  const props = { query, children: fallback, seconds: 0 };
  const first = qa.render('app/game/HomeworldRegionalWatchV86.tsx', props);
  const second = qa.render('app/game/HomeworldRegionalWatchV86.tsx', { ...props, seconds: 1.2 });
  assert.notEqual(style(first), style(second));
  assert.equal(image(first).src, image(second).src);
  assert.equal(image(second)['data-native-clip'], 'single-pose-static');
  assert.equal(qa.render('app/game/HomeworldRegionalWatchV86.tsx', { ...props, reducedMotion: true }),
    qa.render('app/game/HomeworldRegionalWatchV86.tsx', { ...props, seconds: 900, reducedMotion: true }));
  assert.match(qa.render('app/game/HomeworldRegionalWatchV86.tsx', { ...props, query: { ...query, moving: true } }), /data-original-body="retained"/);
});

test('V251: Cnt’lip hosts, ferryman and Saar use the owning scene clock and reduced motion', () => {
  const host = cntlip.HOMEWORLD_CNTLIP_HOSTS_V77[0];
  const cases = [
    ['app/game/HomeworldCntlipHostsV77.tsx', { room: interiors.homeworldInteriorForBuildingV64(host.buildingId) }],
    ['app/game/HomeworldLavaSceneV77.tsx', { actor: { x: 0, y: 3800 }, floor: '0', camera: { x: 0, y: 2100, viewWidth: 1200, viewHeight: 900 } }],
    ['app/game/HomeworldHorizonsO6.tsx', { level: qa.load('app/game/systems/originHorizonsO6.ts').horizonSiteO6('saar').levelId, elevation: 0 }],
  ];
  for (const [component, props] of cases) {
    const first = qa.render(component, { ...props, seconds: 0 });
    const second = qa.render(component, { ...props, seconds: 1.2 });
    assert.match(first, /data-idle-motion-v246="single-drawing-breath"/, component);
    assert.notEqual(first, second, component);
    const reduced = qa.render(component, { ...props, seconds: 0, reducedMotion: true });
    // React useId differs between SSR roots only if the caller changes identity;
    // both actual calls have the same component tree and stable reduced frame.
    assert.equal(reduced, qa.render(component, { ...props, seconds: 50, reducedMotion: true }));
  }
});

test('V251: the actual regional scene selects native youth motion for Classic without a special training atlas', () => {
  const save = qa.load('app/game/save.ts').defaultSave('2026-12-08T16:00:00.000Z');
  save.prologue = qa.load('app/game/systems/nurseryCampaign.ts').createNurseryCampaign(true);
  save.appearance = { ...save.appearance, bodyMorphId: 'classic', bodyBuildIdV180: 'balanced' };
  const checkpoint = regions.createHomeworldRegionV68('ash-marches', 'qa-youth-v251', true);
  const html = qa.render('app/game/HomeworldRegionV68.tsx', { save, checkpoint, regionId: 'ash-marches', onCheckpoint: () => true, onReachCity: () => true });
  assert.match(html, /data-region-player="true"[^>]*data-youth-appearance="true"/);
  assert.match(html, /data-homeworld-unblooded-v72="idle"/);
  assert.match(html, /data-native-source="\/game\/homeworld\/v74\/youth\//);
  assert.doesNotMatch(html, /<img[^>]*src="\/game\/prologue\/v47\/unblooded-player.png"/);
});
