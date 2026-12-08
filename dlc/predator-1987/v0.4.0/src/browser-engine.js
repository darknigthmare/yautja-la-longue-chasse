(()=>{
'use strict';
const D=window.__GAME_DATA__;
const Art=window.__PREDATOR_ART_API__, Progress=window.__PREDATOR_PROGRESS_API__, Film=window.__PREDATOR_FILM_COMPLETION_API__;
const artManifest=window.__PREDATOR_ART_MANIFEST__||{assets:[]};
const SPRITES=Art.createSpriteBank(artManifest,window.__PREDATOR_ART_SOURCES__||{});
SPRITES.ready.then(()=>{window.__PREDATOR_ART_STATUS__=SPRITES.summary();document.body.dataset.artReady='true';});
const drawnAssets=new Set(),drawnSprites=[],drawnLinks=[],drawnProcedurals=[];
let canopyBarkPattern=null;
function currentSceneMotion(){return Film.sceneMotionState({chapterId:chapter()?.id,stepIndex:S.stepIndex,stepElapsed:S.stepElapsed,hawkinsX:S.targets.find(actor=>actor.id==='hawkins')?.x});}
function currentArtPlan(){const location=loc()||{},ch=chapter()||{},state={stepIndex:S.stepIndex,stepElapsed:S.stepElapsed,playerX:S.x,cinematic:S.cinematic?.id,cinematicElapsed:S.cinematic?.elapsed||0,netCaptured:S.netCaptured,vultureFlightElapsed:S.vultureFlightElapsed,medicalTreated:S.medicalTreated,hawkinsX:S.targets.find(actor=>actor.id==='hawkins')?.x,sceneMotion:currentSceneMotion(),hasAsset:id=>!!SPRITES.get(id),assetBounds:id=>{const entry=SPRITES.get(id);return entry?Art.spriteRect(entry):null}};return Film.completeFilmArtPlan(Art.sceneArtPlan(location,ch,state),location,ch,state);}
function sprite(id,x,y,height,options={}){
 const entry=SPRITES.get(id);if(!entry)return false;
 const rect=options.sourceRect||Art.spriteRect(entry),pixelScale=options.referenceHeight?height/options.referenceHeight:null;
 const width=pixelScale?rect.width*pixelScale:options.width||height*rect.width/rect.height;
 const actualHeight=pixelScale?rect.height*pixelScale:options.width?width*rect.height/rect.width:height;
 const left=options.anchor?-options.anchor.x*pixelScale:-width/2,top=options.anchor?-options.anchor.y*pixelScale:-actualHeight;
 const margin=options.rotation?Math.max(width,actualHeight):Math.max(Math.abs(left),Math.abs(left+width));
 if(x+margin<0||x-margin>canvas.width||y+top+actualHeight<0||y+top>canvas.height)return true;
 ctx.save();ctx.globalAlpha*=options.alpha??1;ctx.translate(x,y);
 if(options.rotation)ctx.rotate(options.rotation);
 if(options.flip)ctx.scale(-1,1);
 ctx.drawImage(entry.image,rect.x,rect.y,rect.width,rect.height,left,top,width,actualHeight);ctx.restore();
 drawnAssets.add(id);drawnSprites.push({id,x,y,width,height:actualHeight,flip:!!options.flip,layer:options.layer||'world',
  ...(options.sequence?{sequence:options.sequence,frameIndex:options.frameIndex,sourceRect:{...rect},contact:{...options.anchor}}:{}),
  ...(options.action?{action:options.action,actionElapsed:options.actionElapsed}:{})});return true;
}
function drawSceneBackdrop(w,h){
 const plan=currentArtPlan(),pose=sceneBackdropGeometry(plan.background,w,h);
 if(!pose)return false;
 const {entry,rect,width,height}=pose;
 ctx.drawImage(entry.image,rect.x,rect.y,rect.width,rect.height,pose.x-width/2,pose.y-height,width,height);
 drawnAssets.add(plan.background);return true;
}
function hasCanopyActor(){
 if(S.review||S.cinematic||isHelicopterScene())return false;
 if(S.lane===2&&!(S.campaignId==='predator'&&S.netCaptured))return true;
 if(S.enemies.some(actor=>actor.alive&&actor.lane===2))return true;
 if(S.targets.some(actor=>actor.alive&&actor.lane===2&&!(chapter()?.id==='P10'&&actor.id==='dutch'&&S.thermal)))return true;
 return (chapter()?.observers||[]).some(actor=>actor.lane===2);
}
function canopySurfaceY(x){
 const target=Math.max(0,Math.min(canvas.width,x));let low=0,high=1;
 for(let i=0;i<14;i++){const t=(low+high)/2,u=1-t,curveX=3*u*u*t*canvas.width*.3+3*u*t*t*canvas.width*.65+t*t*t*canvas.width;if(curveX<target)low=t;else high=t;}
 const t=(low+high)/2,u=1-t;return u*u*u*385+3*u*u*t*320+3*u*t*t*415+t*t*t*365;
}
function drawCanopySupport(w,hasBackdrop){
 ctx.save();ctx.beginPath();ctx.moveTo(0,385);ctx.bezierCurveTo(w*.3,320,w*.65,415,w,365);
 const bark=SPRITES.get('log-bridge');
 if(hasBackdrop&&bark){
  if(!canopyBarkPattern){
   const rect=Art.spriteRect(bark),tile=document.createElement('canvas');tile.width=128;tile.height=32;
   tile.getContext('2d').drawImage(bark.image,rect.x+rect.width*.25,rect.y+rect.height*.40,rect.width*.5,rect.height*.18,0,0,128,32);
   canopyBarkPattern=ctx.createPattern(tile,'repeat');
  }
  ctx.strokeStyle='#1c2419';ctx.lineWidth=22;ctx.stroke();ctx.strokeStyle=canopyBarkPattern||'#3e392b';ctx.lineWidth=16;ctx.stroke();
  drawnAssets.add('log-bridge');
 }else{ctx.strokeStyle='#4b4d35';ctx.lineWidth=18;ctx.stroke();}
 if(!hasBackdrop){
  ctx.strokeStyle='#354a31';ctx.lineWidth=10;ctx.beginPath();ctx.moveTo(0,430);ctx.bezierCurveTo(w*.35,380,w*.7,455,w,405);ctx.stroke();
  ctx.lineWidth=5;ctx.strokeStyle='#283e2c';for(let i=80;i<w;i+=150){ctx.beginPath();ctx.moveTo(i,0);ctx.lineTo(i+Math.sin(i)*40,380);ctx.stroke();}
 }
 ctx.restore();
}
function sceneBackdropGeometry(id,w=canvas.width,h=canvas.height){
 const entry=SPRITES.get(id);if(!entry)return null;
 const rect=Art.spriteRect(entry),scale=Math.max(w/rect.width,h/rect.height),width=rect.width*scale,height=rect.height*scale;
 return {entry,rect,x:w/2,y:(h+height)/2,width,height,rotation:0};
}
function scenePropGeometry(placement,entry,plan=null,seen=new Set()){
 if(seen.has(placement))return null;seen.add(placement);
 const rect=Art.spriteRect(entry),width=placement.width||placement.height*rect.width/rect.height,height=width*rect.height/rect.width;
 const rotation=placement.rotation||0;
 // The rotated corners must sit on the chosen ground line, not rotate below it.
 const lowestCorner=Math.abs(width*Math.sin(rotation)/2)+Math.max(0,-height*Math.cos(rotation));
 let x=placement.screenSpace?placement.x:worldX(placement.x),y=Number.isFinite(placement.groundY)?placement.groundY-lowestCorner:placement.y;
 if(placement.canopyHang)y=canopySurfaceY(x)+12+height;
 if(placement.groundContact){
  const selfX=(placement.groundContact.u-.5)*width,selfY=(placement.groundContact.v-1)*height;
  x-=selfX*Math.cos(rotation)-selfY*Math.sin(rotation);
  y-=selfX*Math.sin(rotation)+selfY*Math.cos(rotation);
 }
 if(placement.attachment){
  const anchor=placement.attachment;let support;
  if(anchor.background&&anchor.asset===plan?.background){
   support=sceneBackdropGeometry(plan.background);if(!support)return null;
  }else{
   const parent=plan?.props.find(prop=>prop.asset===anchor.asset),parentEntry=parent&&SPRITES.get(parent.asset);
   if(!parent||!Art.mayRenderSceneProp(parentEntry?.asset,parent))return null;
   support=scenePropGeometry(parent,parentEntry,plan,seen);if(!support)return null;
  }
  const localX=(anchor.u-.5)*support.width,localY=(anchor.v-1)*support.height;
  x=support.x+localX*Math.cos(support.rotation)-localY*Math.sin(support.rotation)+(anchor.offsetX||0);
  y=support.y+localX*Math.sin(support.rotation)+localY*Math.cos(support.rotation)+(anchor.offsetY||0);
  // Match a chosen point on the child to the support, e.g. hips to a seat or
  // the top of a hanging trap to its roots. Default remains the bottom center.
  const selfX=((anchor.selfU??.5)-.5)*width,selfY=((anchor.selfV??1)-1)*height;
  x-=selfX*Math.cos(rotation)-selfY*Math.sin(rotation);
  y-=selfX*Math.sin(rotation)+selfY*Math.cos(rotation);
 }
 return {x,y,width,height,rotation};
}
function sceneLinkPoint(plan,endpoint){
 const placement=plan.props.find(prop=>prop.asset===endpoint.asset);
 if(!placement)return null;
 const entry=SPRITES.get(placement.asset);
 if(!Art.mayRenderSceneProp(entry?.asset,placement))return null;
 const pose=scenePropGeometry(placement,entry,plan);if(!pose)return null;
 const x=(endpoint.u-.5)*pose.width,y=(endpoint.v-1)*pose.height;
 const point={x:pose.x+x*Math.cos(pose.rotation)-y*Math.sin(pose.rotation),y:pose.y+x*Math.sin(pose.rotation)+y*Math.cos(pose.rotation)};
 if(endpoint.edge==='top')point.y=-8;
 if(endpoint.edge==='canopy')point.y=canopySurfaceY(point.x)+8;
 return point;
}
function drawSceneLinks(plan){
 for(const link of plan.links||[]){
  const from=sceneLinkPoint(plan,link.from),to=sceneLinkPoint(plan,link.to);
  if(!from||!to||Math.max(from.x,to.x)<0||Math.min(from.x,to.x)>canvas.width)continue;
  ctx.save();ctx.strokeStyle=link.kind==='rope'?'#6c6341':'#282d23';ctx.lineWidth=link.width||3;ctx.lineCap='butt';
  const half=(link.separation||0)/2;
  for(const offset of link.kind==='belt'?[-half,half]:[0]){ctx.beginPath();ctx.moveTo(from.x,from.y+offset);ctx.lineTo(to.x,to.y+offset);ctx.stroke();}
  ctx.restore();drawnLinks.push({id:link.id,from:{...from},to:{...to},kind:link.kind});
 }
}
function drawSceneProps(foreground=false){
 const plan=currentArtPlan();let count=0;
 // Preserve stable order within each plane: distant wrecks belong behind the
 // near huts, and attached instruments follow their case on the same plane.
 const depthOrder={distant:-20,ground:-10,'ground-overlay':-5,back:0,canopy:5};
 const placements=[...plan.props].sort((a,b)=>(depthOrder[a.depth]??0)-(depthOrder[b.depth]??0));
 for(const placement of placements){if(placement.depth==='detail'||(placement.depth==='foreground')!==foreground)continue;const entry=SPRITES.get(placement.asset);if(!Art.mayRenderSceneProp(entry?.asset,placement))continue;
 const pose=scenePropGeometry(placement,entry,plan);if(!pose)continue;count++;const {x,width}=pose;
 const margin=placement.rotation?Math.max(width,pose.height):width/2;
 if(x+margin<0||x-margin>canvas.width)continue;
 const clipped=Number.isFinite(placement.waterline)||placement.clipToBackground;
 if(clipped)ctx.save();
 if(placement.clipToBackground){
  const background=sceneBackdropGeometry(plan.background);
  if(!background){ctx.restore();continue;}
  ctx.beginPath();
  placement.clipToBackground.forEach(([u,v],index)=>{
   const px=background.x+(u-.5)*background.width,py=background.y+(v-1)*background.height;
   if(index===0)ctx.moveTo(px,py);else ctx.lineTo(px,py);
  });ctx.closePath();ctx.clip();
 }
 if(Number.isFinite(placement.waterline)){
  const waterY=pose.y-pose.height*(1-Math.max(0,Math.min(1,placement.waterline)));
  ctx.beginPath();ctx.rect(0,0,canvas.width,waterY);ctx.clip();
 }
 sprite(placement.asset,x,pose.y,pose.height,{width,rotation:placement.rotation,alpha:placement.alpha,flip:placement.flip,layer:placement.depth});
 if(clipped)ctx.restore();
 }
 if(!foreground)drawSceneLinks(plan);
 return count;
}
function drawSceneDetails(){
 const plan=currentArtPlan();
 for(const placement of plan.props){
  if(placement.depth!=='detail'||(placement.proximity&&Math.abs(S.x-placement.x)>placement.proximity))continue;
  const entry=SPRITES.get(placement.asset);if(!Art.mayRenderSceneProp(entry?.asset,placement))continue;
  if(placement.detailGroup){
   const group=plan.props.filter(p=>p.depth==='detail'&&p.detailGroup===placement.detailGroup&&(!p.proximity||Math.abs(S.x-p.x)<=p.proximity)&&Art.mayRenderSceneProp(SPRITES.get(p.asset)?.asset,p)).slice(0,4);
   const left=canvas.width-388,top=90,width=366,height=344;
   ctx.save();ctx.fillStyle='rgba(3,10,7,.90)';ctx.fillRect(left,top,width,height);ctx.strokeStyle='#56634f';ctx.lineWidth=1;ctx.strokeRect(left,top,width,height);
   ctx.fillStyle='#ced6c2';ctx.textAlign='center';ctx.font='12px sans-serif';ctx.fillText(placement.groupTitle||'',left+width/2,top+24);ctx.restore();
   group.forEach((item,index)=>{
    const itemEntry=SPRITES.get(item.asset),rect=Art.spriteRect(itemEntry),cx=left+width*(index%2===0?.25:.75),bottom=top+154+Math.floor(index/2)*158;
    const imageWidth=Math.min(148,108*rect.width/rect.height);
    sprite(item.asset,cx,bottom,0,{width:imageWidth,layer:'detail'});
    ctx.save();ctx.fillStyle='#c1cdbd';ctx.font='10px sans-serif';ctx.textAlign='center';ctx.fillText(item.label||'',cx,bottom+17,170);ctx.restore();
   });
   break;
  }
  const panelWidth=placement.panelWidth||252,panelHeight=placement.panelHeight||236;
  const x=canvas.width-panelWidth/2-28,top=Number.isFinite(placement.panelTop)?placement.panelTop:chapter()?.id==='H03'?366:96;
  ctx.save();ctx.globalAlpha*=placement.alpha??1;ctx.fillStyle='rgba(3,10,7,.86)';ctx.fillRect(x-panelWidth/2,top,panelWidth,panelHeight);ctx.strokeStyle='#56634f';ctx.lineWidth=1;ctx.strokeRect(x-panelWidth/2,top,panelWidth,panelHeight);
  ctx.fillStyle='#ced6c2';ctx.font='11px sans-serif';ctx.textAlign='center';ctx.fillText(placement.label||'',x,top+23);ctx.restore();
  const rect=Art.spriteRect(entry),width=placement.fillPanel?Math.max(panelWidth-24,(panelHeight-54)*rect.width/rect.height):Math.min(placement.width||210,panelWidth-42,(panelHeight-62)*rect.width/rect.height);
  if(placement.fillPanel){ctx.save();ctx.beginPath();ctx.rect(x-panelWidth/2+12,top+42,panelWidth-24,panelHeight-54);ctx.clip();}
  sprite(placement.asset,x,top+panelHeight-(placement.fillPanel?12:20),0,{width,alpha:placement.alpha,layer:'detail'});
  if(placement.fillPanel)ctx.restore();
  break;
 }
}
function drawCharacterSprite(kind,x,y,scale,options={}){
 const ids=Art.characterArtId(kind,{civilian:chapter()?.costume==='civilian',chapterId:chapter()?.id,stepIndex:S.stepIndex,
  worldX:x+(S.camera||0),moving:options.motion?.moving===true});
 for(const id of ids){
  const action=options.motion?.action;
  const actionFrame=action&&action.actor===kind&&typeof Art.selectActionFrame==='function'
   ?Art.selectActionFrame(artManifest,SPRITES,id,{action:action.kind,elapsed:action.elapsed,duration:action.duration,
      chapterId:chapter()?.id,stepIndex:S.stepIndex}):null;
  if(actionFrame&&sprite(actionFrame.asset,x,y+20*scale,(kind==='jungle-hunter'?175:137)*scale,
    {...options,flip:action.facing<0,sourceRect:actionFrame.rect,anchor:actionFrame.anchor,
      referenceHeight:actionFrame.referenceHeight,sequence:actionFrame.sequence,frameIndex:actionFrame.frameIndex,
      action:action.kind,actionElapsed:action.elapsed}))return true;
  const motion=options.motion&&Art.selectMotionFrame(artManifest,SPRITES,id,{
   ...options.motion,chapterId:chapter()?.id,stepIndex:S.stepIndex,
  });
  if(motion){
   const swimming=motion.motion==='swim',contactY=swimming?548:y+20*scale;
   // Only the generated portion above the measured water contact remains visible.
   if(swimming){ctx.save();ctx.beginPath();ctx.rect(0,0,canvas.width,contactY+3);ctx.clip();}
   const drawn=sprite(motion.asset,x,contactY,(kind==='jungle-hunter'?175:145)*scale,
    {...options,sourceRect:motion.rect,anchor:motion.anchor,referenceHeight:motion.referenceHeight,
      sequence:motion.sequence,frameIndex:motion.frameIndex});
   if(swimming){ctx.restore();ctx.save();ctx.strokeStyle='#91b7ac88';ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(x-45,contactY+2);ctx.lineTo(x+45,contactY+2);ctx.stroke();ctx.restore();}
   if(drawn)return true;
  }
  if(kind==='dutch'&&chapter()?.id==='H13'&&S.stepIndex===1&&sprite('dutch-bank-crawl',x,y+20*scale,73*scale,options))return true;
  const poseHeight={'dutch-root-crawl':52,'dutch-duel-wet':137,'dutch-final-run':132,'jungle-hunter-fallen':125}[id]||(kind==='jungle-hunter'?175:145);
  if(sprite(id,x,y+20*scale,poseHeight*scale,options)){
   // The wet-cloak fault is a small still patch on the existing mask, torso and
   // forearm, not a second body or an invented articulated animation cycle.
   if(kind==='jungle-hunter'&&chapter()?.id==='P10'&&S.stepIndex===2){
    const entry=SPRITES.get(id);
    if(entry){
     const rect=Art.spriteRect(entry),height=175*scale,width=height*rect.width/rect.height,feet=y+20*scale,facing=options.flip?-1:1;
     for(const [u,v,size] of [[.58947,.12152,22],[.50175,.34684,32],[.77895,.41266,24]]){
      const effectHeight=size*scale;
      sprite('cloak-malfunction-arcs',x+facing*(u-.5)*width,feet+(v-1)*height+effectHeight/2,effectHeight,
       {alpha:.62+.16*Math.sin((S.stepElapsed||0)*3),flip:options.flip,layer:'actor-effect'});
     }
    }
   }
   return true;
  }
 }
 return false;
}

const canvas=document.getElementById('game'),ctx=canvas.getContext('2d');
const els={menu:document.getElementById('menuOverlay'),chapter:document.getElementById('chapterOverlay'),chapterContent:document.getElementById('chapterOverlayContent'),toast:document.getElementById('toast'),campaignStatus:document.getElementById('campaignStatus'),canonStatus:document.getElementById('canonStatus'),hudCampaign:document.getElementById('hudCampaign'),hudChapter:document.getElementById('hudChapter'),hudLocation:document.getElementById('hudLocation'),objective:document.getElementById('objectiveText'),canon:document.getElementById('canonBeat'),hint:document.getElementById('contextHint'),hpText:document.getElementById('hpText'),energyText:document.getElementById('energyText'),ammoText:document.getElementById('ammoText'),hpFill:document.getElementById('hpFill'),energyFill:document.getElementById('energyFill'),ammoFill:document.getElementById('ammoFill'),humanProgress:document.getElementById('humanProgress'),predatorProgress:document.getElementById('predatorProgress'),intelStatus:document.getElementById('intelStatus')};
const keys=new Set(); let last=performance.now(),toastTimer=0;
const themeColors={briefing:['#172019','#2a3a2f'],helicopter:['#617d68','#20392c'],jungle:['#173421','#071b10'],river:['#173d36','#0a1c22'],wreck:['#263a28','#0d1710'],trophy:['#25311f','#0a110b'],ridge:['#39523c','#142219'],camp:['#554a2d','#152117'],night:['#071b1e','#020708'],trap:['#15291d','#050b08'],ravine:['#233225','#0a100c'],bridge:['#2f472d','#0a1710'],cliff:['#3f5035','#101b13'],waterfall:['#406764','#102a2d'],mud:['#3a4434','#121a14'],blast:['#3e2317','#100706'],dawn:['#7b7b5f','#26332c']};
function loadProgress(){try{return Progress.readProgress({getItem:key=>localStorage.getItem(key)})}catch{return Progress.freshProgress()}}
let progress=loadProgress();
const HUMAN_TRAITS={dutch:'commandement / pièges',billy:'pisteur / perception',mac:'suppression / poursuite',blain:'minigun / puissance',dillon:'précision / couverture',poncho:'explosifs / soutien',hawkins:'radio / reconnaissance'};
const TROPHY_TARGETS=new Set(['hawkins','blain','mac','dillon','billy','poncho']);
 let S={prologue:false,review:false,cinematic:null,netCaptured:false,medicalTreated:false,huntPressure:0,trapParts:0,trophiesThisRun:[],duelPhase:0,mode:'menu',campaignId:null,chapterIndex:0,chapter:null,location:null,x:140,facing:1,yOff:0,lane:0,hp:100,energy:100,ammo:30,stepIndex:0,stepElapsed:0,kills:0,bossHits:0,interacted:false,scanned:false,trapPlaced:false,mimicked:false,cloak:false,thermal:false,targetsHit:[],enemies:[],targets:[],bullets:[],effects:[],camera:0,chapterDone:false,demo:false,companionPhase:0,damageCooldown:0,intelTaken:false,hpLost:0,startAmmo:30,moving:false,motionDistance:0,playerAction:null};
function saveProgress(){try{localStorage.setItem('yautja.predator1987.v04',JSON.stringify(progress))}catch{}}
function campaign(){return S.prologue?D.prologue:D.campaigns.find(c=>c.id===S.campaignId)}
function chapter(){return S.chapter}
function loc(){return S.location}
function charById(id){return D.characters.find(c=>c.id===id)}
function locationById(id){return D.locations.find(l=>l.id===id)}
function showToast(msg){els.toast.textContent=msg;els.toast.classList.add('show');toastTimer=2.3}
function resetStepFlags(){S.stepElapsed=0;S.interacted=false;S.scanned=false;S.trapPlaced=false;S.mimicked=false}
function currentStep(){return S.chapter?.steps?.[S.stepIndex]||null}
function clearCinematic(){S.cinematic=null;delete document.body.dataset.cinematic;}
function beginCinematicFor(event,stepIndex=null){
 if(S.demo)return false;
 const definition=(D.cinematics||[]).find(item=>item.trigger.event===event&&item.trigger.chapters.includes(chapter()?.id)&&(item.trigger.stepIndex===undefined||item.trigger.stepIndex===stepIndex));
 if(!definition)return false;
 if(definition.requiredArt?.some(id=>!SPRITES.get(id)))return false;
 S.cinematic={id:definition.id,seconds:definition.seconds,elapsed:0,title:definition.title,description:definition.description};
  keys.clear();S.moving=false;S.playerAction=null;S.effects=[];toastTimer=0;els.toast.classList.remove('show');els.chapter.classList.add('hidden');
 document.body.dataset.cinematic=definition.id;updateHud();return true;
}
function updateCinematic(dt){
 if(!S.cinematic)return false;
 progress.totalPlaySeconds+=dt;S.cinematic.elapsed=Math.min(S.cinematic.seconds,S.cinematic.elapsed+dt);
 if(S.cinematic.elapsed>=S.cinematic.seconds){
  const completed=S.cinematic.id;clearCinematic();keys.clear();
  if(S.mode==='chapterDone')els.chapter.classList.remove('hidden');
  else if(S.mode==='play')showToast((completed==='orbital-prologue'?'Arrivée · ':'Reprise · ')+(currentStep()?.label||''));
  updateHud();
 }
 return true;
}
function startCampaign(id,idx=0){S.review=false;S.prologue=false;S.campaignId=id;S.chapterIndex=idx;els.menu.classList.add('hidden');loadChapter()}
function startArrival(idx=0,withPrologue=true){S.review=false;S.prologue=true;S.campaignId='human';S.chapterIndex=idx;els.menu.classList.add('hidden');els.chapter.classList.add('hidden');loadChapter();if(idx===0&&withPrologue)beginCinematicFor('arrival-start');}
// Keep the historical reserve for chapter mastery; attack availability and the
// ammunition display independently hide it in the disarmed final chapters.
function loadChapter(){clearCinematic();S.netCaptured=false;S.playerAction=null;S.vultureFlightElapsed=null;const c=campaign(),ch=c.chapters[S.chapterIndex];S.chapter=ch;S.location=locationById(ch.location);S.mode='play';S.demo=false;keys.clear();S.x=150;S.facing=1;S.lane=0;S.hp=100;S.energy=100;S.ammo=S.campaignId==='human'&&!ch.peaceful?30:0;S.stepIndex=0;S.kills=0;S.bossHits=0;S.targetsHit=[];S.cloak=false;S.thermal=false;S.chapterDone=false;S.camera=0;S.bullets=[];S.effects=[];S.intelTaken=progress.intel.includes(ch.location);S.hpLost=0;S.startAmmo=S.ammo;S.huntPressure=0;S.medicalTreated=false;S.trapParts=0;S.trophiesThisRun=[];S.duelPhase=0;S.moving=false;S.motionDistance=0;resetStepFlags();spawnActors();updateHud();showToast(ch.canonBeat);}
function spawnActors(){S.enemies=[];S.targets=[];const ch=chapter(),L=loc();if(ch.enemies){for(let i=0;i<ch.enemies;i++)S.enemies.push({id:'g'+i,kind:'guerrilla',artId:Art.guerrillaArtId(i),x:620+i*((L.width-820)/ch.enemies),lane:i%4===0?1:0,hp:2,alive:true,cool:Math.random()*2});}
  for(const [i,id] of (ch.targets||[]).entries())S.targets.push({id,kind:id,x:900+i*520,lane:id==='mac'?1:0,hp:1,alive:true});
  if(ch.boss)S.targets.push({id:ch.boss,kind:ch.boss,x:1900,lane:1,hp:8,alive:true,boss:true});
  if(S.campaignId==='predator'&&ch.id==='P12'&&!S.targets.some(t=>t.id==='dutch'))S.targets.push({id:'dutch',kind:'dutch',x:1950,lane:0,hp:99,alive:true,boss:true});
}
function stepSatisfied(st){if(!st)return false;switch(st.type){case'reach':return S.x>=st.x;case'survive':return S.stepElapsed>=st.seconds;case'eliminate':return S.kills>=st.count;case'bossDamage':return S.bossHits>=st.amount;case'interact':return S.interacted;case'scan':return S.scanned;case'cloak':return S.cloak;case'placeTrap':return S.trapPlaced;case'mimic':return S.mimicked;case'meleeTarget':case'plasmaTarget':return S.targetsHit.includes(st.target);default:return false}}
function advanceStep(){
 const st=currentStep();if(!st||S.demo)return;
 if(stepSatisfied(st)){
  const completedIndex=S.stepIndex;showToast('Objectif validé · '+st.label);S.stepIndex++;S.targetsHit=[];
  if(S.campaignId==='predator'&&S.chapter.id==='P12'&&S.stepIndex>=3){S.cloak=false;S.thermal=false;}
  if(S.campaignId==='predator'&&S.chapter.id==='P12'&&S.stepIndex>=5){S.x=2230;S.lane=0;S.playerAction=null;}
  if(S.chapter.id==='P06'&&S.stepIndex>=2)S.netCaptured=false;
  resetStepFlags();
  if(S.stepIndex>=S.chapter.steps.length)finishChapter();
  else beginCinematicFor('step-complete',completedIndex);
  updateHud();
 }
}
function finishChapter(){S.chapterDone=true;S.mode='chapterDone';const c=campaign();const branch=progress[S.prologue?'arrival':S.campaignId];if(!branch.completed.includes(S.chapter.id))branch.completed.push(S.chapter.id);branch.unlocked=Math.max(branch.unlocked,Math.min(c.chapters.length-1,S.chapterIndex+1));const mastery=[];if(S.hpLost===0)mastery.push('sans dégâts');if(S.intelTaken)mastery.push('dossier');if(S.campaignId==='predator'&&S.energy>=65)mastery.push('énergie maîtrisée');if(S.campaignId==='human'&&S.ammo>=15)mastery.push('munitions ≥ 50 %');progress.mastery[S.chapter.id]=mastery;saveProgress();const isLast=S.chapterIndex===c.chapters.length-1;els.chapterContent.innerHTML=`<div class="eyebrow">${c.title}</div><h1>${S.chapter.id} · ${S.chapter.title}</h1><div class="canonBox"><strong>Beat canonique conservé</strong><br>${S.chapter.canonBeat}</div><div class="mastery">Maîtrises : ${mastery.length?mastery.join(' · '):'aucune sur cette tentative'}</div><div class="actions"><button class="action primary" id="nextChapter">${isLast?(S.prologue?'Rejoindre le briefing':'Retour au menu'):'Chapitre suivant'}</button><button class="action" id="chapterMenu">Menu des campagnes</button></div>`;els.chapter.classList.remove('hidden');document.getElementById('nextChapter').onclick=()=>{els.chapter.classList.add('hidden');if(isLast){if(S.prologue)startCampaign('human',0);else openMenu()}else{S.chapterIndex++;loadChapter()}};document.getElementById('chapterMenu').onclick=()=>{els.chapter.classList.add('hidden');openMenu()};beginCinematicFor('chapter-complete');}
function openMenu(){clearCinematic();S.netCaptured=false;S.playerAction=null;S.moving=false;S.mode='menu';S.review=false;S.prologue=false;S.campaignId=null;keys.clear();els.menu.classList.remove('hidden');els.chapter.classList.add('hidden');updateMenuProgress();updateHud();}
function updateMenuProgress(){els.humanProgress.textContent=`${progress.human.completed.length}/16 chapitres terminés · ${progress.intel.length}/36 dossiers`;els.predatorProgress.textContent=`${progress.predator.completed.length}/12 chapitres terminés · ${progress.intel.length}/36 dossiers`;if(els.intelStatus)els.intelStatus.textContent=`DOSSIERS ${progress.intel.length}/36`;}
function updateHud(){if(S.cinematic){els.campaignStatus.textContent=S.cinematic.title;els.hudChapter.textContent=S.cinematic.title;els.objective.textContent=S.cinematic.description;els.hint.textContent='La scène reprend automatiquement.';els.canonStatus.textContent='Séquence cinématographique';return}if(S.mode==='review'){els.campaignStatus.textContent='Carnet visuel';els.hudCampaign.textContent='PANORAMA DE DÉCOR';els.hudChapter.textContent=loc().name;els.hudLocation.textContent=loc().id+' · vue libre du décor';els.objective.textContent='Q/D · parcourir le décor';els.canon.textContent='Vue de revue artistique. Cette vue libre ne valide ni une mission ni sa fidélité 1:1.';els.hint.textContent='Échap · retour aux campagnes';els.canonStatus.textContent='Revue de décor';return}if(S.mode==='menu'||S.mode==='gallery'){els.campaignStatus.textContent='Menu';els.hudCampaign.textContent='DLC PREDATOR 1987';els.hudChapter.textContent='Chasseur / Proie';els.hudLocation.textContent='Deux campagnes · même chronologie';els.objective.textContent='Choisissez un point de vue';els.canon.textContent='Les résultats canoniques du film sont verrouillés.';return}const c=campaign(),ch=chapter(),l=loc(),st=currentStep();els.campaignStatus.textContent=S.prologue?'Arrivée côtière':S.campaignId==='human'?'Campagne humaine':'Campagne Predator';els.hudCampaign.textContent=c.title;els.hudChapter.textContent=`${ch.id} · ${ch.title}`;els.hudLocation.textContent=`${l.id} · ${l.name} · plan ${S.lane===2?'canopée':S.lane===1?'arrière':'sol'} · ${l.canon==='onscreen'?'vu à l’écran':'raccord hors champ signalé'}`;els.objective.textContent=st?.label||'Chapitre terminé';els.canon.textContent=ch.canonBeat;els.hpText.textContent=Math.round(S.hp);els.energyText.textContent=Math.round(S.energy);const usesAmmo=S.campaignId==='human'&&!['H13','H14','H16'].includes(ch.id)&&!(ch.id==='H15'&&S.stepIndex>0);els.ammoText.textContent=usesAmmo?S.ammo:'—';els.hpFill.style.width=`${Math.max(0,S.hp)}%`;els.energyFill.style.width=`${Math.max(0,S.energy)}%`;els.ammoFill.style.width=`${usesAmmo?Math.min(100,S.ammo/30*100):0}%`;const trait=S.campaignId==='human'?(HUMAN_TRAITS[ch.playable]||HUMAN_TRAITS.dutch):`code de chasse · trophées ${progress.trophies.length}/6`;els.canonStatus.textContent=(S.cloak?'camouflage actif':S.thermal?'vision thermique':'canon verrouillé')+' · '+trait+' · pression '+Math.round(S.huntPressure)+'%'+((ch.id==='H15'||ch.id==='P12')?' · duel phase '+S.duelPhase+'/3':'');document.body.classList.toggle('thermal',S.thermal);let hint='';if(st){if(st.type==='bossDamage'&&ch.id==='H15')hint='J · flèche improvisée · '+S.bossHits+'/'+st.amount+' touches';else if(st.type==='interact')hint='E · interagir près du repère';else if(st.type==='scan')hint='V · activer le scan près de la zone';else if(st.type==='placeTrap')hint='F · poser le piège au repère';else if(st.type==='mimic')hint='F · utiliser l’enregistreur vocal';else if(st.type==='cloak')hint='C · activer le camouflage';else if(st.type==='meleeTarget')hint=ch.id==='P12'&&S.stepIndex>=3?'J · coup à mains nues à courte portée':'J · attaque de lames à courte portée';else if(st.type==='plasmaTarget')hint='K · tir de plasmacaster';else if(st.type==='eliminate')hint=`J · ${S.kills}/${st.count} hostiles neutralisés`;else if(st.type==='survive')hint=`Tenir · ${Math.min(st.seconds,S.stepElapsed).toFixed(1)}/${st.seconds}s`;else hint='Q/D · progresser vers le repère';}if(ch.id==='H15'&&S.stepIndex>=2&&S.stepIndex<=3)hint+=' · J · coup à mains nues';if(ch.id==='P12'&&S.stepIndex===5)hint='E · activer le bracelet d’autodestruction';if(S.netCaptured)hint='E · Se libérer du filet';if(canUseMedicalKit())hint='E · Utiliser le nécessaire de soins';if(isHelicopterScene()){hint=isInsertionFlight()?'Vol d’insertion en cours':'Extraction en cours';els.hudLocation.textContent=isInsertionFlight()?'Cabine du Bell 212 · survol de la jungle':'Cabine du Bell 212 · extraction';}els.hint.textContent=hint||'Q/D déplacement · E interaction · J action principale';}
function keyOnce(code){return keys.has(code)}
function near(x,r=90){return Math.abs(S.x-x)<r}
function isExtractionCabin(){return chapter()?.id==='H16'&&S.stepIndex>=2}
function isInsertionFlight(){return chapter()?.id==='H01'&&S.stepIndex>=2}
function isHelicopterScene(){return isExtractionCabin()||isInsertionFlight()}
function updateNetCapture(){
 if(S.netCaptured)return true;
 if(S.campaignId!=='predator'||chapter()?.id!=='P06'||S.stepIndex!==1||S.lane!==0||!near(1510,135)||!SPRITES.get('trap-net-occupied'))return false;
 S.netCaptured=true;S.x=1510;S.lane=0;keys.clear();showToast('Pris au filet · E pour se libérer');return true;
}
function canUseMedicalKit(){return S.campaignId==='predator'&&chapter()?.id==='P05'&&S.stepIndex>=1&&S.lane===0&&!S.medicalTreated&&near(2700,110)&&['medical-kit-panel-closed','medical-kit-empty','medical-kit-open'].some(id=>!!SPRITES.get(id))}
function onAction(code){if(S.mode!=='play'||S.cinematic||isHelicopterScene()||(S.netCaptured&&code!=='KeyE'))return;if(S.campaignId==='predator'&&chapter()?.id==='P12'&&S.stepIndex>=5){S.x=2230;S.lane=0;S.playerAction=null;S.cloak=false;S.thermal=false;}if(S.playerAction)return;const st=currentStep();if(code==='KeyC'&&S.campaignId==='predator'&&!(chapter()?.id==='P12'&&S.stepIndex>=3)){S.cloak=!S.cloak;showToast(S.cloak?'Camouflage activé':'Camouflage coupé');}
 if(code==='KeyV'&&!chapter()?.peaceful&&!(S.campaignId==='predator'&&chapter()?.id==='P12'&&S.stepIndex>=3)){if(S.campaignId==='predator')S.thermal=!S.thermal;else S.thermal=false;if(st?.type==='scan'&&(!st.x||near(st.x,150)))S.scanned=true;showToast(S.campaignId==='human'?'Observation aux jumelles':S.thermal?'Vision / scan actif':'Vision normale');}
 if(code==='KeyE'){
  if(chapter()?.id==='P06'&&S.stepIndex===1&&near(1510,135)&&!S.netCaptured&&SPRITES.get('trap-net-occupied')){
   showToast('Rejoindre le filet au sol avant de se libérer.');return;
  }
  const intel=loc()?.fieldIntel;
  if(canUseMedicalKit()){S.hp=Math.min(100,S.hp+35);S.energy=Math.min(100,S.energy+25);S.medicalTreated=true;showToast('Soins appliqués. La retraite doit se poursuivre.');if(SPRITES.get('hunter-healing-prep')&&SPRITES.get('hunter-healing-apply'))beginCinematicFor('medical-treatment');}
  else{
   let acted=false;
   if(st?.type==='interact'&&(!st.x||near(st.x,135)||(S.campaignId==='predator'&&chapter()?.id==='P12'&&S.stepIndex===5))){S.interacted=true;acted=true;showToast('Interaction canonique exécutée');}
   if(intel&&!S.intelTaken&&near(intel.x,120)){S.intelTaken=true;acted=true;if(!progress.intel.includes(loc().id))progress.intel.push(loc().id);saveProgress();showToast('Dossier de terrain récupéré · '+intel.label);updateMenuProgress();}
   if(!acted&&st?.type==='reach')showToast('Poursuivez vers le repère');
  }
 }
 if(code==='KeyF'){if(st?.type==='placeTrap'&&near(st.x,150)){S.trapPlaced=true;S.effects.push({x:st.x,type:'trap',t:6});S.trapParts++;progress.trapCraft[S.chapter.id]=Math.max(progress.trapCraft[S.chapter.id]||0,S.trapParts);saveProgress();showToast('Piège construit · élément '+S.trapParts);}else if(st?.type==='mimic'){S.mimicked=true;showToast('Échantillon vocal enregistré / rejoué');}}
 if(code==='KeyJ')primaryAttack();if(code==='KeyK')secondaryAttack();advanceStep();updateHud();}
function nearestTarget(range=700){const all=[...S.enemies,...S.targets].filter(a=>a.alive&&Math.abs(a.x-S.x)<range&&Math.abs(a.lane-S.lane)<=1);all.sort((a,b)=>Math.abs(a.x-S.x)-Math.abs(b.x-S.x));return all[0]||null}
function faceTarget(target){if(target&&target.x!==S.x)S.facing=target.x<S.x?-1:1}
function emitBarrageShot(kind,position,lane,scale,facing,age=0){
 const anchors={dutch:['dutch-hunt',.986536,.439105],mac:['mac-minigun',.989518,.381423]},anchor=anchors[kind];
 if(!anchor)return;
 const entry=SPRITES.get(anchor[0]),projected=actorProjection(position,lane,scale),height=145*projected.scale;
 const rect=entry&&Art.spriteRect(entry),width=rect?height*rect.width/rect.height:height*.55;
 const x=position+facing*(anchor[1]-.5)*width,y=projected.feet+(anchor[2]-1)*height;
 if(age<.15)S.effects.push({x,y,type:'muzzle',t:.15-age,radius:6});
 if(age<.8)S.effects.push({x:x+facing*9,y:y+8,type:'barrageSmoke',t:.8-age,facing});
 // A brief native debris patch on the firing line; no terrain damage is simulated.
 if(age<.42)S.effects.push({x:x+facing*170,y:y+16,type:'barrageSplinters',t:.42-age,facing});
}
function updateBarrage(from,to){
 const ch=chapter();
 if(ch.id!=='P05'||S.stepIndex!==0||to<=from)return;
 const seconds=ch.steps?.[0]?.seconds||9,interval=.45;
 // Cross each presentation event once on the simulation clock. Rendering and
 // pausing never advance this clock; old events are not replayed after a gap.
 const first=Math.floor(Math.max(0,from)/interval)+1,last=Math.floor(Math.min(to,seconds-.001)/interval);
 for(let index=first;index<=last;index++){
  const age=to-index*interval;if(age>=.8)continue;
  const observer=ch.observers?.find(actor=>actor.id===(index%3===0?'dutch':'mac'));
  if(observer)emitBarrageShot(observer.id,observer.x,observer.lane||0,.96,observer.facing||1,age);
 }
}
function beginPlayerAction(kind){
 if(S.playerAction)return false;
 const actor=S.campaignId==='human'?'dutch':'jungle-hunter';
 const arrow=kind==='arrow',range=arrow?760:actor==='jungle-hunter'?100:120;
 const target=nearestTarget(range);
 // The final exchange cannot spend its finite arrows on an unavailable target.
 // The projectile is an existing prop; no complete bow gesture is implied.
 if(arrow&&(!target||target.id!=='jungle-hunter')){showToast('Rapprochez-vous du Hunter pour viser.');return false;}
 if(arrow&&S.ammo<=0){showToast('Plus de flèches · reprendre le chapitre pour retenter la chasse.');return false;}
 faceTarget(target);
 const scale=actor==='dutch'?1:1.05;
 const origin=actorProjection(S.x,S.lane,scale);
 const destination=target?actorProjection(target.x,target.lane,targetActorScale(target)):null;
 if(arrow)S.ammo--;
 S.playerAction={kind,actor,x:S.x,y:origin.feet-(actor==='dutch'?90:105)*origin.scale,lane:S.lane,
  facing:S.facing,elapsed:0,duration:arrow?.75:.6,impactAt:arrow?.5:.24,resolved:false,
  chapterId:chapter().id,stepIndex:S.stepIndex,targetId:target?.id||null,
  targetX:target?.x??S.x+S.facing*range,targetY:destination?destination.feet-(kind==='punch'&&actor==='jungle-hunter'?125:90)*destination.scale:origin.feet-90*origin.scale};
 S.moving=false;return true;
}
function updatePlayerAction(dt){
 const action=S.playerAction;if(!action)return;
 if(action.chapterId!==chapter()?.id){S.playerAction=null;return;}
 action.elapsed=Math.min(action.duration,action.elapsed+Math.max(0,dt));
 if(!action.resolved&&action.elapsed>=action.impactAt){
  action.resolved=true;
  const target=[...S.targets,...S.enemies].find(actor=>actor.id===action.targetId&&actor.alive);
  const sameBeat=action.stepIndex===S.stepIndex;
  const valid=target&&sameBeat&&Math.abs(target.lane-action.lane)<=1
   &&(action.kind==='arrow'?Math.abs(target.x-action.targetX)<=180:Math.abs(target.x-action.x)<(action.actor==='jungle-hunter'?100:120)&&target.lane===action.lane);
  if(valid){
   const projected=actorProjection(target.x,target.lane,targetActorScale(target));
   const impactHeight=action.kind==='punch'&&action.actor==='jungle-hunter'?125:85;
   const impact={x:target.x,y:projected.feet-impactHeight*projected.scale,t:.3};
   if(action.kind==='arrow'){
    damageActor(target,1,'arrow');S.effects.push({...impact,type:'arrowHit'});
   }else{
    // Neither protagonist can be killed by this canonical hand-to-hand beat.
    // Only the explicit Predator melee objective may advance; Dutch's fists do
    // not add the earlier bossDamage points or trigger the final counterweight.
    S.effects.push({...impact,type:'unarmedHit'});
    const step=currentStep();
    if(S.campaignId==='predator'&&chapter().id==='P12'&&step?.type==='meleeTarget'&&step.target===target.id
      &&!S.targetsHit.includes(target.id))S.targetsHit.push(target.id);
   }
  }
 }
 if(action.elapsed>=action.duration)S.playerAction=null;
}
function primaryAttack(){
 const id=chapter()?.id;
 if(chapter()?.peaceful){showToast('Le détachement rejoint son briefing.');return;}
 if(S.playerAction)return;
 if(S.campaignId==='human'&&['H13','H14','H15','H16'].includes(id)){
  if(id==='H15'&&S.stepIndex===0)beginPlayerAction('arrow');
  else if(id==='H15'&&S.stepIndex>=2&&S.stepIndex<=3)beginPlayerAction('punch');
  else showToast(id==='H14'?'Préparez les pièges avant la confrontation.':'Dutch doit poursuivre son trajet.');
  updateHud();return;
 }
 if(S.campaignId==='predator'&&id==='P12'&&S.stepIndex>=3){
  if(S.stepIndex<=4)beginPlayerAction('punch');
  else showToast('Le Hunter est immobilisé sous le contrepoids.');
  updateHud();return;
 }
 if(S.campaignId==='human'){
  if(S.ammo<=0){showToast('Chargeur vide');return;}
  S.ammo--;const target=nearestTarget(760);faceTarget(target);
  if(id==='H08'&&S.stepIndex===1)emitBarrageShot('dutch',S.x,S.lane,1,S.facing);
  else S.effects.push({x:S.x+80*S.facing,type:'muzzle',t:.15});
  if(target)damageActor(target,1,'bullet');
 }else{
  const target=nearestTarget(105);faceTarget(target);S.effects.push({x:S.x+55*S.facing,type:'slash',t:.25});
  if(target){const step=currentStep();
   if((step?.type==='meleeTarget'&&step.target===target.id)||target.kind==='guerrilla'){
    damageActor(target,99,'melee');if(step?.target===target.id&&!S.targetsHit.includes(target.id))S.targetsHit.push(target.id);
   }else if(target.id==='dutch'&&id==='P12'){
    showToast('Dutch esquive : le duel doit suivre le beat canonique');
   }else showToast('Cible non autorisée par la séquence canonique');
  }
 }
 updateHud();advanceStep();
}
function secondaryAttack(){if(S.playerAction)return;if(S.campaignId==='human'&&['H13','H14','H15','H16'].includes(chapter()?.id)){showToast('Dutch ne dispose plus de grenades dans cette séquence.');return;}if(S.campaignId==='predator'&&chapter()?.id==='P12'&&S.stepIndex>=3){showToast('Le plasmacaster a été retiré pour le duel.');return}if(chapter()?.peaceful){showToast('Le détachement rejoint son briefing.');return}if(S.campaignId==='human'){if(S.ammo<3){showToast('Pas assez de munition secondaire');return}S.ammo-=3;faceTarget(nearestTarget(360));S.effects.push({x:S.x+120*S.facing,type:'blast',t:.45});for(const t of [...S.enemies].filter(a=>a.alive&&Math.abs(a.x-S.x)<360))damageActor(t,2,'grenade');}
 else{if(S.energy<18){showToast('Énergie insuffisante');return}S.energy-=18;const t=nearestTarget(900);faceTarget(t);S.effects.push({x:S.x+100*S.facing,type:'plasma',t:.35});if(t){const st=currentStep();if(st?.type==='plasmaTarget'&&st.target===t.id){if(st.nonLethal){t.wounded=true;S.effects.push({x:t.x,type:'plasmaHit',t:.4});showToast((charById(t.id)?.name||t.id)+' est blessé : le duel continue à courte portée.');}else damageActor(t,99,'plasma');if(!S.targetsHit.includes(t.id))S.targetsHit.push(t.id)}else if(t.id==='dutch'&&chapter().id==='P12'){S.targetsHit.push('dutch');showToast('Impact canonique : Dutch reste en vie pour le duel');}else showToast('Le code de la chasse bloque ce tir à ce stade');}}updateHud();advanceStep();}
function damageActor(t,amount,kind){
 if(S.campaignId==='predator'&&chapter()?.id==='P12'&&t.id==='dutch'){t.hp=Math.max(1,t.hp);t.alive=true;if(kind==='plasma')S.effects.push({x:t.x,y:(t.lane===1?550:575)-75,type:'plasmaHit',t:.4});showToast('Dutch survit à cet échange; le duel continue.');return}
 const wasAlive=t.alive===true;
 t.hp-=amount;
 if(t.boss&&S.campaignId==='human'){S.bossHits++;t.hp=Math.max(t.hp,1);showToast('Le chasseur est touché, mais le duel continue');return}
 if(t.hp<=0){
  t.alive=false;
  if(t.kind==='guerrilla'){
   S.kills++;showToast(`Hostile neutralisé · ${S.kills}`);
   // A single intact stunt pose follows an actual grenade death in the camp.
   // Its remaining lifetime is owned by update(), so pause freezes the flight.
   if(wasAlive&&kind==='grenade'&&S.mode==='play'&&chapter()?.id==='H05'){
    S.effects.push({x:t.x,y:t.lane===1?550:575,type:'guerrillaAirborne',t:1.1,duration:1.1,
     facing:Math.sign(t.x-S.x)||S.facing||1,scale:t.lane===1?.86:1});
   }
  }else{
   showToast(`${charById(t.id)?.name||t.id} · résultat canonique verrouillé`);
   if(S.campaignId==='predator'&&TROPHY_TARGETS.has(t.id)&&!progress.trophies.includes(t.id)){progress.trophies.push(t.id);S.trophiesThisRun.push(t.id);saveProgress();showToast('Trophée de chasse enregistré · '+(charById(t.id)?.name||t.id));}
  }
 }
 S.effects.push({x:t.x,type:kind==='plasma'?'plasmaHit':'hit',t:.4});
}
function update(dt){
 S.moving=false;
 if(updateCinematic(dt))return;
 if(S.mode==='review'){
  let direction=0;if(keys.has('KeyQ')||keys.has('ArrowLeft'))direction--;if(keys.has('KeyD')||keys.has('ArrowRight'))direction++;
  S.x=Math.max(80,Math.min(loc().width-80,S.x+direction*350*dt));S.camera=Math.max(0,Math.min(loc().width-1280,S.x-450));return;
 }
 if(toastTimer>0){toastTimer-=dt;if(toastTimer<=0)els.toast.classList.remove('show');}
 if(S.mode!=='play')return;
 progress.totalPlaySeconds+=dt;
 if(isHelicopterScene()){S.lane=0;S.cloak=false;S.thermal=false;S.effects=[];S.stepElapsed+=dt;advanceStep();updateHud();return;}
 if(S.netCaptured){S.x=1510;S.lane=0;updateHud();return;}
 const ch=chapter(),L=loc();
 const restrained=S.campaignId==='predator'&&ch.id==='P12'&&S.stepIndex>=5;
 if(restrained){S.x=2230;S.lane=0;S.playerAction=null;S.cloak=false;S.thermal=false;}
 S.vultureFlightElapsed=Film.advanceVultureFlight(S.vultureFlightElapsed,{chapterId:ch.id,playerX:S.x,dt});
 for(const e of S.effects)e.t-=dt;S.effects=S.effects.filter(e=>e.t>0);
 if(!S.demo){
  let dir=0;if(keys.has('KeyQ')||keys.has('ArrowLeft'))dir--;if(keys.has('KeyD')||keys.has('ArrowRight'))dir++;
  if(S.playerAction||restrained)dir=0;
  if(dir)S.facing=dir<0?-1:1;
  const previousX=S.x;
  S.x=Math.max(80,Math.min(L.width-80,S.x+dir*270*dt));
  const carryingAsset=ch.id==='H10'?'poncho-carried-trio':ch.id==='H11'||(ch.id==='H12'&&S.stepIndex<2)?'dutch-supporting-poncho-duo':null;
  const carrying=carryingAsset&&!!SPRITES.get(carryingAsset);
  const crawling=ch.id==='H15'&&Art.characterArtId('dutch',{chapterId:ch.id,stepIndex:S.stepIndex,worldX:S.x})[0]==='dutch-root-crawl';
  if(restrained)S.lane=0;
  else if(S.playerAction)S.lane=S.playerAction.lane;
  else if((ch.id==='H13'&&S.stepIndex===0)||crawling||carrying)S.lane=0;
  else if(ch.allowCanopy||ch.allowDepth){
   if(keys.has('KeyZ')||keys.has('ArrowUp'))S.lane=Math.min(ch.allowCanopy?2:1,S.lane+1);
   if(keys.has('KeyS')||keys.has('ArrowDown'))S.lane=Math.max(0,S.lane-1);
  }else S.lane=0;
  if(updateNetCapture()){updateHud();return;}
  const travelled=Math.abs(S.x-previousX);
  S.moving=travelled>0.001;
  if(S.moving)S.motionDistance=(S.motionDistance||0)+travelled;
  const previousStepElapsed=S.stepElapsed;
  S.stepElapsed+=dt;S.energy=Math.min(100,S.energy+dt*(S.cloak?1.2:4));
  if(ch.id==='P05'&&S.stepIndex===0)updateBarrage(previousStepElapsed,S.stepElapsed);
  if(S.cloak)S.energy=Math.max(0,S.energy-dt*3.2);
  if(S.energy<=0&&S.cloak){S.cloak=false;showToast('Camouflage coupé : énergie vide');}
  S.damageCooldown=Math.max(0,S.damageCooldown-dt);
  if(!ch.peaceful)S.huntPressure=Math.min(100,S.huntPressure+dt*(S.campaignId==='human'?1.4:.8));
  if(ch.id==='H15'||ch.id==='P12')S.duelPhase=Math.min(3,Math.floor(S.stepIndex/2)+1);
  updateEnemies(dt);if(S.playerAction)updatePlayerAction(dt);advanceStep();
 }
 S.camera+=(Math.max(0,Math.min(L.width-1280,S.x-450))-S.camera)*Math.min(1,dt*5);
 S.companionPhase+=dt;updateHud();
}
function updateEnemies(dt){for(const e of S.enemies){if(!e.alive)continue;const dist=S.x-e.x;if(Math.abs(dist)<540){e.cool-=dt;if(e.cool<=0){e.cool=1.5+Math.random()*1.2;if(!S.cloak&&S.damageCooldown<=0){S.hp-=4;S.hpLost+=4;S.damageCooldown=.35;S.effects.push({x:S.x,type:'hit',t:.25});if(S.hp<=0){S.hp=100;S.x=Math.max(120,S.x-350);showToast('Reprise au dernier segment canonique')}}}if(Math.abs(dist)>170)e.x+=Math.sign(dist)*35*dt;}}
 if(S.campaignId==='human'&&S.chapter.boss){const p=S.targets.find(t=>t.id==='jungle-hunter');if(p){if(S.chapter.id==='H15'&&S.stepIndex>=4){p.x=2230;p.lane=0;p.wounded=true;}else if(S.chapter.id==='H15'&&S.stepIndex>=2){const gap=S.x-p.x;if(Math.abs(gap)>95)p.x+=Math.sign(gap)*Math.min(Math.abs(gap)-95,220*dt);p.lane=0;}else{p.x=S.x+420+Math.sin(S.stepElapsed/.7)*150;p.lane=Math.sin(S.stepElapsed/.9)>0?1:0;}}}
}
function draw(){drawnAssets.clear();drawnSprites.length=0;drawnLinks.length=0;drawnProcedurals.length=0;const w=canvas.width,h=canvas.height;ctx.clearRect(0,0,w,h);drawBackground(w,h);if(S.cinematic){drawCinematic(w,h);document.body.dataset.drawnAssets=[...drawnAssets].join(',');return}if(S.mode==='menu'||S.mode==='gallery'){drawMenuBackdrop(w,h);return}if(S.mode==='play'&&chapter()?.id==='H09'&&S.stepIndex===0&&(S.stepElapsed||0)<.9&&currentArtPlan().cutaway){drawnProcedurals.push({id:'night-moon-establishing',elapsed:S.stepElapsed});document.body.dataset.drawnAssets=[...drawnAssets].join(',');return}drawWorld(w,h);drawMarkers();drawActors();drawEffects();drawSceneProps(true);drawSceneDetails();if(S.thermal)drawThermalOverlay(w,h);document.body.dataset.drawnAssets=[...drawnAssets].join(',');}
function drawBackground(w,h){const t=S.location?.theme||'jungle',c=themeColors[t]||themeColors.jungle;const g=ctx.createLinearGradient(0,0,0,h);g.addColorStop(0,c[0]);g.addColorStop(1,c[1]);ctx.fillStyle=g;ctx.fillRect(0,0,w,h);drawSceneBackdrop(w,h);}
function drawCinematic(w,h){
 drawSceneProps();
 drawSceneProps(true);
 drawSceneDetails();
 if(S.cinematic.id==='blast-panorama'&&S.cinematic.elapsed<.45){
  // A single decaying flash precedes the distant plume. It shares the paused
  // cinematic clock and creates neither a new explosion hit nor a sprite file.
  const alpha=.98*Math.max(0,1-S.cinematic.elapsed/.45);
  ctx.save();ctx.globalAlpha=alpha;ctx.fillStyle='#f2f7ff';ctx.fillRect(0,0,w,h);ctx.restore();
  drawnProcedurals.push({id:'self-destruct-flash',alpha,elapsed:S.cinematic.elapsed});
 }
 if(S.cinematic.id==='orbital-prologue'&&S.cinematic.elapsed>2.1){
  // The distant entry is a light trace only; no unseen capsule hull is supplied.
  const phase=Math.min(1,(S.cinematic.elapsed-2.1)/2.7),x=770-315*phase,y=455-260*phase;
  ctx.save();ctx.globalAlpha=Math.min(1,(1-phase)*4);ctx.strokeStyle='#e7e5d4';ctx.lineWidth=2;ctx.shadowColor='#edead8';ctx.shadowBlur=10;
  ctx.beginPath();ctx.moveTo(x+18,y+13);ctx.lineTo(x,y);ctx.stroke();ctx.fillStyle='#fff9e2';ctx.beginPath();ctx.arc(x,y,2.7,0,Math.PI*2);ctx.fill();ctx.restore();
 }
 const compact=canvas.clientWidth<520,shade=ctx.createLinearGradient(0,h-140,0,h);shade.addColorStop(0,'rgba(0,0,0,0)');shade.addColorStop(1,'rgba(0,0,0,.68)');
 ctx.save();ctx.fillStyle=shade;ctx.fillRect(0,h-140,w,140);ctx.fillStyle='#e0e6dc';ctx.font=`600 ${compact?42:25}px sans-serif`;ctx.textAlign='left';ctx.fillText(S.cinematic.title,28,h-(compact?62:50));
 ctx.fillStyle='#b9c9b9';ctx.font=`${compact?28:17}px sans-serif`;ctx.fillText(S.cinematic.description,28,h-20);ctx.restore();
}
function drawMenuBackdrop(w,h){ctx.save();for(let i=0;i<22;i++){const x=(i*83+60)%w,y=110+(i%5)*96;ctx.fillStyle=`rgba(45,92,59,${.11+(i%3)*.04})`;ctx.fillRect(x,y,18,360);ctx.beginPath();ctx.arc(x+9,y,70,0,Math.PI*2);ctx.fill()}ctx.globalAlpha=.14;drawPredator(w*.73,h*.63,1.7,false,false);ctx.restore();}
function worldX(x){return x-S.camera}
function drawWorld(w,h){const L=loc(),t=L.theme,cam=S.camera;ctx.save();
 if(['beach','base','briefing'].includes(t)){
  if(!SPRITES.get('beach-coast')){ctx.fillStyle='#9b8b68';ctx.fillRect(0,570,w,h-570);ctx.fillStyle='#517d84';ctx.fillRect(0,340,w,230);}
  drawSceneProps();ctx.restore();return;
 }
 const scenePlan=currentArtPlan(),hasBackdrop=!!SPRITES.get(scenePlan.background);

 // far jungle layers
 for(let layer=0;!hasBackdrop&&layer<3;layer++){ctx.globalAlpha=.18+layer*.12;ctx.fillStyle=layer===0?'#385c40':layer===1?'#274a34':'#193724';for(let i=-2;i<22;i++){const wx=i*180-(cam*(.12+layer*.13))%180;const base=510-layer*45;ctx.fillRect(wx,base-250,18+layer*6,280);ctx.beginPath();ctx.arc(wx+10,base-235,55+layer*12,0,Math.PI*2);ctx.fill();}}
 ctx.globalAlpha=1;
 // ground & upper lane
 const groundY=570,upperY=350;if(!hasBackdrop){ctx.fillStyle=t==='river'||t==='waterfall'?'#203d36':'#263421';ctx.fillRect(0,groundY,w,h-groundY);ctx.fillStyle='#3b4a2f';ctx.fillRect(0,groundY-8,w,8);}
 if(chapter()?.allowCanopy&&(!hasBackdrop||hasCanopyActor()))drawCanopySupport(w,hasBackdrop);
 if(!drawSceneProps()&&(!hasBackdrop||scenePlan.props.some(prop=>prop.depth!=='detail')))drawThemeProps(t,L.width);
 ctx.restore();}
function drawThemeProps(t,worldWidth){const cam=S.camera,w=canvas.width;const start=Math.floor(cam/260)-2,end=Math.ceil((cam+w)/260)+2;for(let i=start;i<=end;i++){const x=worldX(i*260+90);if(x<-120||x>w+120)continue;const seed=(i*37)%97;ctx.save();if(t==='camp'){ctx.fillStyle='#54462f';ctx.fillRect(x,465,150,105);ctx.fillStyle='#8c7a54';ctx.beginPath();ctx.moveTo(x-12,465);ctx.lineTo(x+75,410-seed%25);ctx.lineTo(x+162,465);ctx.fill();if(i%3===0){ctx.fillStyle='#28362b';ctx.fillRect(x+175,515,100,45);ctx.fillStyle='#111';ctx.beginPath();ctx.arc(x+195,562,18,0,Math.PI*2);ctx.arc(x+250,562,18,0,Math.PI*2);ctx.fill()}}else if(t==='wreck'){ctx.fillStyle='#48544c';ctx.save();ctx.translate(x+80,510);ctx.rotate(-.12);ctx.fillRect(-90,-30,180,52);ctx.fillStyle='#17221c';ctx.fillRect(-50,-16,66,22);ctx.restore()}else if(t==='river'||t==='waterfall'){ctx.fillStyle='#1b4d54aa';ctx.fillRect(x-140,540,300,55);ctx.strokeStyle='#6bb9be66';ctx.lineWidth=3;for(let j=0;j<4;j++){ctx.beginPath();ctx.moveTo(x-120+j*70,552+j*6);ctx.lineTo(x+130+j*15,552+j*6);ctx.stroke()}}else if(t==='mud'){ctx.fillStyle='#493e2b';ctx.beginPath();ctx.ellipse(x+40,557,115,24,0,0,Math.PI*2);ctx.fill()}else if(t==='briefing'){ctx.fillStyle='#5b645d';ctx.fillRect(x,410,180,160);ctx.fillStyle='#1a211c';ctx.fillRect(x+40,450,100,70)}else if(t==='blast'){ctx.fillStyle='#593421';ctx.fillRect(x,500,40,70);ctx.beginPath();ctx.arc(x+20,485,65,0,Math.PI*2);ctx.fill()}else{drawTree(x,570,seed)}ctx.restore();}}
function drawTree(x,ground,seed){ctx.fillStyle='#3b4329';ctx.fillRect(x,ground-300,26,300);ctx.strokeStyle='#38492c';ctx.lineWidth=10;ctx.beginPath();ctx.moveTo(x+12,ground-210);ctx.lineTo(x-60,ground-300-seed);ctx.moveTo(x+12,ground-230);ctx.lineTo(x+92,ground-330+seed/2);ctx.stroke();ctx.fillStyle='#355d38';for(let j=0;j<6;j++){ctx.beginPath();ctx.arc(x-70+j*30,ground-330+(j%2)*28,42+(seed+j)%25,0,Math.PI*2);ctx.fill();}}
function laneY(lane){return lane===2?365:lane===1?530:555}
function actorProjection(position,lane,scale){
 const x=worldX(position),depthScale=lane===1?.86:1,projectedScale=scale*depthScale;
 let feet=lane===1?550:575;
 if(lane===2)feet=canopySurfaceY(x)-8;
 return {x,y:feet-20*projectedScale,feet,scale:projectedScale};
}
function targetActorScale(target){
 if(target.id==='jungle-hunter')return 1;
 // Keep Dutch's feet on the same ground while placing his face on the
 // unmasked Hunter's native fist path, in the final duel only.
 return target.id==='dutch'&&chapter()?.id==='P12'&&S.stepIndex>=2&&S.stepIndex<=4?1.08:.9;
}
function carriedGroupPlacement(){
 const ch=chapter(),early=S.campaignId==='human'&&ch.id==='H10';
 const human=S.campaignId==='human'&&(early||ch.id==='H11'||(ch.id==='H12'&&S.stepIndex<2));
 const predator=S.campaignId==='predator'&&ch.id==='P09';
 if(!human&&!predator)return null;
 const asset=early?'poncho-carried-trio':'dutch-supporting-poncho-duo';
 const entry=SPRITES.get(asset),target=predator?S.targets.find(actor=>actor.id==='poncho'):null;
 if(!entry||(predator&&!target))return null;
 const anchors=early?{dutch:.31,poncho:.49,anna:.68}:{dutch:.39,poncho:.67},anchor=human?'dutch':'poncho';
 const position=human?S.x:target.x,lane=human?S.lane:target.lane,facing=human?S.facing:S.x<target.x?-1:1;
 const projected=actorProjection(position,lane,1),rect=Art.spriteRect(entry),height=155*projected.scale;
 const unit=height/rect.height,anchorPixel=entry.image.naturalWidth*anchors[anchor]-rect.x;
 const center=position-facing*(anchorPixel-rect.width/2)*unit;
 const positions=Object.fromEntries(Object.entries(anchors).map(([id,value])=>[id,position+facing*entry.image.naturalWidth*(value-anchors[anchor])*unit]));
 return {asset,participants:Object.keys(anchors),x:worldX(center),y:projected.feet,feet:projected.feet,height,positions,facing,
  active:human||(S.stepIndex===0&&target.alive)};
}
function drawActors(){
 if(S.review||isHelicopterScene())return;const ch=chapter(),towardPlayer=x=>S.x<x?-1:1,actors=[];
 const carried=carriedGroupPlacement();
 const controlledMotion={distance:S.motionDistance,moving:S.moving,motion:ch.id==='H13'&&S.stepIndex===0?'swim':'walk'};
 const playerMotion={...controlledMotion,action:S.playerAction||null};
 const add=(id,position,lane,scale,color,facing,cloak=false,motion=null)=>actors.push({id,...actorProjection(position,lane,scale),color,facing,cloak,motion});
 const addGuerrilla=(artId,position,lane,scale,color,facing)=>{
  const id=SPRITES.get(artId)?artId:'guerrilla-rifle';
  // The seated guard has the same body scale; the capped guard's native pose faces left.
  add(id,position,lane,scale*(id==='guerrilla-olive-beret'?.72:1),color,id==='guerrilla-machine-gunner'?-facing:facing);
 };
 for(const [index,observer] of (ch.observers||[]).entries()){if(ch.id==='P02'&&observer.role==='battle-observer'&&S.stepIndex>=1)continue;if(carried?.active&&carried.participants.includes(observer.id))continue;const supportedPoncho=ch.id==='P09'&&observer.id==='dutch'?S.targets.find(t=>t.id==='poncho'&&t.alive):null;const groupPosition=carried?.positions[observer.id],position=groupPosition??(supportedPoncho?supportedPoncho.x+50*towardPlayer(supportedPoncho.x):observer.x);const facing=groupPosition!==undefined?carried.facing:supportedPoncho?towardPlayer(supportedPoncho.x):observer.facing||(observer.id==='guerrilla'?-1:S.campaignId==='human'?towardPlayer(observer.x):1);if(observer.id==='guerrilla'||observer.id==='rifle')addGuerrilla(observer.artId||Art.guerrillaArtId(index),position,observer.lane||0,.96,'#9a866a',facing);else add(observer.id,position,observer.lane||0,.96,'#9a866a',facing);}
 for(const [index,e] of S.enemies.entries())if(e.alive)addGuerrilla(e.artId||Art.guerrillaArtId(index),e.x,e.lane,.78,'#82785f',towardPlayer(e.x));
 for(const t of S.targets)if(t.alive&&!(carried?.active&&t.id==='poncho')&&!(ch.id==='P10'&&t.id==='dutch'&&S.thermal))add(t.id,t.x,t.lane,targetActorScale(t),t.id==='dutch'?'#899a67':'#9a866a',towardPlayer(t.x));
 if(S.campaignId==='human'){
  const comps=(ch.companions||[]).filter(id=>!(ch.id==='H07'&&id==='hawkins'&&S.stepIndex>=2)&&!(ch.id==='H08'&&id==='blain'&&S.stepIndex>=1)&&!(ch.id==='H11'&&id==='billy'&&S.stepIndex>=1)&&!(ch.id==='H12'&&id==='poncho'&&S.stepIndex>=2));
   comps.forEach((id,i)=>{if(carried?.active&&carried.participants.includes(id))return;if(ch.id==='H09'&&S.stepIndex===0&&id==='mac'){add('mac',875,0,.96,'#76836c',-1);return;}const woundedPoncho=id==='poncho'&&Art.characterArtId(id,{chapterId:ch.id,stepIndex:S.stepIndex})[0]==='poncho-wounded';const aheadAnna=id==='anna'&&['H11','H12'].includes(ch.id);const offset=aheadAnna?170*S.facing:woundedPoncho?-50*S.facing:comps.length>5?([-85,-167,-249,85,167,249,331][i]??(331+(i-6)*82)):-85-i*82;add(id,S.x+offset,0,.96,'#76836c',S.facing,false,controlledMotion);});
  if(ch.id==='H11'&&S.stepIndex===1)add('billy',1060,0,.98,'#9a866a',-1);
   if(!carried?.active)add('dutch',S.x,S.lane,1,'#a9b783',S.facing,false,playerMotion);
  }else if(!S.netCaptured)add('jungle-hunter',S.x,S.lane,1.05,null,S.facing,S.cloak,playerMotion);
 if(carried?.active)actors.push({id:carried.asset,...carried,group:true});
 actors.sort((a,b)=>a.feet-b.feet);
 for(const actor of actors){if(actor.group)sprite(actor.id,actor.x,actor.y,actor.height,{flip:actor.facing<0,layer:'carried-group'});else if(actor.id==='jungle-hunter')drawPredator(actor.x,actor.y,actor.scale,actor.cloak,S.thermal,actor.facing,actor.motion);else drawHuman(actor.x,actor.y,actor.scale,actor.color,actor.id,actor.facing,actor.motion);}
}
function drawHuman(x,y,s,color,kind,facing=1,motion=null){if(drawCharacterSprite(kind,x,y,s,{flip:facing<0,motion}))return;ctx.save();ctx.translate(x,y);ctx.scale(facing*s,s);ctx.fillStyle=color;ctx.strokeStyle='#121814';ctx.lineWidth=3;ctx.beginPath();ctx.arc(0,-105,18,0,Math.PI*2);ctx.fill();ctx.stroke();ctx.fillRect(-18,-86,36,64);ctx.fillStyle='#263129';ctx.fillRect(-22,-77,44,20);ctx.strokeStyle=color;ctx.lineWidth=9;ctx.beginPath();ctx.moveTo(-12,-25);ctx.lineTo(-18,20);ctx.moveTo(12,-25);ctx.lineTo(20,20);ctx.stroke();ctx.lineWidth=8;ctx.beginPath();ctx.moveTo(-18,-76);ctx.lineTo(-42,-34);ctx.moveTo(18,-76);ctx.lineTo(44,-45);ctx.stroke();ctx.fillStyle='#151b18';if(chapter()?.costume!=='civilian'&&!(kind==='dutch'&&['H13','H14','H15','H16','P10','P11','P12'].includes(chapter()?.id)))ctx.fillRect(20,-53,65,8);if(kind==='blain'&&chapter()?.costume!=='civilian'){ctx.fillRect(15,-49,90,16);ctx.fillRect(-28,-100,56,7)}if(kind==='billy'&&chapter()?.costume!=='civilian'){ctx.fillRect(-30,-128,60,7)}if(kind==='mac'&&chapter()?.costume!=='civilian'){ctx.fillRect(12,-56,85,10)}if(kind==='dutch'&&chapter()?.costume!=='civilian'&&!['H14','H15','H16','P11','P12'].includes(chapter()?.id)){ctx.fillStyle='#31372b';ctx.fillRect(-22,-92,44,66)}ctx.restore();}
function drawPredator(x,y,s,cloak,thermal,facing=1,motion=null){if(drawCharacterSprite('jungle-hunter',x,y,s,{alpha:cloak?.28:1,flip:facing<0,motion}))return;const unmasked=['H15','P12'].includes(chapter()?.id)&&S.stepIndex>=3;ctx.save();ctx.translate(x,y);ctx.scale(facing*s,s);ctx.globalAlpha=cloak?.28:1;ctx.strokeStyle=cloak?'#b4e4d0':'#1c281e';ctx.lineWidth=3;ctx.fillStyle=thermal?'#ff733b':'#6f7957';ctx.beginPath();ctx.arc(0,-112,24,0,Math.PI*2);ctx.fill();ctx.stroke();if(!unmasked){ctx.fillStyle=thermal?'#ffe566':'#707664';ctx.beginPath();ctx.moveTo(-22,-118);ctx.lineTo(20,-126);ctx.lineTo(23,-100);ctx.lineTo(-20,-98);ctx.closePath();ctx.fill();}for(let i=0;i<9;i++){ctx.strokeStyle=thermal?'#d44c32':'#2a3025';ctx.lineWidth=5;ctx.beginPath();ctx.moveTo(-18+i*5,-103);ctx.quadraticCurveTo(-45+i*10,-70,-25+i*7,-42);ctx.stroke()}ctx.fillStyle=thermal?'#ff5b37':'#676c54';ctx.fillRect(-24,-88,48,72);ctx.strokeStyle='#283328';ctx.lineWidth=5;for(let i=-18;i<=18;i+=9){ctx.beginPath();ctx.moveTo(i,-84);ctx.lineTo(-i, -18);ctx.stroke()}ctx.fillStyle='#60654c';ctx.fillRect(-32,-80,18,38);ctx.fillStyle='#3a4237';ctx.fillRect(14,-78,24,45);if(!unmasked){ctx.fillRect(22,-100,24,14);ctx.fillRect(38,-108,40,9);}ctx.strokeStyle=thermal?'#ff8a4f':'#6f7957';ctx.lineWidth=10;ctx.beginPath();ctx.moveTo(-13,-22);ctx.lineTo(-22,27);ctx.moveTo(14,-22);ctx.lineTo(24,27);ctx.stroke();ctx.lineWidth=9;ctx.beginPath();ctx.moveTo(-22,-70);ctx.lineTo(-50,-34);ctx.moveTo(22,-70);ctx.lineTo(53,-38);ctx.stroke();if(!unmasked){ctx.strokeStyle='#b8bec2';ctx.lineWidth=3;ctx.beginPath();ctx.moveTo(50,-40);ctx.lineTo(87,-49);ctx.moveTo(50,-35);ctx.lineTo(86,-36);ctx.stroke();}ctx.restore();}
function drawMarkers(){if(S.review||isHelicopterScene())return;const intel=loc()?.fieldIntel;if(intel&&!S.intelTaken){const ix=worldX(intel.x);if(ix>-40&&ix<canvas.width+40){ctx.save();ctx.fillStyle='#79d39c';ctx.fillRect(ix-7,laneY(0)-72,14,18);ctx.fillStyle='#d9f5e5';ctx.font='10px sans-serif';ctx.fillText('DOSSIER',ix-24,laneY(0)-82);ctx.restore();}}const st=currentStep();if(!st||S.demo)return;if(st.x){const x=worldX(chapter()?.id==='P12'&&S.stepIndex===5?2230:st.x);if(x>-50&&x<canvas.width+50){ctx.save();ctx.strokeStyle='#e2bd67';ctx.fillStyle='#e2bd67';ctx.setLineDash([6,6]);ctx.beginPath();ctx.moveTo(x,150);ctx.lineTo(x,575);ctx.stroke();ctx.setLineDash([]);ctx.beginPath();ctx.moveTo(x-9,162);ctx.lineTo(x+9,162);ctx.lineTo(x,180);ctx.fill();ctx.restore();}}}
function drawFinalArrow(action){
 const release=.12;
 if(action.chapterId!==chapter()?.id||action.elapsed<release||action.elapsed>=action.impactAt)return;
 const entry=SPRITES.get('dutch-explosive-arrow');if(!entry)return;
 const rect=Art.spriteRect(entry),phase=(action.elapsed-release)/(action.impactAt-release);
 const fromX=action.x+32*action.facing,fromY=action.y;
 const x=fromX+(action.targetX-fromX)*phase,y=fromY+(action.targetY-fromY)*phase;
 // This native prop points left. Rotate its long axis toward the actual target;
 // the measured centre is the projectile pivot, not the character's feet.
 sprite('dutch-explosive-arrow',worldX(x),y,100*rect.height/rect.width,
  {sourceRect:rect,anchor:{x:rect.width/2,y:rect.height/2},referenceHeight:rect.height,
   rotation:Math.atan2(action.targetY-fromY,action.targetX-fromX)-Math.PI,layer:'combat-projectile'});
}
function drawEffects(){
 // The film's three points appear on Mac's face during this targeting beat.
 // They follow the live actor projection, including the rear ground plane.
 if(S.campaignId==='predator'&&chapter()?.id==='P07'&&S.stepIndex===1){
  const target=S.targets.find(t=>t.id==='mac'&&t.alive);
  if(target&&Math.abs(target.x-S.x)<=900){
   const pose=actorProjection(target.x,target.lane,targetActorScale(target)),x=pose.x,y=pose.feet-128*pose.scale;
   if(x>=0&&x<=canvas.width){
    ctx.save();ctx.fillStyle='#ff3034';ctx.shadowColor='#ff2228';ctx.shadowBlur=3;
    for(const [dx,dy] of [[1.8,-3.8],[-3.9,1.4],[2.5,3.4]]){ctx.beginPath();ctx.arc(x+dx,y+dy,1.35,0,Math.PI*2);ctx.fill()}
    ctx.restore();drawnProcedurals.push({id:'mac-three-dot-sight',target:'mac',x,y});
   }
  }
 }
 if(S.playerAction?.kind==='arrow')drawFinalArrow(S.playerAction);
 const finalCombat=['H15','P12'].includes(chapter()?.id);
 // Keep the native airborne silhouette readable above the short impact flashes.
 // Sort a copy: rendering must not reorder the simulation's effects.
 const visibleEffects=[...S.effects].sort((a,b)=>Number(a.type==='guerrillaAirborne')-Number(b.type==='guerrillaAirborne'));
 for(const e of visibleEffects){
  const x=worldX(e.x);ctx.save();ctx.globalAlpha=Math.min(1,e.t*3);
  if(e.type==='unarmedHit'){
   ctx.strokeStyle='#c2b69a';ctx.lineWidth=2;ctx.beginPath();ctx.arc(x,e.y,7+(1-e.t/.3)*7,0,Math.PI*2);ctx.stroke();
   ctx.restore();continue;
  }
  if(e.type==='arrowHit'){
   sprite('night-impact-fire',x,e.y+45,90,{layer:'combat-effect'});
   sprite('impact-sparks',x,e.y+50,100,{layer:'combat-effect'});
   ctx.restore();continue;
  }
  if(e.type==='guerrillaAirborne'){
   const duration=e.duration||1.1,age=Math.max(0,Math.min(duration,duration-e.t)),phase=age/duration,facing=e.facing||1;
   sprite('guerrilla-airborne',x+facing*age*150,(e.y??575)-320*age+280*age*age,90*(e.scale||1),
    {rotation:facing*phase*.5,flip:facing>0,layer:'combat-effect'});
   ctx.restore();continue;
  }
  if(e.type==='barrageSmoke'){
   const phase=1-Math.max(0,Math.min(1,e.t/.8));
   ctx.globalAlpha=(1-phase)*.55;
   sprite('barrage-smoke-puff',x+(e.facing||1)*phase*6,e.y-phase*18,56+phase*22,{layer:'combat-effect'});
   ctx.restore();continue;
  }
  if(e.type==='barrageSplinters'){
   const phase=1-Math.max(0,Math.min(1,e.t/.42));
   ctx.globalAlpha=(1-phase)*.82;
   sprite('forest-hit-splinters',x+(e.facing||1)*phase*12,e.y+phase*18,38+phase*20,
    {flip:e.facing<0,layer:'combat-effect'});
   ctx.restore();continue;
  }
  if(finalCombat&&['plasmaHit','blast'].includes(e.type)){
   const phase=1-Math.max(0,Math.min(1,e.t/(e.type==='blast'?.45:.4)));
   let native=false;
   if(e.type==='blast')native=sprite('night-impact-fire',x,575,150,{layer:'combat-effect'})||native;
   native=sprite('impact-sparks',x,(e.y??500)+55+phase*16,110,{layer:'combat-effect'})||native;
   if(native){ctx.restore();continue;}
  }
  if(!finalCombat&&e.type==='blast'){
   // Keep the explosion on the ground and below the actors' faces. Existing
   // native alpha carries the silhouette; the simulation still owns its lifetime.
   const phase=1-Math.max(0,Math.min(1,e.t/.45));
   let native=false;
   native=sprite('barrage-smoke-puff',x,570-phase*14,94+phase*18,
    {alpha:.32,layer:'combat-effect'})||native;
   native=sprite('night-impact-fire',x,575,78+phase*8,
    {alpha:.78,layer:'combat-effect'})||native;
   native=sprite('impact-sparks',x,570+phase*5,76,
    {alpha:.58,layer:'combat-effect'})||native;
   if(native){ctx.restore();continue;}
  }
  if(!finalCombat&&['hit','slash'].includes(e.type)){
   // A small native impact leaves the hit actor readable. Prefer soft dust;
   // the spark sprite remains a fallback when that texture is unavailable.
   const native=sprite('barrage-smoke-puff',x,(e.y??500)+20,40,
    {alpha:.46,layer:'combat-effect'})||sprite('impact-sparks',x,(e.y??500)+20,38,
    {alpha:.45,layer:'combat-effect'});
   if(native){ctx.restore();continue;}
  }
  if(e.type==='muzzle'){ctx.fillStyle='#ffdb6f';ctx.beginPath();ctx.arc(x,e.y??480,e.radius??18,0,Math.PI*2);ctx.fill()}
  else if(e.type==='plasma'||e.type==='plasmaHit'){ctx.fillStyle='#77fff1';ctx.shadowColor='#62ffff';ctx.shadowBlur=28;ctx.beginPath();ctx.arc(x,e.y??440,24,0,Math.PI*2);ctx.fill()}
  else if(e.type==='blast'){ctx.fillStyle='#ff9d47';ctx.beginPath();ctx.arc(x,480,70,0,Math.PI*2);ctx.fill()}
  else if(e.type==='trap'){ctx.strokeStyle='#d3c077';ctx.lineWidth=4;ctx.beginPath();ctx.moveTo(x-35,565);ctx.lineTo(x,510);ctx.lineTo(x+35,565);ctx.stroke()}
  else{ctx.fillStyle='#d04d48';ctx.beginPath();ctx.arc(x,500,20,0,Math.PI*2);ctx.fill()}
  ctx.restore();
 }
}
function drawThermalOverlay(w,h){ctx.save();ctx.globalCompositeOperation='screen';ctx.fillStyle='rgba(38,33,120,.12)';ctx.fillRect(0,0,w,h);const g=ctx.createRadialGradient(w/2,h/2,80,w/2,h/2,500);g.addColorStop(0,'rgba(40,85,180,.06)');g.addColorStop(1,'rgba(180,20,60,.13)');ctx.fillStyle=g;ctx.fillRect(0,0,w,h);ctx.restore();}
function setupDemo(){const q=new URLSearchParams(location.search),shot=window.__SHOT__||q.get('shot');if(!shot)return false;const map={ 'human-raid':['human',4,1480,0,false,false], 'human-night':['human',8,1550,0,false,false], 'human-mud':['human',14,1160,0,false,false], 'predator-canopy':['predator',3,1200,1,true,false], 'predator-thermal':['predator',9,1250,1,false,true], 'predator-final':['predator',11,1500,0,false,false]};if(shot==='menu')return false;if(shot==='arrival-beach'||shot==='arrival-base'){startArrival(shot==='arrival-base'?1:0,false);S.x=shot==='arrival-base'?1100:350;S.camera=Math.max(0,S.x-500);S.demo=true;return true;}const v=map[shot];if(!v)return false;startCampaign(v[0],v[1]);S.x=v[2];S.lane=v[3];S.cloak=v[4];S.thermal=v[5];S.demo=true;S.camera=Math.max(0,S.x-500);updateHud();return true;}
function showChapterSelector(id){const c=D.campaigns.find(x=>x.id===id);const branch=progress[id];els.chapterContent.innerHTML=`<div class="eyebrow">Sélection de campagne</div><h1>${c.title}</h1><p class="lead">${c.subtitle}. Les chapitres déjà terminés restent rejouables. La progression cinématographique n’altère pas le résultat du film.</p><div class="chapterList">${c.chapters.map((ch,i)=>`<button class="chapterPick" data-i="${i}"><strong>${ch.id} · ${ch.title}</strong><small>${locationById(ch.location).name}${branch.completed.includes(ch.id)?' · terminé':''}</small></button>`).join('')}</div><div class="mastery">Trophées Jungle Hunter : ${progress.trophies.length}/6 · Pièges construits : ${Object.values(progress.trapCraft).reduce((a,b)=>a+b,0)}</div><div class="actions"><button class="action" id="backMenu">Retour</button></div>`;els.chapter.classList.remove('hidden');els.menu.classList.add('hidden');els.chapterContent.querySelectorAll('.chapterPick').forEach(b=>b.onclick=()=>{els.chapter.classList.add('hidden');startCampaign(id,Number(b.dataset.i))});document.getElementById('backMenu').onclick=()=>{els.chapter.classList.add('hidden');els.menu.classList.remove('hidden')};}
document.getElementById('arrivalButton').onclick=()=>startArrival(0);
document.getElementById('artGalleryButton').onclick=showArtGallery;
function showArtGallery(){
 S.mode='gallery';keys.clear();els.menu.classList.add('hidden');els.chapter.classList.remove('hidden');els.chapterContent.replaceChildren();
 const title=document.createElement('h1');title.textContent='Carnet visuel';els.chapterContent.append(title);
 const intro=document.createElement('p');intro.className='lead';intro.textContent='Sprites, planches d’animation et décors de cette version. Les références et les limites de fidélité sont consignées dans le dossier du DLC.';els.chapterContent.append(intro);
 const grid=document.createElement('div');grid.className='artGallery';
 for(const asset of Art.normalizeArtManifest(artManifest)){
  const figure=document.createElement('figure'),image=document.createElement('img'),caption=document.createElement('figcaption');
  image.src=window.__PREDATOR_ART_SOURCES__?.[asset.id]||asset.path;image.alt=asset.label||asset.id;image.loading='lazy';
  caption.textContent=asset.label||asset.id;figure.dataset.artId=asset.id;figure.append(image,caption);grid.append(figure);
 }
 els.chapterContent.append(grid);
 const panoramaTitle=document.createElement('h2');panoramaTitle.textContent='Panoramas des décors';els.chapterContent.append(panoramaTitle);
 const explanation=document.createElement('p');explanation.textContent='Vues libres pour examiner les décors, y compris les secteurs qui ne sont pas traversés par un chapitre. Aucun objectif ni progression de campagne dans ces vues.';els.chapterContent.append(explanation);
 const locations=document.createElement('div');locations.className='chapterList';
 for(const location of D.locations){const button=document.createElement('button');button.className='chapterPick';button.dataset.reviewLocation=location.id;button.textContent=location.id+' · '+location.name;button.onclick=()=>startSceneReview(location.id);locations.append(button)}
 els.chapterContent.append(locations);const back=document.createElement('button');back.className='action';back.textContent='Retour aux campagnes';back.onclick=openMenu;els.chapterContent.append(back);
}
function startSceneReview(locationId){
 const location=locationById(locationId);if(!location)return;clearCinematic();S.netCaptured=false;keys.clear();S.review=true;S.prologue=false;S.mode='review';S.campaignId='human';S.location=location;S.chapter={id:'REVIEW-'+location.id,title:location.name,location:location.id,companions:[],steps:[],peaceful:true};S.stepIndex=0;S.x=650;S.camera=200;S.enemies=[];S.targets=[];S.effects=[];S.thermal=false;els.chapter.classList.add('hidden');els.menu.classList.add('hidden');updateHud();
}
window.addEventListener('blur',()=>keys.clear());
for(const b of document.querySelectorAll('[data-campaign]'))b.onclick=()=>showChapterSelector(b.dataset.campaign);
window.addEventListener('keydown',e=>{if(['ArrowLeft','ArrowRight','ArrowUp','ArrowDown','Space'].includes(e.code))e.preventDefault();if(!e.repeat)onAction(e.code);keys.add(e.code);if(e.code==='Escape'&&S.mode!=='menu')openMenu();});window.addEventListener('keyup',e=>keys.delete(e.code));
Object.defineProperty(window,'Predator1987ReadOnly',{value:Object.freeze({snapshot(){return {mode:S.mode,prologue:S.prologue,campaignId:S.campaignId,chapterId:S.chapter?.id,locationId:S.location?.id,x:S.x,facing:S.facing,lane:S.lane,camera:S.camera,moving:S.moving,motionDistance:S.motionDistance,playerAction:S.playerAction?{...S.playerAction}:null,bossHits:S.bossHits,insertionShot:isInsertionFlight()?(currentArtPlan().insertionShot??null):null,insertionView:isInsertionFlight()?currentArtPlan().insertionView:null,stepIndex:S.stepIndex,cinematic:S.cinematic?{id:S.cinematic.id,elapsed:S.cinematic.elapsed,seconds:S.cinematic.seconds}:null,netCaptured:S.netCaptured,hp:S.hp,energy:S.energy,medicalTreated:S.medicalTreated,vultureFlightElapsed:S.vultureFlightElapsed??null,filmPresentation:currentSceneMotion(),ammo:S.ammo,cloak:S.cloak,thermal:S.thermal,kills:S.kills,enemies:S.enemies.map(e=>({id:e.id,artId:e.artId||'guerrilla-rifle',alive:e.alive,x:e.x,lane:e.lane})),targets:S.targets.map(t=>({id:t.id,alive:t.alive,wounded:!!t.wounded})),trophies:[...progress.trophies],intel:[...progress.intel],completedArrival:[...progress.arrival.completed],drawnAssets:[...drawnAssets],drawnProcedurals:drawnProcedurals.map(effect=>({...effect})),drawnSprites:drawnSprites.map(sprite=>({...sprite})),drawnLinks:drawnLinks.map(link=>({...link,from:{...link.from},to:{...link.to}})),art:SPRITES.summary()};}})});
function frame(now){const dt=Math.min(.05,(now-last)/1000);last=now;update(dt);draw();requestAnimationFrame(frame)}
updateMenuProgress();updateHud();const demo=setupDemo();if(!demo)openMenu();requestAnimationFrame(frame);setTimeout(()=>document.body.setAttribute('data-ready','1'),150);
})();
