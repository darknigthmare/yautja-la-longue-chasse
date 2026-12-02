// Keep the original shapes as fallbacks while the packaged images load.
export function attachPreyProps(source) {
  function replaceOnce(needle, replacement) {
    if (source.split(needle).length !== 2) throw new Error('Unexpected PREY prop rendering anchor: ' + needle);
    source = source.replace(needle, () => replacement);
  }

  const knot = 'ctx.lineTo(t.x-state.camera,t.y);ctx.stroke();';
  replaceOnce(knot, knot + 'if(window.PreyProps?.tomahawk(ctx,t,state.camera))return;');
  const shot = 'function drawProjectile(p){';
  replaceOnce(shot, shot + 'if(window.PreyProps?.projectile(ctx,p,state.camera))return;');
  const pickup = 'if(p.taken)continue;ctx.save();ctx.translate(p.x-state.camera,p.y);';
  replaceOnce(pickup, pickup.replace('ctx.save()', 'if(window.PreyProps?.pickup(ctx,p,state.camera))continue;ctx.save()'));

  // Keep the laser origins and target directions for both the fall and the final trap.
  for (const [silhouette, ground, faceRight] of [
    ['ctx.moveTo(x-15,606);ctx.lineTo(x,588);ctx.lineTo(x+17,606);ctx.lineTo(x,620);', 620, true],
    ['ctx.moveTo(x-14,580);ctx.lineTo(x,562);ctx.lineTo(x+15,580);ctx.lineTo(x,597);', 597, false],
  ]) {
    const original = "ctx.fillStyle='#c7baa0';ctx.beginPath();" + silhouette + 'ctx.closePath();ctx.fill();';
    replaceOnce(original, 'if(!window.PreyProps?.mask(ctx,x,' + ground + ',' + faceRight + ')){' + original + '}');
  }
  return source;
}
