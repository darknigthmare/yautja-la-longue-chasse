import test from 'node:test';
import assert from 'node:assert/strict';
import {createTerrain} from '../app/game/spee/terrainModel.ts';
import {excavateSolar,solarReading,validSolarCuts,PIT_RADIUS} from '../app/game/spee/solarExcavation.ts';
import {galleryWorld,galleryFront,galleryLength,DEPTH,RAMP} from '../app/game/spee/gallery.ts';
import {SOLID_IDS,worldSite,sitePosition} from '../app/game/spee/worlds.ts';

const near=(a,b,tol=1e-6)=>assert.ok(Math.abs(a-b)<tol,a+' vs '+b);
function astronaut(m,x=16,z=23){
  return {siteId:m.site.id,phase:'foot',insertion:'ship',ship:{x:0,z:0,y:0},supply:100,mask:true,
    charge:100,vertical:0,player:{x,y:m.height(x,z),z},yaw:Math.PI};
}
function under(m,g,d,t=0){
  const {x,z}=galleryWorld(g,d,t);
  return {x,z,y:m.nativeHeight(x,z)-DEPTH};
}

for(const id of SOLID_IDS){
  test(id+' · four pit depths, rock removal and a walkable second floor',()=>{
    const site=worldSite(id,-16.3,179.99999),m=createTerrain(site);
    const s=astronaut(m),x=16,z=29.5;
    const ground=m.height(x,z),edge=m.height(x+PIT_RADIUS,z);
    for(let i=1;i<=4;i++){
      assert.equal(excavateSolar(s,m),'');
      near(ground-m.height(x,z),1.2*i);
      near(ground-m.floor(x,z),1.2*i);
      near(m.height(x+PIT_RADIUS,z),edge);
      assert.equal(m.landing(x,z),'Chantier d’extraction');
      assert.ok(validSolarCuts(s.solarCuts));
      assert.ok(solarReading(s,m).includes(i+'/4'));
    }
    assert.ok(excavateSolar(s,m));
    assert.equal(s.charge,84);
    const saved=structuredClone(s.solarCuts);
    m.setCuts();
    near(m.height(x,z),ground);
    m.setCuts(saved);
    near(m.height(x,z),ground-4.8);
    assert.ok(m.features.every(f=>Math.hypot(f.x-x,f.z-z)>=PIT_RADIUS+f.radius));
    assert.ok(excavateSolar(s,m,'tunnel'),'refuse intersecting digs');
    s.player={x:-16,z:23,y:m.height(-16,23)};
    assert.equal(excavateSolar(s,m,'tunnel'),'');
    const g=s.solarCuts[1].gallery;
    const p=under(m,g,16),roof=m.nativeHeight(p.x,p.z);
    near(m.floor(p.x,p.z,p.y),p.y);
    near(m.floor(p.x,p.z,roof),roof);
    near(m.ceiling(p.x,p.z,p.y),p.y+3.5);
    assert.equal(m.ceiling(p.x,p.z,roof),Infinity);
    assert.ok(!m.blocked(p.x,p.z,p.y));
    assert.ok(m.blocked(p.x,p.z,p.y+2));
    assert.ok(!m.visiblePoint({...p,y:p.y+1},{...p,y:roof+2}));
    assert.ok(!m.excavation.canMove(p,p.x+2.2,p.z));
    assert.ok(!m.excavation.canMove(p,p.x,g.z+galleryFront(g)));
    const ramp=galleryWorld(g,RAMP/2,0);
    near(m.height(ramp.x,ramp.z),m.nativeHeight(ramp.x,ramp.z)-DEPTH/2);
    assert.equal(m.landing(0,0),null);
  });
}

test('A collapse never entombs the pilot, a cleared face reopens and excavation stops at six sections',()=>{
  const m=createTerrain(worldSite('mars',2,45)),s=astronaut(m);
  const gallery=()=>s.solarCuts[0].gallery;
  assert.equal(excavateSolar(s,m,'tunnel'),'');
  s.player=under(m,gallery(),galleryLength(gallery())-1);
  assert.ok(excavateSolar(s,m,'collapse'));
  s.player=under(m,gallery(),RAMP);
  assert.equal(excavateSolar(s,m,'collapse'),'');
  assert.ok(gallery().blocked);
  const charge=s.charge;
  assert.ok(excavateSolar(s,m,'collapse'));
  assert.ok(gallery().blocked);
  assert.equal(s.charge,charge);
  assert.equal(excavateSolar(s,m,'dig'),'');
  for(let i=2;i<=6;i++){
    s.player=under(m,gallery(),galleryFront(gallery())-1.6);
    assert.equal(excavateSolar(s,m,'tunnel'),'');
    assert.equal(gallery().sections,i);
    assert.equal(gallery().blocked,i===3||i===5);
    if(gallery().blocked){
      const rock=under(m,gallery(),galleryLength(gallery())-1);
      assert.ok(m.floor(rock.x,rock.z,rock.y)>rock.y+5);
      assert.equal(excavateSolar(s,m,'dig'),'');
      near(m.floor(rock.x,rock.z,rock.y),rock.y);
    }
  }
  assert.equal(galleryLength(gallery()),54);
  s.player=under(m,gallery(),53);
  assert.ok(excavateSolar(s,m,'tunnel'));
  assert.ok(!gallery().blocked);
  assert.equal(gallery().sections,6);
});

