/** Observational browser instrumentation, installed before the unchanged fixture.
 * No synthetic input, packet/clock rewrite, retry, extra animation loop or product
 * state mutation. All buffers and the two optional captured images are bounded. */
export function installIslesOpticsObserverV272({label}) {
  const limits={updates:1200,network:4096,events:256,marks:128,errors:32};
  const trace={label,timeOrigin:performance.timeOrigin,limits,updates:[],network:[],events:[],marks:[],errors:[],dropped:{},overhead:{}};
  let serial=0,lastUpdate=-Infinity,phase='loading',captureArm=null;
  const captured=new Map();
  const push=(kind,value)=>{const list=trace[kind];list.push({index:++serial,...value});if(list.length>limits[kind]){list.shift();trace.dropped[kind]=(trace.dropped[kind]??0)+1;}};
  const measure=(kind,start)=>{const ms=performance.now()-start,v=trace.overhead[kind]??{count:0,totalMs:0,maxMs:0};v.count++;v.totalMs+=ms;v.maxMs=Math.max(v.maxMs,ms);trace.overhead[kind]=v;};
  const clock=()=>{const now=performance.now();return{nowMs:now,epochMs:performance.timeOrigin+now,wallMs:Date.now()};};
  const element=target=>target instanceof Element?{tag:target.tagName,id:target.id,isCanvas:target.tagName==='CANVAS',inButton:!!target.closest('button'),inInput:!!target.closest('input,textarea,select')}:null;
  const views=game=>game.remotePresentation().peers.map(({id,view:v})=>({id,view:v?{session:v.session,revision:v.revision,receivedAt:v.receivedAt,ageMs:v.ageMs,fresh:v.fresh,maskFlashAt:v.maskFlashAt,
    frame:v.frame?{pose:v.frame.pose,maskWorn:v.frame.maskWorn,maskFlash:v.frame.maskFlash??null,cloakAmount:v.frame.cloakAmount,cloakProfile:v.frame.cloakProfile,aiming:v.frame.aiming}:null}:null}));
  const state=()=>{
    const game=window.__islesV1;if(!game)return null;
    const actor=game.actor(),audio=game.remoteAudio(),face=game.face(),life=game.living?.();
    return{...clock(),phase,simulationSeconds:game.seconds(),world:game.roomClock(),paused:game.paused(),hidden:document.hidden,hasFocus:document.hasFocus(),focus:element(document.activeElement),vision:game.vision(),mask:game.mask(),
      actor:{cloaked:actor.cloaked,cloakEnergy:actor.cloakEnergy,health:life?.health??null},
      face:{maskFlashAt:face.maskFlashAt,cloakChangedAt:face.cloakChangedAt,cloakProfile:face.cloakProfile,cue:face.cue??null,audioAge:face.audioAge},
      views:views(game),native:game.hunterVisuals().map(v=>({id:v.id,native:v.native,key:v.key,maskWorn:v.maskWorn,maskFlashAt:v.maskFlashAt,cloaked:v.cloaked,optics:v.optics,opticsTexture:v.opticsTexture,vocalCue:v.vocalCue,vocalAge:v.vocalAge})),
      audio:{lastUpdateMs:audio.lastUpdateMs,started:audio.started,active:audio.active,channels:audio.channels,creating:audio.creating,suppressed:audio.suppressed,expired:audio.expired,failures:audio.failures,closed:audio.closed,peers:audio.peers}};
  };
  const bridge=()=>{const game=window.__islesV1;if(!game)return null;return{...clock(),simulationSeconds:game.seconds(),paused:game.paused(),maskFlashAt:game.face().maskFlashAt,views:views(game),audio:game.remoteAudio()};};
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
      try{return handler.call(this,message);}finally{const afterStart=performance.now();if(info)try{push('network',{direction:'received',socket:this.__traceSocketV272,phase,...at,...info,before,after:bridge()});}catch(error){fault(error);}measure('afterReceiveObservation',afterStart);}
    }:handler);}
    send(data){const result=super.send(data),start=performance.now();try{const info=decode(data);if(info)push('network',{direction:'sent',socket:this.__traceSocketV272,phase,...clock(),...info,local:bridge()});}catch(error){fault(error);}measure('send',start);return result;}
  };
  const nativeRAF=window.requestAnimationFrame;
  window.requestAnimationFrame=function(callback){return nativeRAF.call(this,function(frameAt){
    try{return callback.call(this,frameAt);}finally{
      const start=performance.now();try{const game=window.__islesV1,update=game?.remoteAudio().lastUpdateMs;if(Number.isFinite(update)&&update!==lastUpdate){
        lastUpdate=update;const current=state();push('updates',{...current,rafTimeMs:frameAt,callbackFinishedAt:performance.now()});
        if(captureArm&&!captured.has(captureArm.name)){
          const v=current.native.find(item=>captureArm.target==='local'?item.id==='me':item.id.startsWith('remote:'));
          if(v&&v.cloaked>.9&&v.optics>0&&v.opticsTexture){const canvas=document.querySelector('[data-isles-play-v1] > canvas[tabindex="0"]'),captureStart=performance.now();
            if(canvas){captured.set(captureArm.name,{name:captureArm.name,state:current,visual:v,image:canvas.toDataURL('image/png'),captureMs:performance.now()-captureStart});captureArm=null;}
          }
        }
      }}catch(error){fault(error);}measure('postUpdateObservation',start);
    }
  });};
  for(const name of ['keydown','keyup'])window.addEventListener(name,event=>{if(!['KeyL','KeyC','KeyK','Backslash','Escape'].includes(event.code))return;try{push('events',{...clock(),phase,event:name,code:event.code,key:event.key,repeat:event.repeat,isTrusted:event.isTrusted,defaultPrevented:event.defaultPrevented,target:element(event.target),state:state()});}catch(error){fault(error);}},true);
  for(const name of ['focus','blur','focusin','focusout','visibilitychange','webglcontextlost','webglcontextrestored'])window.addEventListener(name,event=>{try{push('events',{...clock(),phase,event:name,target:element(event.target),hidden:document.hidden,hasFocus:document.hasFocus(),state:state()});}catch(error){fault(error);}},true);
  window.__islesOpticsTraceV272={
    mark(name,detail={}){phase=name;push('marks',{...clock(),name,detail,state:state()});return{phase,...clock()};},
    armCapture(name,target){if(captured.size>=2)return false;captureArm={name,target};return true;},
    captureNames:()=>[...captured.keys()],
    report:()=>({...trace,phase,lastUpdate,captures:[...captured.values()].map(({image,...rest})=>rest)}),
    captured:()=>[...captured.values()],
    snapshot:state,
  };
}
