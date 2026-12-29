/** Build an offline field guide figure. Each profile is sampled on the same
 * geodesic, bathymetry and playable terrain as the simulator. */
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {MONACO} from '../app/game/spee/geo.ts';
import {inverseGeo,advanceGeo} from '../app/game/spee/planetGeodesy.ts';
import {planetHeight} from '../app/game/spee/planetRelief.ts';
import {surfacePoint} from '../app/game/spee/planetSurface.ts';
import {waterPolygons} from '../app/game/spee/planetWater.ts';

// The regional crossings would be shorter than a pixel on the world map.
// Fit each lake and its two shores to the same viewport, north up.
function inset(feature,a,b){
  const water=feature.kind==='lake';
  const lakes=water?waterPolygons().filter(p=>p.name===feature.name):[];
  assert.ok(!water||lakes.length,feature.name);
  const west=Math.min(...lakes.map(p=>p.bbox[0]));
  const south=Math.min(...lakes.map(p=>p.bbox[1]));
  const east=Math.max(...lakes.map(p=>p.bbox[2]));
  const north=Math.max(...lakes.map(p=>p.bbox[3]));
  const left=Math.min(west,a.lon,b.lon),right=Math.max(east,a.lon,b.lon);
  const bottom=Math.min(south,a.lat,b.lat),top=Math.max(north,a.lat,b.lat);
  const lat=(bottom+top)/2,lon=(left+right)/2;
  const cos=Math.cos(lat*Math.PI/180);
  const dy=Math.min(316/((right-left)*cos),146/(top-bottom));
  const outline=lakes.flatMap(lake=>lake.rings.map(ring=>{
    let x=0,y=0;
    const points=[];
    for(let i=0;i<ring.length;i+=2){
      x+=ring[i];y+=ring[i+1];
      points.push([y/1e6,x/1e6]);
    }
    return points;
  }));
  return {lat,lon,dx:dy*cos,dy,outline};
}

