// The source pack is checksummed. Insert rendering hooks into its distribution copy.
export function attachPreySprites(source) {
  function replaceOnce(needle, replacement) {
    if (source.split(needle).length !== 2) {
      throw new Error('Unrecognized PREY v0.6 rendering source: ' + needle.slice(0, 55));
    }
    source = source.replace(needle, () => replacement);
  }
  const entityStart = "if(e.type==='feral')drawFeral(x,y,flash);";
  replaceOnce(entityStart,
    'if(!window.PreySprites?.entity(ctx,e,state,chapter,x,flash)){' + entityStart);
  const entityEnd = 'ctx.restore()}if(state.vision){let thermal=e.thermal!==false;';
  replaceOnce(entityEnd, entityEnd.replace('if(state.vision)', '}if(state.vision)'));

  const playerStart = "if(campaign==='feral')drawFeral(x,y,alpha);";
  // Measure actual displacement after world bounds for every input device.
  replaceOnce('state.x=Math.max(40,Math.min(state.worldW-40,state.x+dx*speed*dt));',
    'const oldX=state.x;state.x=Math.max(40,Math.min(state.worldW-40,state.x+dx*speed*dt));state.travel=Math.sign(state.x-oldX);');
  replaceOnce(playerStart,
    'if(!window.PreySprites?.player(ctx,state,chapter,x,alpha,currentWeapons()[state.weapon]?.id,state.travel,campaignState().legInjured)){' + playerStart);
  const playerEnd = "drawHuman(x,y,chapter.playable,alpha);if(chapter.playable==='Naru')drawSarii(x-52,y+6)}";
  replaceOnce(playerEnd, "drawHuman(x,y,chapter.playable,alpha)}}if(chapter.playable==='Naru')drawSarii(x-52,state.y+6);");

  const dog = 'function drawSarii(x,y){';
  replaceOnce(dog, dog + "if(window.PreySprites?.dog(ctx,x,y+35,state.travel,state.time))return;");
  const horse = 'function drawHorse(x,y,alpha=1){';
  replaceOnce(horse, horse + "if(window.PreySprites?.paint(ctx,'horse',x,y+47,alpha))return;");
  const marker = 'const x=m.x-state.camera,y=m.y;ctx.strokeStyle=';
  replaceOnce(marker, "const x=m.x-state.camera,y=m.y;if(m.kind==='track'&&(chapter.id==='H02'||chapter.id==='H06'))window.PreySprites?.paint(ctx,chapter.id==='H02'?'cougar-track':'snake-remains',x,y+9);ctx.strokeStyle=");
  return source;
}
