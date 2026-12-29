import assert from 'node:assert/strict';
import {game,idle,copy,orbit,approach} from './spee-missions.mjs';

const {wrap,distance,towards,neutral,missionJD,step,exoCommand,enlist,activeTrail,trailCue,trailBerth,
  trailWorlds,stage,trailAim,trailHand,trailTurn,ExoHuntSession,ArsenalSession,apron,deployed,
  isSpeeState,MISSION_BY_ID}=game;
export const worlds=trailWorlds.toSorted((a,b)=>MISSION_BY_ID[a.missionId].order-MISSION_BY_ID[b.missionId].order);

/** Play through the actual ground loop. The only shortcuts are the
 * navigation time step in high orbit and a rested crew per sortie.
 * No event, kill, waypoint, pickup, teleport or mission receipt is injected. */
export function sortie(id,previous,inspect=()=>{}){
  const world=worlds[id],s=orbit(world.bodyId);
  if(previous)s.provinces=copy(previous);
  assert.ok(enlist(s,world.missionId).ok);
  const c=approach(s),{site,e,loc,l}=c,h=new ExoHuntSession(null);
  const input=()=>({health:h.hunt.save.health,hidden:h.hunt.cloaked,high:e.perch?.lift??0,mask:true,
    safe:h.dodging,guard:!!h.hunt.guard&&h.hunt.save.tick<h.hunt.guard.until||!!h.hunt.tech.shield,busy:h.handsOccupied});
  trailBerth(s,false,100);
  const {p,t}=activeTrail(s),boss=t.boss,scoped=id>=3;
  let frames=0,last;
  function verify(tag){
    assert.ok(isSpeeState(copy(s)),t.mission+' · '+tag+' · '+t.ticks);
    inspect(tag,{s,p,t,h,e});
  }
  function hand(action){
    const text=trailHand(s,h,action,input());
    assert.ok(text,[action,t.ticks,stage(p,t),JSON.stringify(loc())].join(' '));
  }
  function tick(ctrl=idle,action){
    step(s,h.controls(ctrl,l));
    if(action)h.act(action);
    h.intercept=trailAim(s,input().high);
    Object.assign(l,h.step(l,missionJD(s),1/60,false,false,e.perch?{high:e.perch.lift}:undefined));s.space=l;
    const out=trailTurn(s,h,input());
    assert.ok(out&&!out.lost&&!h.turn.some(v=>v.type==='defeat'),t.mission+' · '+t.ticks);
    const key=stage(p,t);
    if(key!==last||out.save||frames%90===0)verify(key);
    last=key;
    assert.ok(++frames<12500,t.mission+' · '+key);
  }
  function wait(n){for(let i=0;i<n;i++)tick();}
  function aim(at,sprint=true){
    e.heading=wrap(site.origin.heading+towards(loc(),at));e.pitch=0;
    return {...neutral(),forward:1,sprint};
  }
  // Seek a clear step sideways around a pier while keeping the reticle
  // on the quarry. The terrain solver still has the last word.
  function skirt(q,ctrl){
    const here=loc(),dir=towards(here,q);
    if(distance(here,q)<1.02)return ctrl;
    const check=off=>{
      const to=r=>({x:here.x+r*Math.cos(dir+off),z:here.z+r*Math.sin(dir+off)});
      for(let d=.12;d<Math.min(distance(here,q),1.85);d+=.22)if(site.blocked(here,to(d),.48))return false;
      return true;
    };
    if(check(0))return {...ctrl,right:0};
    for(const a of [.31,.59,.78,1.05,1.314,1.57,1.89,2.1])for(const k of [-1,1])if(check(a*k)){
      return {...ctrl,forward:Math.cos(a),right:k*Math.sin(a),sprint:true};
    }
    return {...ctrl,forward:0,right:-1,sprint:true};
  }
  function walk(q,close=.3){
    for(let i=0;distance(loc(),q)>close;i++){
      assert.ok(i<1800,'Chemin bloqué à '+JSON.stringify(loc()));
      tick(aim(q,distance(loc(),q)>1.5));
    }
  }
  function chase(q,close=.85){
    for(let i=0;distance(loc(),q)>close;i++){
      assert.ok(i<1800,'Poursuite à '+JSON.stringify(loc()));
      tick(skirt(q,aim(q)));
    }
  }
  function foes(r){
    return p.force.map((q,i)=>({q,b:t.party[i]})).filter(v=>v.b.hp&&deployed(p,t,v.q)&&distance(v.b,loc())<r)
      .sort((a,b)=>distance(a.b,loc())-distance(b.b,loc()));
  }
  function medicine(x,z,before,after){
    chase({x,z});wait(before);h.act('heal');wait(after);
  }
  function fight(q){
    const target=q===boss,plan=target?p.boss:p.force[t.party.indexOf(q)];
    for(let i=0;q.hp>0;i++){
      assert.ok(i<3000,plan.id+' · '+q.hp);
      const ctrl=aim(q),d=distance(loc(),q),v=h.hunt.save,alert=target&&q.warn;
      let action;
      if(!h.handsOccupied&&i%3===0){
        const evade=alert&&(id===5||id===7);
        if(evade&&q.warn<=(id===5?12:15)&&v.tick>=h.hunt.nextDodge)action='dodge';
        else if(scoped&&target&&v.tick>=h.hunt.nextShot&&i<337&&d<15&&v.stamina>=22)action='launch';
        else if(v.charge>=32&&v.tick>=h.hunt.nextShot&&!boss.locked&&d<(scoped?13:10)&&
          (target||scoped&&v.charge>=(id===5||id===7?34:50)))action='plasma';
        else if(!(evade&&q.warn<=44&&(id===5||d<6))&&v.stamina>=(id===2?41:id===5&&target?45:19)&&d<(scoped?5.1:5.34))action='lance';
      }
      if(target&&id===2&&q.move==='pariah-purge'&&q.warn<14&&q.warn>3&&!h.handsOccupied)action='dodge';
      if(target&&scoped)e.pitch=Math.atan2(site.height(q.x,q.z)+q.lift+plan.height*.59-e.floor-1.58,d);
      else if(id>=5)e.pitch=Math.atan2(site.height(q.x,q.z)+(plan.y??0)+plan.height*.56-e.floor-1.58,d);
      else if(plan.y)e.pitch=Math.atan2(plan.y+plan.height*.5-1.58,d);
      const left=scoped&&loc().z>(id===6?-12.5:id>=5?-7.8:-4.38)&&loc().x<(id>=5?104:79);
      const side=left?-Math.sign(Math.cos(towards(loc(),q))):i%166<83?1:-1;
      if(id===2&&target&&q.move==='pariah-purge'&&q.warn>=12)tick({...ctrl,forward:-1,right:0});
      else if(id===2&&target&&loc().z<4.2){
        const ang=Math.PI/2-towards(loc(),q);
        tick({...ctrl,forward:Math.cos(ang),right:Math.sin(ang)},action);
      }else if(target&&scoped&&i<(id>=5?356:353)&&d<12)
        tick({...ctrl,forward:d>9?1:d<8?-1:0,right:Math.sin(i*.027)*.45},action);
      else if(d>(id===1||id===2?5.28:4.94))tick(skirt(q,ctrl),action);
      else tick({...ctrl,forward:d>(scoped?4.42:4.65)?1:d<(scoped?3.81:3.92)?-1:0,
        right:side*(scoped&&target?id===5?.63:id>=6?.82:1:.8),sprint:scoped&&target||d<3.5||boss.warn>0},action);
    }
  }
  tick();
  if(id===2){
    walk({x:28,z:0});hand('scan');
    walk({x:34,z:0});walk({x:36,z:-3.67});walk({x:47,z:-3.67});hand('scan');
    walk({x:52,z:0});walk({x:64,z:0});hand('scan');
  }else for(const [i,a] of p.traces.entries()){
    if(id>=5&&i===2){walk({x:51.6,z:-3.2});walk({x:a.x-4.8,z:-3.2});}
    else walk({x:a.x-(i===1?4.8:2),z:0});
    if(i===1&&id!==1){walk({x:a.x-4.8,z:-2.66});walk({x:a.x-.5,z:-2.66});}
    hand('scan');assert.notEqual(t.traces[i],null);
    if(i===1)walk({x:a.x+.9,z:id>=5?-2.89:0});
  }
  if(scoped){
    const kit=new ArsenalSession(null);assert.ok(kit.choose('ranged','scoped-gun'));h.kit=kit.kit;
  }
  while(t.kills.length<p.hunt){
    const team=foes(80);
    const enemy=team.find(v=>(id<5||v.b.z<0)&&v.b.x>=(scoped?49:62)&&v.b.brain.mode!=='flee')??team[0];
    assert.ok(enemy);fight(enemy.b);
    if(id>=5&&t.kills.length===3&&h.hunt.save.health<67){
      if(id===6)medicine(83,-14,34,323);else medicine(48,-12,32,333);
    }
  }
  if(id===4)medicine(73,-12,36,335);
  else if(id>=5)medicine(id===7?48:74,-10,36,id===5?379:335);
  if(scoped){chase({x:83,z:-3.7});walk({x:83,z:0});}
  else if(id)walk({x:loc().x,z:0});
  for(const a of p.relics){walk({x:a.x+.08,z:a.z});hand('interact');}
  const lo=p.boss.lo;
  if(id===2){
    walk({x:100,z:0});chase({x:lo,z:6});wait(15);chase({x:boss.x-2,z:5.8});
  }else if(!scoped){
    walk({x:lo,z:0});wait(id?115:60);chase(boss,id?5:7.8);
  }else{
    if(id===3){
      for(const y of foes(21).filter(o=>o.q.id.includes('territorials')))if(y.b.hp)fight(y.b);
      medicine(lo-10,-10,5,352);chase({x:lo+4,z:-11});
    }else{
      const z=id===5?-17:-11;
      h.toggleVeil();chase(id===4?{x:95,z:13}:{x:109,z});wait(75);
      chase(id===4?{x:lo+17,z:14}:{x:lo+(id===6?19:23),z});h.toggleVeil();
    }
    chase(boss,9);
  }
  trailHand(s,h,'scan',input());fight(boss);
  const hands=()=>{for(let i=0;i<60&&h.handsOccupied;i++)tick();};
  if(id===2){
    chase({x:118,z:6});chase({x:118,z:-4});
    for(const q of p.consoles){chase(q,1.43);wait(3);hands();hand('interact');tick();}
  }
  for(let i=0;i<8;i++){const near=foes(10)[0];if(!near)break;fight(near.b);}
  chase(boss,1.3);hands();hand('interact');assert.ok(t.ritual);
  while(t.ritual){
    const r=t.ritual;
    if(r.phase==='cue'&&r.cueElapsedSeconds>.29)trailCue(t,r.sequence[r.cueIndex]);
    tick();
  }
  assert.notEqual(t.claim,null);
  wait(id===2?175:id===7?168:180);
  if(id<2)walk({x:boss.x+1,z:0});
  else h.toggleVeil();
  if(id===7)chase({x:162,z:-12});
  while(t.landed===null)tick();
  if(id===2)chase({x:148,z:6},1.89);
  if(id<2)walk(p.extraction);else chase(p.extraction);
  hand('interact');assert.notEqual(t.signal,null);
  walk({x:apron(p).x-10,z:0});
  assert.ok(exoCommand(l,'interact'));trailBerth(s,true,h.hunt.save.health);
  assert.notEqual(t.aboard,null);verify('boarding');
  assert.ok(exoCommand(l,'land'));
  for(let i=0;i<2000&&l.exo;i++)step(s,idle);
  assert.ok(!l.exo);verify('orbit');
  assert.equal(s.provinces.trails.result,'success');
  return s;
}
