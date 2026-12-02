'use strict';
window.HuntTerrain = (() => {
  const STEP = [[1,0],[0,1],[-1,0],[0,-1]];
  const names = ['Orun-Kel','Néméthis','Varkhess'];
  const landmarks = [
    ['croûte de sel','pylône effondré','dalle de cristal','épave du clan'],
    ['racine creuse','fleuve noir','bois noyé','cloche de vase'],
    ['fissure chaude','autel de coulée','presse froide','seuil du four']
  ];
  function generator(seed) {
    let n = seed >>> 0;
    return () => { n = (Math.imul(1664525,n) + 1013904223) >>> 0; return n / 4294967296; };
  }
  function shuffle(items, random) {
    for(let i=items.length-1;i>0;i--){const j=Math.floor(random()*(i+1));[items[i],items[j]]=[items[j],items[i]];}
    return items;
  }
  function hash(x,y,s) {
    let h = Math.imul(x+911,374761393) ^ Math.imul(y+129,668265263) ^ Math.imul(s+7,1274126177);
    h = Math.imul(h^(h>>>13),1274126177); return ((h^(h>>>16))>>>0)/4294967296;
  }
  function build(q,s,spec,world) {
    const seed = (q+1)*85097+(s+1)*4099;
    const rnd = generator(seed);
    const boss = spec.kind === 'duel';
    const shape={gallery:[7,3,10],switchback:[4,5,10],cistern:[5,5,10],basin:[5,4,11],cloister:[5,4,11],delta:[6,4,10]}[spec.layout]||[5,4,10];
    const [cols,rows,pitch]=boss?[2,2,12]:shape;
    const w=cols*pitch+1,h=rows*pitch+1,tiles=new Uint8Array(w*h);
    function carve(x,y) {if(x>0&&y>0&&x<w-1&&y<h-1) tiles[x+y*w]=1;}
    const rooms=[];
    for(let y=0;y<rows;y++)for(let x=0;x<cols;x++){
      const cx=x*pitch+Math.floor(pitch/2),cy=y*pitch+Math.floor(pitch/2);
      const rx=boss?5:spec.layout==='gallery'?4:3+Math.floor(rnd()*2);
      const ry=boss?5:spec.layout==='gallery'?2:3+Math.floor(rnd()*2);
      for(let j=-ry;j<=ry;j++)for(let i=-rx;i<=rx;i++){
        if(Math.abs(i)===rx&&Math.abs(j)===ry&&rnd()>.45)continue;
        if(!boss&&['delta','basin'].includes(spec.layout)&&i*i/(rx*rx)+j*j/(ry*ry)>1.4)continue;
        carve(cx+i,cy+j);
      }
      rooms.push({x:cx+.5,y:cy+.5,index:x+y*cols,links:[]});
    }
    const room=rooms[0], visited=new Set([0]), stack=[0];
    function join(a,b) {
      const A=rooms[a],B=rooms[b]; if(A.links.includes(b))return;
      A.links.push(b); B.links.push(a);
      let x=Math.floor(A.x),y=Math.floor(A.y);
      for(let n=0;n<=pitch;n++){
        for(let i=-1;i<=1;i++) A.x===B.x?carve(x+i,y):carve(x,y+i);
        x+=Math.sign(B.x-A.x);y+=Math.sign(B.y-A.y);
      }
    }
    function neighbors(i) {const x=i%cols,y=Math.floor(i/cols);return STEP.map(([dx,dy])=>[x+dx,y+dy]).filter(([nx,ny])=>nx>=0&&nx<cols&&ny>=0&&ny<rows).map(([nx,ny])=>nx+ny*cols);}
    if(!boss&&spec.layout==='switchback'){
      for(let y=0;y<rows;y++){
        for(let x=0;x<cols-1;x++)join(x+y*cols,x+y*cols+1);
        if(y<rows-1){const turn=y%2?0:cols-1;join(turn+y*cols,turn+(y+1)*cols);}
      }
    }else if(!boss&&spec.layout==='gallery'){
      for(let row=0;row<rows;row++)for(let x=0;x<cols-1;x++)join(x+row*cols,x+1+row*cols);
      for(let row=0;row<rows-1;row++)for(const x of [1+row,cols-1-row])join(x+row*cols,x+(row+1)*cols);
    }else{
      while(stack.length){
        const current=stack.at(-1);
        const next=shuffle(neighbors(current).filter(i=>!visited.has(i)),rnd)[0];
        if(next===undefined)stack.pop();
        else{join(current,next);visited.add(next);stack.push(next);}
      }
    }
    if(!boss&&spec.layout==='cloister'){
      for(let x=0;x<cols-1;x++){join(x,x+1);join((rows-1)*cols+x,(rows-1)*cols+x+1);}
      for(let y=0;y<rows-1;y++){join(y*cols,(y+1)*cols);join(y*cols+cols-1,(y+1)*cols+cols-1);}
    }
    if(!boss&&spec.layout==='cistern'){
      for(let x=1;x<cols-2;x++){join(cols+x,cols+x+1);join((rows-2)*cols+x,(rows-2)*cols+x+1);}
      for(let y=1;y<rows-2;y++){join(y*cols+1,(y+1)*cols+1);join(y*cols+cols-2,(y+1)*cols+cols-2);}
    }
    const loops={delta:5,cloister:1,switchback:0,cistern:3,gallery:0,basin:6}[spec.layout]??3;
    for(let i=0;i<loops;i++){const a=Math.floor(rnd()*rooms.length);join(a,shuffle(neighbors(a),rnd)[0]);}
    if(!boss){
      for(const r of rooms){
        if(r.index===0||r.index%3===0)continue;
        const x=Math.floor(r.x),y=Math.floor(r.y);
        if(spec.layout==='cloister'||spec.layout==='gallery'){tiles[(x-2)+(y+1)*w]=0;tiles[(x+2)+(y-1)*w]=0;}
        if(spec.layout==='cistern'){tiles[(x+2)+(y+2)*w]=0;tiles[(x+2)+(y+3)*w]=0;}
      }
    }
    if(boss){
      for(let y=4;y<h-4;y++)for(let x=4;x<w-4;x++)carve(x,y);
      for(const [x,y] of [[8,8],[16,8],[8,16],[16,16]])tiles[x+y*w]=0;
    }
    const distances=[0], queue=[0];
    for(let i=0;i<queue.length;i++)for(const node of rooms[queue[i]].links)if(distances[node]===undefined){distances[node]=distances[queue[i]]+1;queue.push(node);}
    const sorted=rooms.slice(1).sort((a,b)=>distances[a.index]-distances[b.index]||a.index-b.index);
    const last=sorted.pop();
    const count=boss?0:Math.max(1,Math.min(5,Number(spec.target)||1));
    const nodes=[];
    for(let i=0;i<count;i++){
      const rank = Math.min(sorted.length-1,Math.floor((i+1)*sorted.length/(count+1)));
      const r=sorted[rank];
      nodes.push({x:r.x,y:r.y,id:i,done:false,mark:landmarks[world][(i+s)%4]});
    }
    if(boss){
      nodes.push({x:4.5,y:h-5.5,id:0,done:true,delivered:false,mark:'Projecteur ouest'},
        {x:w-5.5,y:4.5,id:1,done:true,delivered:false,mark:'Projecteur est'});
    }
    const exit={x:last.x,y:last.y}, start={x:room.x,y:room.y};
    const enemies=[],hazards=[],caches=[];
    function enemy(x,y,type,id){
      const health={sentinel:68,ranger:50,stalker:50,vharak:330,keshra:240}[type];
      return {x,y,homeX:x,homeY:y,type,id,hp:health,max:health,cool:1.4+rnd(),alert:0,wind:0,stun:0,face:0,mode:'guard'};
    }
    if(boss){
      enemies.push(enemy(w*.54,h*.49,'vharak',0),enemy(w*.69,h*.55,'keshra',1));
    }else{
      const candidates=shuffle(rooms.slice(1),rnd);
      const n=spec.kind==='talk'?2:Math.min(9,4+Math.floor(q/2)+Math.floor(rnd()*2));
      candidates.slice(0,n).forEach((r,i)=>enemies.push(enemy(r.x+1.25,r.y+.8,['sentinel','ranger','stalker'][(i+q+s)%3],i)));
      candidates.slice(-3).forEach((r,i)=>{caches.push({x:r.x-1.4,y:r.y-1.3,id:i,used:false});});
      candidates.filter(r=>r.index%3===q%3).forEach((r,i)=>hazards.push({x:r.x-1.6,y:r.y+1.8,id:i}));
    }
    const casefile=window.HuntEchoes?.site(q,s,world);
    let echo=null;
    if(casefile){
      const forbidden=new Set([room.index,last.index,...nodes.map(n=>rooms.find(r=>r.x===n.x&&r.y===n.y)?.index)]);
      const extras=rooms.filter(r=>!forbidden.has(r.index)).sort((a,b)=>distances[b.index]-distances[a.index]);
      const a=extras[0],b=extras.slice(1).sort((u,v)=>Math.hypot(v.x-a.x,v.y-a.y)-Math.hypot(u.x-a.x,u.y-a.y))[0];
      if(a&&b)echo={...casefile,source:{x:a.x,y:a.y},terminal:{x:b.x,y:b.y},collected:false,solved:false};
    }
    const proc=window.HuntProcedures?.[q+'.'+s];
    if(proc){
      const forbidden=[start,exit,...nodes,...(echo?[echo.source,echo.terminal]:[])];
      const free=shuffle(rooms.filter(r=>!forbidden.some(n=>n.x===r.x&&n.y===r.y)),rnd);
      for(const n of nodes){
        // An advance observation lives on a different approach to the final clue.
        const target=free.find(r=>Math.hypot(r.x-n.x,r.y-n.y)>pitch*1.75)||free[0];
        if(!target)continue;
        free.splice(free.indexOf(target),1);
        n.finalX=n.x;n.finalY=n.y;n.x=target.x;n.y=target.y;n.prepared=false;
      }
    }
    return {q,s,seed,w,h,tiles,world,rooms,nodes,enemies,hazards,caches,exit,start,boss,echo};
  }
  function floor(map,x,y){const ix=Math.floor(x),iy=Math.floor(y);return ix>=0&&ix<map.w&&iy>=0&&iy<map.h&&map.tiles[iy*map.w+ix]===1;}
  function canStand(map,x,y,r=.23){return floor(map,x-r,y-r)&&floor(map,x+r,y-r)&&floor(map,x-r,y+r)&&floor(map,x+r,y+r);}
  function move(map,who,dx,dy){if(canStand(map,who.x+dx,who.y))who.x+=dx;if(canStand(map,who.x,who.y+dy))who.y+=dy;}
  function sight(map,a,b){
    const dx=b.x-a.x,dy=b.y-a.y,n=Math.ceil(Math.hypot(dx,dy)*2.4);
    for(let i=1;i<n;i++)if(!floor(map,a.x+dx*i/n,a.y+dy*i/n))return false;
    return true;
  }
  function field(map,x,y) {
    const out=new Int16Array(map.w*map.h).fill(-1),queue=new Int32Array(out.length);
    const src=Math.floor(x)+Math.floor(y)*map.w;let head=0,tail=1;queue[0]=src;out[src]=0;
    while(head<tail){
      const c=queue[head++];
      for(const d of [1,-1,map.w,-map.w]){const j=c+d;if(map.tiles[j]&&out[j]===-1){out[j]=out[c]+1;queue[tail++]=j;}}
    }
    return out;
  }
  function step(map,who,goal,distances) {
    if(sight(map,who,goal))return goal;
    const x=Math.floor(who.x),y=Math.floor(who.y),i=x+y*map.w;
    let best=i;
    for(const d of [1,-1,map.w,-map.w]){const j=i+d;if(distances[j]>=0&&(distances[best]<0||distances[j]<distances[best]))best=j;}
    return {x:best%map.w+.5,y:Math.floor(best/map.w)+.5};
  }
  return {names,build,hash,floor,move,sight,field,step};
})();
