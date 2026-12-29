/** Offline survey of the same Earth surface as SPEE. No live map or external tiles. */
import assert from 'node:assert/strict';
import {readFile,writeFile} from 'node:fs/promises';
import {fileURLToPath} from 'node:url';
import {gzipSync} from 'node:zlib';
import {build} from 'esbuild';
import {advanceGeo,inverseGeo} from '../app/game/spee/planetGeodesy.ts';
import {finnmarkCentre,yukonCentre,PlanetEcology} from '../app/game/spee/planetEcology.ts';
import {planetHeight} from '../app/game/spee/planetRelief.ts';
import {surfaceBiome,surfacePoint} from '../app/game/spee/planetSurface.ts';
import {waterPolygons} from '../app/game/spee/planetWater.ts';
import rivers from '../app/game/spee/data/planetRivers.json' with {type:'json'};
import lakes from '../app/game/spee/data/planetLakes.json' with {type:'json'};

const width=1440,height=720,n=width*height;
const palette={
  ocean:['Océan','#123451'],ice:['Glaces','#dceef6'],mountain:['Montagne','#af8d83'],
  desert:['Désert','#e9bb78'],grass:['Prairie','#94b76a'],forest:['Forêt','#288474'],wetland:['Zone humide','#69ccc6'],
  lake:['Lac','#4faaff'],reservoir:['Réservoir','#ffbd6d'],river:['Cours d’eau','#5bf5dd'],
};
function classify(point,lat,lon,biome){
  if(!point.wet)return biome(lat,lon,point.height,false);
  return point.reservoir?'reservoir':point.inland||'ocean';
}
const keys=Object.keys(palette),counts=Object.fromEntries(keys.map(k=>[k,0]));
const fields=Buffer.alloc(n);
const lower={land:0,water:0};
for(const [lat,lon,height,wet] of [[52.294,4.76,-4,false],[36.24,-116.82,-85.27,false],
  [31.5,35.5,-422,true],[42,51,-28,true],[0,-30,0,true]]){
  const point=surfacePoint(lat,lon);
  assert.ok(Math.abs(point.height-height)<.00001);
  assert.equal(point.wet,wet);
  assert.equal(['lake','reservoir','river','ocean'].includes(classify(point,lat,lon,surfaceBiome)),wet);
}
for(let y=0;y<height;y++) {
  const lat=90-(y+.5)/4;
  assert.deepEqual(surfacePoint(lat,-180),surfacePoint(lat,180));
  for(let x=0;x<width;x++) {
    const lon=(x+.5)/4-180,i=y*width+x;
    const point=surfacePoint(lat,lon),dem=planetHeight(lat,lon);
    const category=classify(point,lat,lon,surfaceBiome),index=keys.indexOf(category);
    assert.ok(point.height>=-500&&point.height<10000&&dem>=-12000&&dem<10000&&index>=0,
      lat+' '+lon+' '+point.height+' m · '+category);
    if(point.height<0)lower[point.wet?'water':'land']++;
    assert.equal(point.shore<=0,point.wet);
    assert.equal(point.wet,['ocean','lake','reservoir','river'].includes(category));
    counts[category]++;
    fields[i]=index;
  }
}
for(const pole of [-90,90]){
  const reference=surfacePoint(pole,0);
  for(let x=0;x<width;x++){
    const p=surfacePoint(pole,x/4-180);
    assert.ok(Math.abs(p.height-reference.height)<1e-8);
    assert.equal(p.wet,reference.wet);
  }
}
assert.ok(Object.values(counts).every(v=>v>0));
assert.ok(lower.land>0&&lower.water>0);
console.log('Cellules sous le niveau moyen de la mer',lower);
console.log('Cellules valides',n,'Pôles',2*width,'Raccords à 180°',height,counts);

// Read each Natural Earth axis once for display. Only surfacePoint decides
// whether a location is actually wet, including channels smaller than a pixel.
function channels(data){
  const raw=atob(data.data),paths=[];
  let offset=0;
  function integer(){
    let n=0,s=0;
    for(;;){
      const b=raw.charCodeAt(offset++);
      n|=(b&127)<<s;
      if(!(b&128))return n;
      s+=7;
    }
  }
  function delta(){
    const n=integer();
    return n>>>1^-(n&1);
  }
  for(const [name,rank,count] of data.features){
    for(let i=0;i<count;i++){
      const length=integer(),points=new Float64Array(length*2);
      let x=0,y=0,w=180,s=90,e=-180,n=-90;
      for(let j=0;j<length;j++){
        x+=delta();y+=delta();
        const lon=x/1e5,lat=y/1e5;
        points[j*2]=lon;points[j*2+1]=lat;
        w=Math.min(lon,w);e=Math.max(lon,e);s=Math.min(lat,s);n=Math.max(lat,n);
      }
      paths.push({name,rank,bbox:[w,s,e,n],points});
    }
  }
  if(offset!==raw.length)throw Error('Hydrographie incomplète');
  return paths;
}