test('Persistent metres survive a polar origin shift and remain isolated by body',()=>{
  const site=worldSite('moon',89.99999,179.99999);
  const m=createTerrain(site),s=astronaut(m);
  s.yaw=0;
  assert.equal(excavateSolar(s,m),'');
  const p=s.solarCuts[0].pit;
  const centre=sitePosition(site,{...p,y:0});
  const nearby=worldSite('moon',centre.lat,centre.lon);
  const moved=createTerrain(nearby,s.solarCuts);
  const transformed=moved.excavation.pits[0];
  assert.ok(Math.hypot(transformed.x,transformed.z)<.2);
  near(moved.excavation.pitDepth(transformed.x,transformed.z),1.2);
  assert.equal(createTerrain(worldSite('mars',centre.lat,centre.lon),s.solarCuts).excavation.pits.length,0);
});

test('Earth, untrusted saves, protected zones and insufficient power cannot authorize a cut',()=>{
  const m=createTerrain(worldSite('mars',0,30)),s=astronaut(m);
  const pit={x:22,z:31,level:2};
  const gallery={x:15,z:14,heading:1,sections:1,blocked:false};
  const site=m.site.id;
  assert.ok(validSolarCuts([{site,pit},{site,gallery}]));
  for(const entry of [null,{},[],{site:'earth',pit},{site:'earth@0,0',gallery},{site:'mars@-91,0',pit},
    {site,pit:{...pit,level:1.2}},{site,pit:{...pit,x:Infinity}},{site,pit:{...pit,z:349}},
    {site,pit:{...pit,y:5}},{site,gallery:{...gallery,heading:NaN}},{site,gallery:{...gallery,sections:7}},
    {site,gallery:{...gallery,blocked:1}},{site,pit,gallery}])assert.equal(validSolarCuts([entry]),false);
  assert.ok(!validSolarCuts([{site,pit},{site,pit}]));
  assert.ok(!validSolarCuts(Array.from({length:33},(_,i)=>({site,pit:{...pit,x:i*15-240}}))));
  assert.ok(!validSolarCuts(Array.from({length:17},(_,i)=>({site,gallery:{...gallery,x:i*30-240}}))));
  const earth=createTerrain({...m.site,id:'earth',bodyId:'earth'},[{site,pit}]);
  assert.equal(earth.excavation,null);
  assert.equal(earth.setCuts([{site,pit}]),false);
  for(const action of ['dig','tunnel','collapse'])assert.ok(excavateSolar(astronaut(earth),earth,action));
  assert.ok(excavateSolar(astronaut(m,0,2),m));
  assert.ok(excavateSolar(astronaut(m,0,31.5),m));
  s.charge=1;
  assert.ok(excavateSolar(s,m));
  assert.equal(s.charge,1);
  assert.equal(s.solarCuts,undefined);
});

test('free bore under Mars preserves the site height and charges once per edit',()=>{
  const m=createTerrain(worldSite('mars',2,45)),s=astronaut(m);
  assert.ok(excavateSolar(s,m,'carve'));
  assert.equal(excavateSolar(s,m,'tunnel'),'');
  const g=s.solarCuts[0].gallery;
  s.player=under(m,g,galleryLength(g)-.8);
  assert.equal(excavateSolar(s,m,'carve'),'');
  assert.equal(s.charge,88);
  assert.ok(validSolarCuts(structuredClone(s.solarCuts)));
  const p=under(m,g,galleryLength(g)+2);
  near(m.floor(p.x,p.z,p.y),p.y);
  near(m.floor(p.x,p.z,p.y+DEPTH),p.y+DEPTH);
  assert.equal(m.excavation.canMove(s.player,p.x,p.z),true);
  s.player=p;
  assert.equal(excavateSolar(s,m,'carve'),'');
  assert.equal(excavateSolar(s,m,'collapse'),'');
  const wall=under(m,g,galleryLength(g)+5.2);
  assert.equal(m.excavation.canMove(p,wall.x,wall.z),false);
  assert.ok(validSolarCuts(structuredClone(s.solarCuts)));
  assert.equal(excavateSolar(s,m,'dig'),'');
  assert.equal(m.excavation.canMove(p,wall.x,wall.z),true);
  assert.equal(s.charge,76);
  const forged=structuredClone(s.solarCuts);
  forged[0].gallery.volume.strokes[0]=-1;
  assert.equal(validSolarCuts(forged),false);
  const earth={...m,site:{...m.site,bodyId:'earth'}};
  assert.ok(excavateSolar(s,earth,'carve'));
});

