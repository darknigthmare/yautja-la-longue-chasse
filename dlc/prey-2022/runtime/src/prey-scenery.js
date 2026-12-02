// The eight chapters below revisit one of the three locations already painted for PREY.
(() => {
  const backgrounds = {
    H12: 'trapper-clearing', F08: 'trapper-clearing', F09: 'trapper-clearing',
    H08: 'bear-river', F04: 'bear-river',
    H21: 'mud-pit', F14: 'mud-pit', F15: 'mud-pit',
  };
  const images = new Map();
  function draw(ctx, chapterId, camera, worldWidth) {
    const name = backgrounds[chapterId];
    if (!name) return false;
    let image = images.get(name);
    if (!image) {
      const path = 'assets/scenery/' + name + '.webp';
      image = new Image();
      images.set(name, image);
      image.src = window.PREY_SPRITE_DATA?.[path] ?? path;
    }
    if (!image.complete || !image.naturalWidth) return false;

    const width = ctx.canvas.width, height = ctx.canvas.height;
    const pan = Math.max(0, Math.min(1, camera / Math.max(1, worldWidth - width)));
    const scale = Math.max(width / image.naturalWidth, height / image.naturalHeight) * 1.055;
    const w = image.naturalWidth * scale, h = image.naturalHeight * scale;
    ctx.drawImage(image, -(w - width) * pan, (height - h) / 2, w, h);
    return true;
  }
  window.PreyScenery = { draw };
})();
