/** Reference-guided modular art. Presentation only: no combat or progression state. */
export const MEDICAL_DETAILS = [
  ['medical-oval-instrument-large', 'GRAND INSTRUMENT OVALE'],
  ['medical-oval-instrument-small', 'PETIT INSTRUMENT OVALE'],
  ['medical-surgical-clamp', 'PINCE ARTICULÉE'],
  ['medical-veterinary-injector', 'INJECTEUR MÉTALLIQUE'],
];

/** A one-way presentation clock. It advances only with the game simulation. */
export function advanceVultureFlight(previous, {chapterId = '', playerX = 0, dt = 0} = {}) {
  if (chapterId !== 'H03') return null;
  if (previous === null || previous === undefined) return playerX >= 1040 ? 0 : null;
  return Math.min(3, previous + Math.max(0, Number.isFinite(dt) ? dt : 0));
}

/** Body registration, measured within each image's visible bounds. */
export const VULTURE_FLIGHT_POSES = {
  'vulture-flight': {widthScale: 1, selfU: .729993, selfV: .689162, offsetX: 0, offsetY: 0},
  'vulture-flight-level': {widthScale: 1.293194, selfU: .628687, selfV: .541085, offsetX: 0, offsetY: 0},
  'vulture-flight-down': {widthScale: .906507, selfU: .715347, selfV: .142191, offsetX: 0, offsetY: 0},
};

/** Three drawn wing positions share the existing, paused departure clock. */
export function selectVultureFlightPose(elapsed = 0, birdIndex = 0, hasAsset = () => true, registration = VULTURE_FLIGHT_POSES) {
  const time = Number.isFinite(elapsed) ? Math.max(0, elapsed) : 0;
  const phase = ((time + (birdIndex ? .09 : 0)) % .8) / .8;
  const requested = phase < .3 ? 'vulture-flight' : phase < .45 ? 'vulture-flight-level'
    : phase < .8 ? 'vulture-flight-down' : 'vulture-flight-level';
  const asset = [requested, 'vulture-flight', 'vulture-flight-level', 'vulture-flight-down'].find(hasAsset);
  if (!asset) return null;
  return {asset, phase, ...VULTURE_FLIGHT_POSES[asset], ...(registration?.[asset] || {})};
}

/** Read-only presentation derived from progression; it cannot advance a beat. */
export function sceneMotionState({chapterId = '', stepIndex = 0, stepElapsed = 0, hawkinsX = 900} = {}) {
  const elapsed = Number.isFinite(stepElapsed) ? Math.max(0, stepElapsed) : 0;
  const foliageBeat = (chapterId === 'H07' && stepIndex === 1) || (chapterId === 'P03' && stepIndex === 3);
  const escapeBeat = (chapterId === 'H09' && stepIndex === 4) || (chapterId === 'P06' && stepIndex === 2);
  const watchBeat = chapterId === 'H09' && stepIndex === 0;
  return {
    foliage: foliageBeat && elapsed < 2.8 ? {id: 'hawkins-foliage', elapsed, duration: 2.8,
      x: chapterId === 'H07' ? 1360 : Number.isFinite(hawkinsX) ? hawkinsX : 900} : null,
    netEscape: escapeBeat && elapsed < 2.4 ? {id: 'net-escape-leaves', elapsed, duration: 2.4, x: 1510} : null,
    sentry: watchBeat ? {id: 'mac-night-watch', elapsed, phase: elapsed < 2.2 ? 'watch' : 'alert',
      x: 875, facing: -1, establishingShot: elapsed < .9, insertVisible: elapsed >= .95 && elapsed < 3.8} : null,
  };
}

