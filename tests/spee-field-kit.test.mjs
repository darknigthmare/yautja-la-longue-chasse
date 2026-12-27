import test from 'node:test';
import assert from 'node:assert/strict';
import {FIELD_KEY,FieldKit,capacity,fieldDeposits,fieldKit,limits,newKit,readyOrder,reach,total,validKit} from '../app/game/spee/fieldKit.ts';
import {localRegions} from '../app/game/spee/osm.ts';
import {FieldObjects} from '../app/game/spee/FieldObjects.ts';
import {surfaceHeight} from '../app/game/spee/planetSurface.ts';
import {advanceGeo,inverseGeo} from '../app/game/spee/planetGeodesy.ts';

function memory(initial=newKit()){
  const map=new Map([[FIELD_KEY,JSON.stringify(initial)]]);
  return {getItem:(key=FIELD_KEY)=>map.get(key)??null,setItem:(key,v)=>map.set(key,v)};
}
function walker({lat,lon}={lat:24.3,lon:9.5},heading=0){
  return {lat,lon,heading,ship:{...advanceGeo({lat,lon},Math.PI,70),heading:0},onFoot:true,
    altitude:surfaceHeight(lat,lon),agl:0,landing:false,thermal:false,mask:true,charge:100,time:1};
}
function face(d,distance=1.9){
  const q=advanceGeo(d,Math.PI,distance);
  return walker(q,inverseGeo(q,d).heading);
}
const act=(k,f,a)=>k.run(f,a,k.snapshot().revision);
const craft=(k,f,recipe)=>act(k,f,{type:'craft',recipe});
const trade=(k,f,type,item='iron')=>act(k,f,{type,item});
const ok=r=>assert.equal(r.ok,true,r.message);
const no=r=>assert.equal(r.ok,false,r.message);
const source=walker(),deposit=fieldDeposits(source,newKit()).find(p=>p.metres>8);
const pick={type:'collect',id:deposit.id},foot=face(deposit);

test('Terrain · même filon, à portée, orienté et à pied uniquement',()=>{
  const storage=memory(),k=new FieldKit(storage);
  assert.deepEqual(fieldDeposits(source,k.snapshot()),fieldDeposits({...source,heading:1},newKit()));
  for(const f of [source,undefined,{...foot,heading:foot.heading+Math.PI},{...foot,ship:null},
    {...foot,onFoot:false},{...foot,recall:{}},{...foot,agl:1},{...foot,altitude:foot.altitude+.5},
    {...foot,ship:deposit},{...foot,ship:{...foot,heading:1}},walker({lat:0,lon:-30})])no(act(k,f,pick));
  no(act(k,foot,{...pick,id:'0.0'}));
  assert.deepEqual(k.snapshot(),newKit());
  ok(act(k,foot,pick));
  const resumed=new FieldKit(storage);
  assert.equal(total(resumed.snapshot().bag),5);
  assert.equal(resumed.snapshot().bag[deposit.material],newKit().bag[deposit.material]+2);
  no(act(resumed,foot,pick));
  assert(!fieldDeposits(foot,resumed.snapshot()).some(x=>x.id===deposit.id));
});

test('Terrain · les deux écritures de l’antiméridien retrouvent les mêmes filons',()=>{
  const keys=lon=>fieldDeposits(walker({lat:67,lon}),newKit()).map(p=>p.id).sort();
  const ids=keys(180);
  assert(ids.length>0);
  assert.deepEqual(ids,keys(-180));
  assert.equal(new Set(ids).size,ids.length);
});

test('Terrain · un mur OSM entre le chasseur et le gisement interrompt le prélèvement',t=>{
  const k=new FieldKit(memory());
  const {lat,lon}=advanceGeo(foot,foot.heading,.9);
  const x=.000009,y=.0000016;
  const ring=[[lon-x,lat-y],[lon+x,lat-y],[lon+x,lat+y],[lon-x,lat+y]];
  const id='kit-wall';
  localRegions.set(id,{id,name:id,bounds:[9.499,24.299,9.501,24.301],origin:[9.5,24.3],
    buildings:[{id,height:4,ring,holes:[]}],parks:[],water:[],trees:[],roads:[]});
  t.after(()=>localRegions.delete(id));
  assert(fieldDeposits(foot,k.snapshot()).some(x=>x.id===deposit.id));
  const result=act(k,foot,pick);
  no(result);assert.match(result.message,/ligne de vue/);
  localRegions.delete(id);
  ok(act(k,foot,pick));
});

test('Paquetage · plein, place résiduelle et extracteur amélioré',()=>{
  const state=newKit();state.bag.iron=11;
  const k=new FieldKit(memory(state));
  no(act(k,foot,pick));assert.equal(k.snapshot().depleted.length,0);
  ok(trade(k,foot,'discard'));ok(act(k,foot,pick));assert.equal(total(k.snapshot().bag),12);
  const c=new FieldKit(memory({...newKit(),bag:{iron:5,quartz:2,carbon:3}}));
  no(craft(c,foot,'pack'));no(act(c,face(deposit,4),pick));
  ok(craft(c,undefined,'pack'));ok(craft(c,undefined,'extractor'));
  assert.equal(capacity(c.snapshot()),20);assert.equal(reach(c.snapshot()),4.5);
  ok(act(c,face(deposit,4),pick));assert.equal(total(c.snapshot().bag),3);
});

