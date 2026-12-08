/** Canvas art contract. Motion requires explicit native frame rectangles and contact anchors. */
export function normalizeArtManifest(manifest = {}) {
  const seen = new Set();
  return (Array.isArray(manifest.assets) ? manifest.assets : []).filter(asset => {
    if (!asset || typeof asset.id !== 'string' || seen.has(asset.id)) return false;
    if (!/^[a-z0-9][a-z0-9-]*$/.test(asset.id)) return false;
    if (typeof asset.path !== 'string' || !/^assets\/[a-z0-9][a-z0-9._/-]*\.(png|webp|jpg|jpeg)$/.test(asset.path)) return false;
    if (asset.path.split('/').includes('..')) return false;
    seen.add(asset.id);
    return true;
  });
}

export function createSpriteBank(manifest, sources = {}, ImageClass = globalThis.Image) {
  const entries = new Map(), pending = [];
  for (const asset of normalizeArtManifest(manifest)) {
    const entry = { asset, image: null, status: 'loading' };
    entries.set(asset.id, entry);
    pending.push(new Promise(resolve => {
      try {
        const image = new ImageClass();
        entry.image = image;
        image.onload = () => { entry.status = image.naturalWidth > 0 && image.naturalHeight > 0 ? 'ready' : 'error'; resolve(entry); };
        image.onerror = () => { entry.status = 'error'; resolve(entry); };
        // The build supplies relative runtime files; source paths also work in a source folder.
        image.src = sources[asset.id] || asset.path;
      } catch { entry.status = 'error'; resolve(entry); }
    }));
  }
  return {
    entries,
    ready: Promise.all(pending),
    get(id) {
      const entry = entries.get(id);
      return entry?.status === 'ready' && entry.asset.enabled !== false && entry.asset.runtimeUsage !== 'gallery-only' ? entry : null;
    },
    summary() {
      return [...entries].map(([id, entry]) => ({ id, status: entry.status, width: entry.image?.naturalWidth || 0, height: entry.image?.naturalHeight || 0 }));
    },
  };
}

export function spriteRect(entry) {
  const width = entry.image.naturalWidth, height = entry.image.naturalHeight;
  const bounds = entry.asset.bounds;
  if (bounds && [bounds.x, bounds.y, bounds.width, bounds.height].every(Number.isFinite)
    && bounds.x >= 0 && bounds.y >= 0 && bounds.width > 0 && bounds.height > 0
    && bounds.x + bounds.width <= width && bounds.y + bounds.height <= height) return bounds;
  return { x: 0, y: 0, width, height };
}

/** Return a measured cell without changing the source image or inventing missing frames. */
export function selectMotionFrame(manifest, bank, baseAsset, {
  motion = 'walk', distance = 0, moving = false, chapterId = '', stepIndex = 0,
} = {}) {
  for (const sequence of Array.isArray(manifest?.sequences) ? manifest.sequences : []) {
    if (!sequence || sequence.enabled === false || sequence.baseAsset !== baseAsset || sequence.motion !== motion) continue;
    if (Array.isArray(sequence.chapterIds) && !sequence.chapterIds.includes(chapterId)) continue;
    if (Array.isArray(sequence.stepIndices) && !sequence.stepIndices.includes(stepIndex)) continue;
    const entry = bank.get(sequence.asset);
    if (!entry || !Array.isArray(sequence.frames) || sequence.frames.length < 2
      || !Number.isFinite(sequence.referenceHeight) || sequence.referenceHeight <= 0
      || !Number.isFinite(sequence.stridePixels) || sequence.stridePixels <= 0) continue;
    const valid = sequence.frames.every(frame => {
      const r = frame?.rect, a = frame?.anchor;
      return r && a && [r.x, r.y, r.width, r.height, a.x, a.y].every(Number.isFinite)
        && r.x >= 0 && r.y >= 0 && r.width > 0 && r.height > 0
        && r.x + r.width <= entry.image.naturalWidth && r.y + r.height <= entry.image.naturalHeight
        && a.x >= 0 && a.y >= 0 && a.x <= r.width && a.y <= r.height;
    });
    if (!valid) continue;
    // A declared resting frame can remain afloat; a walk returns to its still.
    if (!moving && sequence.poseAtRest !== true) return null;
    const idleFrame = Number.isInteger(sequence.idleFrame) ? sequence.idleFrame : 0;
    if (idleFrame < 0 || idleFrame >= sequence.frames.length) continue;
    const travelled = Number.isFinite(distance) ? Math.max(0, distance) : 0;
    const frameIndex = moving ? Math.floor((travelled % sequence.stridePixels) / sequence.stridePixels * sequence.frames.length) : idleFrame;
    const frame = sequence.frames[frameIndex];
    return { asset: sequence.asset, sequence: sequence.id, frameIndex, rect: frame.rect,
      anchor: frame.anchor, referenceHeight: sequence.referenceHeight, motion };
  }
  return null;
}

