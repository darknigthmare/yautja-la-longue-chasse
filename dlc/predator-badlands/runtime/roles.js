/* Visual roles of the preserved simulation. These functions never mutate its state. */
(() => {
  'use strict';
  const groupedEnemies = {
    bone_bison_boss: 'bone_bison', dek_boss: 'dek_organic', dek_target: 'dek',
    kalisk_ally: 'kalisk', kalisk_boss: 'kalisk', kwei_spar: 'kwei',
    luna_bug_boss: 'luna_bug', njohrr_boss: 'njohrr', njohrr_script: 'njohrr',
    tessa_loader_boss: 'power_loader'
  };
  const windupArt = {
    bone_bison: 'bison_charge', genna_vulture: 'vulture_dive', kalisk: 'kalisk_strike',
    spike_pod: 'spike_pod_active', explosive_grub: 'explosive_grub_weapon',
    imbre_anguis: 'squirt_cannon'
  };
  const calmArt = {tree_vine: 'vine_rest', luna_bug: 'luna_rest'};
  function enemyArt(enemy) {
    const base = groupedEnemies[enemy.id] || enemy.id;
    return (enemy.windup > 0 ? windupArt[base] : calmArt[base]) || base;
  }
  const chapters = Object.fromEntries(globalThis.BADLANDS_V2_DATA.campaigns.flatMap(c => c.scenes.map(s => [s.id, s.chapter])));
  function playerArt(state, spec, moving, carrying) {
    if (state.campaign === 'weyland') {
      if (state.gear.includes('power_loader')) return 'power_loader';
      return moving ? 'tessa_walk' : 'tessa';
    }
    if (spec.id === 'pred_pod') return 'escape_pod';
    if (spec.environment === 'SPACE') return 'kwei_ship';
    if (carrying) return 'dek_carries_thia';
    if (state.campaign === 'expedition') return 'dek_unarmed';
    if (spec.chapter >= chapters.pred_return) return 'dek_final';
    if (spec.chapter >= chapters.pred_organic) return 'dek_organic';
    // The historic image contains an open sword. The runtime base leaves the
    // hand empty so the equipment layer alone determines what is held.
    return 'dek_unarmed';
  }
  function drawnCompanion(companion, spec, moving) {
    if (companion.id === 'Bud') {
      if (spec.chapter >= chapters.pred_return) return 'bud_poncho';
      return moving ? 'bud_run' : 'bud';
    }
    if (companion.id === 'Thia') return spec.chapter < chapters.pred_rescue ? 'thia_torso' : 'thia';
    return 'containment_drones';
  }
  function nodeArt(spec, index) {
    if (spec.environment === 'SPACE') return 'ship_controls';
    if (spec.environment === 'SHIP') return spec.objectiveType === 'collect' ? 'gear_case' : 'ship_controls';
    if (spec.environment === 'GENNA') {
      if (spec.id === 'pred_imbre') return 'imbre_anguis';
      return spec.objectiveType === 'collect' ? (index % 2 ? 'antidote' : 'gear_case') : 'scanner_yautja';
    }
    if (spec.environment === 'YAUTJA') return spec.objectiveType === 'collect' ? 'gear_case' : 'scanner_yautja';
    return spec.objectiveType === 'collect' ? 'scanner' : 'relay_wy';
  }
  globalThis.BADLANDS_ROLES = Object.freeze({chapters, enemyArt, playerArt, drawnCompanion, nodeArt});
})();
