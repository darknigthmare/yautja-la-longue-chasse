'use strict';
window.HuntPaint = (() => {
  const T=window.HuntTerrain;
  const sets=[
    {floor:'#887b64',shade:'#776e5c',light:'#c1b79a',deep:'#43443e',wall:'#68685a',ridge:'#abab91',water:'#7e9f97',p:'#e4cd8e'},
    {floor:'#3c594b',shade:'#304c42',light:'#799079',deep:'#182f31',wall:'#294239',ridge:'#59715b',water:'#3e7773',p:'#b0d8af'},
    {floor:'#51464a',shade:'#463c40',light:'#8a7778',deep:'#2c292e',wall:'#453c40',ridge:'#796564',water:'#a84a31',p:'#eab194'}
  ];
  const labels={talk:'Témoin',track:'Écho',relay:'Relais',rescue:'Abri',recover:'Registre',forge:'Conduit'};
  function line(g,points,c,width=1) {
    g.beginPath();points.forEach(([x,y],i)=>i?g.lineTo(x,y):g.moveTo(x,y));g.strokeStyle=c;g.lineWidth=width;g.stroke();
  }
  function poly(g,points,c) {
    g.beginPath();points.forEach(([x,y],i)=>i?g.lineTo(x,y):g.moveTo(x,y));g.closePath();g.fillStyle=c;g.fill();
  }
  function ellipse(g,x,y,rx,ry,c) {g.fillStyle=c;g.beginPath();g.ellipse(x,y,rx,ry,0,0,Math.PI*2);g.fill();}
  function ring(g,x,y,r,c,width=1){g.strokeStyle=c;g.lineWidth=width;g.beginPath();g.arc(x,y,r,0,Math.PI*2);g.stroke();}
  const unit=42;
  // The illustrations are shared with transmissions so the cast keeps its costume in the field.
  function loadArt(name) {
    const image=new Image();
    image.src='art/'+name+'.webp';
    return image;
  }
  const portraits={player:loadArt('hunter'),saren:loadArt('saren'),vharak:loadArt('vharak'),keshra:loadArt('keshra')};
  const atlas=loadArt('terrain');
  const ready=image=>image.complete&&image.naturalWidth>0;
  const swatches=new Map();
  function material(g,world,row) {
    const key=world+':'+row;
    if(!swatches.has(key)){
      // Feather overlapping, differently rotated samples so the field contains no mirrored grid.
      const stride=unit*3,span=stride+48,repeat=6,patch=document.createElement('canvas');
      patch.width=patch.height=stride*repeat;
      const c=patch.getContext('2d'),w=atlas.naturalWidth/3,h=atlas.naturalHeight/2;
      c.fillStyle=row?sets[world].deep:sets[world].floor;c.fillRect(0,0,patch.width,patch.height);
      const tile=document.createElement('canvas');tile.width=tile.height=span;
      const t=tile.getContext('2d'),seed=world*117+row*351;
      for(let j=-1;j<repeat;j++)for(let i=-1;i<repeat;i++){
        const col=(i+repeat)%repeat,line=(j+repeat)%repeat;
        const a=T.hash(col,line,seed),b=T.hash(line,col,seed+1),fraction=.54+.29*T.hash(col,line,seed+4);
        t.clearRect(0,0,span,span);t.save();t.translate(span/2,span/2);
        t.rotate(Math.floor(4*T.hash(col,line,seed+7))*Math.PI/2);
        t.drawImage(atlas,world*w+3+a*(w*(1-fraction)-6),row*h+3+b*(h*(1-fraction)-6),
          w*fraction,h*fraction,-span/2,-span/2,span,span);t.restore();
        t.save();t.globalCompositeOperation='destination-in';
        for(let axis=0;axis<2;axis++){
          const edge=t.createLinearGradient(0,0,axis?0:span,axis?span:0);
          edge.addColorStop(0,'transparent');edge.addColorStop(.13,'#000');edge.addColorStop(.87,'#000');edge.addColorStop(1,'transparent');
          t.fillStyle=edge;t.fillRect(0,0,span,span);
        }
        t.restore();c.drawImage(tile,i*stride,j*stride);
      }
      swatches.set(key,patch);
    }
    return g.createPattern(swatches.get(key),'repeat');
  }
  function foundryDeck(g,map){
    const x=map.w*unit*.5,y=map.h*unit*.5,r=unit*4.9;
    g.save();g.translate(x,y);
    for(const [radius,color,width] of [[r+5,'#0f161e8c',8],[r,'#9989808a',2],[r-5,'#1c1b2999',5],[r-9,'#c78d546c',2],[r*.71,'#2621278a',3],[r*.7,'#b386674f',2]])
      ring(g,0,0,radius,color,width);
    for(let i=0;i<20;i++){
      g.rotate(Math.PI/10);line(g,[[r-6,0],[r+4,0]],'#ead0a27d',2.2);
      if(i%5===4)for(let q=-1;q<=1;q++){
        line(g,[[r*.74,q*4],[r*.91,q*4]],'#221b2780',2);
        ellipse(g,r*.76,q*4,1,1,'#c3a187a0');
      }
    }
    g.restore();
  }
  function textureMap(canvas,map){
    const g=canvas.getContext('2d'),world=map.world;
    g.fillStyle=material(g,world,0);g.fillRect(0,0,canvas.width,canvas.height);
    const walls=new Path2D();
    for(let y=0;y<map.h;y++)for(let x=0;x<map.w;){
      if(map.tiles[x+y*map.w]){x++;continue;}
      const left=x;while(x<map.w&&!map.tiles[x+y*map.w])x++;
      walls.rect(left*unit,y*unit,(x-left)*unit,unit);
    }
    g.save();g.shadowColor='#151315af';g.shadowBlur=6;g.shadowOffsetX=1;g.shadowOffsetY=4;
    g.fillStyle=material(g,world,1);g.fill(walls);g.restore();
    if(map.boss)foundryDeck(g,map);
    g.fillStyle=['#1c293748','#0e231f6e','#1512204b'][world];g.fill(walls);
    // Bright rock lips and root edges mark precisely the collision boundary.
    for(let y=1;y<map.h-1;y++)for(let x=1;x<map.w-1;x++){
      if(T.floor(map,x,y))continue;
      const u=x*unit,v=y*unit;
      if(T.floor(map,x,y-1))line(g,[[u,v+1],[u+unit,v+1]],['#e0dccba8','#a7b69081','#bc9a8b88'][world],2);
      if(T.floor(map,x,y+1))line(g,[[u,v+unit-2],[u+unit,v+unit-2]],'#161a1fa1',3);
      if(T.floor(map,x-1,y))line(g,[[u+1,v],[u+1,v+unit]],'#dcd6bd57',1.5);
      if(T.floor(map,x+1,y))line(g,[[u+unit-1,v],[u+unit-1,v+unit]],'#131d235e',2);
    }
  }
  function bake(map) {
    const canvas=document.createElement('canvas'); canvas.width=map.w*unit;canvas.height=map.h*unit;
    const g=canvas.getContext('2d'),p=sets[map.world];let k=map.seed;
    const H=(x,y)=>T.hash(x,y,k);
    for(let j=0;j<map.h;j++)for(let i=0;i<map.w;i++){
      const x=i*unit,y=j*unit,noise=H(i,j),cx=x+unit/2,cy=y+unit/2,open=map.tiles[i+j*map.w];
      g.fillStyle=open?(noise<.26?p.shade:p.floor):p.deep;g.fillRect(x,y,unit,unit);
      if(open){
        for(let n=0;n<6;n++){const a=H(i*7+n,j),b=H(i,j*7+n);g.fillStyle=n%2?'#e7ded224':'#110e132b';g.fillRect(x+a*unit,y+b*unit,1+4*b,1);}
        if(noise>.82)line(g,[[x+1,y+24],[cx-5,cy-3],[cx+7,cy-2],[x+unit,y+12]],p.shade,1.3);
        if(map.world===0&&noise>.96)for(let n=0;n<4;n++){const u=cx+n*3-9,v=cy+3*H(j,n);poly(g,[[u,v],[u-2,v-5-n],[u+2,v-11+n],[u+3,v-3]],p.light);}
        if(map.world===1&&noise>.87){ellipse(g,cx,cy,15,5,p.water);line(g,[[cx-9,cy],[cx+6,cy-1]],'#a8cbb258');}
        if(map.world===2&&noise>.84){line(g,[[x+6,y],[x+6,y+unit]],p.shade,3);for(let a=6;a<unit;a+=13)ellipse(g,x+6,y+a,2,2,p.light);}
        continue;
      }
      if(map.world===1){
        const ox=8*noise;for(let n=0;n<4;n++){const px=cx-17+n*8,py=cy+12*H(i+n,j);line(g,[[px-9,py+11],[px+ox,py-4],[px+2,py-19]],p.wall,4);ellipse(g,px+ox,py-9,7,5,n%2?p.ridge:p.wall);}
      } else {
        poly(g,[[x,y+unit*.8],[x+3,y+14],[cx-4,y+5+noise*5],[x+unit-3,y+12],[x+unit,y+unit*.78],[cx+5,y+unit]],p.wall);
        line(g,[[x+3,y+14],[cx-4,y+5+noise*5],[x+unit-3,y+12]],p.ridge,2);
        line(g,[[cx-4,y+9],[cx+2,y+18],[cx-2,y+28]],p.deep);
      }
      if(T.floor(map,i,j+1)){g.fillStyle='#110e1544';g.fillRect(x,y+unit-6,unit,6);}
    }
    if(ready(atlas))textureMap(canvas,map);
    else atlas.addEventListener('load',()=>textureMap(canvas,map),{once:true});
    return canvas;
  }
  const tracks=new WeakMap();
  const attacks=new WeakMap();
  function moving(actor,t){
    if(typeof actor.moving==='boolean')return actor.moving;
    const was=tracks.get(actor),changed=was&&Math.hypot(actor.x-was.x,actor.y-was.y)>.001;
    const until=changed?t+.15:(was?.until||0);
    tracks.set(actor,{x:actor.x,y:actor.y,until});return t<until;
  }
  function hunter(g,x,y,type,angle,t,action='idle'){
    if(window.CinderActors?.draw(g,x,y,type,angle,t,action))return;
    const art=portraits[type];
    if(art&&ready(art)){
      const hero=type==='player',master=type==='vharak',apprentice=type==='keshra',mentor=type==='saren';
      const height=master?91:mentor?76:apprentice?78:65,width=height*art.naturalWidth/art.naturalHeight;
      const glow=hero?'#8de6d4':mentor?'#d5c08a':'#f57669';
      ellipse(g,x,y+3,master?18:15,6,'#101522aa');
      g.save();g.translate(x,y);g.scale(mentor?(Math.cos(angle)<0?-1:1):(Math.cos(angle)>0?-1:1),1);
      g.drawImage(art,-width*.5,-height+6,width,height);g.restore();
      if(hero){
        // The HUD arrow shows the actual aim direction independently of the two visible facings.
        g.save();g.translate(x,y+1);g.rotate(angle);poly(g,[[21,0],[15,3],[16,0],[15,-3]],glow);g.restore();
      }
      return;
    }
    g.save();g.translate(x,y);ellipse(g,1,5,15,9,'#0c100e67');g.rotate(angle);
    const hero=type==='player',master=type==='vharak',apprentice=type==='keshra',jedi=type==='saren',sith=master||apprentice;
    const robe=master?'#291d28':apprentice?'#432730':jedi?'#ab8355':hero?'#5c705d':'#505a5c';
    const armor=hero?'#9f9e85':master?'#71616d':apprentice?'#897574':jedi?'#998a6a':'#778583';
    const skin=hero?'#a49d6e':master?'#95836f':apprentice?'#9f9a74':'#b8a174';
    const radius=master?1.18:1;g.scale(radius,radius);
    if(sith||jedi) poly(g,[[-19,-12],[-5,-10],[4,-8],[3,9],[-19,14],[-15,4]],robe);
    ellipse(g,-4,-5,7,4,'#3a3834');ellipse(g,-4,6,7,4,'#3a3834');
    ellipse(g,-1,0,10,11,robe);ellipse(g,-1,-9,7,4,armor);ellipse(g,1,9,6,4,armor);
    for(let a=-2;a<=2;a++){const d=a*2.8;line(g,[[1,d*.6],[-5,d*1.4],[-12+Math.abs(a),d*1.7+Math.sin(t*3+a)]],'#26272a',2.7);g.fillStyle='#a49471';g.fillRect(-7,d*1.45,1.5,2);}
    ellipse(g,4,0,7,6,hero||master?armor:skin);line(g,[[4,-5],[8,-3],[9,-.7],[8,3],[4,5]],'#393c37',1.4);
    if(hero||master){line(g,[[7,-4],[8,-2]],hero?'#9debd2':'#ff766a',1.6);line(g,[[8,2],[7,4]],hero?'#9debd2':'#ff766a',1.6);}
    else{for(const d of [-1,1]){line(g,[[7,d*4],[12,d*5],[11,d*2]],'#d1c29d',1.7);line(g,[[6,d*2],[10,d*2.5],[9,d*.8]],'#dfceaa',1.25);}}
    if(sith||jedi){line(g,[[4,9],[9,11]],'#b6ab8e',3);g.shadowColor=jedi?'#6bff82':'#ff373b';g.shadowBlur=8;line(g,[[10,11],[apprentice?20:27,apprentice?19:26]],g.shadowColor,4);line(g,[[10,11],[apprentice?20:27,apprentice?19:26]],'#ffe7c8',1.3);}
    else if(type==='ranger'){line(g,[[1,-10],[15,-10]],'#343c3e',4);}
    else{for(let d=0;d<2;d++)line(g,[[5,8+d*2],[15,8+d*2]],'#e2ddbd',1.3);}
    g.restore();
  }
  function node(g,x,y,kind,active,t,actorType,walking=false){
    const ink=active?'#f4cc86':'#a4c2aa';
    if(actorType){hunter(g,x,y,actorType,Math.PI,t,walking?'walk':actorType==='saren'?(active?'talk':'bow'):'idle');}
    else if(kind==='track'){for(let i=0;i<3;i++){ellipse(g,x-4+i*4,y-5+i*4,2.4,1.5,ink);}}
    else if(kind==='rescue'||kind==='talk'){
      ellipse(g,x,y+4,12,7,'#11191a77');poly(g,[[x-9,y+8],[x-5,y-5],[x+1,y-8],[x+8,y+7]],'#ac9d7f');ellipse(g,x,y-7,5,4,'#c6a281');
      if(kind==='rescue')ring(g,x,y,15,'#cca361',2);
    }else{
      poly(g,[[x-10,y+7],[x-12,y-2],[x-7,y-10],[x+8,y-9],[x+12,y+4],[x+5,y+10]],'#373d3c');
      line(g,[[x-8,y+5],[x-6,y-6],[x+6,y-6],[x+8,y+3]],ink,2);
      if(kind==='forge'){ring(g,x,y,5,'#ff9472',2);line(g,[[x-7,y],[x+7,y]],'#c19e87',2);}
      else{g.fillStyle=ink;g.fillRect(x-3,y-3,7,4);}
    }
    if(active){const dy=Math.sin(t*3)*1.5-(actorType?50:0);poly(g,[[x,y-19+dy],[x+3.5,y-23+dy],[x,y-27+dy],[x-3.5,y-23+dy]],ink);}
  }
  function draw(g,canvas,m,stage,view,opts){
    const p=stage.player,t=opts.reduce?0:stage.clock,scale=Math.min(canvas.width/860,canvas.height/490)*unit;
    let camX=Math.max(canvas.width/(2*scale),Math.min(m.w-canvas.width/(2*scale),p.x));
    let camY=Math.max(canvas.height/(2*scale),Math.min(m.h-canvas.height/(2*scale),p.y));
    if(m.w*scale<canvas.width)camX=m.w/2;if(m.h*scale<canvas.height)camY=m.h/2;
    const X=x=>(x-camX)*scale+canvas.width/2,Y=y=>(y-camY)*scale+canvas.height/2;
    const onscreen=o=>X(o.x)>-80&&X(o.x)<canvas.width+80&&Y(o.y)>-80&&Y(o.y)<canvas.height+80;
    g.fillStyle=sets[m.world].deep;g.fillRect(0,0,canvas.width,canvas.height);
    g.drawImage(view,X(0),Y(0),m.w*scale,m.h*scale);
    window.CinderSceneArt?.landscape(g,m,stage,X,Y,onscreen);
    if(stage.scan>0){g.fillStyle='#063a4869';g.fillRect(0,0,canvas.width,canvas.height);ring(g,X(p.x),Y(p.y),Math.max(0,1-Math.max(0,(stage.scan%7)-5)/2)*260,'#89fce54d',2);}
    for(const z of m.hazards){if(!onscreen(z))continue;const x=X(z.x),y=Y(z.y);ellipse(g,x,y,scale*.55,scale*.35,sets[m.world].water);ring(g,x,y,scale*.46,'#e3ad7960');}
    const ex=X(m.exit.x),ey=Y(m.exit.y);
    ring(g,ex,ey,18,stage.unlocked?'#baf0bd':'#66857d',2);line(g,[[ex-6,ey+5],[ex,ey-5],[ex+6,ey+5]],stage.unlocked?'#d9f2c1':'#66857d',2);
    if(stage.kind==='rescue'){
      const x=X(m.start.x),y=Y(m.start.y);ring(g,x,y,20,'#c3b2f4',2);ring(g,x,y,15,'#c3b2f470');
    }
    if(m.erShelter&&onscreen(m.erShelter)&&!m.nodes[0].delivered){
      const net=m.nodes[0],x=X(m.erShelter.x),y=Y(m.erShelter.y);
      // The four passengers move as a group. The Jedi stays at the original net under its load.
      window.CinderFieldArt?.draw(g,'net-cage',x,y+(net.done?-43:-20),76,55);
      g.save();g.translate(x-44,y-3);g.scale(.75,.75);
      hunter(g,0,0,'saren',0,t,net.done?'hold':'listen');g.restore();
      if(net.done)window.CinderFieldArt?.draw(g,'support-strap',x-18,y-11,24,18);
    }
    if(m.echo&&!m.echo.solved){
      const mark=m.echo.collected?m.echo.terminal:m.echo.source;
      if(mark&&onscreen(mark)){const x=X(mark.x),y=Y(mark.y);
        ellipse(g,x,y+2,11,5,'#1a132789');poly(g,[[x,y-12],[x+7,y-3],[x,y+5],[x-7,y-3]],'#261d31');
        line(g,[[x,y-12],[x+7,y-3],[x,y+5],[x-7,y-3],[x,y-12]],'#d9acff',2);
        if(!m.echo.collected)ellipse(g,x,y-3,2,2,'#e9bfff');
        window.CinderSceneArt?.echo(g,m,x,y);}
    }
    for(const c of m.caches){if(c.used||!onscreen(c))continue;const x=X(c.x),y=Y(c.y);g.fillStyle='#3e5142';g.fillRect(x-6,y-5,12,10);line(g,[[x-4,y],[x+4,y]],'#a5d9ac',2);line(g,[[x,y-3],[x,y+3]],'#a5d9ac',2);window.CinderSceneArt?.cache(g,m,c,x,y);}
    for(const mark of m.clanMarks||[]){
      if(!onscreen(mark))continue;
      const x=X(mark.x),y=Y(mark.y);
      if(mark.actorType)hunter(g,x,y,mark.actorType,Math.PI,t,'talk');
      else if(mark.objectType)window.CinderFieldArt?.draw(g,mark.objectType,x,y,28,28);
      ring(g,x,y+3,10,'#dd9d69',1.5);
    }
    for(const o of m.nodes){if(!onscreen(o)||o.delivered)continue;const seen=!stage.tracking||stage.scan>0||o.done;
      if(seen){
        const actor=o.actorType||stage.actorType||(stage.mentor?'saren':null);
        const x=X(o.x),y=Y(o.y);
        if(actor||!window.CinderSceneArt?.objective(g,m,stage,o,x,y)){
          const escort=stage.kind==='rescue'&&actor==='passager';
          const walking=escort&&o.done&&moving(o,t);
          if(escort){
            const group=[[-23,-9],[14,-13],[-6,10],[31,10]];
            for(let i=0;i<group.length;i++){
              const [dx,dy]=group[i],role=m.s===1&&i===3?'er':'passager';
              g.save();g.translate(x+dx,y+dy);g.scale(.7,.7);
              hunter(g,0,0,role,i%2?Math.PI:0,t+i*.19,walking?'walk':i===1?'rest':'idle');g.restore();
            }
            if(!o.done)poly(g,[[x,y-59],[x+4,y-64],[x,y-69],[x-4,y-64]],'#f4cc86');
          }else node(g,x,y,stage.kind,!o.done,t,actor,walking);
        }
        if(m.q===7&&m.s===4&&stage.kind==='forge'&&o.prepared)window.CinderFieldArt?.draw(g,'voice-spool',x+18,y-8,30,27);
        if(m.boss&&stage.wardTriggered&&stage.sealWitness===o.id)window.CinderFieldArt?.draw(g,'command-die',x+15,y,32,25);
      }
      else if(Math.hypot(o.x-p.x,o.y-p.y)<3)ring(g,X(o.x),Y(o.y),6,'#e9dbba70');
    }
    for(const e of m.enemies){
      if(!onscreen(e))continue;
      if(e.hp<=0){
        if(e.type==='vharak'||e.type==='keshra')hunter(g,X(e.x),Y(e.y),e.type,e.face,t,'disarmed');
        continue;
      }
      const x=X(e.x),y=Y(e.y);
      if(e.wind>0){ring(g,x,y,(e.type==='vharak'?35:25)+5*Math.sin(t*11),'#fb8b67',3);line(g,[[x,y],[x+Math.cos(e.face)*38,y+Math.sin(e.face)*38]],'#ffbc73',2);}
      const prev=attacks.get(e),released=prev?.winding&&e.wind<=0&&!e.stun;
      const until=released?stage.clock+.32:(prev?.until||0);
      attacks.set(e,{winding:e.wind>0,until});
      const action=e.stun>0?'hurt':e.wind>0?'prepare':stage.clock<until?'attack':moving(e,t)?'walk':'idle';
      hunter(g,x,y,e.type,e.face,t,action);
      if(e.hp<e.max&&e.hp>0){const barY=y-(portraits[e.type]&&ready(portraits[e.type])?(e.type==='vharak'?91:79 ):63);g.fillStyle='#1c191c';g.fillRect(x-11,barY,22,3);g.fillStyle='#f28b74';g.fillRect(x-11,barY,22*e.hp/e.max,3);}
      if(stage.scan>0)ring(g,x,y,15,'#ffab8b',1);
    }
    for(const b of stage.bullets){const x=X(b.x),y=Y(b.y);line(g,[[x-b.dx*12,y-b.dy*12],[x,y]],b.color,3);window.CinderSceneArt?.shot(g,b,x,y);}
    const playerAction=stage.guard>0?'guard':stage.strike>.21?'prepare':stage.strike>0?'attack':stage.shot>.25?'aim':stage.roll>.75?'dodge':stage.immune>.2?'hurt':moving(p,t)?'walk':'idle';
    hunter(g,X(p.x),Y(p.y),'player',p.face,t,playerAction);
    if(stage.guard>0)ring(g,X(p.x),Y(p.y),21,'#d2f9f1',3);
    if(stage.immune>.2)ring(g,X(p.x),Y(p.y),18,'#91b8b8');
    for(const f of stage.fx){if(f.time<=0)continue;g.globalAlpha=Math.min(1,f.time*4);ring(g,X(f.x),Y(f.y),f.radius*(1.2-f.time),f.color,2);g.globalAlpha=1;}
    window.CinderSceneArt?.effects(g,m,stage,X,Y);
    const dest=stage.unlocked?m.exit:m.nodes.find(n=>!n.done)|| (stage.kind==='rescue'?m.start:null);
    if(dest&&!onscreen(dest)){
      const a=Math.atan2(Y(dest.y)-Y(p.y),X(dest.x)-X(p.x)),dx=Math.cos(a),dy=Math.sin(a);
      const kx=(dx>0?canvas.width-26-X(p.x):X(p.x)-26)/Math.max(.001,Math.abs(dx)),ky=(dy>0?canvas.height-34-Y(p.y):Y(p.y)-34)/Math.max(.001,Math.abs(dy)),f=Math.min(kx,ky);
      const x=X(p.x)+dx*f,y=Y(p.y)+dy*f;g.save();g.translate(x,y);g.rotate(a);poly(g,[[9,0],[-4,-5],[-2,0],[-4,5]],stage.unlocked?'#baf0bd':'#ffcb79');g.restore();
    }
  }
  function mapImage(map,stage){
    const c=document.createElement('canvas'),n=10;c.width=map.w*n;c.height=map.h*n;c.className='mapView';c.setAttribute('aria-label','Carte topographique du secteur');
    const g=c.getContext('2d');g.fillStyle='#121e1a';g.fillRect(0,0,c.width,c.height);
    map.tiles.forEach((tile,i)=>{if(tile){g.fillStyle='#52665b';g.fillRect(i%map.w*n,Math.floor(i/map.w)*n,n,n);}});
    for(const p of map.nodes)if(!p.delivered&&!p.done){const x=p.x*n,y=p.y*n;poly(g,[[x-4,y],[x,y-5],[x+4,y],[x,y+5]],'#f6c67b');}
    if(map.echo&&!map.echo.solved){
      const mark=map.echo.collected?map.echo.terminal:map.echo.source;
      if(mark){const x=mark.x*n,y=mark.y*n;poly(g,[[x-4,y],[x,y-5],[x+4,y],[x,y+5]],'#d5a8fd');}
    }
    for(const mark of map.clanMarks||[])ring(g,mark.x*n,mark.y*n,3,'#df9869',1.5);
    for(const e of map.enemies)if(map.boss&&e.hp>0)ring(g,e.x*n,e.y*n,4,'#f38f8e',2);
    const ex=map.exit.x*n,ey=map.exit.y*n;g.strokeStyle='#a5f2c4';g.lineWidth=2;g.strokeRect(ex-5,ey-5,10,10);
    ring(g,map.start.x*n,map.start.y*n,4,'#c3b2f4',2);ellipse(g,stage.player.x*n,stage.player.y*n,4,4,'#fff9df');return c;
  }
  return {bake,draw,mapImage,labels};
})();