/** Time-bounded action cells: elapsed comes from simulation, never the render clock. */
export function selectActionFrame(manifest, bank, baseAsset, {
  action = '', elapsed = 0, duration = 0, chapterId = '', stepIndex = 0,
} = {}) {
  if (!action || !Number.isFinite(elapsed) || elapsed < 0 || !Number.isFinite(duration)
    || duration <= 0 || elapsed >= duration) return null;
  for (const sequence of Array.isArray(manifest?.sequences) ? manifest.sequences : []) {
    if (!sequence || sequence.enabled === false || sequence.baseAsset !== baseAsset
      || sequence.motion !== action || sequence.clock !== 'action') continue;
    if (Array.isArray(sequence.chapterIds) && !sequence.chapterIds.includes(chapterId)) continue;
    if (Array.isArray(sequence.stepIndices) && !sequence.stepIndices.includes(stepIndex)) continue;
    const entry = bank.get(sequence.asset), frames = sequence.frames, starts = sequence.frameStarts;
    if (!entry || !Array.isArray(frames) || frames.length < 2 || !Array.isArray(starts)
      || starts.length !== frames.length || starts[0] !== 0
      || !Number.isFinite(sequence.referenceHeight) || sequence.referenceHeight <= 0) continue;
    if (!starts.every((value, i) => Number.isFinite(value) && value >= 0 && value < 1
      && (i === 0 || value > starts[i - 1]))) continue;
    if (!frames.every(frame => {
      const r = frame?.rect, a = frame?.anchor;
      return r && a && [r.x, r.y, r.width, r.height, a.x, a.y].every(Number.isFinite)
        && r.x >= 0 && r.y >= 0 && r.width > 0 && r.height > 0
        && r.x + r.width <= entry.image.naturalWidth && r.y + r.height <= entry.image.naturalHeight
        && a.x >= 0 && a.y >= 0 && a.x <= r.width && a.y <= r.height;
    })) continue;
    const phase = elapsed / duration;
    let frameIndex = 0;
    for (let i = 1; i < starts.length && phase >= starts[i]; i++) frameIndex = i;
    const frame = frames[frameIndex];
    return { asset: sequence.asset, sequence: sequence.id, frameIndex, rect: frame.rect,
      anchor: frame.anchor, referenceHeight: sequence.referenceHeight, motion: action };
  }
  return null;
}

export function insertionCabinShot(elapsed = 0) {
  const shots = [
    ['hawkins', 'dutch'],
    ['billy'],
    ['mac', 'blain'],
    ['dillon', 'poncho'],
  ];
  const seconds = Number.isFinite(elapsed) ? Math.max(0, elapsed) : 0;
  return { index: Math.min(3, Math.floor(seconds / 1.5)), people: shots[Math.min(3, Math.floor(seconds / 1.5))] };
}

function isFinalCrawl(chapterId, stepIndex, worldX) {
  return chapterId === 'H15' && stepIndex === 3 && Number.isFinite(worldX) && worldX >= 1360 && worldX <= 1660;
}

/** Assign art once from the actor's spawn order, never from movement or combat state. */
export function guerrillaArtId(index = 0) {
  const variants = ['guerrilla-rifle', 'guerrilla-straw-hat', 'guerrilla-olive-beret',
    'guerrilla-machine-gunner', 'guerrilla-camp-camo'];
  const stableIndex = Number.isSafeInteger(index) && index >= 0 ? index : 0;
  return variants[stableIndex % variants.length];
}

