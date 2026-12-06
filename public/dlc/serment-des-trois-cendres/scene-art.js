'use strict';
window.CinderSceneArt = (() => {
  const field = window.CinderFieldArt;
  const imageCache = new Map();
  const placements = new WeakMap();
  const effectIds = ['green-arc','red-arc','parry','plasma','hostile-bolt','impact','scan','wake','embers'];
  function effectImage(id) {
    if (!imageCache.has(id)) {
      const image = new Image();
      image.src = 'art/fx/' + id + '.webp';
      imageCache.set(id,image);
    }
    return imageCache.get(id);
  }
  function effect(g,id,x,y,size,angle=0,opacity=1) {
    const image = effectImage(id);
    if (!image.complete || !image.naturalWidth || opacity <= 0 || size<=0) return;
    const ratio = size / Math.max(image.naturalWidth,image.naturalHeight);
    const w = image.naturalWidth * ratio, h = image.naturalHeight * ratio;
    g.save();g.translate(x,y);g.rotate(angle);g.globalAlpha *= Math.min(1,opacity);
    g.drawImage(image,-w/2,-h/2,w,h);g.restore();
  }
  function landmarks(m) {
    if (placements.has(m)) return placements.get(m);
    const result = [];
    for (const room of m.rooms) {
      // Seat landmarks inside the solid bank so no walkable corridor looks blocked.
      const options=[];
      for (let dy=-4;dy<=4;dy++) for (let dx=-4;dx<=4;dx++) {
        const x=Math.floor(room.x+dx),y=Math.floor(room.y+dy);
        if (x<1 || y<1 || x>=m.w-1 || y>=m.h-1 || m.tiles[x+y*m.w]) continue;
        if (m.tiles[x+1+y*m.w] || m.tiles[x-1+y*m.w] || m.tiles[x+(y+1)*m.w] || m.tiles[x+(y-1)*m.w]) options.push({x:x+.5,y:y+.5});
      }
      if (!options.length) continue;
      const p=options[Math.floor(window.HuntTerrain.hash(room.index,1,m.seed)*options.length)];
      result.push({...p,id:field.decor(m.world,(m.s+room.index)%3),size:35+room.index%13});
    }
    placements.set(m,result);return result;
  }
  function landscape(g,m,stage,X,Y,onscreen) {
    if (!field || !m.rooms) return;
    for (const p of landmarks(m)) if (onscreen(p)) {
      field.draw(g,p.id,X(p.x),Y(p.y),p.size,p.size);
      if (p.id==='furnace') effect(g,'embers',X(p.x),Y(p.y)-15,17,0,.57);
    }
  }
  function objective(g,m,stage,o,x,y) {
    if (o.done || stage.kind==='talk' || stage.kind==='rescue') return false;
    const id=o.artId || (m.boss?'watchpost':field.objective(m.q,m.s,stage.kind));
    if (!field.ready(id)) return false;
    g.save();g.fillStyle='rgba(15,20,18,.70)';g.beginPath();g.ellipse(x,y+5,20,8,0,0,Math.PI*2);g.fill();g.restore();
    field.draw(g,id,x,y-7,46,40);
    g.save();g.fillStyle='#f3ca80';g.strokeStyle='#32271a';g.lineWidth=1.3;g.beginPath();g.moveTo(x,y-28);g.lineTo(x+4,y-34);g.lineTo(x,y-39);g.lineTo(x-4,y-34);g.closePath();g.fill();g.stroke();g.restore();
    return true;
  }
  function cache(g,m,c,x,y) { if (!c.used) field.draw(g,'medicomp',x,y,24,19); }
  function echo(g,m,x,y) { field.draw(g,m.echo.collected?'terminal':field.discovery(m.echo.i),x,y-2,30,28); }
  function shot(g,b,x,y) { effect(g,b.good?'plasma':'hostile-bolt',x-3*b.dx,y-3*b.dy,23,Math.atan2(b.dy,b.dx)); }
  function effects(g,m,stage,X,Y) {
    if (stage.scan>5.8) effect(g,'scan',X(stage.player.x),Y(stage.player.y),75+(7-Math.min(7,stage.scan))*88,0,.27);
    for (const f of stage.fx) {
      if (f.time<=0) continue;
      const type = ['#9befe4','#90b9d1','#f5ad81'].includes(f.color)?'parry':f.color==='#b6d7ca'?'scan':'impact';
      effect(g,type,X(f.x),Y(f.y)-6,f.radius*1.3,0,f.time*1.8);
    }
    for (const e of m.enemies) if (e.hp>0 && ['keshra','vharak'].includes(e.type) && e.wind>0 && e.wind<.18) {
      effect(g,'red-arc',X(e.x)+Math.cos(e.face)*12,Y(e.y)+Math.sin(e.face)*12,43,e.face,.85);
    }
  }
  const kit = [
    ['wrist-gauntlet','Brassard du chasseur','Scanner et commandes de terrain.',0],
    ['wristblades','Lames de poignet','Arme de contact et de parade du chasseur.',0],
    ['plasmacaster','Canon d’épaule','Tir de plasma alimenté par la réserve.',0],
    ['medicomp','Médicomp','Soins trouvés dans les caches des secteurs.',0],
    ['pilot-mask','Biomask de la pilote','Le signal qui a conduit Sa’ren au refuge.',0],
    ['saren-hilt','Sabre de Sa’ren','Lame verte. Le Jedi la conserve à sa ceinture.',0],
    ['register','Registre des passagers','Douze noms confiés à la pilote.',3],
    ['convoy-key','Clef du convoi','Ouvre les registres du transfert.',6],
    ['vharak-hilt','Sabre de Vharak','Longue lame rouge du maître de la fonderie.',9],
    ['keshra-hilt','Sabre de Keshra','Sabre court de l’apprentie.',9],
    ['oath-ring','Anneau des trois cendres','Remis au chasseur après son verdict.',10]
  ];
  function gesture(box,id) {
    const source=field.get(id);
    if(!source) return;
    const img=document.createElement('img');
    img.src=source.src;img.alt='';img.className='cinder-detail';img.width=100;img.height=82;
    box.append(img);
  }
  function equipment(box,q,s,ending) {
    const details=document.createElement('details'),summary=document.createElement('summary');
    summary.textContent='Armes et objets rencontrés';details.append(summary);details.className='cinder-collection';
    const list=document.createElement('div');list.className='cinder-items';
    const known=ending?10:q===8&&s===4?9:q;
    const keepsakes=ending?[ending==='mercy'
      ?['keshra-deposition','Déposition de Keshra','Le témoignage placé sous la garde de Sa’ren.',10]
      :['summons-seal','Sceau de comparution','Le sceau remis pour la comparution devant les Enforcers.',10]]:[];
    for (const [id,title,description,threshold] of [...kit,...keepsakes]) if (known>=threshold) {
      const row=document.createElement('figure'),caption=document.createElement('figcaption'),name=document.createElement('strong'),text=document.createElement('span');
      const image=document.createElement('img');image.alt='';image.width=62;image.height=62;image.loading='lazy';image.src=field.get(id).src;
      name.textContent=title;text.textContent=description;caption.append(name,text);row.append(image,caption);
      if (id.endsWith('-hilt')) {
        const glow=document.createElement('img');glow.alt='';glow.width=30;glow.height=30;glow.className='cinder-blade-trace';glow.src=effectImage(id==='saren-hilt'?'green-arc':'red-arc').src;row.append(glow);
      }
      list.append(row);
    }
    details.append(list);box.append(details);
  }
  function portrait(contract) {
    const img=document.createElement('img');img.src='art/clans/'+contract.id.toLowerCase()+'.webp';img.alt=contract.giver+' · '+contract.clan;img.width=140;img.height=140;img.className='cinder-speaker';return img;
  }
  return {gesture,portrait,landscape,objective,cache,echo,shot,effects,effect,effectIds,equipment};
})();
