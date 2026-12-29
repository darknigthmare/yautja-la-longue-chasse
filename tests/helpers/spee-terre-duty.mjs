import assert from 'node:assert/strict';
import {game as g,idle,copy} from './spee-missions.mjs';

export const opening=['01A','01C','02A','02B','06C','09C','10C','12C','14C','16A','18C','03A'];
export function qualification(codes=opening){
  const r=g.newRegister();
  for(const code of codes){
    assert.ok(g.acceptOrder(r,'T-CT-'+code),code);
    const site=g.activeSite(r);
    const here={jd:2461000,mask:true,charge:100,cloak:false,heading:Math.PI,onFoot:true,ship:site};
    while(!r.trip.scanned){
      const {point,clue}=g.nextClue(r);
      if(clue.condition==='high')r.trip.elapsed=g.floodFor(r).period*.55;
      assert.ok(g.inspectMark(r,{...here,...point,thermal:clue.condition==='thermal'}),code+' '+clue.label);
    }
    assert.ok(g.advanceRegister(r,{...here,...site,onFoot:false},true,.05));
  }
  assert.ok(g.isRegister(r));
  return r;
}

/** Start the flight directly over the specified landing pad. Thereafter use
 * the pilot's controls, on-foot physics and contextual options exclusively. */
export function land(slot,r,id,window){
  const session=new g.EarthDutySession();
  assert.ok(session.plan(slot,r,id==='recover'?{kind:'recover'}:{kind:'begin',id,window}),'Départ refusé · '+id);
  const c=session.ground().c;
  let chart;
  for(let i=0;i<16&&!chart;i++){
    const check=g.checkTraverse(c,i);let p;
    do{p=check.next();}while(!p.done);
    if(p.value==='clear')chart=g.groundChart(c,i);
  }
  assert.ok(chart,'Aucune orientation libre · '+id);
  const pad=chart.pad,f=g.newFlight(pad,2461000,g.surfacePoint(pad.lat,pad.lon).height+3);
  f.heading=f.course=(chart.heading+Math.PI)%(Math.PI*2);
  const dt=.1;
  let ticks=0;
  function tick(input=idle){
    const was=f.onFoot;
    g.stepFlight(f,session.controls(f,input),dt);
    session.step(slot,f,was,dt);
    ticks++;
  }
  g.flightAction(f,'interact');
  for(let i=0;i<140&&(!f.onFoot||i<64);i++)tick();
  assert.ok(f.onFoot&&g.isPlanetFlight(f),id+' · rampe');
  const current=()=>session.ground();
  function walk(to,eps=.25){
    // The return trip to the roof of ARGOS starts all the way back at the ramp.
    const limit=40+Math.ceil(g.inverseGeo(f,to).metres/(dt*2.15));
    for(let i=0;i<limit;i++){
      const path=g.inverseGeo(f,to);
      if(path.metres<eps)return;
      const offset=path.heading-f.heading,amount=Math.min(1,path.metres/(7.2*dt));
      tick({...idle,forward:amount*Math.cos(offset),right:amount*Math.sin(offset),sprint:true});
    }
    assert.fail(id+' · Marche bloquée '+f.obstacle+' · '+g.inverseGeo(f,to).metres.toFixed(2)+' m');
  }
  function visit(p){walk(g.dutyPoint(current().g,p));}
  function input(kind,field){
    const options=session.options(f);
    const q=options.find(({order:a})=>a.kind===kind&&(field===undefined||[a.mode,a.action,a.choice,a.order,a.residue,a.gift,a.action?.kind].includes(field)));
    assert.ok(q,[id,kind,field,JSON.stringify(options)].join(' '));
    assert.ok(session.use(slot,f,q.order),id+' '+JSON.stringify(q));
    assert.ok(g.isPlanetFlight(f),id+' '+kind);
  }
  function back(){
    const n=session.record;
    assert.ok(n.sealed&&!n.field.archives[id],id+' · Relevé non consigné');
    walk(g.dutyPoint(chart,c.start));
    walk(g.dutyPoint(chart,c.start,-14));
    assert.ok(session.record.sealed);
    g.flightAction(f,'interact');
    assert.ok(!f.onFoot,id+' · Rampe bloquée');
    session.step(slot,f,true,1/60);
    assert.ok(!session.active&&g.isPlanetFlight(f));
    assert.deepEqual(g.readDuty(copy(slot.earthDuty)),session.record);
  }
  if(id==='recover')walk(session.reading(f).rooms.origin);else visit(c.start);
  for(let i=0;i<220&&!session.record.arrived;i++)tick();
  assert.ok(session.record.arrived,id+' · Le dépôt doit s’ouvrir');
  return {f,session,current,input,visit,walk,tick,back,ticks:()=>ticks,slot};
}