export function characterArtId(kind, { civilian = false, chapterId = '', stepIndex = 0, worldX, moving = false } = {}) {
  if (kind === 'jungle-hunter' && ((chapterId === 'H15' && stepIndex === 4)
    || (chapterId === 'P12' && stepIndex === 5))) return ['jungle-hunter-fallen', 'jungle-hunter-unmasked'];
  if (kind === 'jungle-hunter') return ['H15', 'P12'].includes(chapterId) && stepIndex >= 3 ? ['jungle-hunter-unmasked'] : ['jungle-hunter'];
  if (kind === 'dutch' && chapterId === 'H13') return stepIndex >= 2 ? ['dutch-mud-vest'] : ['dutch-river'];
  if (kind === 'dutch' && chapterId === 'P10') return ['dutch-mud-vest'];
  if (kind === 'dutch' && isFinalCrawl(chapterId, stepIndex, worldX)) return ['dutch-root-crawl', 'dutch-duel-wet', 'dutch-extraction'];
  if (kind === 'dutch' && chapterId === 'H15' && stepIndex === 4 && moving) return ['dutch-final-run', 'dutch-extraction'];
  if (kind === 'dutch' && ['H15', 'P12'].includes(chapterId)) {
    if (stepIndex < 2) return ['dutch-mud'];
    return stepIndex < (chapterId === 'H15' ? 4 : 5) ? ['dutch-duel-wet', 'dutch-extraction'] : ['dutch-extraction'];
  }
  if (kind === 'dutch' && chapterId === 'H14') return ['dutch-mud'];
  if (kind === 'dutch' && chapterId === 'H16') return ['dutch-extraction'];
  if (kind === 'dutch' && ['H06', 'H07', 'H08', 'H09', 'P03', 'P04', 'P05', 'P06'].includes(chapterId)) return ['dutch-hunt'];
  if (kind === 'dutch' && ['H10', 'H11', 'H12', 'P07', 'P08', 'P09'].includes(chapterId)) return ['dutch-hunt-late'];
  if (kind === 'billy' && (chapterId === 'P08' || (chapterId === 'H11' && stepIndex >= 1))) return ['billy-challenge'];
  if (kind === 'billy' && ['H05', 'H06', 'H07', 'H08', 'H09', 'H10', 'H11', 'P02', 'P03', 'P04', 'P05', 'P06', 'P07'].includes(chapterId)) return ['billy-hunt'];
  if (kind === 'anna' && chapterId === 'H09' && stepIndex >= 1 && stepIndex <= 2) return ['anna-gathered-vines', 'anna'];
  if (kind === 'anna' && ['H06', 'H07', 'H08', 'P03', 'P04', 'P05'].includes(chapterId)) return ['anna-captured'];
  if (kind === 'blain' && ['H06', 'H07', 'H08', 'P03', 'P04'].includes(chapterId)) return ['blain-hunt'];
  if (kind === 'mac' && ((chapterId === 'H08' && stepIndex >= 1) || chapterId === 'P05')) return ['mac-minigun'];
  if (kind === 'mac' && ['H09', 'H10', 'P06', 'P07'].includes(chapterId)) return ['mac-hunt'];
  if (kind === 'dillon' && chapterId === 'P07' && stepIndex >= 3) return ['dillon-wounded-r2'];
  if (kind === 'dillon' && ['H10', 'P07'].includes(chapterId)) return ['dillon-hunt'];
  if (kind === 'poncho' && ((chapterId === 'H09' && stepIndex >= 4) || (chapterId === 'P06' && stepIndex >= 2) || ['H10', 'H11', 'H12', 'P07', 'P08', 'P09'].includes(chapterId))) return ['poncho-wounded'];
  if (kind === 'poncho' && ['H09', 'H10', 'H11', 'H12', 'P06', 'P07', 'P08', 'P09'].includes(chapterId)) return ['poncho-hunt'];
  if (civilian && ['dutch', 'mac', 'blain', 'billy', 'poncho', 'hawkins', 'dillon'].includes(kind)) return [kind + '-civilian'];
  if (kind === 'rifle' || kind === 'guerrilla') return ['guerrilla-rifle'];
  if (['guerrilla-rifle', 'guerrilla-straw-hat', 'guerrilla-olive-beret', 'guerrilla-machine-gunner', 'guerrilla-camp-camo', 'guerrilla-bearded-leader'].includes(kind)) {
    return kind === 'guerrilla-rifle' ? [kind] : [kind, 'guerrilla-rifle'];
  }
  if (['anna', 'phillips'].includes(kind)) return [kind];
  return [kind + '-combat'];
}

