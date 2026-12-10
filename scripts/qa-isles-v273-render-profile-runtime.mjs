/** Serialized into the existing V272 fixture before the application. This adds no
 * RAF, interval, input, packet, clock rewrite, readPixels or render command.
 * Only additive source probes call it. Arrays contain primitives, not resources. */
export function installIslesRenderProfileV273(){
  const specification={warmupFrames:15,sampleFrames:30,windows:[
    {name:'control-before',detailed:false},{name:'detailed',detailed:true},{name:'control-after',detailed:false}]};
  const textures=new WeakMap(),windows=[],errors=[];
  let current=null,currentWindow=null,windowIndex=-1,sequence=0,previousRenderToken=0,resolveSuite=null,started=false,finished=false;
  const now=()=>performance.now();
  const fail=error=>{if(errors.length<32)errors.push(String(error?.stack??error));};
  // Measures the recorder's own work, including no-op probes in controls.
  // The clock call at entry, call-site/return costs and JIT effects remain outside
  // this lower bound. Bracketed controls separately expose their possible effect.
  const guarded=fn=>function(...args){
    const start=now(),atEntry=current;
    try{return Reflect.apply(fn,this,args);}catch(error){fail(error);}
    finally{const owner=atEntry??current;if(owner){owner.observerSelfMs+=now()-start;owner.probeCalls++;}}
  };
  const nextWindow=()=>{
    windowIndex++;
    if(windowIndex===specification.windows.length){finished=true;currentWindow=null;resolveSuite?.(true);return;}
    currentWindow={...specification.windows[windowIndex],warmup:[],frames:[],completed:0};windows.push(currentWindow);
  };
  const add=(target,key,amount=1)=>{target[key]=(target[key]??0)+amount;};
  const stageStart=name=>{if(!current?.detailed)return;if(name in current.openStages)throw new Error('Already open stage '+name);current.openStages[name]=now();};
  const stageEnd=name=>{
    if(!current?.detailed)return;
    const end=now(),start=current.openStages[name];if(!Number.isFinite(start))throw new Error('Missing start for '+name);
    add(current.stagesMs,name,end-start);delete current.openStages[name];
  };
  const textureInfo=(texture,id,kind)=>{
    if(!texture)return null;
    const metadata=textures.get(texture);if(!metadata)throw new Error('Native texture was not observed at construction');
    metadata.id=id;metadata.kind=kind;
    return{texture,version:texture.version,key:id+':'+kind};
  };
  const updateCallback=guarded(metadata=>{
    if(!current?.detailed)return;
    const key=(metadata.id??'unassigned')+':'+(metadata.kind??'unassigned');
    add(current.textureCallbacks,key);add(current.callbacksByPass,current.pass??'outside-pass');
  });
  const api={
    start(){
      if(started)throw new Error('V273 profile suite runs once per scene');
      started=true;
      return new Promise(resolve=>{resolveSuite=resolve;nextWindow();});
    },
    beginFrame:guarded(rafTime=>{
      if(!currentWindow)return;
      if(current)throw new Error('Previous production callback did not complete');
      current={index:++sequence,window:currentWindow.name,detailed:currentWindow.detailed,
        warmup:currentWindow.completed<specification.warmupFrames,rafTimeMs:rafTime,enteredAtMs:now(),
        renderTokenBefore:previousRenderToken,renderTokenAfter:null,completedRender:false,
        observerSelfMs:0,probeCalls:0,openStages:{},stagesMs:{},nativePainters:[],textureRequests:{},textureCallbacks:{},callbacksByPass:{},passes:[]};
    }),
    beginStage:guarded(stageStart),endStage:guarded(stageEnd),
    sceneState:guarded((state,zones)=>{
      if(!current)return;
      current.scene={zones,entities:state.entities.length,vision:state.vision??(state.thermal?'thermal':'normal'),night:!!state.night,
        seconds:state.seconds,yaw:state.yaw,zoomHalfHeight:state.zoomHalfHeight,
        target:{x:state.target.x,y:state.target.y,z:state.target.z},feet:{x:state.feet.x,y:state.feet.y,z:state.feet.z}};
    }),
    observeTexture:guarded(texture=>{
      if(textures.has(texture))throw new Error('Texture observed twice');
      const metadata={id:null,kind:null},previous=texture.onUpdate;textures.set(texture,metadata);
      texture.onUpdate=function(...args){updateCallback(metadata);return typeof previous==='function'?Reflect.apply(previous,this,args):undefined;};
    }),
    nativeBegin:guarded((id,_painter,body,optics)=>{
      if(!current?.detailed)return;
      if(current.native)throw new Error('Nested native painter');
      current.native={id,role:id==='me'?'local':id.startsWith('remote:')?'remote':'support',
        textures:[textureInfo(body,id,'body'),textureInfo(optics,id,'optics')].filter(Boolean),enteredAtMs:now()};
    }),
    nativePainted:guarded(()=>{
      if(!current?.detailed)return;
      if(!current.native)throw new Error('Missing native painter entry');
      current.native.painterMs=now()-current.native.enteredAtMs;
    }),
    nativeEnd:guarded((painter,frame,enabled)=>{
      if(!current?.detailed)return;
      const entry=current.native;if(!entry||!Number.isFinite(entry.painterMs))throw new Error('Incomplete native painter');
      for(const value of entry.textures){const requests=value.texture.version-value.version;
        if(!Number.isInteger(requests)||requests<0)throw new Error('Invalid texture version delta');
        add(current.textureRequests,value.key,requests);
      }
      current.nativePainters.push({id:entry.id,role:entry.role,ms:entry.painterMs,opticsIntensity:painter.maskOpticsIntensity??0,
        opticsEnabled:enabled??0,maskWorn:frame.maskWorn,pose:frame.pose,cloakAmount:frame.cloakAmount,
        bodyWidth:painter.canvas.width,bodyHeight:painter.canvas.height,
        opticsWidth:painter.maskOpticsCanvas?.width??0,opticsHeight:painter.maskOpticsCanvas?.height??0});
      delete current.native;
    }),
    beginPass:guarded(name=>{if(!current?.detailed)return;current.pass=name;stageStart('three.'+name);}),
    endPass:guarded((name,info)=>{
      if(!current?.detailed)return;stageEnd('three.'+name);
      if(current.pass!==name)throw new Error('Mismatched Three pass');
      current.passes.push({name,autoReset:info.autoReset,calls:info.render.calls,triangles:info.render.triangles,
        lines:info.render.lines,points:info.render.points,geometries:info.memory.geometries,textures:info.memory.textures});
      current.pass=null;
    }),
    renderCompleted:guarded((token,paused,hidden)=>{
      if(current){
        if(current.completedRender||!Number.isFinite(token)||token<=current.renderTokenBefore)throw new Error('A new completed production render is required');
        current.completedRender=true;current.renderTokenAfter=token;current.productionRenderMs=token-current.renderTokenBefore;
        current.paused=paused;current.hidden=hidden;
      }
      previousRenderToken=token;
    }),
    endFrame:guarded(()=>{
      if(!current)return;
      const frame=current;frame.callbackMs=now()-frame.enteredAtMs;
      if(!frame.completedRender)throw new Error('Callback ended without a completed production render');
      if(Object.keys(frame.openStages).length||frame.native||frame.pass)throw new Error('Unclosed rendering probe');
      if(frame.paused||frame.hidden)fail('Measured production callback was paused or hidden');
      delete frame.openStages;delete frame.pass;
      (frame.warmup?currentWindow.warmup:currentWindow.frames).push(frame);currentWindow.completed++;current=null;
      if(currentWindow.completed===specification.warmupFrames+specification.sampleFrames)nextWindow();
    }),
    report(){return{schema:1,specification,timeOrigin:performance.timeOrigin,started,finished,completedFrames:sequence,
      unfinishedFrame:current?{index:current.index,window:current.window,completedRender:current.completedRender}:null,windows,errors};},
  };
  window.__islesRenderProfileV273=api;
}
