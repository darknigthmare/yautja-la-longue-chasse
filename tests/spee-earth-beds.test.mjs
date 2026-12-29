import test from 'node:test';
import assert from 'node:assert/strict';
import {setImmediate as tick} from 'node:timers/promises';
import {readFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import sharp from 'sharp';
import * as T from 'three';
import records from '../scripts/spee-sols-sources.json' with {type:'json'};
import samples from '../app/game/spee/data/sols.json' with {type:'json'};
import {bedAt,bedCode,bed} from '../app/game/spee/earthFloor.ts';
import {EarthBeds,bedUniforms,demand} from '../app/game/spee/EarthBeds.ts';
import {GroundRing} from '../app/game/spee/planetGrid.ts';

const meadow={lat:47,lon:6,biome:'grass',shore:33};
const summer={realm:'Australasia',biome:7,name:'Kimberley'};
const pixels=samples.width**2*8;

test('Sol · les 14 relevés restent à leur échelle avec les canaux et les bordures annoncés',async()=>{
  assert.equal(samples.files.length,14);
  assert.equal(samples.files.length,records.length);
  assert.equal(samples.license,'CC0 1.0');
  assert.equal(samples.width,640);
  assert.equal(samples.edge,32);
  let total=0;
  for(const [k,page] of samples.files.entries()){
    const src=records[k];
    assert.equal(page.id,k+1);
    assert.equal(src.id,page.id);assert.equal(src.name,page.name);
    assert.equal(page.millimetres,src.millimetres);
    assert.ok(page.millimetres>=1500&&page.millimetres<=4000);
    assert.deepEqual(src.authors,page.authors);
    assert.equal(src.sources.length,3);
    for(const f of src.sources)assert.match(f.sha256,/^[a-f0-9]{64}$/);
    const file=await readFile(new URL('../public/game/spee/'+page.file,import.meta.url));
    assert.equal(file.length,page.size);total+=page.size;
    assert.equal(createHash('sha256').update(file).digest('hex'),page.sha256);
    const {info,data}=await sharp(file).raw().toBuffer({resolveWithObject:true});
    const {width:w,edge:e}=samples,jump=w-e*2;
    assert.equal(info.width,w);assert.equal(info.height,w*2);assert.equal(info.channels,3);
    let seam=0,n=0;
    const channel=(x,y,j)=>data[(y*w+x)*3+j];
    for(let y=2;y<w*2;y+=5)for(let x=0;x<e;x+=4)for(let j=0;j<3;j++){
      seam+=Math.abs(channel(x,y,j)-channel(x+jump,y,j));
      seam+=Math.abs(channel(w-1-x,y,j)-channel(w-1-x-jump,y,j));
      const u=y%w,v=x+Math.floor(y/w)*w;
      seam+=Math.abs(channel(u,v,j)-channel(u,v+jump,j));
      n+=3;
    }
    assert.ok(seam/n<5,page.name+' '+seam/n);
    assert.ok(page.mean>15&&page.deviation>2);
  }
  assert.equal(total,5507542);
});

test('Sol · le relevé local passe avant le biome et les deux drapeaux historiques sont indépendants',()=>{
  const take=(land='',p=meadow,u=0,f=false,z=summer)=>bedAt(p,land,u,f,z);
  assert.equal(take(),bed.straw);
  assert.equal(take('forest'),bed.litter);
  assert.equal(take('park'),bed.pasture);
  assert.equal(take('rock'),bed.stone);
  assert.equal(take('built'),bed.bare);
  assert.equal(take('water'),bed.bare);
  assert.equal(take('ice'),bed.frost);
  assert.equal(take('field'),bed.loam);
  assert.equal(take('',meadow,.66),bed.bare);
  assert.equal(take('',meadow,0,true),bed.loam);
  assert.equal(take('',{...meadow,biome:'mountain'},0,false,{biome:10}),bed.scree);
  assert.equal(take('',{...meadow,biome:'desert'}),bed.laterite);
  assert.equal(take('sand',{...meadow,shore:2}),bed.strand);
  assert.equal(take('sand',{...meadow,shore:6}),bed.sand);
  assert.equal(take('wetland'),bed.marsh);
  assert.equal(take('grass',meadow,0,false,{biome:11}),bed.steppe);
  for(const v of Object.values(bed))for(const sand of [false,true]){
    const b=bedCode(v,sand);
    assert.equal(!!(b&128),sand);
    assert.equal(b&127,v);
  }
});

test('Sol · lecture circulaire des anneaux sans dépendre de la direction du regard',()=>{
  const grid=new GroundRing(1,new T.MeshBasicMaterial());
  const a=grid.geometry.attributes;
  for(let i=0;i<41*41;i++){
    const x=i%41-20,z=Math.floor(i/41)-20;
    a.gridPoint.setXY(i,x,z);
    a.soilFlags.setXY(i,bedCode(x< -9?bed.straw:x>15?bed.stone:bed.marsh,false)/255,0);
  }
  const rings=new Map([[0,grid]]);
  assert.deepEqual(demand(rings,0,0,0),[bed.marsh,bed.straw,bed.stone,bed.litter]);
  assert.equal(demand(rings,0,-18,0)[0],bed.straw);
  assert.equal(demand(rings,0,19,0)[0],bed.stone);
  assert.deepEqual(demand(rings,0,380,0),[]);
  assert.deepEqual(demand(rings,1,0,0),[]);
  grid.mesh.material.dispose();
  grid.dispose();
});

function fixture(){
  const jobs=[],closed=[],released=[],fall=new T.Texture();
  const uniforms={...bedUniforms(fall),noiseMap:{value:fall}};
  const stream=new EarthBeds({uniforms},(page,signal,width)=>new Promise((resolve,reject)=>{
    jobs.push({page,width,signal,reject,ok:(height=2*width)=>resolve({width,height,close:()=>closed.push(page.id)})});
  }));
  function frame(ids,budget=2){
    stream.draw(ids,budget,.1);
    for(const {value} of [uniforms.bed0,uniforms.bed1,uniforms.bed2]){
      if(value===fall||value.userData.seen)continue;
      value.userData.seen=true;
      value.addEventListener('dispose',()=>released.push(value.name));
    }
    const s=stream.status();
    assert.ok(s.ids.length<=budget);
    assert.ok(s.bitmapBytes<=pixels*(budget+1));
    assert.ok(s.gpuBytes<=Math.ceil(pixels*4/3)*budget);
    return s;
  }
  return {jobs,closed,released,uniforms,stream,fall,frame};
}

test('Sol · une lecture à la fois, transfert aux images du jeu, fondu et restitution des images au départ',async()=>{
  const {jobs,closed,released,uniforms,stream,fall,frame}=fixture();
  const ids=[bed.moss,bed.litter,bed.scree];
  for(let i=0;i<20;i++)frame(ids);
  assert.equal(jobs.length,1);
  jobs[0].ok();await tick();
  assert.equal(stream.status().pending,bed.moss);
  assert.equal(uniforms.bed0.value,fall);
  assert.equal(frame(ids).loading,bed.litter);
  assert.equal(uniforms.bedAlpha.value.x,0);
  assert.equal(uniforms.bedMetres.value.x,3.001);
  jobs[1].ok();await tick();
  for(let i=0;i<9;i++)frame(ids);
  assert.equal(jobs.length,2);
  assert.deepEqual(stream.status().ids,ids.slice(0,2));
  assert.deepEqual(uniforms.bedAlpha.value.toArray(),[1,1,0]);
  const next=ids.slice(1);
  frame(next);jobs[2].ok();await tick();
  assert.equal(frame(next).pending,bed.scree);
  assert.ok(uniforms.bedAlpha.value.x>0&&uniforms.bedAlpha.value.x<1);
  for(let i=0;i<7;i++)frame(next);
  assert.deepEqual(closed,[bed.moss]);
  assert.deepEqual(stream.status().ids,[bed.scree,bed.litter]);
  stream.update(new Map(),0,0,0,461,.1,2);
  assert.equal(stream.status().gpuBytes,0);
  assert.equal(uniforms.bed0.value,fall);
  assert.deepEqual(closed.sort((a,b)=>a-b),ids);
  assert.equal(released.length,3);
  stream.dispose();
  assert.equal(closed.length,3);
});

test('Sol · un décodeur périmé, une image invalide ou un départ en plein transfert laissent les textures intactes',async()=>{
  const {jobs,closed,uniforms,stream,fall,frame}=fixture();
  frame([1,4]);frame([5]);frame([5]);
  assert.equal(jobs[0].signal.aborted,true);
  assert.equal(jobs.length,1);
  jobs[0].ok();await tick();
  assert.deepEqual(closed,[1]);
  frame([5]);jobs[1].ok(10);await tick();
  assert.equal(frame([5]).errors,1);
  assert.equal(jobs.length,2);
  assert.equal(uniforms.bed0.value,fall);
  frame([8,3],1);
  assert.equal(jobs[2].width,320);
  jobs[2].ok();await tick();frame([8,3],1);
  assert.equal(stream.status().bitmapBytes,pixels/4);
  frame([6,8],3);
  assert.deepEqual(closed,[1,5,8]);
  stream.dispose();jobs[3].ok();await tick();
  assert.deepEqual(closed,[1,5,8,6]);
  assert.equal(stream.status().bitmapBytes,0);
  assert.equal(stream.status().gpuBytes,0);
});
