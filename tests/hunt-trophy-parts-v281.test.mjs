import assert from 'node:assert/strict';
import test from 'node:test';
import {build} from 'esbuild';
import {createRequire} from 'node:module';
import {runInNewContext} from 'node:vm';
import {fileURLToPath} from 'node:url';

const bundle=await build({stdin:{contents:`
export {drawFieldTrophyPartV281} from './systems/huntTrophyPartsV281';
export {drawFlayedHumanBodyV270} from './systems/huntRitualPresentationV270';
export {createVisionCanvasContext} from './visionCanvas';`,
  resolveDir:fileURLToPath(new URL('../app/game/',import.meta.url)),loader:'ts'},bundle:true,write:false,
  format:'cjs',platform:'node',logLevel:'silent'});
const compiled={exports:{}};
runInNewContext(bundle.outputFiles[0].text,{module:compiled,exports:compiled.exports,require:createRequire(import.meta.url)});
const r=compiled.exports;
function recorder(){
  const draws=[],clips=[],stack=[];let state={filter:'saturate(.6)',globalAlpha:.37},path=[];
  const context=new Proxy({canvas:{width:400,height:400},
    save(){stack.push({...state});},restore(){assert.ok(stack.length);state=stack.pop();},
    drawImage(...args){draws.push({args,filter:state.filter,alpha:state.globalAlpha});},
    beginPath(){path=[];},moveTo(...p){path.push(['move',...p]);},lineTo(...p){path.push(['line',...p]);},
    rect(...p){path.push(['rect',...p]);},clip(rule){clips.push({rule,path:[...path]});},
    getTransform(){return {a:1,b:0,c:0,d:1,e:0,f:0};},
    translate(){},rotate(){},scale(){},closePath(){},ellipse(){},fill(){},stroke(){},
  },{get:(target,key)=>key in target?target[key]:state[key],set:(_target,key,value)=>{state[key]=value;return true;}});
  return {context,draws,clips,depth:()=>stack.length,state:()=>({...state})};
}
const human={width:1024,height:1536},skull={width:1254,height:1254},spine={width:256,height:384};

test('removing the human forearm masks only its measured source and never redraws it during sway',()=>{
  const intact=recorder(),removed=recorder();
  r.drawFlayedHumanBodyV270(intact.context,human,70,false,.03);
  r.drawFlayedHumanBodyV270(removed.context,human,70,false,.03,true);
  assert.equal(intact.draws.length,3);assert.equal(removed.draws.length,2);
  assert.equal(removed.draws.some(draw=>draw.args[1]===323&&draw.args[2]===1180&&draw.args[3]===112),false);
  assert.equal(removed.draws[0].args[1],323,'the original trunk remains');
  assert.ok(removed.clips[0].path.some(command=>command[0]==='move'));
  assert.equal(removed.depth(),0);assert.deepEqual(removed.state(),{filter:'saturate(.6)',globalAlpha:.37});
});

test('native human exposure is local to normal vision and includes both articulated forearms',()=>{
  for(const mode of ['normal','thermal','electro','predtech']){
    const record=recorder();
    const context=r.createVisionCanvasContext(record.context,mode);
    r.drawFlayedHumanBodyV270(context,human,70,false,.03);
    assert.equal(record.draws.length,3);
    for(const draw of record.draws){assert.equal(draw.filter,mode==='normal'?'saturate(.6) brightness(1.4)':'saturate(.6)');assert.equal(draw.alpha,.37);}
    assert.equal(record.depth(),0);assert.deepEqual(record.state(),{filter:'saturate(.6)',globalAlpha:.37});
  }
});

test('four held anatomy choices use distinct native sources and leave inherited Canvas state unchanged',()=>{
  for(const part of ['head','skull-spine','spine','limb'])for(const facing of [-1,1]){
    const record=recorder();
    assert.equal(r.drawFieldTrophyPartV281(record.context,{human,skull,spine},{part,anchor:{x:120,y:80},size:62,
      elapsed:4,progress:.82,facing,rotation:.2}),true);
    const sources=record.draws.map(draw=>draw.args[0]);
    if(part==='head'||part==='limb')assert.deepEqual(sources,[human]);
    if(part==='spine')assert.deepEqual(sources,Array(8).fill(spine));
    if(part==='skull-spine')assert.deepEqual(sources,[...Array(8).fill(spine),skull]);
    assert.equal(record.depth(),0);assert.deepEqual(record.state(),{filter:'saturate(.6)',globalAlpha:.37});
  }
});

test('reduced gore and missing images keep a nontextured part marker, without inventing anatomical textures',()=>{
  for(const part of ['head','skull-spine','spine','limb'])for(const reducedGore of [false,true]){
    const record=recorder();
    assert.equal(r.drawFieldTrophyPartV281(record.context,reducedGore?{human,skull,spine}:{human:null,skull:null,spine:null},
      {part,anchor:{x:120,y:80},size:62,elapsed:4,progress:.82,facing:1,reducedGore}),true);
    assert.equal(record.draws.length,0);assert.equal(record.depth(),0);
  }
  const record=recorder();
  assert.equal(r.drawFieldTrophyPartV281(record.context,{human,skull,spine},
    {part:'spine',anchor:{x:NaN,y:80},size:62,elapsed:4,progress:.82,facing:1}),false);
  assert.equal(record.draws.length,0);assert.equal(record.depth(),0);
});