const tracks=[
  ['Monaco → Sahara',MONACO,{lat:24.3,lon:9.5}],
  ['Alpes → Himalaya',{lat:45.83,lon:6.865},{lat:27.988,lon:86.925}],
  ['Amazonie → Antarctique',{lat:-3.4,lon:-61.7},{lat:-79.7,lon:85.6}],
  ['Japon → Polynésie',{lat:35.68,lon:139.69},{lat:-17.65,lon:-149.425}],
  ['Groenland → Sibérie',{lat:73,lon:-44},{lat:73,lon:136}],
  ['Léman · Lausanne → Évian',{lat:46.5197,lon:6.6323},{lat:46.392,lon:6.588},{kind:'lake',name:'Léman',level:372}],
  ['Titicaca · Pérou → Bolivie',{lat:-15.84,lon:-70.051},{lat:-15.532,lon:-69.25},{kind:'lake',name:'Titicaca',level:3812}],
  ['Mer Morte · d’ouest en est',{lat:31.5,lon:35.28},{lat:31.5,lon:35.72},{kind:'lake',name:'mer Morte',level:-422}],
  ['Vallée de la Mort · fond du bassin',{lat:36.24,lon:-116.92},{lat:36.24,lon:-116.72},{kind:'land',level:-85.3}],
  ['Mer Caspienne · traversée',{lat:42,lon:46},{lat:42,lon:56},{kind:'lake',name:'mer Caspienne',level:-28}],
].map(([label,a,b,feature])=>{
  const path=inverseGeo(a,b);
  const steps=feature?400:2*Math.ceil(path.metres/16000);
  const samples=Array.from({length:steps+1},(_,i)=>{
    const {lat,lon}=i===0?a:i===steps?b:advanceGeo(a,path.heading,path.metres*i/steps);
    const p=surfacePoint(lat,lon);
    // Dry shores also carry the name of their nearest lake or river.
    const kind=p.wet?p.inland??'ocean':'land';
    // A dry basin can be lower than an ocean. Keep the signed level
    // and let the surface classifier decide whether water is present.
    const z=Math.round(p.height*10)/10;
    const sample=[+lat.toFixed(5),+lon.toFixed(5),Math.round(planetHeight(lat,lon)),z,kind];
    if(p.wet&&p.inland)sample.push(p.name,!!p.estimated);
    return sample;
  });
  if(feature){
    assert.equal(samples[0][4],'land');
    assert.equal(samples.at(-1)[4],'land');
    const centre=samples[steps/2];
    assert.equal(centre[3],feature.level);
    assert.equal(centre[4],feature.kind);
    assert.equal(centre[5],feature.name);
  }
  return {label,samples,metres:Math.round(path.metres),cap:Math.round(360+path.heading*180/Math.PI)%360,
    local:feature?inset(feature,a,b):undefined};
});
const globe=await readFile(new URL('../public/game/spee/earth/blue-marble-200405.jpg',import.meta.url),'base64');
process.stdout.write(`
<style>
#profiles{color:#d8f8ff;background:#031019;border:1px solid #28465c;padding:clamp(10px,2.2vw,24px);border-radius:8px;font:14px/1.6 ui-monospace,monospace}
#profiles label:first-child{display:flex;align-items:center;flex-wrap:wrap;gap:6px 16px;margin-bottom:12px}
#profiles select{font:inherit;max-width:100%;padding:9px;color:#8fffe7;background:#102d38;border:1px solid #37746c}
#profiles .terrain-pair{display:grid;align-items:center;gap:16px;grid-template-columns:repeat(auto-fit,minmax(min(100%,390px),1fr))}
#profiles svg{width:100%;display:block}
#profiles input{width:100%;height:26px;margin:0;cursor:pointer;accent-color:#ffc47b}
#profiles svg line,#profiles path{fill:none;stroke-width:2px;vector-effect:non-scaling-stroke;stroke-linejoin:round}
#profiles #trace-terre{background:#071824 url("data:image/jpeg;base64,${globe}") center/100% 100%}
#profiles #trace-terre.local{background-color:#113735;background-image:linear-gradient(#97d7c112 1px,transparent 1px),linear-gradient(90deg,#97d7c112 1px,transparent 1px);background-size:10% 20%}
#profiles small{display:block;margin-top:12px;color:#a6bbc9;font:14px/1.55 system-ui,sans-serif}
#profiles output{display:block;color:#ffc47b;min-height:3.3em;overflow-wrap:anywhere}
#profiles #profil-terre{cursor:crosshair;touch-action:pan-y;height:145px;background:linear-gradient(to bottom,#133a34 50%,#092a45 50%)}
#profiles .local #profil-terre{background:#0d252c}
#profiles .terrain-chart{position:relative;margin:4px 0 6px}
#profiles .terrain-chart span{position:absolute;left:2px;padding:0 4px;font-size:11px;color:#bfd6e1;background:#031019be;pointer-events:none}
#profiles .terrain-chart span:first-child{top:0}
#profiles .terrain-chart span:last-child{bottom:0}
#profiles .terrain-key{display:flex;flex-wrap:wrap;gap:0 10px;font-size:12px;line-height:1.75}
#profiles .terrain-key span::before{content:'';display:inline-block;width:11px;margin:0 3px 3px 0;border-top:3px solid}
#profiles .terrain-key span:first-child::before{border-top:2px dashed}
</style>
<section id="profiles" aria-label="Explorer le relief de ${tracks.length} itinéraires">
<label><select aria-label="Itinéraire">${tracks.map((t,i)=>'<option value="'+i+'">'+t.label+'</option>').join('')}</select><span></span></label>
<div class="terrain-pair">
<svg id="trace-terre" viewBox="0 0 360 180" role="img" aria-label="Tracé du vol">
  <path id="profile-water" style="fill:#105779;stroke-width:.75px" fill-rule="evenodd" stroke="#52c0ec"/>
  <path id="profile-route" stroke="#baffd1"/><circle r="3" fill="#ffbf5b" stroke="#031226"/>
</svg>
<div>
<div class="terrain-key"><span style="color:#c3ccd2">Grille NOAA</span><span style="color:#8cf0ad">Sol</span><span style="color:#45eaff">Eau intérieure</span><span style="color:#75a7ff">Océan</span></div>
<div class="terrain-chart">
<span></span>
<svg id="profil-terre" viewBox="0 0 1000 200" preserveAspectRatio="none" role="img" aria-label="Relief NOAA et surface jouable, en mètres au-dessus ou au-dessous du niveau de la mer">
  <path stroke="#c3ccd2" stroke-dasharray="4 3"/>
  <path stroke="#8cf0ad"/><path stroke="#45eaff"/><path stroke="#75a7ff"/>
  <line id="repere-terre" y2="200" stroke="#ffbf5b"/>
  <line id="point-terre" stroke="#ffbf5b" stroke-linecap="round" style="stroke-width:8px"/>
</svg>
<span></span>
</div>
<label for="distance-terre">Parcourir la coupe</label>
<input id="distance-terre" type="range" min="0" step="1">
<output for="distance-terre"></output>
</div>
</div>
<small>Déplace le curseur avec les flèches ou touche la coupe. Le trait gris suit la grille NOAA ETOPO5, y compris les fonds marins. Le trait coloré suit la surface de base du jeu avant le chargement du relief local. Les terres sèches et les lacs peuvent avoir une cote négative. Les hauteurs sont amplifiées et l’échelle change pour les deux lacs. Les petits cours d’eau peuvent passer entre deux mesures.</small>
<small>Fond mondial NASA Blue Marble · côtes et lacs Natural Earth · © OpenStreetMap contributors</small>
</section>
<script>
(()=>{
 const tracks=${JSON.stringify(tracks).replaceAll('<','\\u003c')};
 const panel=document.querySelector('#profiles');
 const q=selector=>panel.querySelector(selector);
 const choice=q('select'),cursor=q('input'),profile=q('#profil-terre'),map=q('#trace-terre');
 const km=m=>(m/1000).toLocaleString('fr-FR',{maximumFractionDigits:1})+' km';
 const names={land:'Sol',ocean:'Océan',lake:'Lac',river:'Cours d’eau'};
 let high,low;
 const height=z=>200*(high-z)/(high-low);
 function project([lat,lon]){
   const local=tracks[choice.value].local;
   return local?[180+(lon-local.lon)*local.dx,90-(lat-local.lat)*local.dy]:[180+lon,90-lat];
 }
 function locate(){
   const track=tracks[choice.value],t=Number(cursor.value)/Number(cursor.max);
   const sample=track.samples[cursor.value];
   const [lat,lon,h,z,kind,name,estimated]=sample;
   const [x,y]=project(sample);
   q('circle').setAttribute('cx',x);
   q('circle').setAttribute('cy',y);
   const point=q('#point-terre');
   for(const line of [q('#repere-terre'),point]){
     line.setAttribute('x1',1000*t);line.setAttribute('x2',1000*t);
   }
   point.setAttribute('y1',height(z));point.setAttribute('y2',height(z));
   const position=km(track.metres*t)+' · '+lat.toFixed(3)+'° / '+lon.toFixed(3)+'°';
   const label=/^(lac|mer) /i.test(name)?name[0].toUpperCase()+name.slice(1):names[kind]+(name?' '+name:'');
   const report='Grille '+h+' m · '+label+' '+(estimated||kind==='land'?'≈ ':'')+String(z).replace('.',',')+' m';
   cursor.setAttribute('aria-valuetext',position+' · '+report);
   const output=q('output');
   output.dataset.surface=kind;
   output.dataset.height=z;
   output.innerText=position+'\\n'+report;
 }
 function choose(){
   const track=tracks[choice.value],data=track.samples;
   q('span').textContent=km(track.metres)+' · Cap initial '+track.cap+'°';
   map.classList.toggle('local',!!track.local);
   q('.terrain-pair').classList.toggle('local',!!track.local);
   map.setAttribute('aria-label',track.label+' · tracé du vol, nord en haut');
   q('#profile-water').setAttribute('d',track.local?
     track.local.outline.map(ring=>'M'+ring.map(project).join(' ')+'Z').join(''):'');
   q('#profile-route').setAttribute('d',data.map((p,i)=>
     (!i||Math.abs(p[1]-data[i-1][1])>90?'M':'L')+project(p)).join(' '));
   const values=data.flatMap(p=>[p[2],p[3]]);
   const min=Math.min(...values),max=Math.max(...values),margin=(max-min)*.2;
   high=track.local?Math.ceil((max+margin)/100)*100:10000;
   low=track.local?Math.floor((min-margin)/100)*100:-10000;
   q('.terrain-chart span:first-child').textContent=high+' m';
   q('.terrain-chart span:last-child').textContent=low+' m';
   const paths=['','','',''];
   const xy=(i,z)=>1000*i/(data.length-1)+' '+height(z);
   data.forEach((p,i)=>{
     paths[0]+=(i?'L':'M')+xy(i,p[2]);
     if(!i)return;
     const a=data[i-1],kind=p[4]==='land'?1:p[4]==='ocean'?3:2;
     paths[kind]+='M'+xy(i-1,a[3])+'L'+xy(i,p[3]);
   });
   profile.querySelectorAll('path').forEach((path,i)=>path.setAttribute('d',paths[i]));
   cursor.max=data.length-1;cursor.value=cursor.max/2;locate();
 }
 choice.addEventListener('change',choose);
 cursor.addEventListener('input',locate);
 function seek(e){
   const box=profile.getBoundingClientRect();
   cursor.value=Math.round((e.clientX-box.left)*cursor.max/box.width);locate();
 }
 profile.addEventListener('pointerdown',e=>{profile.setPointerCapture(e.pointerId);seek(e);});
 profile.addEventListener('pointermove',e=>{if(profile.hasPointerCapture(e.pointerId))seek(e);});
 profile.addEventListener('click',seek);
 choose();
})();
</script>`);
