/** No RAF, clock override, input or GL command is introduced by this observer.
 * Times are synchronous main-thread occupancy, never isolated GPU times. */
export function installThreeCostV274(){
  const profile=window.__islesRenderProfileV273,windows=['control-before','detailed','control-after'];
  const specification={warmupFrames:2,sampleFrames:6,windows};
  const errors=[],frames=[],wrappedMethods=[],renderers=new WeakSet();
  let active=false,sequence=0,current=null;
  const now=()=>performance.now();
  const failure=error=>{if(errors.length<32)errors.push(String(error?.stack??error));};
  const add=(target,name,value)=>{target[name]=(target[name]??0)+value;};
  const observe=fn=>function(...args){try{return Reflect.apply(fn,this,args);}catch(error){failure(error);}};
  const beginStage=name=>{
    if(!current?.detailed||!current.pass)return;
    current.stack.push({name,start:now()});
  };
  const endStage=name=>{
    if(!current?.detailed||!current.pass)return;
    const end=now(),entry=current.stack.pop();
    if(entry?.name!==name)throw new Error('Unbalanced Three stage '+name);
    add(current.pass.stagesMs,name,end-entry.start);
  };
  const counters=renderer=>({calls:renderer.info.render.calls,triangles:renderer.info.render.triangles,
    lines:renderer.info.render.lines,points:renderer.info.render.points});
  const shadowState=(renderer,lights)=>({enabled:renderer.shadowMap.enabled,autoUpdate:renderer.shadowMap.autoUpdate,
    needsUpdate:renderer.shadowMap.needsUpdate,type:renderer.shadowMap.type,lights:lights.map(light=>({id:light.id,
      autoUpdate:light.shadow.autoUpdate,needsUpdate:light.shadow.needsUpdate,mapWidth:light.shadow.map?.width??null,
      mapHeight:light.shadow.map?.height??null,matrix:light.shadow.matrix.elements.slice()}))});
  const api={
    beginStage:observe(beginStage),endStage:observe(endStage),
    localCloak:observe((id,amount)=>{if(current&&id==='me')current.local.cloakAmount=amount;}),
    beginShadows:observe((renderer,lights)=>{
      if(!current?.detailed||!current.pass)return;
      current.pass.shadowBefore={counters:counters(renderer),state:shadowState(renderer,lights)};
      beginStage('shadow');
    }),
    endShadows:observe((renderer,lights)=>{
      if(!current?.detailed||!current.pass)return;
      endStage('shadow');const before=current.pass.shadowBefore.counters,after=counters(renderer);
      current.pass.shadowAfter={counters:after,state:shadowState(renderer,lights)};
      current.pass.shadowWork=Object.fromEntries(Object.entries(after).map(([key,value])=>[key,value-before[key]]));
    }),
    observeRenderer:observe(renderer=>{
      if(renderers.has(renderer))throw new Error('Renderer observed twice');renderers.add(renderer);
      const gl=renderer.getContext(),methods=new Map();
      for(let proto=Object.getPrototypeOf(gl);proto&&proto!==Object.prototype;proto=Object.getPrototypeOf(proto)){
        for(const [name,descriptor]of Object.entries(Object.getOwnPropertyDescriptors(proto))){
          if(name!=='constructor'&&typeof descriptor.value==='function'&&!methods.has(name))methods.set(name,descriptor.value);
        }
      }
      for(const [name]of methods){
        const original=gl[name];
        Object.defineProperty(gl,name,{configurable:true,writable:true,value:function(...args){
          if(!current?.detailed||!current.pass)return Reflect.apply(original,this,args);
          const pass=current.pass,phase=current.stack.at(-1)?.name??'other',start=now();
          try{return Reflect.apply(original,this,args);}finally{
            // Only observer bookkeeping is caught; the original GL exception propagates.
            try{const elapsed=now()-start,key=phase+':'+name;
              const record=pass.gl[key]??(pass.gl[key]={phase,method:name,count:0,ms:0,maxMs:0});
              record.count++;record.ms+=elapsed;record.maxMs=Math.max(record.maxMs,elapsed);
            }catch(error){failure(error);}
          }
        }});
        wrappedMethods.push(name);
      }
    }),
    start(){if(active||sequence)throw new Error('V274 observer runs once per scene');active=true;return profile.start();},
    report(){return{schema:1,specification,completedFrames:sequence,frames,wrappedMethods:wrappedMethods.slice().sort(),errors,
      unfinishedFrame:current?{index:current.index,pass:current.pass?.name,stages:current.stack.map(entry=>entry.name)}:null};},
  };
  const oldBegin=profile.beginFrame,oldEnd=profile.endFrame,oldPass=profile.beginPass,oldPassEnd=profile.endPass,oldScene=profile.sceneState;
  profile.beginFrame=function(...args){
    if(active){const index=sequence++,windowIndex=Math.floor(index/8);current={index:index+1,window:windows[windowIndex],
      warmup:index%8<2,detailed:windowIndex===1,passes:[],stack:[],pass:null};}
    return Reflect.apply(oldBegin,this,args);
  };
  profile.beginPass=function(name){
    if(current){if(current.pass)failure('Nested render pass');current.pass={name,stagesMs:{},gl:{}};}
    return Reflect.apply(oldPass,this,[name]);
  };
  profile.sceneState=function(state,zones){
    if(current){const local=state.entities.find(entity=>entity.id==='me');
      current.local={cloaked:local?.cloaked??false,cloakAmount:null,seconds:state.seconds};}
    return Reflect.apply(oldScene,this,[state,zones]);
  };
  profile.endPass=function(name,info){
    const result=Reflect.apply(oldPassEnd,this,[name,info]);
    if(current){if(current.pass?.name!==name)failure('Wrong render pass');else{current.pass.totalWork={...info.render};current.passes.push(current.pass);}current.pass=null;}
    return result;
  };
  profile.endFrame=function(...args){
    const result=Reflect.apply(oldEnd,this,args);
    if(current){if(current.stack.length||current.pass)failure('Unclosed Three probes');
      delete current.stack;delete current.pass;frames.push(current);current=null;if(sequence===24)active=false;}
    return result;
  };
  window.__islesThreeCostV274=api;
}