function addSceneMotion(plan, chapter, state, has) {
  const motion = state.sceneMotion || sceneMotionState({chapterId: chapter.id, ...state});
  if (['H07', 'P03'].includes(chapter.id)) {
    // Keep the plants in place before and after the disturbance. Their roots
    // never translate with the player, and rendering never changes their clock.
    const center = chapter.id === 'H07' ? 1360 : Number.isFinite(state.hawkinsX) ? state.hawkinsX : 900;
    const t = motion.foliage?.elapsed ?? 0;
    const envelope = motion.foliage ? Math.sin(Math.PI * Math.min(1, t / motion.foliage.duration)) : 0;
    for (const [index, offset] of [-82, 92].entries()) if (has('fern-cluster')) plan.props.push({
      asset: 'fern-cluster', x: center + offset, y: 582, height: index ? 100 : 87,
      depth: 'foreground', groundContact: {u: .5, v: 1},
      rotation: envelope * .17 * Math.sin(t * 11 + index * 1.8),
    });
    if (has('hanging-vines')) plan.props.push({asset: 'hanging-vines', x: center + 48, y: -8,
      height: 325, depth: 'back', groundContact: {u: .5, v: 0},
      rotation: envelope * .06 * Math.sin(t * 7.5), alpha: .9});
  }
  if (motion.netEscape && has('trap-falling-leaf-cluster')) {
    // Broad clouds of small leaves fall from the canopy above the net. Their
    // trajectories end above the ground on the current objective's clock.
    for (const [index, direction] of [-1, 1, -.4].entries()) {
      const age = motion.netEscape.elapsed - index * .11;
      if (age < 0 || age >= 2.1) continue;
      const fade = Math.min(1, age / .12) * Math.min(1, (2.1 - age) / .55);
      const width = [180, 210, 160][index], rotation = direction * (.15 + age * .42);
      const bounds = state.assetBounds?.('trap-falling-leaf-cluster');
      const height = width * (bounds?.width > 0 ? bounds.height / bounds.width : .7);
      const halfExtent = (Math.abs(width * Math.sin(rotation)) + Math.abs(height * Math.cos(rotation))) / 2;
      plan.props.push({asset: 'trap-falling-leaf-cluster', x: 1510 + direction * (20 + age * 67),
        y: Math.min(578 - halfExtent, 330 + index * 24 + age * 44 + age * age * 37),
        width, rotation,
        groundContact: {u: .5, v: .5}, depth: 'foreground', alpha: fade * .88});
    }
  }
  if (motion.sentry) {
    for (const [x, width] of [[535, 165], [1030, 190]]) if (has('fern-cluster'))
      plan.props.push({asset: 'fern-cluster', x, y: 582, width, depth: 'back', alpha: .85});
    const asset = motion.sentry.phase === 'watch' ? 'mac-night-sentry' : 'mac-night-alert';
    if (motion.sentry.insertVisible && has(asset)) plan.props.unshift({asset, x: 0, y: 0, width: 500,
      depth: 'detail', panelTop: 175, panelWidth: 500, panelHeight: 306, fillPanel: true,
      alpha: Math.min(1, (motion.sentry.elapsed - .95) / .15, (3.8 - motion.sentry.elapsed) / .25),
      label: motion.sentry.phase === 'watch' ? 'MAC · VEILLE NOCTURNE' : 'MAC · BRUIT DANS LA JUNGLE'});
  }
}

function detailGroup(plan, items, x, proximity, group, title, has) {
  for (const [asset, label] of items) if (has(asset)) plan.props.push({asset, x, y: 0, width: 180,
    depth: 'detail', proximity, detailGroup: group, groupTitle: title, label});
}

/** Attach the four native instruments to the empty case, using its measured tray. */
function assembleMedicalKit(plan, placement, has, assetBounds) {
  if (!placement || !['medical-kit-empty', ...MEDICAL_DETAILS.map(([id]) => id)].every(has)) return false;
  placement.asset = 'medical-kit-empty';
  const bounds = assetBounds?.(placement.asset), width = placement.width || 145;
  const height = bounds ? width * bounds.height / bounds.width : width * 877 / 1643;
  const tools = [
    ['medical-oval-instrument-large', .689, .514, height * .57, null, -.20],
    ['medical-oval-instrument-small', .824, .505, height * .46, null, -.27],
    ['medical-surgical-clamp', .827, .564, height * .34, null, -.14],
    ['medical-veterinary-injector', .321, .552, null, width * .32, -.43],
  ];
  for (const [asset, u, v, toolHeight, toolWidth, rotation] of tools) plan.props.push({asset, x: 0, y: 0,
    width: toolWidth, height: toolHeight, depth: placement.depth, screenSpace: placement.screenSpace,
    rotation, attachment: {asset: placement.asset, u, v, selfU: .5, selfV: .5}});
  return true;
}

