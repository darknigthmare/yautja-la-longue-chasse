import { createRoot } from 'react-dom/client';
import HuntCanvas, { __companionMeleeQaV27 as native } from 'companion-melee-native-v27';
import { defaultSave } from '../../app/game/save';
import { MISSION_BY_ID } from '../../app/game/data';

const save = defaultSave('2026-12-08T10:00:00.000Z');
const mission = MISSION_BY_ID['jungle-vey'];
const insertionPlan = { version: 1, method: 'ship', team: 'triad' };
const persisted = [];
window.__HUNT_QA_EXPOSE__ = true;

function game() {
  const value = document.querySelector('canvas')?.__huntQaState;
  if (!value) throw Error('Mounted HuntCanvas has not exposed its live state');
  return value;
}

function seed({ blocker = null, secondEnemy = false } = {}) {
  const g = game(), actor = g.insertion.companions[0], partner = g.insertion.companions[1];
  // Fixture encounter admission only. No campaign, recruitment or earned receipt
  // is created; real UI handlers and native companion damage run below.
  g.world = { ...g.world, platforms: [], hazards: [], covers: [], climbables: [] };
  g.phase = 'tracking';
  Object.assign(g.player, { x: 300, y: g.world.floorY - g.player.height,
    velocityX: 0, velocityY: 0, grounded: true, health: g.player.maxHealth,
    climbing: false, cloaked: false });
  Object.assign(actor, { x: 500, y: g.world.floorY - actor.height,
    velocityX: 0, velocityY: 0, grounded: true, status: 'active',
    health: actor.maxHealth, attackCooldown: 0, attackFlash: 0, order: 'guard' });
  Object.assign(partner, { x: 1900, y: g.world.floorY - partner.height,
    velocityX: 0, velocityY: 0, grounded: true, status: 'active',
    health: partner.maxHealth, attackCooldown: 2, attackFlash: 0, order: 'hold' });
  if (blocker === 'player') g.player.x = 565;
  if (blocker === 'partner') partner.x = 565;
  const enemy = native.makeEnemy('qa-v27-front', 'bad-blood-initiate', mission.id,
    630, g.world.width, 100, 18, 0, 1, 1);
  Object.assign(enemy, { x: 630, y: g.world.floorY - actor.height,
    width: actor.width, height: actor.height, health: 100, maxHealth: 100,
    active: true, alive: true, boss: false, waveActivationAt: null,
    pendingAttackId: 'qa-v27-live-telegraph', pendingAttackTargetId: 'hunter' });
  g.enemies = [enemy];
  g.aiBrains = { [enemy.id]: { ...native.createAiBrain(enemy.id, enemy.kind),
    mode: 'engage', lostContactSeconds: 0 } };
  if (secondEnemy) {
    enemy.x = 610;
    const other = { ...enemy, id: 'qa-v27-clear', x: 370 };
    g.enemies.push(other);
    g.aiBrains[other.id] = { ...native.createAiBrain(other.id, other.kind),
      mode: 'engage', lostContactSeconds: 0 };
  }
  g.noiseEvents = []; g.tracks = []; g.scentNodes = [];
  g.insertion.patrolIds = []; g.insertion.alertedIds = [];
  return state();
}

function state() {
  const g = game();
  return JSON.parse(JSON.stringify({
    elapsed: g.elapsed, paused: g.paused, phase: g.phase,
    player: { x: g.player.x, health: g.player.health },
    members: g.insertion.companions.map(member => ({
      ...member,
      weaponSlot: native.companionPlayerState(g.player, member).activeWeaponSlot,
      bladeExtension: native.companionPlayerState(g.player, member).bladeExtension,
    })),
    enemies: g.enemies.map(enemy => ({ id: enemy.id, health: enemy.health })),
    persistenceCount: persisted.length,
  }));
}

window.__companionMeleeBrowserV27 = {
  state, seed,
  clearBlocker() {
    const g = game();
    g.player.x = 300; g.insertion.companions[1].x = 1900;
  },
  tick(delta = 0) {
    const g = game();
    if (!g.paused) throw Error('Deterministic fixture ticks require the real pause menu');
    g.paused = false;
    try { native.updateHuntInsertionCompanions(g, mission, delta); }
    finally { g.paused = true; }
    return state();
  },
};

createRoot(document.getElementById('root')).render(
  <main>
    <header><h1>Compagnons : ordres et mêlée</h1>
      <p>Recette locale du composant de chasse. Rencontre préparée et images de repli ; aucune progression de campagne.</p>
    </header>
    <HuntCanvas mission={mission} encounterRun={0} insertionPlan={insertionPlan}
      insertionRunId="qa-companion-melee-v27" insertionShipId="wolf-ship"
      loadout={save.loadout} inventory={save.inventory} appearance={save.appearance}
      difficulty={save.settings.difficultyId} controlBindings={save.settings.controlBindings}
      huntAccessibility={save.settings.huntAccessibility} explorationProgress={save.exploration}
      reducedGore={true} screenShake={false} highContrastVision={false}
      onFinish={() => {}} onAbort={() => {}}
      onPersistHunt={payload => persisted.push(payload)} />
  </main>,
);
