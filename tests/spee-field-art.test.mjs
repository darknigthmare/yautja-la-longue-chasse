import test from 'node:test';
import assert from 'node:assert/strict';
import {fileURLToPath} from 'node:url';
import {build} from 'esbuild';

const packed=await build({stdin:{resolveDir:fileURLToPath(new URL('../app/game/spee/',import.meta.url)),contents:`
  export {Matrix4,Vector3,Group} from 'three';
  export {fieldAtlas} from './fieldAtlas';
  export {fieldLayout,fieldBand} from './fieldLayout';
  export {fieldArt} from './FieldMeshes';
  export {obstructed} from './fieldSight';
  export {alignSite,disposeField,FieldView} from './FieldView';
  export {FieldFigures} from './FieldFigures';
  export {wanderer} from './FieldWander';
  export {makeTerrain} from './exoTerrain';
  export {localChart} from './ExoGround';
  export {STAR_SYSTEMS} from './starCatalog';
  export {order,bake,receive} from './shapeLibrary';
  export {contactPlan,newContact} from './fieldActors';
  export {PLANETARY_FAUNA_SITES_V4,planetaryFaunaEncountersV4,initialPlanetaryFaunaV4} from '../systems/planetaryFaunaV4';
`},write:false,bundle:true,platform:'node',format:'esm',footer:{js:'//# sourceURL=spee-field-view.mjs'}});
const {Matrix4,Vector3,fieldAtlas,fieldLayout,fieldBand,fieldArt,obstructed,alignSite,disposeField,FieldView,FieldFigures,wanderer,makeTerrain,
  localChart,STAR_SYSTEMS,order,bake,receive,contactPlan,newContact,PLANETARY_FAUNA_SITES_V4,planetaryFaunaEncountersV4,
  initialPlanetaryFaunaV4}=await import('data:text/javascript;base64,'+Buffer.from(packed.outputFiles[0].contents).toString('base64'));

const sites=STAR_SYSTEMS.flatMap(s=>s.bodies.flatMap(body=>fieldAtlas(body)?.sites.map(site=>({site,body}))??[]));