test('Mars · liaison des deux fronts, traversée, coût et reprise sous la voûte',()=>{
  const site=worldSite('mars',2,45),m=createTerrain(site),s=astronaut(m);
  assert.equal(excavateSolar(s,m,'tunnel'),'');
  const g=s.solarCuts[0].gallery;
  s.player=under(m,g,17);s.pitch=1;
  const before=s.solarCuts;
  s.charge=13;
  assert.ok(excavateSolar(s,m,'tunnel'));
  assert.equal(s.solarCuts,before);
  s.charge=100;
  assert.equal(excavateSolar(s,m,'tunnel'),'');
  assert.equal(s.charge,86);
  const saved=JSON.parse(JSON.stringify(s.solarCuts));
  assert.ok(validSolarCuts(saved));
  assert.deepEqual(saved.map(c=>c.gallery.link),[1,0]);
  m.setCuts(saved);
  assert.match(solarReading(s,m),/reliées/);
  let p=s.player;
  for(let d=17.125;d<=34;d+=.125){
    const q=under(m,g,d);
    assert.ok(m.excavation.canMove(p,q.x,q.z),'traversée en '+d);
    near(m.floor(q.x,q.z,q.y),q.y);
    near(m.ceiling(q.x,q.z,q.y),q.y+3.5);
    assert.ok(!m.blocked(q.x,q.z,q.y));
    near(m.floor(q.x,q.z,q.y+DEPTH),q.y+DEPTH);
    p=q;
  }
  const blocked=structuredClone(saved);
  blocked.push({site:site.id,pit:{...galleryWorld(g,23,0),level:1}});
  assert.equal(validSolarCuts(blocked),false);
  delete saved[1].gallery.link;
  assert.equal(validSolarCuts(saved),false);
  delete saved[0].gallery.link;
  assert.equal(validSolarCuts(saved),true);
  s.solarCuts=structuredClone(saved);
  assert.equal(excavateSolar(s,m,'tunnel'),'');
  assert.equal(s.solarCuts.length,2);
  assert.equal(s.charge,79);
});

test('Mars · carrefour à quatre accès et éboulement du raccord dégagé depuis le côté opposé',()=>{
  const site=worldSite('mars',2,45),m=createTerrain(site),s=astronaut(m,-90);
  assert.equal(excavateSolar(s,m,'tunnel'),'');
  const g=s.solarCuts[0].gallery;
  s.player=under(m,g,17);s.pitch=1;
  assert.equal(excavateSolar(s,m,'tunnel'),'');
  s.pitch=0;
  for(const sign of [-1,1]){
    s.player=under(m,g,15.5);s.yaw=sign*Math.PI/2;
    assert.equal(excavateSolar(s,m,'tunnel'),'');
    const before=s.solarCuts;
    assert.ok(excavateSolar(s,m,'tunnel'));
    assert.equal(s.solarCuts,before);
    let p=s.player;
    for(let i=1;i<=360;i++){
      const lateral=(i>180?360-i:i)*.125;
      const q=galleryWorld(g,15.5,-sign*lateral);
      assert.ok(m.excavation.canMove(p,q.x,q.z),'traversée en '+lateral);
      const y=m.floor(q.x,q.z,p.y);
      assert.ok(Math.abs(y-p.y)<.36);
      if(!lateral||lateral<9)near(m.nativeHeight(q.x,q.z)-y,DEPTH);
      if(lateral>21.4)near(y,m.nativeHeight(q.x,q.z));
      if(lateral>12&&lateral<18){
        assert.ok(m.excavation.near(q,.01,true));
        assert.ok(m.landing(q.x,q.z));
      }
      p={...q,y};
    }
    near(p.y,s.player.y);
  }
  assert.deepEqual(s.solarCuts[0].gallery.wings,[1,-1]);
  assert.match(solarReading(s,m),/4 accès/);
  const old=structuredClone(s.solarCuts);
  s.yaw=Math.PI;s.player=under(m,g,17);
  assert.equal(excavateSolar(s,m,'collapse'),'');
  assert.equal(s.solarCuts[0].gallery.slide,1);
  assert.equal(s.solarCuts[1].gallery.slide,3);
  assert.equal(s.charge,61);
  const saved=JSON.parse(JSON.stringify(s.solarCuts));
  assert.ok(validSolarCuts(saved));
  m.setCuts(saved);
  const wall=under(m,g,21.25),edge=under(m,g,20);
  assert.ok(m.excavation.occludes(wall.x,wall.z,wall.y+1));
  assert.equal(m.excavation.canMove(edge,edge.x,edge.z+.16),false);
  assert.match(solarReading(s,m),/Gravats/);
  assert.ok(excavateSolar(s,m,'collapse'));
  s.player=under(m,g,25);s.solarCuts=saved;
  assert.equal(excavateSolar(s,m,'dig'),'');
  assert.deepEqual(s.solarCuts,old);
  assert.equal(s.charge,58);
  assert.ok(!m.excavation.occludes(wall.x,wall.z,wall.y+1));
  for(const change of [g=>g.wings=[-1,-1],g=>g.wings=[0],g=>g.wings=[2],g=>g.wings=[],g=>g.slide=1,g=>g.slide=0]){
    const bad=structuredClone(old);
    change(bad[0].gallery);
    assert.equal(validSolarCuts(bad),false);
  }
  const bad=structuredClone(old);
  bad.push({site:site.id,pit:{...galleryWorld(g,15.5,16),level:1}});
  assert.equal(validSolarCuts(bad),false);
});

