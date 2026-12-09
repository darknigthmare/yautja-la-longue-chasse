/* Canvas presentation of the live hunt-kit state. Geometry comes from its gameplay layout. */
(() => {
  'use strict';
  const K = globalThis.BADLANDS_HUNT_KIT;
  function triangle(ctx, x, y, radius, color = '#ff7154', rotation = 0) {
    ctx.save(); ctx.translate(x, y); ctx.rotate(rotation);
    ctx.strokeStyle = color; ctx.lineWidth = 2;
    ctx.beginPath();
    for (let i = 0; i < 3; i++) {
      const a = i * Math.PI * 2 / 3 - Math.PI / 2;
      const px = Math.cos(a) * radius, py = Math.sin(a) * radius;
      if (i) ctx.lineTo(px, py); else ctx.moveTo(px, py);
    }
    ctx.closePath(); ctx.stroke(); ctx.restore();
  }
  function crystal(ctx, x, bottom, height, width, warning) {
    const fill = ctx.createLinearGradient(x - width / 2, 0, x + width / 2, 0);
    fill.addColorStop(0, '#4d3021'); fill.addColorStop(.45, warning ? '#ffe4ad' : '#c08c4b');
    fill.addColorStop(.55, '#55361f'); fill.addColorStop(1, '#e3b976');
    ctx.fillStyle = fill; ctx.strokeStyle = warning ? '#ffe5ae' : '#d8a565'; ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.moveTo(x - width / 2, bottom); ctx.lineTo(x - width * .38, bottom - height * .8);
    ctx.lineTo(x + width * .18, bottom - height); ctx.lineTo(x + width / 2, bottom - height * .65);
    ctx.lineTo(x + width / 2, bottom); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(x, bottom); ctx.lineTo(x + width * .18, bottom - height); ctx.stroke();
  }
  function coastalSlab(ctx,x,bottom,height,width) {
    const fill=ctx.createLinearGradient(x, bottom-height,x+width,bottom);
    fill.addColorStop(0,'#8e8063');fill.addColorStop(.4,'#615845');fill.addColorStop(1,'#302d25');
    ctx.fillStyle=fill;ctx.strokeStyle='#a99a78';ctx.lineWidth=1;
    ctx.beginPath();ctx.moveTo(x,bottom);ctx.lineTo(x+width*.14,bottom-height*.65);
    ctx.lineTo(x+width*.97,bottom-height);ctx.lineTo(x+width,bottom);ctx.closePath();ctx.fill();ctx.stroke();
    ctx.save();ctx.clip();ctx.strokeStyle='#332f2699';
    for(let i=8;i<width;i+=9){ctx.beginPath();ctx.moveTo(x+i,bottom);ctx.lineTo(x+i+12,bottom-height);ctx.stroke();}
    ctx.restore();
  }
  function world(ctx, s, cam, lane, sprite, hasArt) {
    if (!s?.huntKit) return;
    const h = s.huntKit, l = K.layout(s), p = s.player, t = s.elapsed;
    ctx.save(); ctx.font = '12px system-ui';
    for (const a of l.anchors) {
      const x = a.x - cam, y = lane(a.depth) - 74;
      ctx.globalAlpha = a.depth === p.depth ? .95 : .45;
      if (hasArt('grapple_anchor')) sprite('grapple_anchor', x, y + 24, 42, -1, 45);
      else triangle(ctx, x, y, 13, '#d99964');
      if (a.depth === p.depth && Math.abs(a.x-p.x)<620) {
        ctx.fillStyle = '#f2cfa0'; ctx.fillText('2 · ANCRAGE', x - 36, y - 29);
      }
    }
    ctx.globalAlpha = 1;
    for (const o of l.obstacles) {
      if (o.id.startsWith('coastal-')) coastalSlab(ctx,o.x-cam,lane(o.depth),o.height,o.width);
      else crystal(ctx, o.x - cam + o.width / 2, lane(o.depth), o.height, o.width, false);
    }
    for (const c of h.crystals) {
      const a = l.stalactites.find(v => v.id === c.id);
      if (!a || c.phase === 'spent') continue;
      const x = a.x - cam, y = lane(a.depth) - c.z;
      ctx.save(); ctx.translate(x, y); ctx.scale(1, -1);
      crystal(ctx, 0, 0, 68, 23, c.phase === 'warning'); ctx.restore();
      if (c.phase === 'warning') {
        ctx.fillStyle = '#ff68314a';ctx.beginPath();ctx.ellipse(x,lane(a.depth),45,9,0,0,Math.PI*2);ctx.fill();
        ctx.fillStyle = '#ffdf9a';ctx.fillText('CHUTE IMMINENTE',x-54,lane(a.depth)-16);
      }
    }
    for (const b of h.blades.dropped) {
      const x = b.x - cam, y = lane(b.depth);
      if (hasArt('wristblade_dart')) {
        ctx.save();ctx.translate(x,y-5);ctx.rotate(-.25);sprite('wristblade_dart',0,0,13,-1,36);ctx.restore();
      } else {
        ctx.strokeStyle = '#e0cfb0'; ctx.lineWidth = 3;
        ctx.beginPath();ctx.moveTo(x - 9,y - 2);ctx.lineTo(x + 13,y - 16);ctx.stroke();
      }
      if (b.depth === p.depth && Math.abs(b.x - p.x) < 120) {ctx.fillStyle='#ffcd91';ctx.fillText('8 · RÉCUPÉRER',x-45,y-28);}
    }
    for (const trap of h.traps) {
      const x = trap.x - cam, y = lane(trap.depth);
      ctx.save(); ctx.globalAlpha = trap.arm > 0 ? .4 : .85;ctx.shadowColor='#ff2110';ctx.shadowBlur=14;
      triangle(ctx,x,y-6,32,'#ff432d',Math.PI);ctx.restore();
      ctx.fillStyle = '#ffac85';ctx.fillText(trap.arm > 0 ? 'ARMEMENT' : 'PIÈGE ARMÉ',x-34,y+19);
    }
    if (l.supply) {
      sprite('gear_case',l.supply.x-cam,lane(l.supply.depth),57);
      ctx.fillStyle='#e3bc88';ctx.fillText('RÂTELIER',l.supply.x-cam-30,lane(l.supply.depth)-67);
    }
    if (l.ecology) fauna(ctx,s,cam,lane,sprite,hasArt);
    if (l.skiff && h.skiff) vehicle(ctx,s,cam,lane,sprite,hasArt);
    if (l.toy) {
      const x=l.toy.x-cam,y=lane(l.toy.depth)-54, ready=h.toy.phase==='window';
      // This is the separate cylindrical training device, not the triangular trap.
      ctx.save();ctx.translate(x,y+24);ctx.rotate(h.toy.phase==='windup'?Math.sin(t*8)*.04:0);
      ctx.shadowColor=ready?'#ffe5a7':'#eb6d1d';ctx.shadowBlur=ready?22:5;
      if (hasArt('trial_cylinder')) sprite('trial_cylinder',0,0,69,-1,94);
      else {ctx.fillStyle='#635d52';ctx.fillRect(-28,-46,56,46);ctx.strokeStyle='#e79535';ctx.strokeRect(-23,-40,46,34);}
      ctx.restore();
      if (ready) {ctx.strokeStyle='#ffe2a4';ctx.lineWidth=2;ctx.beginPath();ctx.ellipse(x,y-7,50+Math.sin(t*8)*3,34,0,0,Math.PI*2);ctx.stroke();}
      ctx.fillStyle=ready?'#ffe5a7':'#dab091';ctx.fillText(ready?'L · PARER':h.toy.phase==='idle'?'ÉPREUVE · ARSENAL':'OBSERVER',x-55,y-45);
      ctx.fillText(`${h.toy.successes}/3 PARADES`,x-40,y+76);
    }
    if(s.scene==='bl_cockpit') {
      const x=420-cam,y=lane(1)-80;
      ctx.save();ctx.globalAlpha=.6;ctx.strokeStyle='#ff9a54';ctx.lineWidth=1;
      for(let i=0;i<3;i++){ctx.beginPath();ctx.ellipse(x,y,50,12+i*13,t*.18,0,Math.PI*2);ctx.stroke();}
      ctx.restore();ctx.fillStyle='#ffc38b';ctx.fillText('P · ATLAS DE CHASSE',x-65,y+66);
    }
    ctx.restore();
  }
  function fauna(ctx,s,cam,lane,sprite,hasArt) {
    const h=s.huntKit,l=K.layout(s),t=s.elapsed;
    const actors=typeof K.ecologyActors==='function'?K.ecologyActors(s):[];
    // The positions, deaths and phase all come from the simulation. Whole-sprite
    // body movement is presentation; it is not a claimed skeletal animation.
    for (const a of [...actors].sort((a,b)=>b.depth-a.depth || Number(a.alive)-Number(b.alive))) {
      const art=a.id==='lizard'&&hasArt('prime_lizard_screen')?'prime_lizard_screen':a.kind;
      if (!hasArt(art)) continue;
      const height=a.id==='lizard'?79:a.id==='scorpion'?51:34;
      const width=a.id==='lizard'?167:a.id==='scorpion'?100:48;
      const walking=a.action==='walk',winding=a.action==='windup',striking=a.action==='strike';
      const bob=walking?Math.sin(a.actionTime*15)*2:0;
      const lean=winding?-.13*a.facing:striking?.14*a.facing:0;
      const x=a.x-cam,y=lane(a.depth);
      ctx.save();ctx.translate(x,y-bob);ctx.rotate(a.alive?lean:-.22*a.facing);
      if (!a.alive) {ctx.globalAlpha=.52;ctx.scale(1,.48);}
      sprite(art,0,0,height,a.facing,width);
      if (striking) {
        ctx.strokeStyle='#d5bc8d';ctx.lineWidth=1.6;ctx.globalAlpha=.65;
        ctx.beginPath();ctx.arc(a.facing*width*.3,-height*.35,14,-.6,1.7);ctx.stroke();
      }
      ctx.restore();
    }
    // The coast already labels its nearby trace pickups on the next plane.
    // Keep the observation caption with the dedicated fauna objective so those
    // prompts do not overlap; ambient actors still run and render on the coast.
    if (s.scene==='bl_fauna' && Math.abs(s.player.x-l.ecology.x)<530) {
      const label=h.ecology.observedKills===2?'CHAÎNE RELEVÉE':h.ecology.phase==='complete'?'SCANNER LES TRACES':h.ecology.phase==='idle'?'APPROCHER POUR OBSERVER':'OBSERVATION EN COURS';
      ctx.fillStyle='#e4c399';ctx.font='11px system-ui';
      ctx.fillText(`${label} · ${h.ecology.observedKills||0}/2`,l.ecology.x-cam-82,lane(l.ecology.depth)+26);
    }
  }
  function vehicle(ctx,s,cam,lane,sprite,hasArt) {
    const v=s.huntKit.skiff,l=K.layout(s).skiff;
    if (!v || !l) return;
    const x=v.x-cam,y=lane(v.depth)-8-Math.sin(s.elapsed*2.7)*2;
    ctx.save();ctx.fillStyle='#0007';ctx.beginPath();ctx.ellipse(x,lane(v.depth)+7,105,10,0,0,Math.PI*2);ctx.fill();
    if (hasArt('prime_skiff')) sprite('prime_skiff',x,y,104,v.facing,255);
    if (v.mounted && Math.abs(v.speed)>20) {
      ctx.globalAlpha=Math.min(.55,Math.abs(v.speed)/700);ctx.strokeStyle='#d8bea0';ctx.lineWidth=2;
      for(let i=0;i<4;i++){const dx=x-v.facing*(80+i*20);ctx.beginPath();ctx.moveTo(dx,y-5+i*4);ctx.lineTo(dx-v.facing*20,y-5+i*4);ctx.stroke();}
    }
    if (!v.mounted && s.player.depth===v.depth && Math.abs(s.player.x-v.x)<130) {
      ctx.fillStyle='#f9c58f';ctx.font='12px system-ui';ctx.fillText('Y · PILOTER',x-38,y-112);
    }
    ctx.restore();
  }
  function sword(ctx,s,x,y,sprite,hasArt) {
    const h=s.huntKit,p=s.player,f=p.facing;
    const pose=typeof K.swordPose==='function'?K.swordPose(s):(h.sword==='deployed'?1:0);
    const grip=Math.min(1,pose/.4),ease=grip*grip*(3-2*grip);
    ctx.save();ctx.translate(x+f*(-14+32*ease),y-36-7*ease);ctx.scale(f,1);
    ctx.rotate(Math.PI/2+(-.72-Math.PI/2)*ease);
    if (pose<.16 && hasArt('folded_sword')) {
      sprite('folded_sword',0,5,14,-1,35);
    } else if (hasArt('plasma_sword')) {
      const open=Math.max(0,Math.min(1,(pose-.16)/.84));
      const energized=h.sword==='deployed' && !h.swordTransition;
      ctx.filter=energized?'none':'grayscale(1) brightness(.78)';
      ctx.shadowBlur=energized?12:0;ctx.shadowColor='#ff1500';
      if (sprite.segment && open<1) {
        // The hinge pivot is the seam in the existing deployed sprite. The
        // animation is a game adaptation; the exact film timing is unverified.
        sprite.segment('plasma_sword',[0,0,.58,1],-5,-12,44,20);
        ctx.translate(39,-2);ctx.rotate((1-open)*Math.PI);
        sprite.segment('plasma_sword',[.58,0,.42,1],0,-10,32,20);
      } else sprite('plasma_sword',33,8,24,-1,76);
    }
    ctx.restore();
  }
  function player(ctx,s,x,y,sprite,hasArt) {
    if (!s.huntKit || !K.capabilities(s).yautja) return;
    const p=s.player,h=s.huntKit,f=p.facing;
    ctx.save();
    if (s.expedition?.tunic && hasArt('tunic')) {
      ctx.globalAlpha=.96;sprite('tunic',x,y-28,60,f,42);ctx.globalAlpha=1;
    }
    if(K.capabilities(s).sword) sword(ctx,s,x,y,sprite,hasArt);
    const held=s.gear[p.selected];
    if(!h.shield && hasArt(held) && ['bow','combistick'].includes(held)) {
      sprite(held,x+f*24,y-17,held==='combistick'?95:65,f,42);
    }
    if(h.shield) {
      ctx.save();ctx.shadowBlur=13;ctx.shadowColor='#ff190e';
      if (hasArt('red_shield')) sprite('red_shield',x+f*34,y-12,83,f,88);
      ctx.restore();
    }
    if(h.blades.stuck) {
      ctx.strokeStyle='#ddd0ac';ctx.lineWidth=3;ctx.beginPath();ctx.moveTo(x+f*20,y-43);
      ctx.lineTo(x+(h.blades.stuck.x-p.x),y-44);ctx.stroke();
    }
    ctx.restore();
  }
  function overlay(ctx,s,cam,lane) {
    if(!s?.huntKit)return;const h=s.huntKit,p=s.player;ctx.save();
    if(h.grapple) {
      ctx.strokeStyle='#ff4424';ctx.lineWidth=2;ctx.shadowColor='#ff2e10';ctx.shadowBlur=12;
      ctx.beginPath();ctx.moveTo(p.x-cam,lane(p.depth)-p.z-48);ctx.lineTo(h.grapple.x-cam,lane(h.grapple.depth)-74);ctx.stroke();ctx.shadowBlur=0;
    }
    if(h.scan.ttl>0) {
      ctx.fillStyle='#d2380d0b';ctx.fillRect(0,0,1280,720);
      for(const v of h.scan.targets) {
        const x=v.x-cam,y=lane(v.depth)-(v.z||42),r=24+Math.sin(s.elapsed*6)*2;
        triangle(ctx,x,y,r,'#ff704f');ctx.fillStyle='#ffae84';ctx.font='11px system-ui';ctx.fillText(v.kind.toUpperCase(),x+r+8,y+5);
      }
      ctx.strokeStyle='#ff664c';ctx.lineWidth=1;ctx.beginPath();ctx.moveTo(40,190);ctx.lineTo(40,165);ctx.lineTo(75,165);ctx.moveTo(1205,165);ctx.lineTo(1240,165);ctx.lineTo(1240,190);ctx.stroke();
    }
    const recent=h.events.filter(e=>s.elapsed-e.time<.4);
    for(const e of recent) {
      const age=s.elapsed-e.time;ctx.globalAlpha=1-age/.4;ctx.strokeStyle=e.kind.includes('shield')?'#ff9b67':'#ffce87';ctx.lineWidth=2;
      ctx.beginPath();ctx.arc(e.x-cam,lane(e.depth)-45,8+age*90,0,Math.PI*2);ctx.stroke();
    }
    ctx.restore();
  }
  function arrival(ctx,s,sprite,hasArt) {
    if (s?.scene!=='bl_cockpit' || s.expedition?.arrivalAt==null) return;
    const age=s.elapsed-s.expedition.arrivalAt;
    if (age<0 || age>9) return;
    const progress=Math.min(1,age/7),size=34+progress*84;
    ctx.save();ctx.globalAlpha=Math.min(1,age*2,9-age);
    // A holographic contact uses the known ship sprite, independently from the
    // rideable coastal skiff. It does not assert a new arrival scene in the film.
    ctx.translate(1080-70*progress,245+progress*18);
    ctx.fillStyle='#140c09cc';ctx.strokeStyle='#9f4d2d';ctx.lineWidth=1;
    ctx.beginPath();ctx.ellipse(0,0,100,66,0,0,Math.PI*2);ctx.fill();ctx.stroke();
    ctx.filter='sepia(1) saturate(3) hue-rotate(335deg)';
    const ship=hasArt('kwei_ship_front_screen')?'kwei_ship_front_screen':'kwei_ship';
    if (hasArt(ship)) sprite(ship,0,18,size*.6,-1,size);
    ctx.filter='none';triangle(ctx,0,0,size*.6,'#ffb075');
    ctx.fillStyle='#ffc38a';ctx.font='10px system-ui';ctx.fillText('SIGNATURE EN APPROCHE',-70,85);
    ctx.restore();
  }
  globalThis.BADLANDS_FIELD_ART=Object.freeze({world,player,overlay,arrival});
})();
