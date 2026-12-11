import assert from 'node:assert/strict';
import test from 'node:test';
import {execFileSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import {existsSync,readFileSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import sharp from 'sharp';
import {huntCorpseSourceRegistrationV282,resolveHuntCorpseSourceMaskV282} from '../app/game/systems/huntCorpseSourceMasksV282.ts';
import {huntCorpseSourceWorkPointV284,huntCorpseSourceWorkSocketV284} from '../app/game/systems/huntCorpseSourceWorkPointsV284.ts';
import {huntCorpseSourceTorsoSocketV283,resolveHuntSuspendedSourceV283,
  projectHuntSuspendedSourcePointV283} from '../app/game/systems/huntSuspendedSourceV283.ts';

const cases=[['bad-blood-duelist','mandible',{x:184,y:173}],['xeno-drone','jaw',{x:183,y:170}],
  ['weyland-synth','eye',{x:134,y:81}],['weyland-synth','component',{x:111,y:105}],
  ['hell-hound-stalker','jaw',{x:187,y:121}]];
const root=fileURLToPath(new URL('../',import.meta.url));
const near=(a,b)=>assert.ok(Math.abs(a-b)<1e-8,`${a} != ${b}`);
const pointNear=(a,b)=>{near(a.x,b.x);near(a.y,b.y);};

test('five work contacts lie on opaque pixels of the exact pinned death sources',async()=>{
  for(const [speciesId,partId,expected] of cases){
    const point=huntCorpseSourceWorkPointV284(speciesId,partId),source=huntCorpseSourceRegistrationV282(speciesId);
    assert.deepEqual(point,expected);
    const path=root+'public'+source.imageSrc;
    const bytes=existsSync(path)?readFileSync(path):execFileSync('git',['show','HEAD:public'+source.imageSrc],
      {cwd:root,maxBuffer:1024*1024,timeout:20000});
    assert.equal(createHash('sha256').update(bytes).digest('hex'),source.sha256);
    const {data,info}=await sharp(bytes).ensureAlpha().raw().toBuffer({resolveWithObject:true});
    assert.equal(info.width,1536);assert.equal(info.height,192);
    assert.equal(data[(point.y*info.width+source.deathCell.index*source.deathCell.width+point.x)*info.channels+3],255,
      `${speciesId}/${partId}: contact must touch the visible source surface`);
  }
});

test('unregistered species, aliases and slots receive no inferred work contacts',()=>{
  for(const [speciesId,partId] of [['colonial-marine','hand'],['hell-hound-stalker','head'],
    ['cinder-12--hell-hound-stalker','jaw'],
    ['bad-blood-plasma-gunner','mandible'],['common--bad-blood-scout','mandible'],['common--weyland-security-synth','eye'],
    ['xeno-praetorian','jaw'],['xeno-drone','head'],['xeno-drone','harvest-jaw'],['unknown','eye'],['__proto__','eye']]){
    assert.equal(huntCorpseSourceWorkPointV284(speciesId,partId),null);
    assert.equal(huntCorpseSourceWorkSocketV284({speciesId,partId,corpse:{x:200,y:300},width:64,height:104}),null);
  }
  const point=huntCorpseSourceWorkPointV284('weyland-synth','eye');point.x=0;point.y=0;
  assert.deepEqual(huntCorpseSourceWorkPointV284('weyland-synth','eye'),{x:134,y:81},'callers cannot mutate stored registration');
});

test('changed source SHA or death-cell layout disables nominal contacts',()=>{
  for(const [speciesId,partId] of cases){
    const source=huntCorpseSourceRegistrationV282(speciesId),sha=source.sha256,index=source.deathCell.index;
    try{
      source.sha256='unreviewed-source';
      assert.equal(huntCorpseSourceWorkPointV284(speciesId,partId),null);
      assert.equal(huntCorpseSourceWorkSocketV284({speciesId,partId,corpse:{x:200,y:300},width:64,height:104}),null);
      source.sha256=sha;source.deathCell.index=4;
      assert.equal(huntCorpseSourceWorkPointV284(speciesId,partId),null);
    }finally{source.sha256=sha;source.deathCell.index=index;}
    assert.ok(huntCorpseSourceWorkPointV284(speciesId,partId));
  }
});

test('ground contacts use the real source pivot and scale without mutating the caller',()=>{
  for(const [speciesId,partId,point] of cases)for(const [width,height] of [[64,104],[128,208],[28,200],[200,28]]){
    const corpse=Object.freeze({x:317,y:426}),input=Object.freeze({speciesId,partId,corpse,width,height});
    const before=structuredClone(input),source=huntCorpseSourceRegistrationV282(speciesId);
    const mask=resolveHuntCorpseSourceMaskV282({...input,imageSrc:source.imageSrc,
      imageWidth:source.imageWidth,imageHeight:source.imageHeight});
    const socket=huntCorpseSourceWorkSocketV284(input);
    pointNear(socket,{x:mask.origin.x+point.x*mask.scale,y:mask.origin.y+point.y*mask.scale});
    const moved=huntCorpseSourceWorkSocketV284({...input,corpse:{x:corpse.x+71,y:corpse.y-19}});
    pointNear(moved,{x:socket.x+71,y:socket.y-19});assert.deepEqual(input,before);
  }
});

test('the kneeling optic stays on the face and the torso contact matches V283 in both coordinate spaces',()=>{
  const placement={speciesId:'weyland-synth',corpse:{x:300,y:400},width:64,height:104};
  const eye=huntCorpseSourceWorkSocketV284({...placement,partId:'eye'});
  assert.ok(eye.y<placement.corpse.y-50,'the kneeling face is elevated above the ground pivot');
  pointNear(huntCorpseSourceWorkSocketV284({...placement,partId:'component'}),huntCorpseSourceTorsoSocketV283(placement));
  for(const [speciesId,partId,point] of cases){
    const frame=resolveHuntSuspendedSourceV283({speciesId,width:64,height:104,
      pose:{ankles:{x:320,y:220},rotation:.2,limbSway:0}});
    const projected=projectHuntSuspendedSourcePointV283(frame,huntCorpseSourceWorkPointV284(speciesId,partId));
    const dx=(point.x-frame.sourceAnkles.x)*frame.sourceScale,dy=(point.y-frame.sourceAnkles.y)*frame.sourceScale;
    pointNear(projected,{x:320+dx*Math.cos(frame.bodyAngle)-dy*Math.sin(frame.bodyAngle),
      y:220+dx*Math.sin(frame.bodyAngle)+dy*Math.cos(frame.bodyAngle)});
    if(partId==='component')pointNear(projected,frame.torsoCutPoint);
  }
});

test('invalid ground placement is rejected without changing corpse state',()=>{
  const input={speciesId:'weyland-synth',partId:'eye',corpse:Object.freeze({x:300,y:400}),width:64,height:104};
  for(const patch of [{width:0},{height:-1},{width:NaN},{height:Infinity},{corpse:{x:Infinity,y:400}},{corpse:null}]){
    assert.equal(huntCorpseSourceWorkSocketV284({...input,...patch}),null);
  }
  assert.deepEqual(input.corpse,{x:300,y:400});
});
