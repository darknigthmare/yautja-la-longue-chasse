/** Print an offline guide fragment from a Larvotto GeoJSON export, using
 * only the simulated centre lines. No geographic data is fetched at runtime. */
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { MONACO, geoToENU } from '../app/game/spee/geo.ts';

const {features}=JSON.parse(await readFile(process.argv[2],'utf8'));
const stops=[0], samples=[];
for(const id of ['marche-1','marche-2','marche-3']) {
  const {properties:p,geometry:g}=features.find(f=>f.id===id);
  assert.equal(p.profil_y_m.length,g.coordinates.length);
  const local=g.coordinates.map(([lon,lat],i)=>{
    const {east,north}=geoToENU({lon,lat,altitude:0},MONACO);
    return [east,-north,p.profil_y_m[i]];
  });
  const cumulative=[0];
  for(let i=1;i<local.length;i++) {
    cumulative.push(cumulative[i-1]+Math.hypot(...local[i].map((v,j)=>v-local[i-1][j])));
  }
  assert(Math.abs(cumulative.at(-1)-p.longueur_3d_m)<.05);
  const start=stops.at(-1),length=Math.round(p.longueur_3d_m*100);
  if(samples.length) assert.deepEqual(local[0],samples.at(-1).slice(1));
  for(let i=samples.length?1:0;i<local.length;i++){
    const d=start+Math.round(length*cumulative[i]/cumulative.at(-1));
    samples.push([d,...local[i]]);
  }
  stops.push(start+length);
}
const byDistance=stops.map(d=>samples.find(p=>p[0]===d));
assert.deepEqual(byDistance[1].slice(1,3),byDistance[2].slice(1,3));
assert(byDistance[1][3]>byDistance[2][3]);
const pt=([d,,,h])=>[+(33+600*d/stops.at(-1)).toFixed(2),+(170-3.5*h).toFixed(2)];
const labels=['Rampe','Tablier','Sous le pont','Sortie'];
const outline=samples.map(pt).join(' ');
const [x0,y0]=pt(byDistance[1]);

process.stdout.write(`
<section class="survey" aria-label="Profil interactif du Larvotto">
<style>
.survey{margin-block:28px;padding:clamp(12px,3vw,26px);background:#0b212b;border:1px solid #2c515b;border-radius:8px;color:#dcf4f4}
.survey label{font-weight:600}.survey svg{width:100%;display:block;font:14px ui-monospace,monospace}
.survey .stops{display:flex;gap:6px;flex-wrap:wrap}
.survey button{font:500 15px system-ui;cursor:pointer;color:#9af7df;border:1px solid #478580;border-radius:3px;padding:11px 13px;background:#0c1a21;flex:auto}
.survey button[aria-pressed=true]{color:#04171d;background:#9af7df}
.survey input{display:block;width:93.75%;margin:0 1.1% 10px 5.15%;height:34px;accent-color:#ffc57a;cursor:ew-resize}
.survey output{display:block;padding:14px 0 6px;font:550 16px/1.6 ui-monospace,monospace;color:#ffd296}
.survey small{display:block;font:14px/1.5 system-ui;color:#b1c9d0}
</style>
<label for="trajet">Explorer le dénivelé de la marche guidée</label>
<svg viewBox="0 0 640 186" role="img" aria-label="Hauteur relative de la rampe à la sortie, avec les deux lectures au même croisement">
${[0,10,20,30,40].map(h=>`<path d="M33 ${170-3.5*h}H633" stroke="#32525d"/><text x="24" y="${174-3.5*h}" text-anchor="end" fill="#d0edec">${h}</text>`).join('')}
<polygon points="33,170 ${outline} 633,170" fill="#5ed5ca" fill-opacity=".09"/>
<polyline points="${outline}" stroke="#88efda" stroke-width="2.6" fill="none"/>
${byDistance.map((p,i)=>{const [x,y]=pt(p);return `<circle cx="${x}" cy="${y}" r="5" fill="#88efda"/><text x="${x}" y="${y-13}" fill="#bceadf" text-anchor="${i===0?'start':i===3?'end':'middle'}">${labels[i]}</text>`;}).join('')}
<path id="profil-ligne" d="M${x0} ${y0}V170" stroke="#ffca81" stroke-dasharray="4 3"/>
<circle id="profil-position" cx="${x0}" cy="${y0}" r="7" stroke="#392613" stroke-width="2" fill="#ffc57a"/>
</svg>
<input type="range" id="trajet" min="0" max="${stops.at(-1)}" step="1" value="${stops[1]}">
<div class="stops">${labels.map((t,i)=>`<button type="button" data-arret="${stops[i]}">${t}</button>`).join('')}</div>
<output for="trajet" id="profil-mesures"></output>
<small>Fais glisser le curseur ou choisis un arrêt. Distance cumulée en 3D et hauteur locale en mètres. Les segments interpolent les sommets du guidage. L’échelle verticale est amplifiée. © OpenStreetMap contributors · ODbL 1.0</small>
<script>
(()=>{
const route=${JSON.stringify(samples)},names=${JSON.stringify(labels)};
const byId=id=>document.getElementById(id);
const input=byId('trajet'),buttons=[...document.querySelectorAll('[data-arret]')];
const metres=n=>n.toFixed(2).replace('.',',')+' m';
function draw() {
  const d=+input.value;
  let i=1;
  while(route[i][0]<d)i++;
  const a=route[i-1],b=route[i];
  const h=a[3]+(b[3]-a[3])*(d-a[0])/(b[0]-a[0]);
  const x=33+600*d/input.max,y=170-3.5*h;
  byId('profil-position').setAttribute('cx',x);
  byId('profil-position').setAttribute('cy',y);
  byId('profil-ligne').setAttribute('d','M'+x+' '+y+'V170');
  const current=buttons.findIndex(btn=>+btn.dataset.arret===d);
  buttons.forEach((btn,i)=>btn.setAttribute('aria-pressed',String(i===current)));
  const label=current<0?'En marche':names[current];
  const text=label+' · '+metres(d/100)+' parcourus · Hauteur '+metres(h);
  byId('profil-mesures').textContent=text;
  input.setAttribute('aria-valuetext',text);
}
buttons.forEach(btn=>btn.onclick=()=>{input.value=btn.dataset.arret;draw();});
input.oninput=draw;draw();
})();
</script></section>`);
