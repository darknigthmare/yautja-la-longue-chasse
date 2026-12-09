/* Illustrations de terrain du Serment des Trois Cendres. Coordonnées au centre, rotation en radians. */
'use strict';
window.CinderFieldArt = (() => {
  const groups = {
    equipment: ['pilot-mask', 'wrist-gauntlet', 'wristblades', 'saren-hilt', 'vharak-hilt', 'keshra-hilt', 'medicomp', 'oath-ring', 'plasmacaster'],
    quest: ['register', 'convoy-key', 'stamp-matrix', 'net-cage', 'relay', 'beacon', 'terminal', 'brazier', 'valve'],
    transit: ['tug', 'ferry', 'cargo-sled', 'pontoon', 'watchpost', 'dock-gate', 'wreck-slab', 'mangrove-islet', 'dock-ramp'],
    environment: ['salt-spire', 'hull-ribs', 'salt-crystals', 'mangrove-arch', 'root-knees', 'reeds', 'furnace', 'crucible', 'bellows'],
    echoesA: ['salt-bucket', 'sealed-jar', 'tally-shard', 'salt-glove', 'notched-bowl', 'split-bell', 'soot-rope', 'reed-whistle', 'names-bench'],
    echoesB: ['inverted-lantern', 'cold-punch', 'wax-apron', 'wet-visor', 'filed-gauge', 'watch-bench', 'mask-plinth', 'debt-token', 'track-cast'],
    clan: ['blood-mark', 'lineage-tablet', 'border-post', 'snare', 'lure', 'wake-bowl', 'ingots', 'trial-blade', 'ancestor-mask'],
    expedition: ['mooring', 'ferrules', 'tow-hook', 'bowl-rack', 'bulkhead', 'rescue-lamp', 'depth-probe', 'name-roll', 'counterweight'],
    variants: ['ferry-dark'],
    saltHunt: ['sunrise-ridge', 'halite-tooth', 'rut-edge', 'dust-bed', 'dry-slope', 'split-horizon', 'khar-table', 'frank-step-stele', 'unmarked-sand'],
    circleAndClasps: ['witness-marker', 'rival-marker', 'judge-marker', 'returned-mark', 'judge-bracelet', 'wide-strap', 'double-ring', 'toothed-rivet', 'chevron-mask'],
    visorsAndBanks: ['fang-mask', 'fang-rest', 'chevron-rest', 'tsa-alcove', 'empty-twin-rests', 'twin-visor-niche', 'upstream-root', 'forked-stump', 'tidal-slab'],
    riverClaims: ['downriver-sight', 'upriver-sight', 'high-crossing', 'first-pivot', 'second-pivot', 'share-tree', 'both-banks-stone', 'alternating-marker', 'beast-wallow'],
    packTrail: ['downstream-hook', 'reed-jaw', 'narrow-throat', 'cold-fork', 'pack-circle', 'shed-ring', 'savak-table', 'many-tracks', 'savak-token'],
    watchposts: ['hollow-bark', 'ferry-post', 'echo-pool', 'silent-crossbeam', 'watch-braid', 'blind-gate', 'bank-bell', 'wood-bell', 'porch-bell'],
    bellsAndForge: ['etched-bell', 'old-watch-braid', 'coarse-bar', 'split-bar', 'dense-bar', 'recovery-anvil', 'quench-trough', 'coarse-trial-blade', 'reject-punch'],
    gauntletsAndStone: ['master-gauntlet', 'pupil-gauntlet', 'pupil-brace', 'master-brace', 'black-wrist-seal', 'struck-tablet', 'low-pedestal', 'embers-niche', 'split-slab'],
    witnessesAndHearth: ['witness-one', 'witness-two', 'witness-three', 'visorless-rest', 'asha-alcove', 'bare-pedestal', 'closed-alcove', 'cooled-part', 'khorr-frame'],
    testimonyAndSalt: ['support-strap', 'voice-spool', 'command-die', 'keshra-deposition', 'summons-seal', 'heel-cast', 'healer-footprint', 'red-dust', 'relay-clock'],
    waterEvidence: ['lake-microphone', 'paired-recordings', 'hold-barometer', 'ballast-stack', 'flood-fibres', 'high-rope', 'net-exit', 'cork-floats', 'landing-cleats'],
    forgeEvidence: ['stamped-case', 'outgoing-memory', 'receipt-stamp', 'hold-sounder', 'matrix-rubbing', 'heat-shield', 'smelting-contract', 'bellows-chain', 'threshold-camera']
  };
  const quests = [
    ['pilot-mask', 'track-cast', 'ferrules', 'tow-hook', 'relay'],
    ['mooring', 'relay', 'relay', 'relay', 'tow-hook'],
    ['wreck-slab', 'bowl-rack', 'bulkhead', 'terminal', 'register'],
    ['mooring', 'beacon', 'ferrules', 'root-knees', 'brazier'],
    ['counterweight', 'net-cage', 'net-cage', 'net-cage', 'rescue-lamp'],
    ['mooring', 'depth-probe', 'bulkhead', 'convoy-key', 'terminal'],
    ['stamp-matrix', 'stamp-matrix', 'terminal', 'name-roll', 'relay'],
    ['crucible', 'valve', 'bellows', 'stamp-matrix', 'valve'],
    ['dock-gate', 'filed-gauge', 'counterweight', 'terminal', 'vharak-hilt']
  ];
  const echoIds = [...groups.echoesA, ...groups.echoesB.slice(0, 6)];
  const contracts = {
    C01: ['track-cast', 'lure', 'track-cast'], C02: ['blood-mark', 'trial-blade', 'blood-mark'],
    C03: ['pilot-mask', 'lineage-tablet', 'ancestor-mask'], C04: ['border-post', 'beacon', 'border-post'],
    C05: ['snare', 'lure', 'track-cast'], C06: ['wake-bowl', 'reed-whistle', 'lineage-tablet'],
    C07: ['ingots', 'crucible', 'trial-blade'], C08: ['debt-token', 'trial-blade', 'debt-token'],
    C09: ['mask-plinth', 'lineage-tablet', 'ancestor-mask']
  };
  const sites = {
    C01: [['sunrise-ridge', 'halite-tooth', 'rut-edge'], ['dust-bed', 'dry-slope', 'split-horizon'], ['track-cast', 'khar-table']],
    C02: [['witness-marker', 'rival-marker', 'judge-marker'], ['trial-blade'], ['blood-mark']],
    C03: [['wide-strap', 'double-ring', 'toothed-rivet'], ['chevron-mask', 'fang-mask', 'fang-rest', 'chevron-rest'], ['lineage-tablet', 'tsa-alcove']],
    C04: [['upstream-root', 'forked-stump', 'tidal-slab'], ['downriver-sight', 'upriver-sight', 'high-crossing'], ['first-pivot', 'second-pivot', 'share-tree']],
    C05: [['downstream-hook', 'reed-jaw', 'narrow-throat'], ['beast-wallow', 'cold-fork', 'pack-circle'], ['shed-ring', 'savak-table']],
    C06: [['hollow-bark', 'ferry-post', 'echo-pool'], ['silent-crossbeam', 'watch-braid', 'blind-gate'], ['bank-bell', 'wood-bell', 'porch-bell']],
    C07: [['coarse-bar', 'split-bar', 'dense-bar'], ['furnace', 'recovery-anvil', 'quench-trough'], ['cooled-part', 'khorr-frame']],
    C08: [['master-gauntlet', 'pupil-gauntlet', 'pupil-brace', 'master-brace'], ['trial-blade'], ['debt-token']],
    C09: [['low-pedestal', 'embers-niche', 'split-slab'], ['witness-one', 'witness-two', 'witness-three'], ['visorless-rest', 'asha-alcove']]
  };
  const outcomes = {
    C01: ['frank-step-stele', 'unmarked-sand'],
    C02: ['returned-mark', 'judge-bracelet'],
    C03: ['empty-twin-rests', 'twin-visor-niche'],
    C04: ['both-banks-stone', 'alternating-marker'],
    C05: ['many-tracks', 'savak-token'],
    C06: ['etched-bell', 'old-watch-braid'],
    C07: ['coarse-trial-blade', 'reject-punch'],
    C08: ['black-wrist-seal', 'struck-tablet'],
    C09: ['bare-pedestal', 'closed-alcove']
  };
  const dossierArt = [
    ['heel-cast', 'wide-strap', 'healer-footprint', 'red-dust'],
    ['voice-spool', 'relay-clock', 'lake-microphone', 'paired-recordings'],
    ['hold-barometer', 'bowl-rack', 'register', 'ballast-stack'],
    ['flood-fibres', 'inverted-lantern', 'ferry', 'high-rope'],
    ['net-exit', 'cork-floats', 'landing-cleats', 'beacon'],
    ['stamped-case', 'outgoing-memory', 'receipt-stamp', 'hold-sounder'],
    ['matrix-rubbing', 'heat-shield', 'smelting-contract', 'name-roll'],
    ['bellows-chain', 'dock-ramp', 'crucible', 'threshold-camera']
  ];
  const scenery = [groups.environment.slice(0, 3), groups.environment.slice(3, 6), groups.environment.slice(6)];
  const ids = Object.values(groups).flat();
  const known = new Set(ids);
  const cache = new Map();
  const directory = new URL('art/field/', document.currentScript?.src || document.baseURI);
  const kindDefault = {talk:'terminal', track:'track-cast', relay:'relay', rescue:'net-cage', recover:'register', forge:'valve', duel:'vharak-hilt'};

  function get(id) {
    if (!known.has(id)) return null;
    if (!cache.has(id)) {
      const img = new Image();
      img.decoding = 'async';
      img.src = new URL(id + '.webp', directory).href;
      cache.set(id, img);
    }
    return cache.get(id);
  }
  function ready(id) {
    const img = get(id);
    return Boolean(img && img.complete && img.naturalWidth > 0);
  }
  function draw(ctx, id, cx, cy, width, height, angle = 0) {
    const img = get(id);
    if (!img || !img.complete || !img.naturalWidth || width <= 0 || height <= 0) return false;
    const scale = Math.min(width / img.naturalWidth, height / img.naturalHeight);
    const w = img.naturalWidth * scale, h = img.naturalHeight * scale;
    ctx.save();
    ctx.translate(cx, cy);
    if (angle) ctx.rotate(angle);
    ctx.drawImage(img, -w / 2, -h / 2, w, h);
    ctx.restore();
    return true;
  }
  function objective(q, s, kind) { return quests[q]?.[s] || kindDefault[kind] || null; }
  function discovery(i) { return echoIds[i] || null; }
  function decor(world, variant = 0) {
    const row = scenery[world];
    return row?.[Math.abs(Math.trunc(variant)) % row.length] || null;
  }
  function contract(id, phase = 0, site) {
    if (Number.isInteger(site) && sites[id]?.[phase]?.[site]) return sites[id][phase][site];
    const row = contracts[id];
    return row?.[Math.min(row.length - 1, Math.max(0, Math.trunc(phase)))] || null;
  }
  function outcome(id, verdict) { return outcomes[id]?.[verdict] || null; }
  function clue(dossier, record) { return dossierArt[dossier]?.[record] || null; }
  return {ids, groups, get, ready, draw, objective, discovery, decor, contract, outcome, clue};
})();
