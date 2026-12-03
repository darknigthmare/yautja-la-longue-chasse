// Keep the archival engine byte-for-byte intact. Only substitute its distant scenery and plain ground.
export function attachPreyScenery(source) {
  const replacements = [
    ['const cam=state?.camera||0;for(let layer=0;layer<3;layer++){',
     'const cam=state?.camera||0;const painted=window.PreyScenery?.draw(ctx,c?.id,cam,state?.worldW||1280);if(!painted){for(let layer=0;layer<3;layer++){'],
    ['ctx.fillRect(0,455,1280,265);for(let lane=0;',
     'ctx.fillRect(0,455,1280,265);}for(let lane=0;'],
    ['if(/Village/i.test(loc))drawVillage(cam);',
     'if(!painted && /Village/i.test(loc))drawVillage(cam);'],
    ['if(/Marécage|bourbier/i.test(loc)){',
     'if(!painted && /Marécage|bourbier/i.test(loc)){'],
    ['if(/Camp|voyageur|française|piège/i.test(loc))drawTrapperCamp(cam);',
     'if(!painted && /Camp|voyageur|française|piège/i.test(loc))drawTrapperCamp(cam);'],
  ];
  for (const [original, replacement] of replacements) {
    if (source.split(original).length !== 2) throw new Error('Unexpected PREY scenery anchor: ' + original);
    source = source.replace(original, () => replacement);
  }
  return source;
}