test('Sites · installation, atelier et coffre persistants à portée, démontage protégé',()=>{
  const storage=memory({...newKit(),bag:{iron:5,quartz:5,carbon:2}}),k=new FieldKit(storage);
  no(craft(k,undefined,'beacon'));no(craft(k,source,'post'));
  ok(craft(k,source,'beacon'));no(craft(k,source,'beacon'));
  no(trade(k,source,'store'));ok(craft(k,source,'post'));
  const recycle={type:'recycle',id:k.snapshot().sites[0].id};
  ok(craft(k,source,'cell'));ok(trade(k,source,'store'));
  no(act(k,source,recycle));no(trade(k,walker(advanceGeo(source,0,9)),'take'));
  const reloaded=new FieldKit(storage);
  assert.equal(reloaded.snapshot().sites[0].stock.iron,1);
  ok(trade(reloaded,source,'take'));ok(act(reloaded,source,recycle));
  assert.equal(reloaded.snapshot().sites.length,0);
  assert.equal(reloaded.snapshot().bag.iron,2);
});

test('Contrats · preuves persistantes, annulation et récompense unique au hangar',()=>{
  const k=new FieldKit(memory());
  const accept=order=>act(k,undefined,{type:'accept',order}),deliver={type:'deliver'};
  ok(accept('survey'));no(accept('repair'));no(act(k,undefined,deliver));
  ok(act(k,foot,pick));ok(craft(k,source,'beacon'));
  no(act(k,source,deliver));ok(act(k,undefined,deliver));
  no(act(k,undefined,deliver));no(accept('survey'));ok(accept('repair'));
  assert.equal(k.snapshot().ore,2);assert.equal(k.snapshot().cells,2);
  ok(act(k,undefined,{type:'cancel'}));
  const relay=new FieldKit(memory({...newKit(),bag:{iron:5,quartz:4,carbon:1},active:'relay'}));
  ok(craft(relay,source,'beacon'));ok(craft(relay,source,'post'));
  assert(!readyOrder(relay.snapshot(),'relay'));
  ok(craft(relay,walker(advanceGeo(source,.5,130)),'beacon'));ok(act(relay,undefined,deliver));
  const repair=new FieldKit(memory({...newKit(),bag:{iron:3,quartz:0,carbon:2},active:'repair',cells:6}));
  no(act(repair,undefined,deliver));assert.equal(total(repair.snapshot().bag),5);
  assert(repair.useCell());ok(act(repair,undefined,deliver));assert.equal(total(repair.snapshot().bag),0);
});

test('Troc et minage · limites, conversion de minerai et débit des cellules',()=>{
  const k=new FieldKit(memory());
  assert.equal(k.creditOre(-2),0);assert.equal(k.creditOre(2.5),0);
  no(trade(k,source,'sell'));ok(trade(k,undefined,'sell'));ok(trade(k,undefined,'buy','carbon'));
  assert.equal(k.snapshot().market.iron,10);assert.equal(k.snapshot().market.carbon,7);
  assert.equal(k.creditOre(57),57);assert.equal(k.creditOre(4),3);assert.equal(k.creditOre(1),0);
  no(act(k,source,{type:'refine'}));ok(act(k,undefined,{type:'refine'}));
  assert.equal(k.snapshot().ore,limits.ore-3);
  assert(k.useCell());assert(k.useCell());assert(!k.useCell());
});

test('Sauvegarde · écriture refusée, page concurrente et action périmée sans double dépense',()=>{
  const storage=memory(),a=new FieldKit(storage),b=new FieldKit(storage);
  let events=0;
  a.subscribe(()=>events++);
  assert(a.useCell());no(a.run(undefined,{type:'sell',item:'iron'},0));
  assert(!b.useCell());assert(b.warning);assert.deepEqual(b.snapshot(),newKit());
  storage.setItem=()=>{throw Error('quota');};
  assert.equal(a.creditOre(4),0);assert.equal(events,1);
  assert.deepEqual(new FieldKit(storage).snapshot(),a.snapshot());
});

test('Sauvegarde · rejette données invalides et préserve le fichier incompatible',()=>{
  assert(validKit(newKit()));
  for(const invalid of [{version:3},{ore:NaN},{bonus:1},{bag:{iron:-1,quartz:2,carbon:2}},
    {sites:[null]},{depleted:[deposit.id,deposit.id]},{depleted:['0.8888']},
    {active:'repair',completed:['repair']},{completed:['toString']}])assert(!validKit({...newKit(),...invalid}));
  const bad=memory({version:3}),raw=bad.getItem(),k=new FieldKit(bad);
  assert(k.warning);assert(k.useCell());assert.equal(bad.getItem(),raw);
});

test('Rendu · groupes réutilisés, masque, signal de balise et libération des géométries',t=>{
  const before=fieldKit().exportArchive();
  t.after(()=>fieldKit().importArchive(before,fieldKit().snapshot().revision));
  const view=new FieldObjects(),mesh=name=>view.root.getObjectByName(name);
  const veins=()=>view.root.children.filter(m=>m.name.startsWith('Filons'));
  const total=()=>veins().reduce((n,m)=>n+m.count,0),versions=()=>veins().map(m=>m.instanceMatrix.version);
  view.update(source);
  const count=total();
  assert(count>0);assert.equal(count,mesh('Repères').count*5);
  const version=versions();
  view.update(source);
  assert.deepEqual(versions(),version);
  view.update({...source,mask:false});assert.equal(mesh('Repères').count,0);
  ok(craft(fieldKit(),source,'beacon'));
  view.update({...source,onFoot:false});assert(mesh('Trépieds').count);
  assert.equal(total(),0);
  view.update({...source,onFoot:false,agl:700});assert(!view.root.visible);
  let disposed=0;
  for(const m of view.root.children)m.geometry.addEventListener('dispose',()=>disposed++);
  view.dispose();assert.equal(disposed,10);assert.equal(view.root.children.length,0);
});