export function sceneArtPlan(location = {}, chapter = {}, state = {}) {
  const theme = location.theme, id = location.id;
  const plan = { background: null, props: [], links: [] };
  const add = (asset, x, y, width, options = {}) => plan.props.push({ asset, x, y, width, depth: 'back', ...options });
  const hasAsset = typeof state.hasAsset === 'function' ? state.hasAsset : () => true;
  if (state.cinematic === 'orbital-prologue') {
    plan.background = 'orbital-earth-background';
    const phase = Math.max(0, Math.min(1, (state.cinematicElapsed || 0) / 5));
    add('orbital-hunter-ship', 930 - phase * 270, 555 - phase * 65, 430,
      {depth: 'cinematic', screenSpace: true});
    return plan;
  }
  if (state.cinematic === 'blast-panorama') {
    plan.background = 'blast-mushroom-background';
    if (hasAsset('extraction-cockpit-overlay')) add('extraction-cockpit-overlay', 640, 720, 1280,
      {depth: 'foreground', screenSpace: true});
    return plan;
  }
  if (state.cinematic === 'camp-office-insert') {
    plan.background = 'camp-office-background';
    return plan;
  }
  if (state.cinematic === 'camp-rest-hut-insert') {
    plan.background = 'camp-rest-hut-background';
    add('camp-earthenware-jug', 0, 0, null, {height: 138, depth: 'cinematic', screenSpace: true,
      attachment: {asset: plan.background, background: true, u: .73, v: .526}});
    return plan;
  }
  if (state.cinematic === 'waterfall-descent') {
    plan.background = 'waterfall-background';
    const phase = Math.max(0, Math.min(1, (state.cinematicElapsed || 0) / 3));
    const feet = 230 + phase * 350;
    add('dutch-waterfall-fall', 650 + phase * 55, feet, null,
      {height: 210, depth: 'cinematic', screenSpace: true, ...(feet > 548 ? {waterline: 1 - (feet - 548) / 210} : {})});
    if (feet >= 548 && hasAsset('waterfall-spray')) add('waterfall-spray', 650 + phase * 55, 568, 280,
      {depth: 'foreground', screenSpace: true, alpha: Math.min(.85, .45 + (feet - 548) / 60)});
    return plan;
  }
  if (state.cinematic === 'hunter-treatment') {
    plan.background = 'jungle-background';
    add((state.cinematicElapsed || 0) < 1.5 ? 'hunter-healing-prep' : 'hunter-healing-apply', 640, 720, null,
      {height: 720, depth: 'cinematic', screenSpace: true});
    return plan;
  }
  if (state.cinematic === 'insertion-rappel') {
    plan.background = 'insertion-canopy-background';
    const phase = Math.max(0, Math.min(1, (state.cinematicElapsed || 0) / 6));
    add('huey-bell212', 700, 160, 760, {depth: 'cinematic', screenSpace: true});
    add('commando-rappel', 0, 0, null, {height: 250, depth: 'cinematic', screenSpace: true,
      attachment: {asset: 'huey-bell212', u: .35, v: .82, selfU: .55, selfV: .20, offsetY: 90 + phase * 240}});
    plan.links.push({id: 'insertion-rope', kind: 'rope', width: 3,
      from: {asset: 'huey-bell212', u: .35, v: .82},
      to: {asset: 'commando-rappel', u: .55, v: .20}});
    return plan;
  }
  if ((chapter.id === 'H01' && state.stepIndex >= 2) || theme === 'helicopter') {
    const elapsed = Number.isFinite(state.stepElapsed) ? Math.max(0, state.stepElapsed) : 0;
    if (elapsed < 1.5 && ['insertion-cockpit-background', 'insertion-pilot-back'].every(hasAsset)) {
      plan.background = 'insertion-cockpit-background';
      plan.insertionView = 'cockpit';
      add('huey-bell212', 0, 0, 360, {depth: 'cabin', screenSpace: true,
        attachment: {asset: plan.background, background: true, u: .46, v: .38, offsetX: elapsed * 8},
        clipToBackground: [[.107, 0], [.793, .135], [.818, .165], [.812, .343], [.754, .356], [.723, .557], [.695, .6], [.222, .612]]});
      add('insertion-pilot-back', 0, 0, null, {height: 560, depth: 'cabin', screenSpace: true,
        attachment: {asset: plan.background, background: true, u: .80742, v: .74389, selfU: .616558, selfV: .644665}});
      return plan;
    }
    if (elapsed >= 7.5 && ['insertion-door-background', 'insertion-door-gunner'].every(hasAsset)) {
      plan.background = 'insertion-door-background';
      plan.insertionView = 'door-portrait';
      add('huey-bell212', 0, 0, 450, {depth: 'cabin', screenSpace: true, flip: true,
        attachment: {asset: plan.background, background: true, u: .66, v: .45, offsetX: (elapsed - 7.5) * 8},
        clipToBackground: [[.19, .07], [.91, .01], [.94, .05], [.957, .19], [.947, .82], [.919, .896], [.134, .862], [.112, .808], [.103, .4], [.126, .16]]});
      // This is the attested helmet/shoulder insert only. No hands, mount or
      // missing door weapon are fabricated or implied by an empty grip.
      add('insertion-door-gunner', 300, 760, null, {height: 760, depth: 'cabin', screenSpace: true});
      return plan;
    }
    plan.background = 'helicopter-insertion-background';
    const shot = insertionCabinShot(elapsed - 1.5);
    plan.insertionView = 'cabin';
    plan.insertionShot = shot.index;
    if (shot.index === 2) add('insertion-cassette-player', 0, 0, 120, {depth: 'cabin', screenSpace: true,
      attachment: {asset: plan.background, background: true, u: .5, v: .34, selfU: .5, selfV: .5}});
    const pelvis = {dutch: [.509926, .674603], hawkins: [.517588, .67238], dillon: [.535948, .704216],
      mac: [.528698, .671906], blain: [.541176, .706536], billy: [.515254, .697567], poncho: [.485169, .680949]};
    for (const [index, person] of shot.people.entries()) {
      const [selfU, selfV] = pelvis[person] || [.5, .66];
      add(person + '-insertion-seated', 0, 0, null, {
        height: person === 'mac' ? 360 : 400, depth: 'cabin', screenSpace: true,
        attachment: {asset: plan.background, background: true, u: shot.people.length === 1 ? .5 : index === 0 ? .38 : .69,
          v: .67, selfU, selfV},
      });
    }
    return plan;
  }
  if (chapter.id === 'H16' && state.stepIndex >= 2) {
    plan.background = 'helicopter-cabin-background';
    add('helicopter-bench-seat', 615, 665, 720, {depth: 'cabin', screenSpace: true});
    add('dutch-extraction-seated', 0, 0, null, {height: 490, depth: 'cabin', screenSpace: true,
      attachment: {asset: 'helicopter-bench-seat', u: .35, v: .21, selfU: .5, selfV: .66}});
    add('anna-extraction-seated', 0, 0, null, {height: 460, depth: 'cabin', screenSpace: true,
      attachment: {asset: 'helicopter-bench-seat', u: .70, v: .21, selfU: .5, selfV: .70}});
    add('extraction-pilot', 1045, 720, null, {height: 570, depth: 'cabin', screenSpace: true});
    return plan;
  }
  if (theme === 'beach' || theme === 'base') {
    plan.background = 'beach-coast';
    if (theme === 'beach') {
      add('coastal-rowboat', 970, 466, 290, {waterline: .80});
      add('huey-bell212', 360, 570, 840);
      if (hasAsset('military-ground-crew')) add('military-ground-crew', 745, 555, null,
        {height: 130, groundContact: {u: .324653, v: .997306}});
      add('duffel-bag', 655, 575, null, {height: 65});
      if (hasAsset('rotor-dust')) add('rotor-dust', 360, 580, 980,
        {depth: 'foreground', alpha: .16 + .035 * Math.sin((state.stepElapsed || 0) * 1.5)});
    }
    else {
      add('heliport-ground', 300, 570, 650);
      add('bell206-jetranger', 300, 537, 470,
        {attachment: {asset: 'heliport-ground', u: .5, v: .42, selfU: .5, selfV: 1}});
    }
    add('palm-tree', theme === 'beach' ? 1420 : 1120, 575, 310);
    add('palm-tree', 1790, 575, 275);
    add('military-jeep', theme === 'beach' ? 1140 : 780, 572, 240);
    if (theme === 'base') {
      add('canvas-truck', 1190, 570, 410);
      add('palapa-command-post', 1740, 570, 580);
      if (hasAsset('coastal-firewood')) add('coastal-firewood', 1450, 570, 100,
        {groundContact: {u: .484507, v: .997543}});
      if (hasAsset('coastal-campfire')) add('coastal-campfire', 1570, 570, 135,
        {groundContact: {u: .482697, v: .992647}});
      if (hasAsset('coastal-masonry-blocks')) add('coastal-masonry-blocks', 2010, 555, 105,
        {groundContact: {u: .488494, v: .994536}});
      add('civilian-adult', 1850, 555, null, { height: 132, requireOnscreen: true });
      add('civilian-young', 1920, 555, null, { height: 94, requireOnscreen: true });
    }
    return plan;
  }
  if (theme === 'briefing') {
    if ((state.stepIndex || 0) === 0) {
      plan.background = 'briefing-interior-background';
      add('command-chair', 1040, 570, null, {height: 94});
      add('command-desk', 1160, 570, 230);
      if (hasAsset('recon-photographs')) {
        // A small group on the free desktop; the readable close view appears
        // only when the player approaches the briefing interaction.
        add('recon-photographs', 0, 0, 22, {
          attachment: {asset: 'command-desk', u: .175408, v: .402240, selfU: .5, selfV: .5}});
        add('recon-photographs', 1180, 0, 210, {depth: 'detail',
          label: 'PHOTOGRAPHIES DE RECONNAISSANCE', proximity: 190});
      }
      if (hasAsset('briefing-hanging-cable')) add('briefing-hanging-cable', 0, 0, null,
        {height: 235, screenSpace: true, attachment: {asset: plan.background, background: true,
          u: .58, v: .215, selfU: .052083, selfV: 0}});
      add('phillips', 1220, 555, null, { height: 132 });
      return plan;
    }
    plan.background = 'beach-coast';
    add('palm-tree', 210, 570, 250);
    add('heliport-ground', 300, 570, 540);
    add('bell206-jetranger', 300, 537, 420,
      {attachment: {asset: 'heliport-ground', u: .5, v: .42, selfU: .5, selfV: 1}});
    add('canvas-truck', 670, 570, 410);
    add('palapa-command-post', 1080, 570, 570);
    add('military-jeep', 1570, 570, 240);
    add('huey-bell212', 2350, 570, 840);
    return plan;
  }
  if (['river', 'waterfall', 'mud'].includes(theme)) plan.background = theme === 'waterfall' || (chapter.id === 'H13' && (state.stepIndex || 0) === 0) ? 'waterfall-background' : 'river-background';
  else if (['night', 'trap'].includes(theme)) plan.background = 'night-jungle-background';
  else if (!['blast', 'dawn'].includes(theme)) plan.background = 'jungle-background';
  if (id === 'L18' || chapter.id === 'P06') plan.background = chapter.id === 'H09' && (state.stepIndex || 0) === 0 ? 'night-jungle-background' : 'jungle-background';
  if (chapter.id === 'H14') plan.background = 'night-jungle-background';
  const afterBarrage = (chapter.id === 'H08' && state.stepIndex >= 2) || (chapter.id === 'P05' && state.stepIndex >= 1);
  if (afterBarrage) {
    if (hasAsset('barrage-aftermath-background')) plan.background = 'barrage-aftermath-background';
    if (hasAsset('barrage-smoke-haze')) add('barrage-smoke-haze', 1810, 560, 1130, {alpha: .22});
    if (hasAsset('barrage-cut-palm')) add('barrage-cut-palm', 2250, 576, 265);
  }
  if (!afterBarrage && ['jungle', 'wreck', 'trophy', 'ridge', 'ravine', 'bridge', 'cliff'].includes(theme)) {
    add('fern-cluster', 350, 582, 190);
    add('fern-cluster', 2110, 582, 190);
    // The stems leave the frame at the top, continuing into the unseen canopy.
    add('hanging-vines', 820, 252, null, {height: 300});
    add('hanging-vines', 2320, 225, null, {height: 260});
  }
  if (chapter.id === 'H04') {
    // The approach sees the same structures on the rear ground plane. Their
    // estimated scale does not introduce a raised route or new interactions.
    if (hasAsset('camp-watchpost')) add('camp-watchpost', 1280, 550, 300, {depth: 'distant', alpha: .9});
    if (hasAsset('camp-footbridge')) add('camp-footbridge', 1730, 550, 390, {depth: 'distant', alpha: .9});
  }
  if (theme === 'camp') {
    const afterAssault = chapter.id === 'H06' || (['H05', 'P02'].includes(chapter.id) && state.stepIndex >= 1);
    const hut = afterAssault ? 'guerrilla-hut-burned' : 'guerrilla-hut';
    // The low sandbag post replaces the first generic hut and its duplicate
    // barricade. Its unseen faces remain a reconstruction, not another bunker.
    add(hasAsset('camp-watchpost') ? 'camp-watchpost' : hut, 430, 570, hasAsset('camp-watchpost') ? 350 : 460);
    add(hut, 1460, 570, 480);
    add(hut, 2650, 570, 440);
    // This raised walkway has no access ramps in the supplied view. It belongs
    // behind the playable ground, without inventing a walkable surface.
    if (hasAsset('camp-footbridge')) add('camp-footbridge', 1880, 550, 530);
    if (hasAsset('camp-supply-sacks')) add('camp-supply-sacks', 1610, 570, 116);
    if (hasAsset('camp-woven-basket')) add('camp-woven-basket', 1720, 570, 100);
    if (!afterAssault) add('camp-palm-screen', 2025, 570, 230);
    add('camp-metal-drum', 2230, 570, null, {height: 75});
    if (hasAsset('camp-storage-crates-stack')) add('camp-storage-crates-stack', 2780, 570, 205,
      {groundContact: {u: .459146, v: .998686}});
    add('guerrilla-pickup', 1030, 570, 375);
    if (!afterAssault) add('camp-satchel', 0, 0, 42, {attachment: {asset: 'guerrilla-pickup', u: .75, v: .42}});
    if (!hasAsset('camp-watchpost')) add('sandbag-barricade', 760, 570, 310);
    add('sandbag-barricade', 2420, 570, 290);
    add('camp-water-pump', 1390, 570, 120);
    // Both endpoints are fractions of the rendered sprite bounds. The belt follows
    // their placement and aspect ratio; it is a visual connection, not a new hazard.
    plan.links.push({id: 'camp-pump-belt', kind: 'belt',
      from: {asset: 'guerrilla-pickup', u: .84, v: .77},
      to: {asset: 'camp-water-pump', u: .13, v: .46},
      width: 3, separation: 10});
    // The box is documented inside the command room, so show its close detail
    // only at the orders interaction instead of scattering it around the camp.
    if (chapter.id === 'H05' && state.stepIndex === 1) add('camp-wood-crate', 2780, 0, 210,
      {depth: 'detail', label: 'CAISSE DU POSTE DU CAMP', proximity: 190});
    if (afterAssault) {
      if (hasAsset('camp-fire-smoke')) add('camp-fire-smoke', 1460, 572, 145, {alpha: .82});
      if (hasAsset('camp-wood-debris')) add('camp-wood-debris', 2670, 575, 310);
    }
  }
  if (chapter.id === 'H06' && theme !== 'camp') {
    add('guerrilla-hut-burned', 430, 570, 460);
    if (hasAsset('camp-fire-smoke')) add('camp-fire-smoke', 430, 572, 130, {alpha: .72});
    if (hasAsset('camp-wood-debris')) add('camp-wood-debris', 535, 575, 250);
  }
  if (chapter.id === 'H03' && state.stepIndex === 1) add('dog-tags-hopper', 1710, 0, 210, {depth: 'detail', label: 'PLAQUES DE HOPPER', proximity: 180});
  if (chapter.id === 'H04' && (state.stepIndex || 0) === 0) add('dutch-binoculars', 1600, 0, 185, {depth: 'detail', label: 'OBSERVATION AUX JUMELLES', proximity: 190});
  if (chapter.id === 'H08' && state.stepIndex === 2) add('green-blood-leaf', 2420, 0, 210,
    {depth: 'detail', label: 'TRACE DE SANG LUMINEUX', proximity: 220});
  if (chapter.id === 'H09' && state.stepIndex === 3) add('mac-razor', 1710, 0, 90,
    {depth: 'detail', label: 'RASOIR DE MAC · GUET', proximity: 240});
  if (theme === 'wreck') add('crashed-helicopter', 1550, 570, 540);
  if (theme === 'bridge') add('log-bridge', 1280, 575, 970,
    {groundContact: {u: .5, v: .33}});
  if (theme === 'mud') add('mud-bank', chapter.id === 'H13' ? 1280 : 1380, 595, 800);
  if ((id === 'L18' || ['H09', 'P06'].includes(chapter.id)) && !(chapter.id === 'H09' && (state.stepIndex || 0) < 2)) {
    const escaped = (chapter.id === 'H09' && state.stepIndex >= 4) || (chapter.id === 'P06' && state.stepIndex >= 2);
    const occupied = !escaped && ((chapter.id === 'H09' && state.stepIndex === 3 && state.stepElapsed >= 8) || (chapter.id === 'P06' && state.stepIndex === 1 && state.netCaptured));
    const net = escaped ? 'trap-net-torn' : occupied ? 'trap-net-occupied' : 'trap-net';
    add(net, 1510, 0, occupied ? null : 260, {canopyHang: true, ...(occupied ? {height: 185} : {})});
    for (const [side, u] of [['left', .01], ['right', .99]]) plan.links.push({id: 'net-suspension-' + side, kind: 'rope', width: 2,
      from: {asset: net, u, v: .015}, to: {asset: net, u, v: 0, edge: 'top'}});
  }
  if (id === 'L19') add('medical-kit-open', 1250, 570, 120);
  if (chapter.id === 'P05' && state.stepIndex >= 1) add('medical-kit-open', 2700, 570, 120);
  if (chapter.id === 'H09' && (state.stepIndex || 0) === 0) add('boar', 670, 570, null, {height: 68});
  if ((chapter.id === 'P11' && (state.stepIndex || 0) === 0) || (id === 'L29' && chapter.id !== 'P11')) add('hunter-trophy-skulls', 790, 558, 75);
  if (['H14', 'H15', 'P12'].includes(chapter.id)) {
    add('dutch-torch', 710, 570, null, {height: 165});
    add('dutch-explosive-arrow', 825, 565, 105);
    add('dutch-improvised-spear', 960, 570, 180);
  }
  if (['H15', 'P12'].includes(chapter.id) && state.stepIndex >= 3) add('hunter-biomask-existing-v62', chapter.id === 'H15' ? 1780 : 1650, 570, 38);
  if (['H14', 'H15', 'P12'].includes(chapter.id) || id === 'L31') {
    const crawl = isFinalCrawl(chapter.id, state.stepIndex, state.playerX) && hasAsset('dutch-root-crawl');
    add('final-rock-shelter', chapter.id === 'H14' ? 1240 : 1550, 575, 760, crawl ? {depth: 'foreground'} : {});
    if (chapter.id !== 'H14' || state.stepIndex >= 2) add('spike-trap', 0, 0, 440,
      {attachment: {asset: 'final-rock-shelter', u: .5, v: .33, selfV: 0}});
  }
  if ((chapter.id === 'H15' && state.stepIndex >= 4) || (chapter.id === 'P12' && state.stepIndex >= 5)) add('hunter-wristbomb-open-r2', 0, 0, 210, {depth: 'detail', label: 'BRACELET D’AUTODESTRUCTION'});
  if (id === 'L34' || ['H15', 'P12'].includes(chapter.id) || (chapter.id === 'H14' && state.stepIndex >= 3)) {
    const released = (chapter.id === 'H15' && state.stepIndex >= 4) || (chapter.id === 'P12' && state.stepIndex >= 5);
    add('counterweight-log', chapter.id === 'H14' ? 1860 : 2230, released ? 565 : 410, null, { height: 340, rotation: released ? Math.PI / 2 : 0, ...(released ? {groundY: 575, depth: 'foreground'} : {}) });
    if (!released) plan.links.push({id: 'counterweight-suspension', kind: 'rope', width: 3,
      from: {asset: 'counterweight-log', u: .94, v: .62},
      to: {asset: 'counterweight-log', u: 1.8, v: 0, edge: 'top'}});
  }
  if (theme === 'dawn' || theme === 'helicopter') {
    plan.background = 'jungle-background';
    add('huey-bell212', 1820, 555, 840);
  }
  if (theme === 'blast' || (chapter.id === 'H16' && (state.stepIndex || 0) < 2)) plan.background = 'blast-aftermath-background';
  // Only sprites that have a meaningful film-scene placement are selected here.
  return plan;
}

export function mayRenderSceneProp(asset, placement) {
  return !!asset && asset.enabled !== false && asset.runtimeUsage !== 'gallery-only'
    && (!placement.requireOnscreen || asset.onscreenVerified === true);
}
