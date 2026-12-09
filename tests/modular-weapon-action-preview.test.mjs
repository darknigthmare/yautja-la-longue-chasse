import assert from 'node:assert/strict';
import test from 'node:test';
import { fileURLToPath } from 'node:url';
import { build } from 'esbuild';

const root=fileURLToPath(new URL('../',import.meta.url));
const bundle=await build({stdin:{contents:`
  export * from './app/game/systems/modularWeaponActionPreview.ts';
  export * from './app/game/systems/huntMeleeCombat.ts';
  export * from './app/game/systems/modularWeaponMeleePose.ts';
  export * from './app/game/modularWeapons.ts';
  export * from './app/game/modularWeaponInspection.ts';
  export { effectiveWeaponStats } from './app/game/systems/arsenal.ts';
  export { resolveWeaponModelAttack } from './app/game/systems/weaponModelGameplay.ts';
`,loader:'ts',resolveDir:root},bundle:true,write:false,format:'esm',platform:'node',target:'es2022',logLevel:'silent'});
const m=await import('data:text/javascript;base64,'+Buffer.from(bundle.outputFiles[0].text).toString('base64'));
const chainKits=m.MODULAR_WEAPON_KITS.filter(kit=>kit.parts.some(part=>part.joint.type==='chain'));
const freeze=value=>{
  if(value&&typeof value==='object'){
    Object.freeze(value);
    for(const child of Object.values(value))freeze(child);
  }
  return value;
};
const near=(actual,expected,message)=>assert.ok(Math.abs(actual-expected)<1e-8,`${message}: ${actual} != ${expected}`);

test('only models with existing chain joints expose the combat preview; fixed Warrior and Assassin stay fixed',()=>{
  assert.deepEqual(chainKits.map(kit=>kit.id).sort(),['clan-leader-tentacle-neca','wolf-chain-whip-avpr']);
  for(const kit of m.MODULAR_WEAPON_KITS){
    assert.equal(m.createModularWeaponActionPreview(kit)!==null,chainKits.includes(kit),kit.id);
  }
  assert.equal(m.createModularWeaponActionPreview({...chainKits[0],modelId:'missing-model'}),null);
});

test('preview retains each model, upgrade cadence, reach and native attack request',()=>{
  for(const kit of chainKits)for(const level of [0,1,2])for(const kind of ['light','heavy']){
    const preview=m.createModularWeaponActionPreview(kit,level,kind);
    const attack=m.resolveWeaponModelAttack('whip',m.effectiveWeaponStats('whip',level),0,kit.modelId);
    const profile={weaponId:'whip',modelId:kit.modelId,deploymentSeconds:0,damage:attack.damage,
      cooldownSeconds:attack.cooldownSeconds,reachPx:attack.meleeReachPx,maxTargetHits:attack.maxTargetHits,
      noiseLoudness:attack.noiseLoudness,noiseRadius:attack.noiseRadius};
    const request=kind==='heavy'
      ?m.requestHuntMeleeTechniqueAttack(m.createHuntMeleeState(),profile,1,'heavy',{grounded:true})
      :m.requestHuntMeleeAttack(m.createHuntMeleeState(),profile,1);
    assert.equal(request.accepted,true);
    assert.deepEqual(preview.initialState,request.state,`${kit.id} level ${level} ${kind}`);
    assert.deepEqual(preview.attack,m.currentHuntMeleeAttack(request.state));
    assert.equal(preview.modelId,kit.modelId);
  }
});

test('scrubbing follows preparation, damaging window, recovery and rest at the native boundaries',()=>{
  for(const kit of chainKits)for(const kind of ['light','heavy']){
    const preview=m.createModularWeaponActionPreview(kit,0,kind);
    const {startupSeconds,activeSeconds}=preview.attack;
    const cases=[[0,'startup'],[startupSeconds/2,'startup'],[startupSeconds,'active'],
      [startupSeconds+activeSeconds/2,'active'],[startupSeconds+activeSeconds,'recovery'],
      [(startupSeconds+activeSeconds+preview.durationSeconds)/2,'recovery'],[preview.durationSeconds,'idle']];
    for(const [elapsed,phase]of cases){
      const sample=m.sampleModularWeaponActionPreview(preview,elapsed);
      assert.equal(sample.state.phase,phase,`${kit.id} ${kind} ${elapsed}`);
      assert.equal(m.canHuntMeleeHitTarget(sample.state,'preview-target'),phase==='active');
      assert.deepEqual(sample.pose,m.modularWeaponMeleePose(sample.state));
    }
    assert.deepEqual(m.sampleModularWeaponActionPreview(preview,preview.durationSeconds).pose,{attack:0,phase:0});
  }
});

