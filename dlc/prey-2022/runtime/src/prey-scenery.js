// Shared locations preserve the same landmarks when a chapter changes perspective.
(() => {
  const backgrounds = {
    H01: 'great-plains', H02: 'forest-day', H03: 'cougar-lookout-day', H04: 'cougar-lookout-night',
    H05: 'comanche-village', H06: 'forest-day', H07: 'day-bog', H08: 'bear-river',
    H09: 'red-woods', H10: 'forest-day', H11: 'trapper-camp', H12: 'trapper-clearing',
    H13: 'forest-day', H14: 'trapper-camp', H15: 'trapper-camp-ruined', H16: 'trapper-camp-ruined',
    H17: 'great-plains', H18: 'forest-day', H19: 'trapper-camp-ruined', H20: 'forest-night',
    H21: 'mud-pit', H22: 'comanche-village',
    F01: 'great-plains', F02: 'dry-prairie', F03: 'dry-prairie', F04: 'bear-river',
    F05: 'forest-day', F06: 'red-woods', F07: 'bison-trail', F08: 'trapper-clearing',
    F09: 'trapper-clearing', F10: 'trapper-camp-ruined', F11: 'great-plains', F12: 'forest-night',
    F13: 'forest-night', F14: 'mud-pit', F15: 'mud-pit',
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
