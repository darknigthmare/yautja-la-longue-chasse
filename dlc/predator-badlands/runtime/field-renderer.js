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
  function world(ctx, s, cam, lane, sprite, hasArt) {
    if (!s?.huntKit) return;
    const h = s.huntKit, l = K.layout(s), p = s.player, t = s.elapsed;
    ctx.save(); ctx.font = '12px system-ui';
    for (const a of l.anchors) {
      const x = a.x - cam, y = lane(a.depth) - 74;
      ctx.globalAlpha = a.depth === p.depth ? .9 : .35;
      triangle(ctx, x, y, 13, '#d99964');
      ctx.fillStyle = '#f2cfa0'; if (a.depth === p.depth) ctx.fillText('2 · ANCRAGE', x - 36, y - 23);
    }
    ctx.globalAlpha = 1;
    for (const o of l.obstacles) crystal(ctx, o.x - cam + o.width / 2, lane(o.depth), o.height, o.width, false);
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
      ctx.strokeStyle = '#e0cfb0'; ctx.lineWidth = 3;
      ctx.beginPath();ctx.moveTo(x - 9,y - 2);ctx.lineTo(x + 13,y - 16);ctx.stroke();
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
    if (l.ecology) {
      const ids=['prime_beetle','prime_scorpion','prime_lizard'], id=ids[h.ecology.stage];
      const x=l.ecology.x-cam+Math.sin(t*.8)*16, y=lane(l.ecology.depth);
      if (hasArt(id)) sprite(id,x,y,h.ecology.stage===2?72:38,-1,125);
      // The unreviewed intermediate creature is identified by its scanner trace,
      // rather than being replaced with an unrelated creature sprite.
      else {triangle(ctx,x,y-25,17,'#dca366');ctx.fillStyle='#edbb89';ctx.fillText('TRACE · SCORPION',x-53,y-52);}
      ctx.fillStyle='#dfb887';ctx.fillText(['SCARABÉE','SCORPION','LÉZARD PRÉDATEUR'][h.ecology.stage],x-45,y+22);
    }
    if (l.toy) {
      const x=l.toy.x-cam,y=lane(l.toy.depth)-54, ready=h.toy.phase==='window';
      ctx.fillStyle='#6b5142';ctx.fillRect(x-14,y+16,28,40);
      ctx.save();ctx.shadowColor=ready?'#ffe5a7':'#f44e2e';ctx.shadowBlur=ready?22:8;
      triangle(ctx,x,y,27,ready?'#ffdc84':'#c95f43',h.toy.phase==='idle'?0:t*3);ctx.restore();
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
  function player(ctx,s,x,y,sprite,hasArt) {
    if (!s.huntKit || !K.capabilities(s).yautja) return;
    const p=s.player,h=s.huntKit,f=p.facing;
    ctx.save();
    if (s.expedition?.tunic && hasArt('tunic')) {
      ctx.globalAlpha=.96;sprite('tunic',x,y-28,60,f,42);ctx.globalAlpha=1;
    }
    if(K.capabilities(s).sword) {
      if(h.sword==='folded' && hasArt('folded_sword')) {
        // The photographed prop is horizontal; carry it handle-up at the hip.
        ctx.save();ctx.translate(x-f*14,y-36);ctx.rotate(Math.PI/2);
        sprite('folded_sword',0,5,14,-1,35);ctx.restore();
      }
      if(h.sword==='deployed') {
        ctx.save();ctx.translate(x+f*18,y-43);ctx.scale(f,1);ctx.rotate(-.72);
        ctx.shadowBlur=12;ctx.shadowColor='#ff1500';
        sprite('plasma_sword',33,8,24,-1,76);ctx.restore();
      }
    }
    const held=s.gear[p.selected];
    if(!h.shield && hasArt(held) && ['bow','combistick'].includes(held)) {
      sprite(held,x+f*24,y-17,held==='combistick'?95:65,f,42);
    }
    if(h.shield) {
      ctx.save();ctx.translate(x+f*38,y-53);ctx.scale(f,1);ctx.shadowBlur=18;ctx.shadowColor='#ff190e';
      ctx.fillStyle='#ff311a33';ctx.strokeStyle='#ff6848';ctx.lineWidth=2.5;
      ctx.beginPath();ctx.moveTo(0,-42);ctx.bezierCurveTo(45,-36,38,-8,12,0);
      ctx.bezierCurveTo(38,8,45,36,0,42);ctx.bezierCurveTo(-11,20,-11,-20,0,-42);ctx.closePath();ctx.fill();ctx.stroke();ctx.restore();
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
  globalThis.BADLANDS_FIELD_ART=Object.freeze({world,player,overlay});
})();
