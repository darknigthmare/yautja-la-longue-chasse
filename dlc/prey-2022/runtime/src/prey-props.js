// Draw the projectile tip and tomahawk tether knot at their simulation coordinates.
(() => {
  const images = new Map();
  for (const id of ['tomahawk', 'arrow', 'feral-bone-mask', 'crossbolt', 'wood-cage', 'iron-trap',
    'hide-lodge', 'canvas-tent', 'orange-flower']) {
    const image = new Image();
    const path = 'assets/props/' + id + '.webp';
    image.src = window.PREY_SPRITE_DATA?.[path] ?? path;
    images.set(id, image);
  }

  function paint(ctx, id, x, y, width, originX, originY, angle = 0, flip = false) {
    const image = images.get(id);
    if (!image.complete || !image.naturalWidth) return false;
    const height = width * image.naturalHeight / image.naturalWidth;
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(angle);
    if (flip) ctx.scale(-1, 1);
    ctx.drawImage(image, -width * originX, -height * originY, width, height);
    ctx.restore();
    return true;
  }

  const launches = new WeakMap();
  function tomahawk(ctx, thrown, camera) {
    if (!launches.has(thrown)) launches.set(thrown, thrown.x);
    const angle = (thrown.x - launches.get(thrown)) / 39 - 0.46;
    return paint(ctx, 'tomahawk', thrown.x - camera, thrown.y, 35, 0.045, 0.48, angle);
  }

  function projectile(ctx, shot, camera) {
    const bolt = shot.kind === 'crossbolt' || shot.kind === 'enemy-crossbolt';
    if (!bolt && shot.kind !== 'bow' && shot.kind !== 'arrow') return false;
    return paint(ctx, bolt ? 'crossbolt' : 'arrow', shot.x - camera, shot.y, bolt ? 34 : 39, 0.99, 0.5,
      Math.atan2(shot.vy || 0, shot.vx));
  }

  function pickup(ctx, item, camera) {
    if (item.kind !== 'arrow') return false;
    // Recoverable arrows retain their release height, 38 px above the actor origin.
    // The playable sprites use a further 50 px from that origin to the ground.
    return paint(ctx, 'arrow', item.x - camera, item.y + 88, 38, 0.75, 0.52, 0.22);
  }

  function mask(ctx, x, ground, faceRight) {
    return paint(ctx, 'feral-bone-mask', x, ground, 34, 0.5, 0.95,
      faceRight ? -0.12 : 0.12, faceRight);
  }

  // Keep an object's feet fixed and its aspect ratio intact on differently sized masters.
  function stationary(ctx, id, x, ground, maxWidth, maxHeight) {
    const image = images.get(id);
    if (!image?.complete || !image.naturalWidth || !image.naturalHeight) return false;
    const width = Math.min(maxWidth, maxHeight * image.naturalWidth / image.naturalHeight);
    return paint(ctx, id, x, ground, width, 0.5, 1);
  }

  window.PreyProps = { tomahawk, projectile, pickup, mask, stationary };
})();
