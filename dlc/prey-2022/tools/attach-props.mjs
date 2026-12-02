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
  const trap = "ctx.strokeStyle='#6d604e';ctx.lineWidth=4;ctx.beginPath();ctx.ellipse(x,646,34,12,0,0,Math.PI*2);ctx.stroke();for(let i=-2;i<=2;i++){ctx.beginPath();ctx.moveTo(x+i*11,635);ctx.lineTo(x+i*11+6,622);ctx.stroke()}";
  replaceOnce(trap, "if(!window.PreyProps?.stationary(ctx,'iron-trap',x,658,76,40)){" + trap + "}");
  const cage = "ctx.strokeStyle='#5d4b38';ctx.strokeRect(x-45,550,90,88);";
  replaceOnce(cage, "if(window.PreyProps?.stationary(ctx,'wood-cage',x,638,108,92))continue;" + cage);

  // Add one near-ground landmark at the corresponding map zone, in front
  // of the painted background but behind the collision lanes and actors.
  const scenery = 'function drawSceneProps(cam,loc){';
  replaceOnce(scenery, scenery + `
 if(['H05','H22'].includes(chapter.id))window.PreyProps?.stationary(ctx,'hide-lodge',zoneCenter(1)-cam+165,630,165,135);
 if(['H11','H14','H15','H16','H19','F10'].includes(chapter.id))window.PreyProps?.stationary(ctx,'canvas-tent',zoneCenter(3)-cam-185,634,153,100);`);
  // Keep the interaction ring above the flower during the exchange with Raphael.
  const marker = "ctx.strokeStyle=state.vision?'#ff8a58':'#e0c77d';";
  replaceOnce(marker, "if(chapter.id==='H16'&&state.step===0&&m.kind==='interact')window.PreyProps?.stationary(ctx,'orange-flower',x,y+8,33,29);" + marker);
  return source;
}