// Cross all rings at several latitudes. The widest interior interval is a
// useful point for the search menu, including crescent lakes and islands.
function anchor({bbox:[,s,,n],rings}){
  let span=0,best;
  for(let j=0;j<9;j++){
    const lat=s+(n-s)*(j+.5)/9,cuts=[];
    for(const ring of rings){
      let x=ring[0],y=ring[1];
      for(let i=2;i<ring.length;i+=2){
        const u=x+ring[i],v=y+ring[i+1];
        if((y>lat*1e6)!==(v>lat*1e6))cuts.push((x+(u-x)*(lat*1e6-y)/(v-y))/1e6);
        x=u;y=v;
      }
    }
    cuts.sort((a,b)=>a-b);
    for(let i=1;i<cuts.length;i+=2)if(cuts[i]-cuts[i-1]>span){
      span=cuts[i]-cuts[i-1];
      best=[lat,(cuts[i]+cuts[i-1])/2];
    }
  }
  return best;
}
const targets=[];
const ordered=xs=>xs.sort((a,b)=>(b.bbox[2]-b.bbox[0]+b.bbox[3]-b.bbox[1])-(a.bbox[2]-a.bbox[0]+a.bbox[3]-a.bbox[1]));
const found=new Set();
for(const water of ordered([...waterPolygons()])){
  if(found.has(water.id))continue;
  const [lat,lon]=anchor(water);
  const p=surfacePoint(lat,lon);
  if(!p.wet||p.inland!=='lake'||p.name!==water.name)continue;
  const [w,s,e,n]=water.bbox;
  targets.push([p.reservoir?'reservoir':'lake',p.name,lat,lon,Math.max(4,Math.min(4096,2**Math.floor(Math.log2(126/Math.max((e-w)/2,n-s)))))]);
  found.add(water.id);
}
const paths=channels(rivers);
assert.equal(paths.reduce((n,p)=>n+p.points.length/2-1,0),rivers.segments);
for(const {points,name} of ordered(paths)){
  if(!name||found.has(name))continue;
  for(const fraction of [.5,.3,.7,.15,.85]){
    const i=2*Math.floor((points.length/2-1)*fraction);
    const lon=(points[i]+points[i+2])/2,lat=(points[i+1]+points[i+3])/2;
    const p=surfacePoint(lat,lon);
    if(!p.wet||p.inland!=='river'||found.has(p.name))continue;
    targets.push(['river',p.name,lat,lon,256]);
    found.add(name);found.add(p.name);break;
  }
}
// Sample the game's itinerary directly. Each day retains the two rest
// positions, so moving across an overnight pause never jumps a stage.
function stages(centre,spring,autumn,hour){
  return [false,true].map(back=>Array.from({length:100},(_,i)=>{
    const stamp=Date.UTC(2026,back?8:3,(back?autumn:spring)+Math.floor(i/25),hour,(i%25)*5);
    const {lat,lon}=centre(2440587.5+stamp/86400000);
    assert.ok(!surfacePoint(lat,lon).wet);
    return [lat,lon,new Date(stamp).toISOString().slice(5,16).replace('T',' ')];
  }));
}
// Record both outcomes with the same game clock as the field simulation.
// The atlas can replay the samples offline without running another game.
const landing={lat:66.73076221,lon:-145.9};
const exit=advanceGeo(landing,Math.PI,9);
const observer={lat:exit.lat,lon:exit.lon};
const hunt=[Date.UTC(2026,2,19,22),Date.UTC(2026,2,20,13)].map((start,night)=>{
  const eco=new PlanetEcology();
  const camera={...observer,altitude:surfacePoint(observer.lat,observer.lon).height,
    heading:Math.PI,pitch:0,speed:0,time:0,thermal:!!night,dt:0,third:true,onFoot:true,agl:0,
    cloak:true,ship:{...landing,heading:0}};
  return Array.from({length:45},(_,i)=>{
    const stamp=start+i*1000;
    const {animals}=eco.update({...camera,jd:2440587.5+stamp/86400000});
    const wolf=animals.find(a=>a.id==='4-49735-42198-8');
    const calf=animals.find(a=>a.id==='4-49735-42198-9-2025');
    assert.ok(wolf);
    assert.equal(!!calf,!night||i<36);
    const bearing=inverseGeo(observer,wolf);
    return {wolf:[wolf.lat,wolf.lon],calf:calf&&[calf.lat,calf.lon],
      state:wolf.state,heading:Math.round(bearing.heading*180/Math.PI)%360,
      distance:Math.round(bearing.metres),gap:calf?Math.round(inverseGeo(wolf,calf).metres):null,
      time:new Date(stamp).toISOString().slice(11,19)};
  });
});
const migration={finnmark:stages(finnmarkCentre,18,21,4),alaska:stages(yukonCentre,26,14,16),hunt,landing,observer};
const featured=['Léman','Titicaca','Baïkal','mer Caspienne','Nasser','Amazone','Nil','Seine'];
for(const name of featured)assert.ok(targets.some(t=>t[1]===name),name);
console.log('Repères contrôlés',targets.length);
const packed=gzipSync(fields,{level:7}).toString('base64');

// Bundle the real terrain queries, retaining the exact harbour water polygons.
// A globe inspection does not need the buildings, roads or park layers.
// Four bulky JSON tables are losslessly compressed together, without using
// eval or a module download. The browser decodes them before running the code.
const tables={};
const bundle=await build({
 stdin:{resolveDir:fileURLToPath(new URL('../app/game/spee/',import.meta.url)),contents:`
  export {surfacePoint,surfaceBiome} from './planetSurface.ts';
  export {planetHeight,RELIEF_CREDIT} from './planetRelief.ts';
  export {demCredits,demDetail} from './planetDEM.ts';
  export {waterPolygons} from './planetWater.ts';
  export {default as rivers} from './data/planetRivers.json' with {type:'json'};
 `},
 plugins:[{name:'water-only',setup(builder){
   builder.onLoad({filter:/[/\\](?:elevationVaduz|elevationRiviera|land50m|planetLakes)\.json$/},async({path})=>{
     const key=path.split(/[/\\]/).pop();
     tables[key]=JSON.parse(await readFile(path,'utf8'));
     return {contents:`export default atlasData[${JSON.stringify(key)}]`,loader:'js'};
   });
   builder.onLoad({filter:/[/\\]osm(?:-[a-z-]+)?\.json$/},async({path})=>{
     const data=JSON.parse(await readFile(path,'utf8'));
     if(!Array.isArray(data.water))return;
     const {id,name,origin,bounds,water}=data;
     return {contents:JSON.stringify({id,name,origin,bounds,water}),loader:'json'};
   });
 }}],
 minify:true,format:'iife',globalName:'earth',platform:'browser',write:false,bundle:true,
});
const sortedTables=Object.fromEntries(Object.keys(tables).sort().map(key=>[key,tables[key]]));
const compressed=gzipSync(JSON.stringify(sortedTables),{level:7}).toString('base64');
function inflate(packed){
  const raw=Uint8Array.from(atob(packed),c=>c.charCodeAt(0));
  const stream=new Blob([raw]).stream().pipeThrough(new DecompressionStream('gzip'));
  return new Response(stream);
}

