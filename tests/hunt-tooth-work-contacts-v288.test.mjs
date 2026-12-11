import assert from 'node:assert/strict';
import test from 'node:test';
import {execFileSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import {existsSync,readFileSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import sharp from 'sharp';
import {huntCorpseSourceRegistrationV282,resolveHuntCorpseSourceMaskV282} from '../app/game/systems/huntCorpseSourceMasksV282.ts';
import {huntCorpseSourceWorkPointV284,huntCorpseSourceWorkSocketV284} from '../app/game/systems/huntCorpseSourceWorkPointsV284.ts';
import {huntCorpseSourcePartRegistrationV283} from '../app/game/systems/huntCorpseSourceFragmentsV283.ts';
import {resolveHuntSuspendedSourceV283,projectHuntSuspendedSourcePointV283} from '../app/game/systems/huntSuspendedSourceV283.ts';

const root=fileURLToPath(new URL('../',import.meta.url));
const cases=[['bad-blood-duelist',{x:184,y:173}],['xeno-drone',{x:183,y:170}],['hell-hound-stalker',{x:211,y:123}]];
const near=(a,b)=>assert.ok(Math.hypot(a.x-b.x,a.y-b.y)<1e-8,JSON.stringify({a,b}));

test('selected-tooth contacts touch the observed mouth surface of each SHA-pinned death cell',async()=>{
  for(const [speciesId,expected] of cases){
    const source=huntCorpseSourceRegistrationV282(speciesId),point=huntCorpseSourceWorkPointV284(speciesId,'tooth');
    assert.deepEqual(point,expected);
    const file=root+'public'+source.imageSrc;
    const bytes=existsSync(file)?readFileSync(file):execFileSync('git',['show','HEAD:public'+source.imageSrc],{cwd:root,maxBuffer:1024*1024});
    assert.equal(createHash('sha256').update(bytes).digest('hex'),source.sha256);
    const {data,info}=await sharp(bytes).ensureAlpha().raw().toBuffer({resolveWithObject:true});
    assert.equal(info.width,source.imageWidth);assert.equal(info.height,source.imageHeight);
    const at=(point.y*info.width+source.deathCell.index*source.deathCell.width+point.x)*info.channels;
    assert.equal(data[at+3],255,`${speciesId}: actual visible mouth surface, not transparent space`);
    assert.equal(huntCorpseSourcePartRegistrationV283(speciesId,'tooth'),null,'A work contact does not invent an independently removable crown mask');
  }
  assert.notDeepEqual(huntCorpseSourceWorkPointV284('hell-hound-stalker','tooth'),huntCorpseSourceWorkPointV284('hell-hound-stalker','jaw'),
    'The front mouth and rear jaw hinge are different work sites');
});

test('tooth contacts follow the same measured source under ground scale and real suspended rotation',()=>{
  for(const [speciesId,point] of cases)for(const [width,height] of [[76,114],[108,78],[38,57],[152,228]]){
    const source=huntCorpseSourceRegistrationV282(speciesId),corpse=Object.freeze({x:400,y:624});
    const mask=resolveHuntCorpseSourceMaskV282({speciesId,corpse,width,height,imageSrc:source.imageSrc,imageWidth:source.imageWidth,imageHeight:source.imageHeight});
    near(huntCorpseSourceWorkSocketV284({speciesId,partId:'tooth',corpse,width,height}),
      {x:mask.origin.x+point.x*mask.scale,y:mask.origin.y+point.y*mask.scale});
    for(const rotation of [-.22,0,.19]){
      const frame=resolveHuntSuspendedSourceV283({speciesId,width,height,pose:{ankles:{x:415,y:470},rotation,limbSway:0}});
      const projected=projectHuntSuspendedSourcePointV283(frame,point);
      const x=(point.x-frame.sourceAnkles.x)*frame.sourceScale,y=(point.y-frame.sourceAnkles.y)*frame.sourceScale;
      near(projected,{x:415+x*Math.cos(frame.bodyAngle)-y*Math.sin(frame.bodyAngle),y:470+x*Math.sin(frame.bodyAngle)+y*Math.cos(frame.bodyAngle)});
    }
    assert.deepEqual(corpse,{x:400,y:624});
  }
});

test('teeth inherit no alias contact and stale source metadata cannot keep a nominal socket',()=>{
  for(const speciesId of ['common--xeno-drone','xeno-praetorian','bad-blood-plasma-gunner','cinder-12--hell-hound-stalker','unknown','__proto__']){
    assert.equal(huntCorpseSourceWorkPointV284(speciesId,'tooth'),null);
  }
  for(const [speciesId,point] of cases){
    const source=huntCorpseSourceRegistrationV282(speciesId),sha=source.sha256;
    try{source.sha256='unreviewed';assert.equal(huntCorpseSourceWorkPointV284(speciesId,'tooth'),null);}
    finally{source.sha256=sha;}
    const returned=huntCorpseSourceWorkPointV284(speciesId,'tooth');returned.x=0;returned.y=0;
    assert.deepEqual(huntCorpseSourceWorkPointV284(speciesId,'tooth'),point);
  }
});
