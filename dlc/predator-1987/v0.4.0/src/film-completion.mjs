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
      // One spread-wing still follows a trajectory; no wingbeat cycle is claimed.
      add('vulture-flight', 1210 - t * 155, 550 - t * 180, 118, {depth: 'foreground'});
      add('vulture-flight', 1405 + t * 180, 550 - t * 160, 112, {depth: 'foreground', flip: true});
    }
  }
  if ((id === 'H09' && step >= 2 && step < 4) || (id === 'P06' && step < 2)) {
    add('trap-leaf-cover', 1510, 580, 330, {depth: 'ground-overlay'});
    if (has('trap-leaf-cover')) plan.links.push({id: 'trap-low-tripwire', kind: 'rope', width: 1,
      from: {asset: 'trap-leaf-cover', u: .06, v: .78}, to: {asset: 'trap-leaf-cover', u: .94, v: .78}});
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
  return plan;
}
