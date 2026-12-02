// Illustrations for the playable edition, with foot anchors in the original 1280x720 world.
(() => {
  const sizes = {
    naru: 135, taabe: 143, 'comanche-scouts': 137, trappers: 137,
    'big-beard': 147, raphael: 132, 'naru-crouch': 91, 'taabe-crouch': 97,
    'naru-strike': 142, 'naru-bow': 136, 'naru-flintlock': 136,
    'taabe-mounted': 205, 'taabe-mounted-spear': 208,
    feral: 167, 'feral-walk': 167, 'feral-attack': 167,
    'feral-crouch': 167, 'feral-guard': 167, 'feral-unmasked': 161,
    'feral-unmasked-crouch': 111, 'feral-injured': 160,
    sarii: 53, horse: 123, bear: 123, deer: 112, cougar: 67, wolf: 69,
    snake: 28, 'cougar-track': 22, 'snake-remains': 18,
  };
  const images = new Map();
  for (const id of Object.keys(sizes)) {
    const path = 'assets/sprites/' + id + '.webp';
    const image = new Image();
    image.src = window.PREY_SPRITE_DATA?.[path] ?? path;
    images.set(id, image);
  }
  const frames = {feral: 4, 'feral-walk': 4};
  const anchors = {'naru-strike': 0.46, 'naru-bow': 0.42, 'naru-flintlock': 0.39};
  function paint(ctx, id, x, feet, alpha = 1, reverse = false, time = 0) {
    const image = images.get(id);
    if (!image?.complete || !image.naturalWidth) return false;
    const count = frames[id] || 1;
    const sw = image.naturalWidth / count;
    const sh = image.naturalHeight;
    const h = sizes[id], w = h * sw / sh;
    const f = Math.floor(time * (id === 'feral-walk' ? 7.5 : 6)) % count;
    ctx.save();
    ctx.globalAlpha *= alpha;
    ctx.translate(x, feet);
    if (reverse) ctx.scale(-1, 1);
    ctx.drawImage(image, f * sw, 0, sw, sh, -(anchors[id] ?? 0.5) * w, -h, w, h);
    ctx.restore();
    return true;
  }

  function feralPose(state, chapter, player, moving) {
    const flags = state.flags;
    // The human and hunter tracks record the same events under different keys.
    const injured = player ? flags.armSevered : flags.feralArmSevered;
    if (injured || chapter.id === 'F15') return 'feral-injured';
    const bare = flags.maskLost || flags.maskShot || flags.maskOwned ||
      (chapter.id === 'H17' && flags.maskLaserDetached) ||
      ['H21', 'F14', 'F15'].includes(chapter.id);
    if (bare) return player && state.crouched ? 'feral-unmasked-crouch' : 'feral-unmasked';
    if (player && state.crouched) return 'feral-crouch';
    if (player && state.shield) return 'feral-guard';
    if (player && state.attackCd > 0) return 'feral-attack';
    return moving ? 'feral-walk' : 'feral';
  }

  function player(ctx, state, chapter, x, alpha, weapon, moving, legInjured) {
    const id = chapter.playable.toLowerCase();
    let pose = id;
    if (id === 'feral predator') {
      pose = feralPose(state, chapter, true, moving);
    } else if (chapter.id === 'H17') {
      pose = state.attackCd > 0 || state.rangedCd > 0 ? 'taabe-mounted-spear' : 'taabe-mounted';
    } else if (state.crouched) {
      pose = id + '-crouch';
    } else if (id === 'naru') {
      if (state.attackCd > 0 || (weapon === 'tomahawk' && state.rangedCd > 0.25)) pose = 'naru-strike';
      else if (weapon === 'bow') pose = 'naru-bow';
      else if (weapon === 'flintlock') pose = 'naru-flintlock';
    }
    const clock = pose === 'feral-walk' && legInjured ? state.time * 0.72 : state.time;
    return paint(ctx, pose, x, state.y + 50, alpha, false, clock);
  }

  function entity(ctx, e, state, chapter, x, flash) {
    let id = e.type;
    if (id === 'feral') id = feralPose(state, chapter, false, e.state === 'attack');
    if (id === 'taabe' && chapter.id === 'F11') {
      id = e.state === 'attack' ? 'taabe-mounted-spear' : 'taabe-mounted';
    }
    if (id === 'naru' && e.state === 'attack') id = 'naru-bow';
    const animal = ['bear','cougar','deer','wolf','snake'].includes(e.type);
    return paint(ctx, id, x, e.y + (animal ? 27 : 50), flash, e.x > state.x, state.time);
  }
  window.PreySprites = {paint, player, entity};
})();
