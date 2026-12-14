import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import test from "node:test";
import ts from "typescript";
import {build} from "esbuild";

const bundle=await build({stdin:{contents:`export * from './app/game/isles/islesSaveV1';
export * from './app/game/isles/islesBiomaskV1';
export * from './app/game/isles/islesFieldcraftV268';`,resolveDir:process.cwd()},
  bundle:true,write:false,platform:"node",format:"esm",logLevel:"silent"});
const G=await import("data:text/javascript;base64,"+Buffer.from(bundle.outputFiles[0].text).toString("base64"));

// Run the actual host's persistence and exit callbacks. React's state slots,
// the clock and a storage device are fixture inputs; no copied retry policy.
const source=ts.createSourceFile("IslesModeV1.tsx",readFileSync(new URL("../app/game/IslesModeV1.tsx",import.meta.url),"utf8"),
  ts.ScriptTarget.Latest,true,ts.ScriptKind.TSX);
const callbacks=new Map();
let cleanupPersistence="";
let recoveryInput="";
function collect(node){
  if(ts.isVariableDeclaration(node)&&ts.isIdentifier(node.name)&&["persist","leaveIslesV3","discardIslesExitV3"].includes(node.name.text)){
    assert(!callbacks.has(node.name.text));assert(ts.isArrowFunction(node.initializer));
    callbacks.set(node.name.text,node.initializer.getText(source));
  }
  if(ts.isIfStatement(node)&&node.expression.getText(source)==="!discardExitSaveRef.current"){
    assert.equal(cleanupPersistence,"");const statements=node.parent.statements,index=statements.indexOf(node);
    cleanupPersistence=node.getText(source)+"\n"+statements[index+1].getText(source);
  }
  if(ts.isIfStatement(node)&&node.expression.getText(source).startsWith('once("KeyG")&&groundMask&&'))recoveryInput=node.getText(source);
  ts.forEachChild(node,collect);
}
collect(source);assert.equal(callbacks.size,3);assert.ok(cleanupPersistence);assert.ok(recoveryInput);
const body=ts.transpileModule(`
  let worldDirty=true,lastSave=0,saveNote="";
  const persist=${callbacks.get("persist")};
  saveBeforeExitRef.current=persist;
  const leaveIslesV3=${callbacks.get("leaveIslesV3")};
  const discardIslesExitV3=${callbacks.get("discardIslesExitV3")};
  const cleanup=()=>{${cleanupPersistence}};
  return {persist,leaveIslesV3,discardIslesExitV3,cleanup,read:()=>({worldDirty,lastSave,saveNote,freeDirty:free?.dirty,discard:discardExitSaveRef.current})};
`,{compilerOptions:{target:ts.ScriptTarget.ES2022,module:ts.ModuleKind.None}}).outputText;

function storage(){
  const data=new Map();
  return {data,fault:null,reads:0,writes:0,
    getItem(key){this.reads++;if(this.fault==="read")throw Error("read refused");return data.get(key)??null;},
    setItem(key,value){this.writes++;if(this.fault==="quota")throw Error("quota exceeded");if(this.fault!=="drop")data.set(key,value);},
  };
}
const input={actor:{x:10,y:0,z:10,facing:0,grounded:true,health:100},groundAt:()=>0,clear:()=>true};

for(const blocked of [true,false]){
  test(`the actual G handler ${blocked?"preserves another interaction when the mask is unreachable":"reserves the input for an accepted physical recovery"}`,()=>{
    const actor={...input.actor},context={...input,actor},session=G.createIslesBiomaskV1({biomaskId:"jungle"},"free:qa");
    G.commandIslesBiomaskV1(session,{type:"drop"},context);G.stepIslesBiomaskV1(session,2,context);
    if(blocked)actor.x+=1;
    const pressed=new Set(["KeyG"]),environment={pressed,actor,groundMask:G.islesGroundBiomaskV1(session),once:code=>pressed.has(code),
      runBiomaskCommand:command=>G.commandIslesBiomaskV1(session,command,context).accepted};
    new Function(...Object.keys(environment),recoveryInput)(...Object.values(environment));
    assert.equal(pressed.has("KeyG"),blocked);
    assert.equal(session.item.mask.operation?.kind??null,blocked?null:"recover");
  });
}
function mount(kind="world",raw){
  const device=storage(),profile=G.defaultIslesProfileV1(),ref={current:undefined};
  const biomask=G.createIslesBiomaskV1({biomaskId:"jungle"},kind+":qa",raw);
  if(!biomask.unavailable)G.damageIslesBiomaskV1(biomask,{amount:18,hit:"head"},input);
  const fieldcraft=G.createIslesFieldcraftV268({runId:"qa",modeId:kind,
    kit:{armorId:"hunter",carryingCapacity:4,fieldToolIds:[],toolCondition:100,reinforcedTool:false}});
  const view={blocked:null,paused:false,quits:0,restart:0};
  const clock={time:2500,now(){return this.time;}};
  const environment={...G,biomaskSessionRef:ref,biomask,biomaskInput:()=>input,fieldcraft,
    worldProfile:kind==="world"?profile:null,free:kind==="free"?{profile,dirty:true}:null,bible:null,suite:null,infestation:null,
    readProfileStorage:()=>device,performance:clock,saveBeforeExitRef:{current:()=>true},discardExitSaveRef:{current:false},
    setBlockedExitV3:value=>{view.blocked=value;},pauseRef:{current:value=>{view.paused=value;}},
    setRestart:change=>{view.restart=change(view.restart);},onQuit:()=>{view.quits++;}};
  const host=new Function(...Object.keys(environment),body)(...Object.values(environment));
  return {device,profile,biomask,ref,clock,view,host};
}

