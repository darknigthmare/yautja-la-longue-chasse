/** Observational browser instrumentation, installed before the unchanged fixture.
 * No synthetic input, packet/clock rewrite, retry, extra animation loop or product
 * state mutation. All buffers and the optional telemetry observations are bounded.
 * An optics witness only reports a pulse consumed unrendered; any new public press is the caller's. */
export function installIslesRuntimeObserverV272({label}) {
  const limits={updates:1200,network:4096,events:256,marks:128,errors:32};
  const trace={label,timeOrigin:performance.timeOrigin,limits,updates:[],network:[],events:[],marks:[],errors:[],dropped:{},overhead:{}};
  let serial=0,lastUpdate=-Infinity,lastRender=-Infinity,lastGame=null,renderGeneration=0,renderIndex=0,phase='loading',opticsArm=null,voicesArm=null;
  const observations=new Map(),voiceObservations=new Map(),missedOptics=[];
  // QA listeners run right after a completed render, inside that same frame callback.
  // A RAF poller registered before the game's own request runs before it in the next
  // frame and only ever sees the previous image; these hooks do not depend on that order.
  const renderHooks=new Set();
  const push=(kind,value)=>{const list=trace[kind];list.push({index:++serial,...value});if(list.length>limits[kind]){list.shift();trace.dropped[kind]=(trace.dropped[kind]??0)+1;}};
  const measure=(kind,start)=>{const ms=performance.now()-start,v=trace.overhead[kind]??{count:0,totalMs:0,maxMs:0};v.count++;v.totalMs+=ms;v.maxMs=Math.max(v.maxMs,ms);trace.overhead[kind]=v;};
  const clock=()=>{const now=performance.now();return{nowMs:now,epochMs:performance.timeOrigin+now,wallMs:Date.now()};};
  const element=target=>target instanceof Element?{tag:target.tagName,id:target.id,isCanvas:target.tagName==='CANVAS',inButton:!!target.closest('button'),inInput:!!target.closest('input,textarea,select')}:null;
  const views=game=>game.remotePresentation().peers.map(({id,view:v})=>({id,view:v?{session:v.session,revision:v.revision,receivedAt:v.receivedAt,ageMs:v.ageMs,fresh:v.fresh,maskFlashAt:v.maskFlashAt,
    frame:v.frame?{pose:v.frame.pose,maskWorn:v.frame.maskWorn,maskFlash:v.frame.maskFlash??null,cloakAmount:v.frame.cloakAmount,cloakProfile:v.frame.cloakProfile,aiming:v.frame.aiming}:null}:null}));
  const state=()=>{
    const game=window.__islesV1;if(!game)return null;
    const actor=game.actor(),audio=game.remoteAudio(),face=game.face(),life=game.living?.();
    return{...clock(),phase,renderToken:game.timing().render??0,renderGeneration,renderIndex,simulationSeconds:game.seconds(),world:game.roomClock(),paused:game.paused(),hidden:document.hidden,hasFocus:document.hasFocus(),focus:element(document.activeElement),vision:game.vision(),mask:game.mask(),
      actor:{cloaked:actor.cloaked,cloakEnergy:actor.cloakEnergy,health:life?.health??null},
      face:{maskFlashAt:face.maskFlashAt,cloakChangedAt:face.cloakChangedAt,cloakProfile:face.cloakProfile,cue:face.cue??null,audioAge:face.audioAge},
      views:views(game),native:game.hunterVisuals().map(v=>({id:v.id,native:v.native,key:v.key,maskWorn:v.maskWorn,maskFlashAt:v.maskFlashAt,cloaked:v.cloaked,optics:v.optics,opticsTexture:v.opticsTexture,vocalCue:v.vocalCue,vocalAge:v.vocalAge})),
      audio:{lastUpdateMs:audio.lastUpdateMs,started:audio.started,active:audio.active,channels:audio.channels,creating:audio.creating,suppressed:audio.suppressed,expired:audio.expired,failures:audio.failures,closed:audio.closed,peers:audio.peers}};
  };
  const bridge=()=>{const game=window.__islesV1;if(!game)return null;const audio=game.remoteAudio(),face=game.face();return{...clock(),simulationSeconds:game.seconds(),paused:game.paused(),maskFlashAt:face.maskFlashAt,face:{cue:face.cue??null,audioAge:face.audioAge},views:views(game),audio};};
  const fault=error=>push('errors',{...clock(),error:String(error?.stack??error)});
  const decode=data=>{if(typeof data!=='string'||data.length>65536)return null;try{const raw=JSON.parse(data),body=raw?.payload;if(raw?.event!=='broadcast')return null;
    const from=body?.payload?.from,event=body?.event,packet=body?.payload?.packet;
    if(event==='presentation'&&packet)return{event,from,packet:{v:packet.v,session:packet.session,revision:packet.revision,seq:packet.seq,t:packet.t,baseline:packet.baseline??false,ageMs:packet.ageMs??null,frame:{maskFlash:packet.frame?.maskFlash??null,maskWorn:packet.frame?.maskWorn,cloakAmount:packet.frame?.cloakAmount,cloakProfile:packet.frame?.cloakProfile,pose:packet.frame?.pose,aiming:packet.frame?.aiming}}};
    if(event==='vocal'&&packet)return{event,from,packet};
    if(event==='appearance'&&packet)return{event,from,packet:{session:packet.session,revision:packet.revision,mask:packet.profile?.appearance?.biomaskId,body:packet.profile?.appearance?.bodyMorphId}};
    if(event==='clock')return{event,from,seconds:body?.payload?.seconds};
    return null;}catch{return null;}};
  const NativeSocket=window.WebSocket,onmessage=Object.getOwnPropertyDescriptor(NativeSocket.prototype,'onmessage');
  let nextSocket=0;
  window.WebSocket=class extends NativeSocket{
    constructor(...args){super(...args);this.__traceSocketV272=++nextSocket;}
    get onmessage(){return this.__traceHandlerV272??null;}
    set onmessage(handler){this.__traceHandlerV272=handler;onmessage.set.call(this,typeof handler==='function'?function(message){
      const start=performance.now();let info=null,before=null,at=null;
      try{info=decode(message.data);if(info){at=clock();before=bridge();}}catch(error){fault(error);}
      measure('beforeReceiveObservation',start);
      try{return handler.call(this,message);}finally{const afterStart=performance.now();if(info)try{const after=bridge();push('network',{direction:'received',socket:this.__traceSocketV272,phase,...at,...info,before,after});
        // Remember the flash token accepted by the store for an armed optics witness, so a
        // completed render can tell an unrendered (consumed) pulse from one not yet received.
        if(opticsArm&&opticsArm.target==='remote'&&info.event==='presentation'){const token=after?.views?.find(item=>item.view?.maskFlashAt!=null&&item.view.maskFlashAt!==opticsArm.previousToken)?.view.maskFlashAt;if(token!=null)opticsArm.receivedToken??=token;}
      }catch(error){fault(error);}measure('afterReceiveObservation',afterStart);}
    }:handler);}
    send(data){const result=super.send(data),start=performance.now();try{const info=decode(data);if(info)push('network',{direction:'sent',socket:this.__traceSocketV272,phase,...clock(),...info,local:bridge()});}catch(error){fault(error);}measure('send',start);return result;}
  };
  const nativeRAF=window.requestAnimationFrame;
  window.requestAnimationFrame=function(callback){return nativeRAF.call(this,function(frameAt){
    let beforeGame=null,beforeRender=0;
    try{beforeGame=window.__islesV1;beforeRender=beforeGame?.timing().render??0;}catch(error){fault(error);}
    try{return callback.call(this,frameAt);}finally{
      const start=performance.now();try{const game=window.__islesV1,render=game?.timing().render;
        if(game&&game!==lastGame){lastGame=game;lastRender=-Infinity;renderGeneration++;}
        // Audio can update synchronously on network delivery. Only the render
        // accumulator, advanced after scene.render, proves a completed image.
        if(Number.isFinite(render)&&render>0&&render!==lastRender&&(game!==beforeGame||render>beforeRender)){
        lastRender=render;lastUpdate=game.remoteAudio().lastUpdateMs;renderIndex++;
        const current=state();push('updates',{...current,rafTimeMs:frameAt,callbackFinishedAt:performance.now()});
        if(opticsArm&&!observations.has(opticsArm.name)){
          const v=current.native.find(item=>opticsArm.target==='local'?item.id==='me':item.id.startsWith('remote:'));
          if(v&&v.cloaked>.9&&v.optics>0&&v.opticsTexture&&v.maskFlashAt>=0&&v.maskFlashAt!==opticsArm.previousFlashAt){
            observations.set(opticsArm.name,{name:opticsArm.name,state:current,visual:v,attempt:opticsArm.attempt});opticsArm=null;
          }
          // The remote pulse lives YAUTJA_MASK_FLASH_DURATION_V267 of observer wall time and is
          // consumed permanently once expired. A completed render after its receipt that shows
          // no pulse proves this attempt can no longer be observed (frames slower than the pulse).
          else if(v&&opticsArm.receivedToken!=null&&v.maskFlashAt<0){missedOptics.push({name:opticsArm.name,attempt:opticsArm.attempt,token:opticsArm.receivedToken,state:current,visual:v});opticsArm=null;}
        }
        if(voicesArm&&!voiceObservations.has(voicesArm.name)){
          const age=value=>Number.isFinite(value)&&value>=0;
          const remote=current.audio.peers.find(peer=>peer.ready&&peer.cue===voicesArm.remoteCue&&age(peer.age));
          const visual=remote&&current.native.find(item=>item.id==='remote:'+remote.id&&item.native&&item.vocalCue===voicesArm.remoteCue&&age(item.vocalAge));
          const events=trace.network.filter(item=>item.index>voicesArm.afterIndex&&item.event==='vocal');
          const localEvents=events.filter(item=>item.direction==='sent');
          const remoteEvents=events.filter(item=>item.direction==='received'&&item.from===remote?.id);
          const localStart=localEvents[0],remoteStart=remoteEvents[0];
          // A single actual start in each direction excludes stop/replay between
          // arming and this completed image. Receipt ages include catch-up offsets:
          // only positive playback observations may bound the played interval.
          if(!current.paused&&current.face.cue===voicesArm.localCue&&age(current.face.audioAge)&&current.audio.active===1&&current.audio.channels>=1&&current.audio.started===voicesArm.remoteStarted+1&&visual&&
            localEvents.length===1&&remoteEvents.length===1&&localStart.packet.action==='start'&&localStart.packet.cue===voicesArm.localCue&&
            remoteStart.packet.action==='start'&&remoteStart.packet.cue===voicesArm.remoteCue&&remoteStart.packet.session===remote.session&&remoteStart.packet.seq===remote.sequence){
            const localAccepted=localStart.local;
            if(!voicesArm.localObserved&&localAccepted&&!localAccepted.paused&&Number.isFinite(localAccepted.epochMs)&&localAccepted.face?.cue===voicesArm.localCue&&age(localAccepted.face.audioAge))
              voicesArm.localObserved={epochMs:localAccepted.epochMs,source:'active-local-after-send',audioPositionSeconds:localAccepted.face.audioAge};
            const remoteAccepted=remoteStart.after,acceptedPeer=remoteAccepted?.audio?.peers.find(peer=>peer.id===remote.id&&peer.session===remote.session&&peer.sequence===remote.sequence&&peer.ready&&peer.cue===voicesArm.remoteCue&&age(peer.age));
            if(!voicesArm.remoteObserved&&remoteAccepted&&!remoteAccepted.paused&&Number.isFinite(remoteAccepted.epochMs)&&remoteAccepted.audio.active===1&&remoteAccepted.audio.channels>=1&&remoteAccepted.audio.started===voicesArm.remoteStarted+1&&acceptedPeer)
              voicesArm.remoteObserved={epochMs:remoteAccepted.epochMs,source:'active-remote-after-receive',audioPositionSeconds:acceptedPeer.age};
            // An asynchronous channel may not be active in the network bridge.
            // Its first active native frame is only a start bound, never a span.
            voicesArm.localObserved??={epochMs:current.epochMs,source:'first-active-native-render',audioPositionSeconds:current.face.audioAge};
            voicesArm.remoteObserved??={epochMs:current.epochMs,source:'first-active-native-render',audioPositionSeconds:remote.age};
            const fromEpochMs=Math.max(voicesArm.localObserved.epochMs,voicesArm.remoteObserved.epochMs);
            if(current.epochMs>fromEpochMs){
              const identity=event=>({from:event.from,session:event.packet.session,revision:event.packet.revision,sequence:event.packet.seq,cue:event.packet.cue,eventIndex:event.index,epochMs:event.epochMs});
              voiceObservations.set(voicesArm.name,{name:voicesArm.name,armedAt:voicesArm.armedAt,state:current,visual,remote,
                localVoice:identity(localStart),remoteVoice:identity(remoteStart),
                playbackStarts:{local:voicesArm.localObserved,remote:voicesArm.remoteObserved},playbackSpan:{fromEpochMs,throughEpochMs:current.epochMs}});
              voicesArm=null;
            }
          }
        }
        for(const hook of [...renderHooks])try{hook();}catch(error){fault(error);}
      }}catch(error){fault(error);}measure('postUpdateObservation',start);
    }
  });};
  for(const name of ['keydown','keyup'])window.addEventListener(name,event=>{if(!['KeyL','KeyC','KeyK','Backslash','Escape'].includes(event.code))return;try{push('events',{...clock(),phase,event:name,code:event.code,key:event.key,repeat:event.repeat,isTrusted:event.isTrusted,defaultPrevented:event.defaultPrevented,target:element(event.target),state:state()});}catch(error){fault(error);}},true);
  for(const name of ['focus','blur','focusin','focusout','visibilitychange','webglcontextlost','webglcontextrestored'])window.addEventListener(name,event=>{try{push('events',{...clock(),phase,event:name,target:element(event.target),hidden:document.hidden,hasFocus:document.hasFocus(),state:state()});}catch(error){fault(error);}},true);
  window.__islesRuntimeTraceV272={
    mark(name,detail={}){phase=name;push('marks',{...clock(),name,detail,state:state()});return{phase,...clock()};},
    armOptics(name,target){if(observations.size>=2||observations.has(name)||missedOptics.length>=16)return false;const current=state(),v=current?.native.find(item=>target==='local'?item.id==='me':item.id.startsWith('remote:'));
      opticsArm={name,target,attempt:missedOptics.filter(item=>item.name===name).length+1,previousFlashAt:v?.maskFlashAt??-100,previousToken:current?.views.find(item=>item.view)?.view.maskFlashAt??null,receivedToken:null};return true;},
    missedOptics:name=>missedOptics.filter(item=>item.name===name).length,
    armVoices(name,localCue,remoteCue){const current=state();if(!current||voiceObservations.size>=2||voiceObservations.has(name))return false;voicesArm={name,localCue,remoteCue,afterIndex:serial,remoteStarted:current.audio.started,armedAt:clock()};return true;},
    observedOptics:()=>[...observations.keys()],
    observedVoices:()=>[...voiceObservations.keys()],
    voiceObservations:()=>[...voiceObservations.values()],
    report:()=>({...trace,phase,lastUpdate,lastRender,renderGeneration,renderIndex,optics:[...observations.values()],missedOptics,voices:[...voiceObservations.values()]}),
    lastObservedUpdate:()=>trace.updates.at(-1)??null,
    /** Bounded one-owner-per-barrier listener, called after each completed render. */
    afterRender(hook){if(typeof hook!=='function'||renderHooks.size>=8)return null;renderHooks.add(hook);return()=>{renderHooks.delete(hook);};},
    observations:()=>[...observations.values()],
    snapshot:state,
  };
}