test('forward seeks and ordinary small simulation steps yield the same frozen visual pose',()=>{
  for(const kit of chainKits)for(const kind of ['light','heavy']){
    const preview=freeze(m.createModularWeaponActionPreview(kit,2,kind));
    let current=preview.initialState;
    const steps=48,delta=preview.durationSeconds/steps;
    for(let i=1;i<=steps;i++){
      current=m.stepHuntMeleeCombat(current,delta).state;
      const seek=m.sampleModularWeaponActionPreview(preview,i*delta);
      assert.equal(seek.state.phase,current.phase);
      near(seek.state.phaseRemainingSeconds,current.phaseRemainingSeconds,'native remaining duration');
      const ordinaryPose=m.modularWeaponMeleePose(current);
      near(seek.pose.attack,ordinaryPose.attack,'amplitude');
      near(seek.pose.phase,ordinaryPose.phase,'local phase');
    }
  }
});

test('a seek longer than the combat delta cap still reaches its true time and complete rest',()=>{
  const normal=m.createModularWeaponActionPreview(chainKits[0]);
  const slow=m.requestHuntMeleeAttack(m.createHuntMeleeState(),{
    ...normal.initialState.profile,cooldownSeconds:3,
  },1).state;
  const attack=m.currentHuntMeleeAttack(slow);
  const preview=freeze({...normal,initialState:slow,attack,
    durationSeconds:attack.startupSeconds+attack.activeSeconds+attack.recoverySeconds});
  assert.ok(preview.durationSeconds>2);
  assert.notEqual(m.stepHuntMeleeCombat(slow,preview.durationSeconds).state.phase,'idle','demonstrate native per-step cap');
  assert.equal(m.sampleModularWeaponActionPreview(preview,preview.durationSeconds).state.phase,'idle');
  const late=m.sampleModularWeaponActionPreview(preview,2.5);
  assert.equal(late.state.phase,'recovery');
  near(late.state.phaseRemainingSeconds,preview.durationSeconds-2.5,'remaining after long seek');
});

test('paused samples, backwards seeks and malformed times do not mutate the source action',()=>{
  const preview=freeze(m.createModularWeaponActionPreview(chainKits[1],1,'heavy'));
  const source=JSON.stringify(preview),time=preview.attack.startupSeconds/2;
  const first=m.sampleModularWeaponActionPreview(preview,time);
  m.sampleModularWeaponActionPreview(preview,preview.durationSeconds);
  for(let n=0;n<40;n++)assert.deepEqual(m.sampleModularWeaponActionPreview(preview,time),first);
  for(const elapsed of [-100,NaN,Infinity,-Infinity]){
    assert.deepEqual(m.sampleModularWeaponActionPreview(preview,elapsed),m.sampleModularWeaponActionPreview(preview,0));
  }
  assert.equal(m.sampleModularWeaponActionPreview(preview,100).state.phase,'idle');
  assert.equal(JSON.stringify(preview),source);
});

test('one full-amplitude camera contains every changing-amplitude attack pose, including separated parts',()=>{
  for(const kit of chainKits)for(const kind of ['light','heavy'])for(const explode of [0,1]){
    const preview=m.createModularWeaponActionPreview(kit,0,kind);
    const camera=m.modularWeaponInspectionBounds(kit,{attack:1,phase:0,explode},true);
    for(let frame=0;frame<=96;frame++){
      const pose=m.sampleModularWeaponActionPreview(preview,preview.durationSeconds*frame/96).pose;
      for(const {part,matrix}of m.solveModularWeapon(kit,{...pose,explode})){
        for(const [x,y]of [[0,0],[part.sourceRect.width,0],[0,part.sourceRect.height],[part.sourceRect.width,part.sourceRect.height]]){
          const px=matrix.a*x+matrix.c*y+matrix.e,py=matrix.b*x+matrix.d*y+matrix.f;
          assert.ok(px>=camera.x-1e-7&&px<=camera.x+camera.width+1e-7&&py>=camera.y-1e-7&&py<=camera.y+camera.height+1e-7,
            `${kit.id} ${kind} ${frame} ${part.id} stays in the fixed camera`);
        }
        near(Math.hypot(matrix.a,matrix.b),1,'native scale preserved');
      }
    }
  }
});