for(const action of ["quit","restart"]){
  test(`explicit ${action} without saving skips the actual teardown write even when storage recovers`,()=>{
    const f=mount();f.device.fault="quota";f.host.leaveIslesV3(action);
    const writes=f.device.writes;f.device.fault=null;
    f.host.discardIslesExitV3(action);f.host.cleanup();
    assert.equal(f.device.writes,writes);assert.equal(f.device.data.size,0);
    assert.equal(f.view.quits,action==="quit"?1:0);assert.equal(f.view.restart,action==="restart"?1:0);
    assert.equal(f.host.read().discard,false,"the opt-out is consumed by this teardown, not a future scene");
  });
}

for(const kind of ["world","free"]){
  test(`${kind}: a refused biomask profile write remains dirty and a retry preserves its exact damage`,()=>{
    const f=mount(kind);f.device.fault="quota";
    assert.equal(f.host.persist(),false);
    assert.equal(kind==="world"?f.host.read().worldDirty:f.host.read().freeDirty,true);
    assert.match(f.host.read().saveNote,/non enregistrée/);
    assert.equal(f.device.data.size,0);
    assert.equal(f.ref.current.items[0].mask.condition,55);
    f.clock.time=5001;f.device.fault=null;
    assert.equal(f.host.persist(),true);
    assert.equal(kind==="world"?f.host.read().worldDirty:f.host.read().freeDirty,false);
    assert.equal(f.host.read().lastSave,5001);assert.equal(f.host.read().saveNote,"");
    const reopened=G.loadIslesProfileV1(f.device).profile;
    assert.equal(reopened.biomasksV1.items[0].mask.condition,55);
    assert.equal(reopened.biomasksV1.items[0].mask.maskId,"jungle");
  });
}

for(const fault of ["drop","read"]){
  test(`a ${fault} failure cannot be mistaken for a confirmed Isles write`,()=>{
    const f=mount();f.device.fault=fault;
    assert.equal(f.host.persist(),false);assert.equal(f.host.read().worldDirty,true);
    f.device.fault=null;assert.equal(f.host.persist(),true);
    assert.equal(G.loadIslesProfileV1(f.device).profile.biomasksV1.items[0].mask.condition,55);
  });
}

for(const action of ["quit","restart"]){
  test(`the actual ${action} handler retains the scene until its profile is confirmed`,()=>{
    const f=mount();f.device.fault="quota";
    f.host.leaveIslesV3(action);
    assert.equal(f.view.blocked,action);assert.equal(f.view.paused,true);
    assert.equal(f.view.quits,0);assert.equal(f.view.restart,0);
    f.device.fault=null;f.host.leaveIslesV3(action);
    assert.equal(f.view.blocked,null);
    assert.equal(f.view.quits,action==="quit"?1:0);
    assert.equal(f.view.restart,action==="restart"?1:0);
    assert.equal(G.loadIslesProfileV1(f.device).profile.biomasksV1.items[0].mask.condition,55);
  });
}

test("an unsupported biomask ledger stays byte-equivalent while the real host retries other profile progress",()=>{
  const raw={version:99,items:[{unreadable:"future-mask",condition:17}],future:{keep:[1,2,3]}};
  const f=mount("world",raw);f.profile.honor=27;f.device.fault="quota";
  assert.equal(f.host.persist(),false);assert.equal(f.biomask.item,null);
  f.device.fault=null;assert.equal(f.host.persist(),true);
  const reopened=G.loadIslesProfileV1(f.device);
  assert.deepEqual(reopened.profile.biomasksV1,raw);assert.equal(reopened.profile.honor,27);
  assert.match(reopened.warning,/Registre/);
});

test("a test island with no durable profile can leave without creating an Isles save",()=>{
  const f=mount("view");f.device.fault="quota";
  f.host.leaveIslesV3("quit");assert.equal(f.view.quits,1);
  assert.equal(f.device.writes,0);assert.equal(f.ref.current.items[0].mask.condition,55);
});