test('Mars · boucle de quatre galeries, détour souterrain après effondrement puis réouverture',()=>{
  const site=worldSite('mars',2,45),m=createTerrain(site),s=astronaut(m,-90);
  for(const x of [-90,-65]){
    Object.assign(s,{player:astronaut(m,x).player,pitch:0,yaw:Math.PI});
    assert.equal(excavateSolar(s,m,'tunnel'),'');
    const g=s.solarCuts.at(-1).gallery;
    s.player=under(m,g,17);s.pitch=1;
    assert.equal(excavateSolar(s,m,'tunnel'),'');
  }
  const [g,h]=s.solarCuts.map(c=>c.gallery);
  for(const axis of [g,h]){
    s.player=under(m,axis,15.5);s.yaw=Math.PI/2;s.pitch=0;
    const before=s.solarCuts,charge=s.charge;
    s.charge=8;
    assert.match(excavateSolar(s,m,'carve'),/Charge/);
    assert.equal(s.solarCuts,before);s.charge=charge;
    assert.equal(excavateSolar(s,m,'carve'),'');
    assert.ok(excavateSolar(s,m,'carve'));
    assert.equal(s.charge,charge-9);
  }
  assert.match(solarReading(s,m),/4 accès · Boucles 1/);
  const old=structuredClone(s.solarCuts);
  s.yaw=Math.PI;s.player=under(m,g,17);
  assert.equal(excavateSolar(s,m,'collapse'),'');
  assert.match(solarReading(s,m),/4 accès · Sortie/);
  assert.ok(!m.excavation.canMove(under(m,g,20),-90,46.25));
  function line(x,z){
    const from=s.player,n=Math.ceil(Math.hypot(x-from.x,z-from.z)/.15);
    for(let i=1;i<=n;i++){
      const p={x:from.x+(x-from.x)*i/n,z:from.z+(z-from.z)*i/n};
      assert.ok(m.excavation.canMove(s.player,p.x,p.z),'liaison bloquée en '+JSON.stringify(p));
      const y=m.floor(p.x,p.z,s.player.y);
      near(y+DEPTH,m.nativeHeight(p.x,p.z));
      assert.ok(!m.blocked(p.x,p.z,y));
      assert.ok(m.ceiling(p.x,p.z,y)-y>2.1);
      s.player={...p,y};
    }
  }
  line(-90,41.5);line(-77.5,41.5);
  s.solarCuts=JSON.parse(JSON.stringify(s.solarCuts));assert.ok(validSolarCuts(s.solarCuts));m.setCuts(s.solarCuts);
  assert.ok(m.excavation.near(s.player,1)&&!m.excavation.near(s.player,1,true));
  assert.ok(!m.excavation.canMove(s.player,s.player.x,s.player.z+2.2));
  line(-65,41.5);line(-65,57.5);line(-90,57.5);line(-90,51);
  assert.equal(excavateSolar(s,m,'dig'),'');
  assert.deepEqual(s.solarCuts,old);
  assert.match(solarReading(s,m),/Boucles 1/);
  for(const change of [g=>delete g.ties,g=>g.ties[0][1]=0,g=>g.ties[0][2]=0,g=>g.ties.push(g.ties[0]),g=>g.wings=[g.ties[0][0]]]){
    const bad=structuredClone(old);
    change(bad[0].gallery);
    assert.equal(validSolarCuts(bad),false);
  }
  const pit=structuredClone(old);
  pit.push({site:site.id,pit:{x:-76,z:41.5,level:1}});
  assert.equal(validSolarCuts(pit),false);
});