// This function and the shared geometry helpers run in the standalone file.
async function atlas(earth,palette,targets,featured,packed,channels,classify,inflate,migration){
  const $=s=>document.querySelector(s),canvas=$('canvas'),ctx=canvas.getContext('2d');
  const {surfacePoint,surfaceBiome,planetHeight,waterPolygons,rivers}=earth;
  const w=canvas.width,h=canvas.height;
  const world=new Uint8Array(await inflate(packed).arrayBuffer());
  const keys=Object.keys(palette),riversXY=channels(rivers);
  const relief=[[-12000,'#041020'],[-5000,'#103a60'],[-1500,'#246f97'],[-1,'#73bcce'],[0,'#498b71'],[600,'#a8b768'],[1500,'#d7ad72'],[3200,'#926759'],[5300,'#e1e9e9'],[9000,'#ffffff']];
  const rgb=color=>[1,3,5].map(i=>parseInt(color.slice(i,i+2),16));
  const colors=Object.fromEntries(keys.map(k=>[k,rgb(palette[k][1])]));
  function tone(m){
    let i=1;
    while(i<relief.length-1&&relief[i][0]<m)i++;
    const [lo,a]=relief[i-1],[hi,b]=relief[i],v=rgb(b);
    return rgb(a).map((u,k)=>u+(v[k]-u)*(m-lo)/(hi-lo));
  }
  const hues=Array.from({length:22001},(_,i)=>tone(i-12000));

  const wrap=x=>((x+180)%360+360)%360-180;
  const clamp=(a,b,x)=>Math.max(a,Math.min(b,x));
  const metres=x=>x.toLocaleString('fr-FR',{maximumFractionDigits:1})+' m';
  const position=(lat,lon)=>lat.toFixed(5)+'° / '+lon.toFixed(5)+'°';
  let mode='hydro',zoom=1,cx=0,cy=0,lat=46.45,lon=6.45;
  let left=-180,top=90,scale=4;
  let cache;
  const raster=document.createElement('canvas');
  const lakes=waterPolygons().map(p=>{
    const path=new Path2D();
    for(const ring of p.rings){
      let x=0,y=0;
      for(let j=0;j<ring.length;j+=2){
        x+=ring[j];y+=ring[j+1];
        if(!j)path.moveTo(x/1e6,y/1e6);else path.lineTo(x/1e6,y/1e6);
      }
      path.closePath();
    }
    return {path,bbox:p.bbox,reservoir:p.reservoir};
  });
  for(const line of riversXY){
    const path=line.path=new Path2D(),p=line.points;
    for(let i=0;i<p.length;i+=2){
      if(!i||Math.abs(p[i]-p[i-2])>180)path.moveTo(p[i],p[i+1]);
      else path.lineTo(p[i],p[i+1]);
    }
  }
  // Raster samples are shared between the three layers at a fixed extent.
  function sample(){
    const a=zoom===1?w:540,b=a/2;
    const types=zoom===1?world:new Uint8Array(a*b),dem=new Int16Array(a*b);
    for(let j=0;j<b;j++){
      const y=top-(j+.5)*180/zoom/b;
      for(let i=0;i<a;i++){
        const x=wrap(left+(i+.5)*360/zoom/a),k=j*a+i;
        dem[k]=Math.round(planetHeight(y,x));
        if(zoom!==1)types[k]=keys.indexOf(classify(surfacePoint(y,x),y,x,surfaceBiome));
      }
    }
    return {a,b,types,dem};
  }
  function backdrop(){
    const {a,b,types,dem}=cache??=sample();
    raster.width=a;raster.height=b;
    const context=raster.getContext('2d'),image=context.createImageData(a,b),out=image.data;
    const sea=[6,27,46],land=[45,75,74];
    for(let i=0;i<types.length;i++){
      const key=keys[types[i]],m=dem[i],ocean=key==='ocean';
      let color=mode==='height'?hues[12000+m]:colors[key];
      const shade=clamp(-40,44,((i%a?dem[i-1]:m)+(i>=a?dem[i-a]:m)-2*m)*Math.min(.4,.026*zoom));
      if(mode==='hydro'&&key!=='river'){
        color=ocean?sea:land;
        const lift=ocean?clamp(-6,18,18+m/245):clamp(0,125,m/48);
        out[i*4]=color[0]+lift*(ocean?.38:1.26)+shade*.68;
        out[i*4+1]=color[1]+lift+shade*.84;
        out[i*4+2]=color[2]+lift*(ocean?1.42:.96)+shade;
      }else for(let c=0;c<3;c++)out[i*4+c]=color[c]+shade*.52;
      out[i*4+3]=255;
    }
    context.putImageData(image,0,0);
    ctx.drawImage(raster,0,0,w,h);
  }
  function visible([west,south,east,north],shift){
    return east+shift>=left&&west+shift<=left+360/zoom&&south<=top&&north>=top-180/zoom;
  }
  function water(){
    const ratio=w/canvas.clientWidth;
    ctx.save();ctx.lineJoin='round';ctx.lineCap='round';
    for(const shift of [-360,0,360]){
      if(!visible([-180,-90,180,90],shift))continue;
      ctx.setTransform(scale,0,0,-scale,(shift-left)*scale,top*scale);
      for(const {rank,path,bbox} of riversXY){
        if(!visible(bbox,shift))continue;
        ctx.globalAlpha=clamp(.24,1,1.08-rank*.09+Math.log2(zoom)*.1);
        ctx.strokeStyle=palette.river[1];
        ctx.lineWidth=Math.max(.5,1.45-rank*.14)*ratio/scale;
        ctx.stroke(path);
      }
      ctx.globalAlpha=1;
      for(const {path,bbox,reservoir} of lakes){
        if(!visible(bbox,shift))continue;
        ctx.strokeStyle=ctx.fillStyle=palette[reservoir?'reservoir':'lake'][1];
        ctx.fill(path,'evenodd');
        ctx.lineWidth=(zoom===1?1.9:.8)*ratio/scale;
        ctx.stroke(path);
      }
    }
    ctx.restore();
  }
  function paint(resample=false){
    if(resample){
      if(zoom===1)cx=cy=0;
      cy=clamp(-90+90/zoom,90-90/zoom,cy);
      left=cx-180/zoom;top=cy+90/zoom;scale=4*zoom;cache=null;
    }
    backdrop();
    const pitch=w/12;
    ctx.strokeStyle='#c2fbff18';ctx.lineWidth=1;ctx.beginPath();
    for(let u=0;u<=w;u+=pitch){ctx.moveTo(u,0);ctx.lineTo(u,h);}
    for(let v=0;v<=h;v+=pitch){ctx.moveTo(0,v);ctx.lineTo(w,v);}
    ctx.stroke();
    if(mode==='hydro')water();
    if($('#herd').open&&zoom>=32){
      ctx.save();
      const xy=([y,x])=>[w/2+wrap(x-cx)*scale,(top-y)*scale];
      ctx.lineJoin='round';ctx.lineCap='round';
      function line(path,color){
        ctx.beginPath();
        for(const p of path)ctx.lineTo(...xy(p));
        ctx.strokeStyle='#021824';ctx.lineWidth=9;ctx.stroke();
        ctx.strokeStyle=color;ctx.lineWidth=4;ctx.stroke();
      }
      function dot(p,color,r){
        ctx.beginPath();ctx.arc(...xy(p),r,0,Math.PI*2);
        ctx.fillStyle=color;ctx.fill();ctx.strokeStyle='#021824';ctx.lineWidth=4;ctx.stroke();
      }
      const unit=w/canvas.clientWidth;
      function label(p,name,side,color){
        const [u,v]=xy(p);
        ctx.font='600 '+Math.max(20,unit*12)+'px system-ui, sans-serif';
        ctx.textAlign=side<0?'right':'left';ctx.textBaseline='middle';
        const x=u+side*Math.max(30,unit*15);
        ctx.strokeStyle='#041922';ctx.lineWidth=Math.max(6,unit*3.6);ctx.strokeText(name,x,v);
        ctx.fillStyle=color;ctx.fillText(name,x,v);
      }
      const route=$('#route').value,index=+$('#stage').value;
      const path=migration[route][+$('#season').value];
      if(route==='hunt'){
        const point=path[index],past=path.slice(0,index+1);
        for(const [animal,color] of [['calf','#a0fff9'],['wolf','#ff977b']]){
          line(past.map(p=>p[animal]).filter(Boolean),color);
          if(point[animal])dot(point[animal],color,14);
        }
        const pin=[migration.landing.lat,migration.landing.lon];
        if(zoom>=32768){
          ctx.beginPath();ctx.setLineDash([11,10]);ctx.lineWidth=3;
          ctx.strokeStyle='#e8fafaab';
          ctx.moveTo(...xy([migration.observer.lat,migration.observer.lon]));
          ctx.lineTo(...xy(point.wolf));ctx.stroke();ctx.setLineDash([]);
          label(pin,'Pose · 0°',1,'#ffe590');
          label(point.wolf,'Loup · '+point.distance+' m',-1,'#ffb394');
          if(point.calf)label(point.calf,'Jeune renne',1,'#a0fff9');
        }
        dot(pin,'#ffe590',10);
      }else{
        line(path,'#ffcb84');
        const camps=[0,24,49,74,99];
        const names=['Camp d’hiver','Halte 1','Halte 2','Halte 3','Camp d’été'];
        camps.forEach((i,j)=>{
          dot(path[i],'#ffcb84',Math.max(9,unit*3));
          if(zoom>=512)label(path[i],names[+$('#season').value?4-j:j],j%2?1:-1,'#ffdfaa');
        });
        ctx.beginPath();ctx.arc(...xy(path[index]),22,0,Math.PI*2);
        ctx.strokeStyle='#021824';ctx.lineWidth=8;ctx.stroke();
        ctx.strokeStyle='#a0fff9';ctx.lineWidth=4;ctx.stroke();
      }
      ctx.restore();
    }
    $('#zoom').textContent='×'+zoom;
    $('#out').disabled=zoom===1;$('#in').disabled=zoom>=maxZoom();
    for(const button of document.querySelectorAll('[data-layer]'))button.setAttribute('aria-pressed',mode===button.id);
    const legend=mode==='hydro'?[['Mer','#0b263e'],['Terres','#547575'],palette.lake,palette.reservoir,palette.river]:
      mode==='cover'?Object.values(palette):relief.map(([v,c])=>[metres(v),c]);
    $('#legend').innerHTML=legend.map(([v,c])=>'<span><i style="background:'+c+'"></i>'+v+'</span>').join('');
    point();
  }
  function point(snapped=false){
    const p=surfacePoint(lat,lon),type=classify(p,lat,lon,surfaceBiome);
    const aim=$('#aim'),dx=wrap(lon-cx)*scale,dy=(cy-lat)*scale;
    aim.style.left=(50+100*dx/w)+'%';aim.style.top=(50+100*dy/h)+'%';
    aim.hidden=Math.abs(dx)>w/2||Math.abs(dy)>h/2;
    $('#pos').textContent=position(lat,lon);
    $('#lat').value=+lat.toFixed(7);$('#lon').value=+lon.toFixed(7);
    $('#name').textContent=p.wet&&p.inland?p.name:palette[type][0];
    $('#land').textContent=p.inland&&p.wet?palette[type][0]:(p.wet?'Eau marine':'Terre émergée');
    $('#floor').textContent=metres(p.height);
    $('#dem').textContent=metres(planetHeight(lat,lon));
    const tile=earth.demDetail(lat,lon);
    $('#tile').textContent=tile?tile.source+' · '+metres(tile.height)+' · pas de '+metres(tile.resolutionM):'';
    $('#extra').textContent=p.wet&&p.inland==='river'?'Largeur simulée · '+metres(p.width):
      p.wet&&p.inland==='lake'?(p.estimated?'Cote estimée · ':'Cote historique · ')+metres(p.referenceLevel):
      p.inland?'Rive · '+p.name:'';
    $('#hint').textContent=snapped?'Repère ajusté sur le tracé.':'';
    $('#readings').dataset.kind=type;
  }
  const maxZoom=()=>$('#herd').open&&$('#route').value==='hunt'?65536:4096;
  function focus(z){
    zoom=clamp(1,maxZoom(),z);cx=lon;cy=lat;
    paint(true);
  }
  function go(target){
    lat=target[2];lon=target[3];
    focus(target[4]);canvas.focus({preventScroll:true});
  }
  const jump=$('#jump');
  for(const key of ['lake','reservoir','river']){
    const group=document.createElement('optgroup');
    group.label=palette[key][0];
    const items=targets.filter(t=>t[0]===key).sort((a,b)=>a[1].localeCompare(b[1],'fr'));
    for(const t of items)group.append(new Option(t[1]+' · '+t[2].toFixed(2)+'°, '+t[3].toFixed(2)+'°',targets.indexOf(t)));
    jump.append(group);
  }
  jump.onchange=()=>{if(jump.value!=='')go(targets[+jump.value]);};
  for(const name of featured){
    const button=document.createElement('button'),t=targets.find(t=>t[1]===name);
    button.textContent=name;
    button.onclick=()=>{jump.value=targets.indexOf(t);go(t);};
    $('#shortcuts').append(button);
  }
  function track(reset){
    const i=+$('#stage').value,season=+$('#season').value,route=$('#route').value;
    const entry=migration[route][season][i];
    let moment;
    const [y0,x0,z]=route==='hunt'?[66.73035,-145.9,65536]:
      route==='alaska'?[66.843,-145.9,512]:[69.13,23.59,512];
    if(route==='hunt'){
      const phase={stalk:'Approche',chase:'Poursuite',feed:'Capture',alert:'Fuite réussie',walk:'Retour'};
      moment=entry.time+' UTC · '+phase[entry.state];
      const gap=entry.gap===null?'Jeune capturé':'Écart avec le jeune · '+entry.gap+' m';
      $('#story').textContent='Depuis la sortie, loup au '+entry.heading+'° à '+entry.distance+' m. '+gap+'.';
      lat=migration.landing.lat;lon=migration.landing.lon;
    }else{
      const [y,x,t]=entry,[month,day]=t.slice(0,5).split('-');
      moment=day+'/'+month+' à '+t.slice(6)+' UTC · étape '+(1+Math.floor(i/25))+'/4';
      $('#story').textContent=route==='alaska'?'Yukon Flats · 5 rennes adultes et un loup. Le jeune rejoint le groupe en mai.':
        'Finnmark · Les huit rennes traversent le plateau à l’est de Kautokeino.';
      lat=y;lon=x;
    }
    $('#moment').textContent=moment;
    $('#stage').setAttribute('aria-valuetext',moment);
    jump.value='';
    if(reset||zoom!==z||cy!==y0||cx!==x0){
      zoom=z;cy=y0;cx=x0;paint(true);
    }else paint();
  }
  let playback;
  function pause(){
    clearInterval(playback);playback=undefined;
    $('#play').textContent='Lire';
  }
  $('#play').onclick=()=>{
    if(playback!==undefined){pause();return;}
    const stage=$('#stage');
    if(+stage.value===+stage.max){stage.value=0;track(false);}
    $('#play').textContent='Pause';
    playback=setInterval(()=>{
      stage.stepUp();track(false);
      if(+stage.value===+stage.max)pause();
    },$('#route').value==='hunt'?500:200);
  };
  document.addEventListener('pointerdown',e=>{if(e.target!==$('#play'))pause();});
  document.addEventListener('keydown',e=>{if(e.target!==$('#play'))pause();});
  function changeRoute(){
    pause();
    const hunt=$('#route').value==='hunt';
    const choices=hunt?['Jour · 19 mars','Nuit · 20 mars']:['Avril · Vers le nord','Septembre · Retour'];
    $('#season').replaceChildren(...choices.map((text,i)=>new Option(text,i)));
    $('#season').setAttribute('aria-label',hunt?'Passage du loup':'Sens de migration');
    $('#season').value=hunt?'1':'0';
    $('#stage').max=hunt?44:99;
    $('#stage').value=hunt?31:12;
    $('#stage').setAttribute('aria-label',hunt?'Seconde de la poursuite':'Instant du trajet');
    $('#trailKey').hidden=hunt;$('#huntKey').hidden=!hunt;
    track(true);
  }
  $('#route').onchange=changeRoute;
  $('#herd').ontoggle=()=>{
    pause();
    if($('#herd').open)track(true);
    else if(zoom>4096)focus(4096);
    else paint();
  };
  $('#season').onchange=$('#stage').oninput=()=>{pause();track(false);};
  $('#home').onclick=()=>focus(1);
  $('#in').onclick=()=>focus(zoom*2);
  $('#out').onclick=()=>focus(zoom/2);
  for(const button of document.querySelectorAll('[data-layer]'))button.onclick=()=>{mode=button.id;paint();};
  function probe(x,y,touch){
    lon=wrap(left+x/scale);lat=clamp(-90,90,top-y/scale);
    jump.value='';
    // A subpixel river can be selected on its drawn centreline. Never
    // relabel a dry position as wet. Move the actual probe to the axis.
    let snapped=false;
    if(mode==='hydro'&&!surfacePoint(lat,lon).wet){
      let best=Math.min(.35,(touch?7:2.5)*w/canvas.clientWidth/scale)**2;
      let target;
      for(const t of targets){
        if(t[0]==='river')continue;
        const d=(lat-t[2])**2+wrap(lon-t[3])**2;
        if(d<best){best=d;target=[t[2],t[3]];}
      }
      for(const {points:p,bbox:[a,b,c,d]} of riversXY){
        if(lon<a-.4||lon>c+.4||lat<b-.4||lat>d+.4)continue;
        for(let i=2;i<p.length;i+=2){
          const u=p[i-2],v=p[i-1],du=p[i]-u,dv=p[i+1]-v;
          if(Math.abs(du)>180)continue;
          const t=clamp(0,1,((lon-u)*du+(lat-v)*dv)/(du*du+dv*dv||1));
          const ex=u+t*du,ey=v+t*dv,ds=(lon-ex)**2+(lat-ey)**2;
          if(ds<best){best=ds;target=[ey,ex];}
        }
      }
      if(target&&surfacePoint(...target).wet){[lat,lon]=target;snapped=true;}
    }
    point(snapped);
  }
  let drag;
  canvas.onpointerdown=e=>{
    if(!e.isPrimary)return;
    canvas.setPointerCapture(e.pointerId);drag=[e.clientX,e.clientY];
  };
  canvas.onpointerup=e=>{
    if(!drag||!e.isPrimary)return;
    const box=canvas.getBoundingClientRect(),dx=e.clientX-drag[0],dy=e.clientY-drag[1];
    drag=null;
    if(zoom>1&&Math.hypot(dx,dy)>6){
      cx=wrap(cx-360*dx/zoom/box.width);cy+=180*dy/zoom/box.height;paint(true);
    }else probe((e.clientX-box.left)*w/box.width,(e.clientY-box.top)*h/box.height,e.pointerType==='touch');
  };
  canvas.onpointercancel=()=>{drag=null;};
  canvas.onkeydown=e=>{
    const move={ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowUp:[0,1],ArrowDown:[0,-1]}[e.key];
    if(move){
      const step=(e.shiftKey?10:1)/scale;
      lon=wrap(lon+move[0]*step);lat=clamp(-90,90,lat+move[1]*step);
      jump.value='';point();if($('#aim').hidden)focus(zoom);
    }else if(e.key==='+'||e.key==='=')focus(zoom*2);
    else if(e.key==='-')focus(zoom/2);
    else if(e.key==='Home')focus(1);
    else return;
    e.preventDefault();
  };
  $('#locate').onsubmit=e=>{
    e.preventDefault();lat=+$('#lat').value;lon=wrap(+$('#lon').value);
    jump.value='';focus(Math.max(32,zoom));
  };
  paint(true);
  $('#credits').textContent=[earth.RELIEF_CREDIT,...earth.demCredits.map(d=>d.source+' · '+d.datum+' · '+d.credit)].join('\n');
  $('#loading').remove();
  document.body.dataset.ready='true';
}
const escape=s=>s.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;');
const html=`<!doctype html>
<html lang="fr"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>SPEE 21 · Atlas de la Terre</title>
<style>
*{box-sizing:border-box}html{background:#041017;color:#f2fbff;font:16px/1.5 system-ui,sans-serif;color-scheme:dark}
body{max-width:1512px;margin:auto;padding:clamp(16px,3vw,42px)}
header,nav,.legend,.stats,.zoom,form,.row,#shortcuts,.wordmark,.brand{display:flex;align-items:center;gap:12px}
header{justify-content:space-between;margin-bottom:22px;gap:18px;flex-wrap:wrap}
.brand{gap:16px}.wordmark{font:600 11px/1.2 ui-monospace,monospace;text-transform:uppercase;letter-spacing:.16em;color:#84e4d7}
svg{width:53px;color:#75e8d8}h1{font-size:clamp(29px,3vw,42px);font-weight:550;letter-spacing:-.04em;margin:4px 0 0;line-height:1.13}
h2{font-size:clamp(20px,2.2vw,30px);margin:2px 0;font-weight:550;line-height:1.14;letter-spacing:-.03em;overflow-wrap:anywhere}
small,label,summary,.tag{font:600 11px/1.4 ui-monospace,monospace;text-transform:uppercase;letter-spacing:.09em;color:#78dfcd}
button,select,input{font:inherit;color:#dcf6fc;background:#0b202b;border:1px solid #2d4d57;border-radius:4px;padding:9px 13px;min-height:42px}
button,select,summary{cursor:pointer}button:hover,select:hover{border-color:#81e7d2}button:disabled{opacity:.42;cursor:default}
button[aria-pressed=true]{color:#03141a;background:#83efd7;border-color:#83efd7;font-weight:650}nav{gap:4px;flex-wrap:wrap}
:focus-visible{outline:2px solid #ffca7e;outline-offset:3px}
main{display:grid;grid-template-columns:minmax(0,1fr) clamp(266px,23vw,314px);gap:22px;align-items:start}
.map{position:relative;background:#0a2335;outline:1px solid #355168;border-radius:5px}
canvas{display:block;width:100%;height:auto;cursor:crosshair;touch-action:none;border-radius:5px}
#aim{position:absolute;width:18px;height:18px;border:2px solid #ffe590;border-radius:50%;box-shadow:0 0 0 2px #011321,inset 0 0 0 1px #011321;transform:translate(-50%,-50%);pointer-events:none}
#aim::after{content:'';position:absolute;inset:5px;background:#ffe590;border-radius:50%;box-shadow:0 0 2px black}
#loading{position:absolute;inset:0;display:grid;place-items:center;background:#09202a;color:#83efd7;text-align:center;padding:20px}
.zoom{gap:5px;flex-wrap:wrap}.zoom button{font-size:14px;min-width:42px;background:#0a1d27;padding:8px 11px}
#zoom{min-width:52px;text-align:center;color:#8ce5dc;font:600 14px ui-monospace,monospace}
.row{margin-top:15px;justify-content:space-between;flex-wrap:wrap}
.legend{gap:6px 15px;flex-wrap:wrap;font-size:13px;color:#cae3e8}
.legend span{display:flex;align-items:center;gap:6px}
i{width:11px;height:11px;border:1px solid #ffffff50;display:inline-block;border-radius:2px}
aside{background:#091c24;border-top:2px solid #74dfce;padding:18px;min-width:0}
select{max-width:100%;width:100%;font-size:14px;margin:6px 0 20px}
#readings{border-top:1px solid #284651;padding-top:16px}
#pos{color:#ffdc9b;font:500 clamp(12px,1.1vw,15px) ui-monospace,monospace;display:block;margin:10px 0 12px}
.stats{align-items:flex-start;justify-content:space-between;border-top:1px solid #284651;padding-top:12px}
.stats output{display:block;font-variant-numeric:tabular-nums;font-size:20px;letter-spacing:-.025em}
#extra,#hint,#tile{color:#b7d7e5;font-size:13px;margin:5px 0}
#shortcuts{flex-wrap:wrap;gap:5px;margin-top:8px}
#shortcuts button{padding:5px 9px;min-height:34px;font-size:13px}
form{display:grid;grid-template-columns:1fr 1fr;gap:8px;border-top:1px solid #284651;margin-top:16px;padding-top:14px}
input{display:block;width:100%;min-width:0;padding:7px;margin-top:5px;font:14px/1.45 ui-monospace,monospace}
#herd{margin-top:12px;padding:12px 14px;border:1px solid #33515b;background:#0a1e26;border-radius:6px}
#herd summary{font-weight:550;color:#a0fff9}#herd select{width:auto;margin:8px 10px 0 0}
#moment{display:block;margin:10px 0 0}#herd p{margin:4px 0 0}
#story{color:#def6ff;font-size:15px}#huntKey span{font-weight:650}
.timeline{display:flex;align-items:center;gap:14px}#play{min-width:76px;color:#90f2dd;font-size:14px;padding:5px 11px;min-height:36px}
#stage{padding:0;accent-color:#86f6e5;cursor:ew-resize}#moment{font:13px ui-monospace,monospace;color:#ffcb84}
form button{grid-column:span 2;color:#86e6d4;font-size:14px}
p,footer{font-size:14px;color:#a8c7d2;margin:13px 0 0}
footer{padding-top:16px;border-top:1px solid #284651;margin-top:20px}summary{cursor:pointer}
pre{white-space:pre-wrap;overflow-wrap:anywhere;font-size:12px;color:#97bcc7}
.footnote{font-size:13px;max-width:100ch}
@media(max-width:850px){main{grid-template-columns:1fr;gap:14px}header{margin-bottom:16px}nav{width:100%}nav button{flex:auto}
aside{display:grid;grid-template-columns:1fr 1fr;gap:14px}aside>section{min-width:0}
#readings{padding-top:0;border-top:none}form{grid-column:span 2;display:flex;align-items:end;margin:0}form label{flex:1;min-width:0}
.brand{gap:10px}svg{width:41px}}
@media(max-width:600px){header{gap:14px}nav button{padding:7px 8px;font-size:13px}.row{margin-top:10px;gap:10px}
.legend{font-size:11px;gap:4px 9px}.legend i{width:9px;height:9px}aside{display:flex;flex-direction:column;padding:14px;gap:12px}
aside>section{width:100%}select{margin-bottom:0}form{padding-top:12px}form button{padding:7px 9px}#pos{font-size:14px}
.wordmark{font-size:10px}.help{font-size:12px}.footnote{font-size:12px}.stats output{font-size:19px}}
</style></head>
<body>
<header>
<div class="brand"><svg viewBox="0 0 60 60" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true">
<circle cx="30" cy="30" r="20"/><ellipse cx="30" cy="30" rx="30" ry="9" transform="rotate(-32 30 30)"/>
<ellipse cx="30" cy="30" rx="9" ry="20" transform="rotate(-32 30 30)"/><circle cx="49" cy="13" r="3" fill="currentColor"/></svg>
<div><div class="wordmark">S P E E　 /　 Exploration　 10</div><h1>Atlas de la Terre</h1></div></div>
<nav aria-label="Couches"><button data-layer id="hydro" aria-pressed="true">Hydrographie</button><button data-layer id="cover" aria-pressed="false">Milieux</button><button data-layer id="height" aria-pressed="false">Relief et fonds marins</button></nav>
</header>
<main>
<section>
<div class="map"><canvas width="1440" height="720" tabindex="0" aria-label="Atlas de la Terre. Touche ou clique pour sonder, utilise les flèches pour déplacer le repère."></canvas><div id="aim"></div><div id="loading">Préparation de la carte locale…</div></div>
<div class="row"><div class="zoom"><button id="home">Monde</button><button id="out" aria-label="Réduire">−</button><output id="zoom">×1</output><button id="in" aria-label="Agrandir">+</button></div><div class="legend" id="legend"></div></div>
<div id="shortcuts" aria-label="Sauts vers les eaux intérieures"></div>
<details id="herd"><summary>Faune · Deux migrations et une poursuite</summary>
<select id="route" aria-label="Parcours animalier">
<option value="finnmark">Finnmark · 28,19 km</option>
<option value="alaska">Alaska · 25,46 km</option>
<option value="hunt">Alaska · Poursuite du loup</option>
</select>
<select id="season" aria-label="Sens de migration"><option value="0">Avril · Vers le nord</option><option value="1">Septembre · Retour</option></select>
<output for="stage" id="moment"></output><div class="timeline"><button id="play" aria-controls="stage">Lire</button><input type="range" min="0" max="99" step="1" value="12" id="stage" aria-label="Instant du trajet"></div>
<p id="story" aria-live="polite"></p>
<p id="trailKey">Déplace le curseur pour suivre le troupeau simulé en 2026. Quatre étapes de deux heures, sans les pauses. Les haltes sont en orange, le groupe en turquoise.</p>
<p id="huntKey" hidden>Déplace le curseur seconde par seconde. <span style="color:#ff977b">Loup</span> · <span style="color:#a0fff9">Jeune renne</span> · <span style="color:#ffe590">Point de pose</span>. En jeu, pose-toi à ce repère, cap nord, puis regarde au sud. Les deux passages de mars 2026 sont simulés sans intervention.</p>
</details>
<p class="help">Clique ou touche pour sonder. Agrandis autour du repère, puis fais glisser la carte pour explorer. Les flèches déplacent le repère. Maj multiplie le pas par dix. Les touches + et − règlent le zoom.</p>
</section>
<aside>
<section><label for="jump">Explorer les eaux</label><select id="jump"><option value="">Choisir un plan d’eau…</option></select></section>
<section id="readings" aria-live="polite">
<small id="land"></small><h2 id="name">Lecture du point…</h2><output id="pos"></output>
<div class="stats"><div><label for="floor">Surface du jeu</label><output id="floor"></output></div><div><label for="dem">NOAA</label><output id="dem"></output></div></div>
<div id="extra"></div><div id="tile"></div><div id="hint"></div></section>
<form id="locate">
<label>Latitude<input required type="number" step="any" min="-90" max="90" value="46.45" id="lat"></label>
<label>Longitude<input required type="number" step="any" min="-180" max="180" value="6.45" id="lon"></label>
<button type="submit">Rejoindre</button>
</form>
</aside>
</main>
<footer>
<details><summary>Mesures, sources et licences</summary>
<p>Les mesures correspondent à la position du repère. La vue mondiale utilise 1 036 800 sondes espacées de 0,25° (environ 28 km à l’équateur). Les agrandissements recalculent le terrain. En hydrographie, les rivières fines et les petits lacs sont épaissis pour rester visibles. Une touche très proche peut déplacer le repère sur leur tracé. Dans le plan de vol du jeu, utilise P pour reporter les deux coordonnées.</p>
<p>${keys.map(k=>palette[k][0]+' · '+counts[k].toLocaleString('fr-FR')).join('　 ')}</p>
<p>La grille NOAA donne le relief et les profondeurs historiques. Les milieux, largeurs et niveaux simulés sont indicatifs. Une cote historique sous le niveau marin peut différer de la surface jouable. Usage ludique uniquement.</p>
<pre>${escape(lakes.credit)}
Rivières et rivages · Natural Earth 1:10M · Domaine public.
Couleurs dérivées de NASA Earth Observatory, Blue Marble Next Generation, mai 2004 via NASA World Wind.
Ports · © OpenStreetMap contributors · https://www.openstreetmap.org/copyright · ODbL 1.0, https://opendatacommons.org/licenses/odbl/1-0/</pre>
<pre id="credits"></pre>
</details>
</footer>
<script>
(async()=>{
const atlasData=await (${inflate})('${compressed}').json();
${bundle.outputFiles[0].text.replace(/<\/script/gi,'<\\/script')}
await (${atlas})(earth,${JSON.stringify(palette)},${JSON.stringify(targets).replaceAll('<','\\u003c')},${JSON.stringify(featured)},'${packed}',${channels},${classify},${inflate},${JSON.stringify(migration)});
})().catch(error=>{
  document.querySelector('#loading').textContent='Décodage impossible. Utilise un navigateur récent.';
  console.error(error);
});
</script></body></html>`;
await writeFile(process.argv[2]||'SPEE-Carte.html',html);
console.log('Carte autonome',Buffer.byteLength(html),'octets');