test('Ancrage géocentrique du décor et de ses deux voies, même après déplacement de l’origine flottante',()=>{
  let count=0;
  for(const {site:u,body} of sites){
    const terrain=makeTerrain(body),v=u.survey;
    const points=[[0,0],[u.end-5,0]];
    if(v)points.push([v.evidence,fieldBand],[v.evidence,-fieldBand],[v.cache,0]);
    for(const where of [u.origin,u.point(u.end,18),u.point(-652,-98)]){
      const chart=localChart(where,terrain),m=alignSite(u,chart,new Matrix4());
      for(const [x,z]of points){
        const expected=chart.position(u.point(x,z)),local=new Vector3(x,u.height(x,z)-u.origin.level,z);
        const err=expected.distanceTo(local.applyMatrix4(m));
        assert.ok(err<.024,u.id+' · '+err+' m');
        count++;
      }
    }
  }
  assert.equal(count,1848);
});
test('Un couvert est solide pour la caméra, le seuil reste libre dans les deux sens',()=>{
  const {site:g,body}=sites.find(({site})=>site.roof),u=g.survey;
  const terrain=makeTerrain(body),p=g.point(u.fork+6,0),chart=localChart(p,terrain);
  const view=new FieldView();
  view.update({...p,onFoot:true},chart,0,undefined,0,.016,false);
  const foot=chart.position(p),above=new Vector3(0,13,0);
  view.clip(foot,above);assert.ok(above.y<u.roof.bottom);
  const m=alignSite(g,chart,new Matrix4());
  const lane=new Vector3(-1,0,0).transformDirection(m).multiplyScalar(11);
  lane.y=1.96;
  const before=lane.clone();view.clip(foot,lane);assert.ok(before.distanceTo(lane)<.001);
  view.update({...p,onFoot:true},chart,1380,undefined,0,10,false);
  assert.equal(view.root.visible,false);view.dispose();
});
test('Relais en mémoire · douze milieux, transfert de la géométrie, deux niveaux de détail et restitution des tampons',()=>{
  const seen=new Set(),full=process.env.SPEE_V34_ALL==='1';
  let count=0;
  for(const {site} of sites){
    const key=site.terrain+'/'+(site.mission?'mission':site.roof?'indoor':'open');
    if(!full&&seen.has(key))continue;
    seen.add(key);
    const layout=fieldLayout(site);
    const data=bake(order({cast:site.id,style:'site',layout:structuredClone(layout)}));
    assert.ok(data.bytes>0&&data.bytes<=4*1024*1024,site.id+' · '+data.bytes);
    const parts=receive(structuredClone(data.data,{transfer:data.transfers}));
    assert.ok(data.transfers.every(b=>b.byteLength===0));
    const near=fieldArt(layout,parts),far=fieldArt(layout);
    for(const [j,g]of [near,far].entries()){
      assert.ok(g.children.length<=2);
      let verts=0,released=0;
      g.traverse(o=>{
        if(!o.isMesh)return;
        const geo=o.geometry;
        verts+=geo.attributes.position.count;
        assert.ok(geo.attributes.position.array.every(Number.isFinite));
        geo.addEventListener('dispose',()=>released++);
      });
      const n=g.children.length;
      disposeField(g);
      assert.equal(released,n);
      assert.ok(verts>0&&verts<(j?5000:110000),key+' · '+verts);
    }
    count++;
  }
  assert.equal(new Set(sites.map(({site})=>site.terrain)).size,12);
  if(full)assert.equal(count,128);
});
test('Les six silhouettes du carnet avancent, arment puis tombent. Les trois animaux respectent les volumes V4',()=>{
  const kinds=new Map();
  for(const {regionId:r} of PLANETARY_FAUNA_SITES_V4){
    const b=r.replace(/-region-[123]$/,'');
    const start=initialPlanetaryFaunaV4(b,r);
    for(const [i,p]of planetaryFaunaEncountersV4(b,r).entries())kinds.set(p.rosterId,contactPlan(p,start[i],160,i,1));
  }
  assert.equal(kinds.size,6);
  const list=[...kinds.values()];
  let n=0;
  for(const p of list){
    if(p.ranged||p.kind==='common--bad-blood-scout')continue;
    const {mesh,pose}=wanderer(p.kind,p.height,p.width);
    const span=mesh.geometry.boundingBox.getSize(new Vector3()).multiply(mesh.scale);
    assert.ok(Math.abs(span.y-p.height)<1e-6&&Math.abs(span.x-p.width)<1e-6);
    assert.ok(mesh.skeleton.bones.length>=20);
    const anim=[];
    for(const x of [0,.5,1.12]){
      pose(x,8*x,1,x,0,0,0);
      mesh.updateMatrixWorld(true);mesh.skeleton.update();
      assert.ok(mesh.skeleton.boneMatrices.every(Number.isFinite));
      anim.push(mesh.skeleton.boneMatrices.slice());
    }
    assert.notDeepEqual(anim[0],anim[2]);
    mesh.geometry.dispose();mesh.material.dispose();mesh.skeleton.dispose();n++;
  }
  assert.equal(n,3);
  const crowd=new FieldFigures(),contacts=list.map(newContact);
  const q={plan:{contacts:list},w:{run:'qa',contacts,stamps:[]},pilot:{x:0,z:0}};
  const show=()=>crowd.update(q,()=>0,1.25,1/60);
  show();assert.equal(crowd.root.children.filter(g=>g.visible).length,0);
  q.w.stamps.push({});show();
  assert.equal(crowd.root.children.filter(g=>g.isGroup&&g.visible).length,6);
  for(const state of ['warn','recover','down']){
    contacts.forEach(a=>Object.assign(a,{state,timer:state==='down'?0:19,hp:state==='down'?0:a.hp}));
    show();crowd.root.updateMatrixWorld(true);
    crowd.root.traverse(o=>assert.ok(o.matrixWorld.elements.every(Number.isFinite)));
  }
  crowd.dispose();assert.equal(crowd.root.children.length,0);
});

test('Réserves · la caméra suit les traverses fines des passerelles reçues du worker',()=>{
  let worlds=0,probes=0;
  for(const {site} of sites){
    if(!site.mission)continue;
    const packet=bake(order({cast:site.id,style:'site',layout:fieldLayout(site)}));
    const pieces=receive(structuredClone(packet.data,{transfer:packet.transfers}));
    const g=pieces.find(p=>p.userData.sight),pos=g.attributes.position;
    assert.ok(g.userData.sight.length<pos.count);
    assert.ok(!obstructed(g,new Vector3(-350,850,77),1));
    const v=new Vector3(),u=new Vector3(),d=new Vector3();
    for(let i=0;i<pos.count-2;i+=333){
      v.fromBufferAttribute(pos,i);u.fromBufferAttribute(pos,i+1);d.fromBufferAttribute(pos,i+2);
      v.add(u).add(d).multiplyScalar(1/3);
      assert.ok(obstructed(g,v,.001),site.id+' #'+i);
      probes++;
    }
    for(const piece of pieces)piece.dispose();
    worlds++;
  }
  assert.equal(worlds,8);assert.ok(probes>600);
});
