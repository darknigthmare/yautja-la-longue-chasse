import assert from "node:assert/strict";
import test from "node:test";
import {build} from "esbuild";

const bundled=await build({stdin:{contents:`
  export * from './app/game/fps/fpsGripProfilesV1';
  export * from './app/game/fps/fpsHandAssetsV1';
  export {FPS_GRIP_HAND_ART_V1} from './app/game/fps/fpsGripHandArtRegistrationsV1';
  export {PRODUCED_ARSENAL} from './app/game/producedArsenal';
  export {WEAPONS,GEAR} from './app/game/data';
`,resolveDir:process.cwd(),loader:"ts"},bundle:true,write:false,platform:"node",format:"esm",logLevel:"silent"});
const m=await import("data:text/javascript;base64,"+Buffer.from(bundled.outputFiles[0].text).toString("base64"));
const profile=(id,modelId,kind="weapon",state)=>m.resolveFpsGripProfileV1({kind,id,modelId,...(state?{state}:{})});

test("every native family and all 235 model states keep an explicit contact profile without modifying the catalogue",()=>{
  const before=JSON.stringify(m.PRODUCED_ARSENAL),roles=new Set(m.FPS_GRIP_ROLES_V1);
  for(const [kind,items]of [["weapon",m.WEAPONS],["gear",m.GEAR]])for(const item of items){
    const p=profile(item.id,undefined,kind);assert.ok(p,item.id);assert.equal(p.itemId,item.id);
    for(const hand of Object.values(p.hands))assert.ok(roles.has(hand.role));
  }
  for(const model of m.PRODUCED_ARSENAL)for(const state of new Set(["default",...model.visuals.filter(v=>v.role==="main").map(v=>v.state)])){
    const p=profile(model.binding.id,model.id,model.binding.kind,state);assert.ok(p,model.id+":"+state);
    assert.equal(p.modelId,model.id);assert.equal(p.itemId,model.binding.id);
    if(p.mount!=="hand-grip")assert.deepEqual(p.sourceContacts,{primary:null,support:null,trigger:null});
    for(const hand of Object.values(p.hands))assert.ok(roles.has(hand.role),model.id+":"+hand.role);
    for(const forbidden of ["owned","damage","ammo","charges","unlocked","energyCost","cooldown"])assert.equal(Object.hasOwn(p,forbidden),false);
  }
  assert.equal(JSON.stringify(m.PRODUCED_ARSENAL),before);
});

test("model morphology overrides a broad firearm family and never borrows another pistol or trigger",()=>{
  const pistol=profile("rifle","user-series03-sun-crown-dual-pistols-weapon-1");
  assert.equal(pistol.hands.right.role,"pistol-trigger");assert.equal(pistol.hands.left.contact,"none");assert.equal(pistol.sourceContacts.support,null);
  const two=profile("rifle","broken-tusk-rifle-neca");
  assert.equal(two.hands.left.role,"vertical-foregrip");assert.equal(two.hands.right.role,"vertical-foregrip");
  assert.equal(two.sourceContacts.primary.evidence,"inspected-handle");assert.deepEqual([two.sourceContacts.primary.x,two.sourceContacts.primary.y],[315,435]);
  assert.deepEqual([two.sourceContacts.support.x,two.sourceContacts.support.y],[724,468]);
  assert.equal(two.sourceContacts.trigger,null,"a handle is not evidence of a trigger contact");
  const curved=profile("spear-gun","user-observations-bone-crown-weapon-4");
  assert.equal(curved.hands.right.role,"curved-wrap");assert.equal(curved.sourceContacts.trigger,null);
  assert.deepEqual([curved.sourceContacts.primary.x,curved.sourceContacts.primary.y],[19,46],"the inspected leather grip replaces the metadata point on the void/branch");
  const unavailable=profile("rifle","blade-fighter-wing-gun-a-neca");
  assert.equal(unavailable.primarySide,null);assert.equal(unavailable.sourceContacts.primary,null);assert.ok(unavailable.missingMeasurements.includes("primary-handle"));
});

test("two netgun shapes retain individual grips and source-space contacts",()=>{
  const city=profile("netgun","city-net-launcher","gear"),canister=profile("netgun","net-gun-phg","gear"),legacy=profile("netgun",undefined,"gear");
  assert.equal(city.hands.right.role,"launcher-grip");assert.equal(canister.hands.right.role,"cylinder-cradle");
  assert.equal(city.mount,"hand-grip");assert.equal(canister.mount,"hand-grip");
  assert.notDeepEqual(city.sourceContacts.primary,canister.sourceContacts.primary);
  assert.deepEqual([legacy.sourceContacts.primary.x,legacy.sourceContacts.primary.y],[103,218]);
  assert.equal(city.sourceContacts.trigger,null);assert.equal(canister.sourceContacts.trigger,null);
});