/** Extend a base scene without overwriting its original placements or links. */
export function completeFilmArtPlan(base = {}, location = {}, chapter = {}, state = {}) {
  const plan = {...base, props: (base.props || []).map(p => ({...p})), links: (base.links || []).map(link => ({...link}))};
  const has = typeof state.hasAsset === 'function' ? state.hasAsset : () => true;
  const add = (asset, x, y, width, options = {}) => {
    if (has(asset)) plan.props.push({asset, x, y, width, depth: 'back', ...options});
  };
  const step = state.stepIndex || 0, id = chapter.id, theme = location.theme;
  if (state.cinematic) {
    if (state.cinematic === 'hunter-treatment' && (state.cinematicElapsed || 0) < .75) {
      const kit = {asset: 'medical-kit-open', x: 640, y: 610, width: 1000, depth: 'cinematic', screenSpace: true};
      if (['medical-kit-empty', ...MEDICAL_DETAILS.map(([asset]) => asset)].every(has)) {
        plan.props = [kit];
        assembleMedicalKit(plan, kit, has, state.assetBounds);
      }
    }
    return plan;
  }
  if (id === 'H09' && step === 0 && (state.stepElapsed || 0) < .9 && has('night-moon-background')) {
    // A short establishing view, not a second moon painted above the canopy.
    // The existing objective clock and input keep running under this cutaway.
    plan.background = 'night-moon-background';
    plan.props = []; plan.links = []; plan.cutaway = 'night-moon-establishing';
    return plan;
  }
  if (theme === 'briefing' && step === 0) {
    const desk = plan.props.find(p => p.asset === 'command-desk');
    const modularDesk = desk && ['command-desk-empty', 'briefing-green-lamp', 'briefing-bottles'].every(has);
    if (desk) desk.width = 150;
    if (modularDesk) {
      desk.asset = 'command-desk-empty';
      desk.x = 1320;
      plan.props = plan.props.map(p => p.attachment?.asset === 'command-desk' ? {...p,
        attachment: {...p.attachment, asset: desk.asset, u: .82, v: .13}} : p);
      add('briefing-green-lamp', 0, 0, null, {height: 36,
        attachment: {asset: desk.asset, u: .57, v: .115}});
      add('briefing-bottles', 0, 0, null, {height: 27,
        attachment: {asset: desk.asset, u: .29, v: .12}});
    }
    if (['briefing-modular-background', 'briefing-ceiling-fan'].every(has)) {
      const previousBackground = plan.background;
      plan.background = 'briefing-modular-background';
      plan.props = plan.props.map(p => p.attachment?.background && p.attachment.asset === previousBackground
        ? {...p, attachment: {...p.attachment, asset: plan.background}} : p);
      add('briefing-ceiling-fan', 0, 0, 170, {screenSpace: true,
        attachment: {asset: plan.background, background: true, u: .69, v: .065, selfU: .5, selfV: 0}});
    }
    const photos = plan.props.find(p => p.asset === 'recon-photographs' && p.depth === 'detail');
    if (photos) photos.panelTop = 320;
    return plan;
  }
  if (['beach', 'base', 'briefing', 'helicopter', 'blast', 'dawn'].includes(theme)
    || (id === 'H01' && step >= 2) || (id === 'H16' && step >= 2)) return plan;

  // Thin native strips share the actors' ground plane. Their source aspect ratio
  // determines the repeat interval, so none of the PNGs is stretched or edited.
  const wet = ['mud', 'trap', 'night'].includes(theme) || ['H14', 'H15', 'P12'].includes(id);
  const ground = theme === 'camp' ? 'camp-earth-ground' : wet ? 'wet-jungle-ground' : 'jungle-ground-leaflitter';
  if (!['river', 'waterfall', 'bridge'].includes(theme) && has(ground)) {
    const rect = state.assetBounds?.(ground), height = 35;
    const width = rect?.width > 0 && rect?.height > 0 ? height * rect.width / rect.height : 460;
    const tiles = [];
    for (let x = 0; x <= (location.width || 3200) + width; x += Math.max(40, width - 2))
      tiles.push({asset: ground, x, y: 600, width, depth: 'ground'});
    plan.props.unshift(...tiles);
  }
  if (['H03', 'H06', 'H07', 'P03'].includes(id)) add('jungle-moss-trunk', id === 'H03' ? 1300 : 2410, 570, null, {height: 720});
  if (id === 'H03' && has('jungle-hanging-moss-curtain')) plan.props = plan.props.map(p => p.asset === 'hanging-vines'
    ? {...p, asset: 'jungle-hanging-moss-curtain', y: 280, width: null, height: 310} : p);
  if (['jungle', 'wreck', 'trophy', 'ridge', 'ravine', 'bridge', 'cliff'].includes(theme))
    add('jungle-canopy', 640, 175, 1280, {screenSpace: true, depth: 'canopy'});
  if (['H10', 'H14', 'H15', 'P07', 'P12'].includes(id)) add('jungle-fallen-branches', 2030, 578, 260);
  if (['H09', 'H10', 'P06', 'P07'].includes(id)) add('jungle-heart-leaf', 2180, 578, null, {height: 125});
  if (['H15', 'P12'].includes(id) && step < 3) add('jungle-orb-web', 0, 0, 140,
    {attachment: {asset: 'final-rock-shelter', u: .18, v: .14, selfU: .5, selfV: .1}, alpha: .8});

  if (id === 'H04') {
    // The reconnaissance looks down on the same camp before the assault.
    // These smaller rear-plane figures remain observation props, not new targets.
    add('guerrilla-hut', 2090, 548, 300, {depth: 'distant', alpha: .92});
    const pickup = has('guerrilla-pickup-on-blocks') ? 'guerrilla-pickup-on-blocks' : 'guerrilla-pickup';
    add(pickup, 1510, 550, 225, {depth: 'distant'});
    add('camp-water-pump', 1740, 550, 72, {depth: 'distant'});
    add('camp-satchel', 0, 0, 25, {depth: 'distant', attachment: {asset: pickup, u: .75, v: .42}});
    add('camp-pump-outflow', 0, 0, null, {height: 22, depth: 'distant', alpha: .9,
      attachment: {asset: 'camp-water-pump', u: .742, v: .653, selfU: .5, selfV: 0}});
    plan.links.push({id: 'camp-pump-belt-recon', kind: 'belt', width: 2, separation: 6,
      from: {asset: pickup, u: pickup === 'guerrilla-pickup-on-blocks' ? .8388 : .84,
        v: pickup === 'guerrilla-pickup-on-blocks' ? .7019 : .77},
      to: {asset: 'camp-water-pump', u: .13, v: .46}});
    add('guerrilla-straw-hat', 1320, 548, null, {height: 90, depth: 'distant'});
    add(has('guerrilla-bearded-leader') ? 'guerrilla-bearded-leader' : 'guerrilla-rifle', 2025, 548, null,
      {height: 94, depth: 'distant', flip: true});
  }

  if (theme === 'camp') {
    const afterAssault = id === 'H06' || (['H05', 'P02'].includes(id) && step >= 1);
    if (has('guerrilla-pickup-on-blocks')) {
      plan.props = plan.props.map(p => p.asset === 'guerrilla-pickup' ? {...p, asset: 'guerrilla-pickup-on-blocks'} :
        p.attachment?.asset === 'guerrilla-pickup' ? {...p, attachment: {...p.attachment, asset: 'guerrilla-pickup-on-blocks'}} : p);
      plan.links = plan.links.map(link => link.id === 'camp-pump-belt' ? {...link,
        from: {asset: 'guerrilla-pickup-on-blocks', u: .8388, v: .7019}} : link);
    }
    if (!afterAssault) add('camp-pump-outflow', 0, 0, null,
      {height: 37, attachment: {asset: 'camp-water-pump', u: .742, v: .653, selfU: .5, selfV: 0}, alpha: .9});
    if (afterAssault) add('camp-helicopter-burned', 1950, 550, 690, {depth: 'distant'});
    if (afterAssault) add('camp-straw-hat-resting', 0, 0, 38,
      {attachment: {asset: 'camp-watchpost', u: .59, v: .15, selfU: .5, selfV: .78}});
  }
  if (id === 'H06' && theme !== 'camp') add('camp-helicopter-burned', 490, 550, 680, {depth: 'distant'});
  if (id === 'H06' && step >= 1) add('scorpion-yellow', 2080, 0, 175,
    {depth: 'detail', label: 'SCORPION · DÉPART DU CAMP', proximity: 190});

  if (id === 'H03') {
    add('previous-team-support-branch', 0, 0, 600,
      {attachment: {asset: 'jungle-moss-trunk', u: .75, v: .73, selfU: .052, selfV: .974}});
    add('previous-team-hanging-shadow', 0, 0, null, {height: 310, alpha: .82,
      attachment: {asset: 'previous-team-support-branch', u: .6, v: .35, selfU: .5, selfV: 0}});
    const elapsed = state.vultureFlightElapsed;
    if (elapsed === null || elapsed === undefined) {
      add('vulture-perched', 1210, 566, null, {height: 52, depth: 'foreground'});
      add('vulture-perched', 1405, 565, null, {height: 48, depth: 'foreground', flip: true});
    } else if (elapsed < 2.4) {
      const t = Math.max(0, elapsed);
      for (let bird = 0; bird < 2; bird++) {
        const pose = selectVultureFlightPose(t, bird, has, state.vulturePoseRegistration);
        if (!pose) continue;
        const direction = bird ? 1 : -1;
        add(pose.asset, (bird ? 1405 : 1210) + direction * t * (bird ? 180 : 155) + direction * pose.offsetX,
          535 - t * (bird ? 160 : 180) + pose.offsetY, (bird ? 112 : 118) * pose.widthScale,
          {depth: 'foreground', flip: !bird, groundContact: {u: bird ? pose.selfU : 1 - pose.selfU, v: pose.selfV}});
      }
    }
  }
  if ((id === 'H09' && step >= 2 && step < 4) || (id === 'P06' && step < 2)) {
    add('trap-leaf-cover', 1510, 580, 330, {depth: 'ground-overlay'});
    if (has('trap-leaf-cover')) plan.links.push({id: 'trap-low-tripwire', kind: 'rope', width: 1,
      from: {asset: 'trap-leaf-cover', u: .06, v: .78}, to: {asset: 'trap-leaf-cover', u: .94, v: .78}});
    const net = plan.props.find(p => ['trap-net', 'trap-net-occupied'].includes(p.asset));
    if (net && has(net.asset) && has('trap-leaf-cover')) plan.links.push({id: 'trap-trigger-cord', kind: 'rope', width: 1,
      from: {asset: 'trap-leaf-cover', u: .94, v: .58}, to: {asset: net.asset, u: .97, v: .83}});
  } else if ((id === 'H09' && step >= 4) || (id === 'P06' && step >= 2)) {
    if (has('trap-net-torn') && plan.props.some(p => p.asset === 'trap-net-torn')) plan.links.push({id: 'trap-trigger-cord-cut', kind: 'rope', width: 1,
      from: {asset: 'trap-net-torn', u: .94, v: .78}, to: {asset: 'trap-net-torn', u: .92, v: 1.12}});
  }

  const medical = (id === 'P05' && step >= 1) || location.id === 'L19';
  if (medical) {
    const kitX = id === 'P05' ? 2700 : 1250;
    if (has('medical-tree-perch')) {
      // The reference shows a fork, not a whole tree. Its lower cut continues off
      // the screen; the kit rests on the visible fork rather than floating in air.
      add('medical-tree-perch', kitX + 170, 732, 540, {depth: 'back'});
      const perch = plan.props.pop();
      const kitIndex = plan.props.findIndex(p => p.asset === 'medical-kit-open');
      plan.props.splice(Math.max(0, kitIndex), 0, perch);
      plan.props = plan.props.map(p => p.asset === 'medical-kit-open' ? {...p, width: 145,
        attachment: {asset: 'medical-tree-perch', u: .28, v: .51, selfU: .28, selfV: .97}} : p);
    }
    const kit = plan.props.find(p => p.asset === 'medical-kit-open');
    if (kit && id === 'P05' && state.medicalTreated === false && has('medical-kit-panel-closed')) {
      kit.asset = 'medical-kit-panel-closed';
      // The closed panel occupies one half of the unfolded case, on the same
      // fork contact. The upper flap is already raised in the film reference.
      kit.width = 96;
      if (kit.attachment) kit.attachment = {...kit.attachment, selfU: .42, selfV: .97};
    } else assembleMedicalKit(plan, kit, has, state.assetBounds);
  }
  addSceneMotion(plan, chapter, state, has);
  return plan;
}