const counter={guard:'feint',escape:'pursue',danger:'dodge',charge:'parry'};
export function completeDuty(sim,{surrender='spare',avoid=false,capture=false,until,pledge}={}){
  const {session:host,current,input,visit,f,tick,back}=sim;
  const id=current().c.id;
  for(let n=0;n<220;n++){
    const site=current();
    if(!site)assert.fail(id+' · '+JSON.stringify(host.record.field.last));
    const {v,c,op}=site;
    if(op||until?.(sim))return;
    if(host.record.sealed){back();return;}
    const goal=g.dutyGoal(c,v),h=v.hunt;
    if(g.earthFieldHuntPending(v)){
      if(h.phase==='decision'&&pledge)input('gift',pledge);
      else {
        const act=h.phase==='duel'?h.opening?'strike':capture?'strike':counter[g.earthHuntCueKindV208(c.hunt,h)]:
          h.phase==='down'?'identify':h.phase==='identified'?'harvest':surrender;
        for(let i=0;i<3;i++)tick();
        input('hunt-act',act);
      }
      continue;
    }
    const at=goal&&v.x===goal.at.x&&v.lane===goal.at.lane;
    if(v.pack){
      const p=v.pack;
      if(g.earthPackRecall(v)){input('interact',g.earthPackRecall(v));continue;}
      if(!p.safePassage&&p.order!=='cacher'){input('pack-order','cacher');continue;}
      if(p.safePassage&&v.x===4&&v.stage==='field'&&p.order!=='encercler'){input('pack-order','encercler');continue;}
      if(v.stage==='ready'&&p.order!=='suivre'){input('pack-order','suivre');continue;}
      if(g.earthPackInteraction(c.pack,v)){input('interact');continue;}
      if(at||v.stage==='ready'&&!v.x&&!g.earthPackAtHome(v)){input('wait');continue;}
    }
    if(g.isExit(c,v)){input('seal');continue;}
    if(avoid&&!v.pack&&!g.isExit(c,v)){
      const step=quietTurn(c,v);
      if(step){
        if(step.crouched!==v.crouched){input('crouch');continue;}
        if(!step.use){
          if(step.wait)input('wait');else visit(step.p);
          continue;
        }
      }
    }
    if(at){
      if(goal.crouched!==undefined&&goal.crouched!==v.crouched){input('crouch');continue;}
      if(goal.mode&&goal.mode!==v.mode){input('mode',goal.mode);continue;}
      if(goal.window&&!goal.window.open.includes(v.turn%goal.window.period)){input('wait');continue;}
      if(goal.choices){
        const picked=goal.id==='strand'?goal.choices[0]:goal.choices.at(-1);
        input('interact',picked.id);
      }else input('interact');
      continue;
    }
    if(v.crouched){input('crouch');continue;}
    const p=g.dutyPath(c,v)[1];
    if(!p)assert.fail(id+' · aucune route depuis '+JSON.stringify(v));
    if((avoid||v.alert>=g.earthFieldAlertLimit(c)-2||v.argosHealth!==undefined)&&g.earthFieldDangerAt(c,v,p)&&!g.earthFieldDangerAt(c,v,v)){
      input('wait');continue;
    }
    visit(p);
    if(!g.isPlanetFlight(f))assert.fail(id+' · vol invalide');
  }
  assert.fail(id+' · budget du pilote '+JSON.stringify(current().v));
}

/** Predict where the sentries will look when the hunter reaches the next
 * marker. The returned plan is never committed, it only steers the test pad. */
function quietTurn(c,start){
  const goal=g.dutyGoal(c,start),todo=[{v:start}],seen=new Set();
  for(let i=0;i<todo.length&&i<2000;i++){
    const {v,first}=todo[i];
    if(v.turn-start.turn>34)break;
    const key=[v.x,v.lane,v.turn].join('/');
    if(seen.has(key))continue;
    seen.add(key);
    const at=goal?goal.at.x===v.x&&goal.at.lane===v.lane:g.isExit(c,v);
    if(at&&goal){
      const available=(!goal.window||goal.window.open.includes(v.turn%goal.window.period))&&
        (goal.beforeTurn===undefined||v.turn<goal.beforeTurn);
      for(const crouched of [false,true]){
        if(available&&(goal.crouched===undefined||goal.crouched===crouched)&&!g.earthFieldDangerAt(c,{...v,crouched},v))
          return first??{use:true,crouched};
      }
    }else if(at)return first;
    const candidates=[...g.neighbourSteps.map(d=>g.earthFieldMove(c,v,d.direction)).filter(Boolean),{x:v.x,lane:v.lane}];
    for(const p of candidates){
      const crouched=g.earthFieldDangerAt(c,{...v,crouched:false},p);
      if(crouched&&g.earthFieldDangerAt(c,{...v,crouched:true},p))continue;
      todo.push({v:{...v,...p,turn:v.turn+1},first:first??{crouched,p,wait:p.x===v.x&&p.lane===v.lane}});
    }
  }
}