test("verified mounts beat a family name and only real deployed controls select the control hand",()=>{
  for(const [id,model]of [["whip","clan-leader-tentacle-neca"],["whip","oni-chain-whip-phg"],["grappling-hook","lasershot-assault-cannon-neca"]]){
    const p=profile(id,model);assert.ok(p);assert.notEqual(p.mount,"hand-grip");assert.equal(p.primarySide,null);
    assert.equal(p.hands.right.contact,"none");assert.equal(p.hands.left.contact,"none");
  }
  const folded=profile("wristblades",undefined,"weapon","folded"),extended=profile("wristblades",undefined,"weapon","extended");
  assert.equal(folded.hands.right.role,"mounted-relaxed");assert.equal(extended.hands.right.role,"wrist-braced-fist");
  const open=profile("wrist-gauntlet","jungle-wrist-gauntlet","weapon","deployed");
  assert.equal(open.hands.right.role,"wrist-control");assert.equal(open.hands.left.role,"wrist-control");
  const sonic=profile("wrist-gauntlet","jotun-shock-gauntlet-phg");
  assert.equal(sonic.hands.right.role,"mounted-relaxed","a sonic emitter does not manufacture a keypad gesture");
});

test("bow string contacts are separate verified nocks rather than arbitrary foregrip fractions",()=>{
  const legacy=profile("yautja-bow"),phg=profile("yautja-bow","yautja-bow-phg");
  for(const p of [legacy,phg]){assert.equal(p.primarySide,"left");assert.equal(p.hands.right.role,"bow-string");assert.equal(p.sourceContacts.support.usage,"string-nock");}
  assert.deepEqual([legacy.sourceContacts.support.x,legacy.sourceContacts.support.y],[192.5,231]);
  assert.deepEqual([phg.sourceContacts.support.x,phg.sourceContacts.support.y],[368,775]);
});

test("new hand art lookup is strict, keeps missing art explicit and never relabels a legacy grip as specialised",()=>{
  const old=new Set(m.FPS_HAND_ART_V1.map(a=>a.src));
  assert.equal(m.fpsGripHandArtV1("classic","right","made-up-role"),null);
  for(const entry of m.FPS_GRIP_HAND_ART_V1){
    assert.ok(!old.has(entry.src),entry.src+" is not a legacy generic sprite alias");
    assert.equal(m.fpsGripHandArtV1(entry.family,entry.side,entry.role,entry.profileIds?.[0]),entry);
    assert.ok(m.fpsGripHandArtPathsV1(entry.family,[entry.role]).includes(entry.src));
  }
});

test("unknown identities, foreign bindings and the prepared artless mine fail closed",()=>{
  assert.equal(profile("laser-mine"),null);
  assert.equal(profile("rifle","jungle-plasmacaster"),null);
  assert.equal(m.resolveFpsGripProfileV1({kind:"gear",id:"nonexistent"}),null);
});

test("long support sprites stay bound to their exact classic rifle profile without replacing atlas cells",()=>{
  const generic=m.fpsGripHandArtV1("classic","left","vertical-foregrip");
  const emissary=profile("rifle","emissary-neca-rifle"),tusk=profile("rifle","broken-tusk-rifle-neca");
  assert.equal(generic.sourceCellId,"classic-b-r1-left");
  for(const [p,name] of [[emissary,"emissary"],[tusk,"broken-tusk"]]){
    const exact=m.fpsGripHandArtV1("classic","left","vertical-foregrip",p.id);
    assert.equal(exact.sourceCellId,`classic-${name}-support-left`);
    assert.deepEqual(exact.profileIds,[p.id]);assert.ok(exact.gripChannel);
    assert.equal(m.fpsGripHandArtV1("classic","left","vertical-foregrip",p.id+":foreign"),generic);
    for(const family of ["avp","feral"]){
      const familyArt=m.fpsGripHandArtV1(family,"left","vertical-foregrip",p.id);
      assert.equal(familyArt.sourceCellId,`${family}-b-r1-left`);
    }
    assert.equal(m.fpsGripHandArtV1("classic","right","vertical-foregrip",p.id).sourceCellId,"classic-b-r1-right");
  }
  const cells=new Set(m.FPS_GRIP_HAND_ART_V1.map(a=>a.sourceCellId));
  assert.equal([...cells].filter(id=>/-[abcd]-r[0-3]-(?:left|right)$/.test(id)).length,96);
});


test("verified handle axes and hand channels are distinct frames, not pivot-to-muzzle diagonals",()=>{
  const wolf=profile("energy-rifle","wolf-plasma-pistol-avpr");
  assert.deepEqual(wolf.sourceContacts.primary.axis,[{x:305,y:493},{x:222,y:773}]);
  assert.equal(wolf.sourceContacts.primary.widthPx,90);
  const hand=m.fpsGripHandArtV1("classic","right",wolf.hands.right.role,wolf.id);
  assert.ok(hand?.gripChannel);assert.equal(hand.gripChannel.widthPx,36);
  const sword=profile("sword","golden-angel-sword");
  assert.equal(sword.sourceContacts.primary.evidence,"inspected-handle");
  assert.deepEqual(sword.sourceContacts.primary.axis,[{x:744,y:351},{x:851,y:146}],"axis order follows guard to pommel instead of assuming image-down");
  const control=m.fpsGripHandArtV1("classic","right","wrist-control");
  assert.ok(control?.interactionTip);assert.notDeepEqual(control.grip,control.interactionTip,"fingertip is not the forearm sizing anchor");
});
