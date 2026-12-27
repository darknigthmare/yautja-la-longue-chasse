import type { FpsHandsFrameV1 } from "./fpsHandsV1";
import type { FpsReferenceForegroundV1 } from "./fpsReferenceViewmodelsV1";

type Point = readonly [number, number];
type Profile = {
  // Contours in 200 × 300 study space. Separate islands avoid the fingers,
  // handles, skin and the air between the blades. 'axis' follows the grain.
  islands: number[][];
  axis: [number, number, number, number];
  alloy?: "bronze" | "bone" | "dark";
  // Point of ignition, return stroke in seconds, peak impulse and colour.
  discharge?: [number, number, number, number, string];
  offset?: Partial<Record<"feral" | "avp", Point>>;
  panel?: Point;
};

const metalwork: Record<string, Profile> = {
  burner: {islands:[[84,136,107,144,133,138,169,149,190,161,193,202,167,196,156,185,119,178,101,161,85,154]],
    axis:[90,142,182,183],alloy:"dark",discharge:[91,143,.41,1,"#86deff"],offset:{feral:[0,-31]}},
  wolf: {islands:[[77,153,83,133,153,149,175,166,165,204,127,188,115,182,95,170]],
    axis:[85,144,158,181],discharge:[88,144,.215,.69,"#8acaff"]},
  netgun: {islands:[[72,149,82,132,147,143,168,158,160,192,132,184,100,175]],
    axis:[78,144,157,175],alloy:"bronze",discharge:[81,147,.235,.63,"#ffba6f"]},
  net: {islands:[[75,151,108,124,132,139,145,175,119,190,122,209,111,205,93,217]],
    axis:[97,135,125,209],alloy:"dark",discharge:[96,143,.34,.84,"#ffc989"]},
  ahab: {islands:[[67,139,135,155,158,174,156,206,132,200,112,206,90,221,90,246,112,250,124,260,106,279,72,256,77,177]],
    axis:[75,146,150,192],discharge:[78,147,.48,1,"#a2edff"]},
  scarface: {islands:[[76,121,112,146,122,187,115,222,138,274,105,251,81,215,83,170],[135,165,174,175,199,211,191,236,169,226,161,190]],
    axis:[84,134,126,259],alloy:"bronze",discharge:[86,135,.33,.79,"#ff5530"],offset:{feral:[-6,-20],avp:[-5,0]}},
  bolter: {islands:[[68,134,79,128,124,180,123,207,104,197]],axis:[74,134,121,201],
    discharge:[77,138,.27,.68,"#ffac72"],offset:{feral:[-1,-25]}},
  "city-net": {islands:[[89,128,137,135,163,148,180,211,150,215,106,175]],axis:[96,136,164,203],
    alloy:"bronze",discharge:[98,139,.25,.71,"#ffab69"]},
  "city-launcher": {islands:[[55,178,72,173,76,191,86,203,62,281,1,253,5,235,46,203]],
    axis:[68,182,22,272],alloy:"dark",discharge:[65,186,.385,.92,"#ff9b59"],offset:{feral:[6,-12],avp:[-3,-5]}},
  assassin: {islands:[[102,139,80,170,54,213,23,221,30,188,66,143]],axis:[98,145,39,207],
    discharge:[96,148,.245,.7,"#ff6542"],offset:{feral:[-9,-11],avp:[-12,3]}},
  combi: {islands:[[1,161,47,171,45,181,1,170],[76,181,116,191,115,198,74,187],[146,201,200,214,178,220,145,209]],
    axis:[5,165,193,218],alloy:"bronze"},
  spear: {islands:[[2,132,66,177,62,185,19,164],[85,182,114,195,112,207,82,191],[141,214,198,245,143,221]],
    axis:[12,142,193,239]},
  disc: {islands:[[110,164,135,166,144,185,129,182,135,220,154,230,155,253,103,236,99,195]],
    axis:[110,175,143,248]},
  "wolf-star": {islands:[[45,184,106,146,55,115,113,139,107,91,157,108,199,142,196,206,166,211,131,177,100,197,91,239,83,207,96,164]],
    axis:[81,204,144,129]},
  sword: {islands:[[101,77,107,80,146,180,155,190,122,196,127,179]],axis:[103,83,142,191]},
  alpha: {islands:[[74,155,113,170,136,104,166,118,200,166,162,165,127,185,77,234,98,192]],
    axis:[87,226,155,116],alloy:"bone"},
  wristblades: {islands:[[92,126,100,128,151,193,136,193],[106,130,114,134,161,187,149,189],[113,192,152,180,188,247,133,258]],
    axis:[100,130,167,242]},
  rest: {islands:[[108,198,140,188,187,257,132,272]],axis:[122,200,164,265]},
  shield: {islands:[[2,109,40,89,85,170,45,204,18,249,0,263],[76,202,87,178,110,279,52,286]],
    axis:[2,216,85,188],alloy:"bronze"},
  "shield-folded": {islands:[[20,215,45,206,53,221,42,270,5,262]],axis:[36,213,23,269],alloy:"dark"},
  computer: {islands:[[29,177,88,168,99,216,77,225,65,240,26,240]],axis:[61,170,60,238],panel:[54,192]},
  jungle: {islands:[[30,176,69,178,74,226,27,233]],axis:[44,178,46,229],alloy:"bronze"},
  "jungle-open": {islands:[[26,174,90,171,99,208,65,208,65,236,22,234]],axis:[78,180,35,221],panel:[54,192]},
  medicomp: {islands:[[66,160,81,139,88,145,75,170],[111,144,120,139,137,162,127,165]],
    axis:[71,165,124,143]},
};

const unit = (value = 0) => Number.isFinite(value) ? Math.min(1, Math.max(0, value)) : 0;
const keyOf = (id: string) => id.replace(/^[^-]+-reference-/, "").replace(/-v\d+$/, "");

/** The host supplies elapsed simulation time from an accepted release. A
 * trigger pull, a dry fire or a shot with the previous model cannot kick. */
export function fpsWeaponImpulseV1(id: string, frame: Pick<FpsHandsFrameV1,"shotAge"|"attack"|"surface">) {
  const profile = metalwork[keyOf(id)];
  if (!profile?.discharge && !profile?.panel) return frame.attack;
  const age = frame.shotAge;
  if (frame.surface?.reducedMotion || age === undefined || !Number.isFinite(age) || age < 0) return 0;
  const [, , duration, strength] = profile.discharge ?? [0,0,.26,.38];
  const t = age / duration;
  if (t >= 1) return 0;
  const impulse = t < .14 ? 1 - (1-t/.14)**2 : (1-(t-.14)/.86)**2;
  // The rigid registration uses sin(progress * pi). Preserve its aim axis.
  return Math.asin(impulse * strength) / Math.PI;
}

type Context = CanvasRenderingContext2D;
const scale = 1024 / 200;
function prepare(doc: Document, id: string, image: HTMLImageElement, profile: Profile) {
  const offset = profile.offset?.[id.startsWith("feral-") ? "feral" : "avp"];
  const [dx,dy] = id.startsWith("classic-") || !offset ? [0,0] : offset;
  const points = profile.islands.flat();
  const xs = points.filter((_,i)=>!(i%2)), ys = points.filter((_,i)=>i%2);
  const x = Math.floor((Math.min(...xs)+dx)*scale), y = Math.floor((Math.min(...ys)+dy)*scale);
  const w = Math.ceil((Math.max(...xs)+dx)*scale)-x, h = Math.ceil((Math.max(...ys)+dy)*scale)-y;
  const buffer = () => {
    const canvas = doc.createElement("canvas");
    canvas.width=w; canvas.height=h;
    return canvas.getContext("2d");
  };
  const mask=buffer(), finish=buffer(), light=buffer();
  if (!mask || !finish || !light) return;
  const originX=dx*scale-x, originY=dy*scale-y;
  mask.setTransform(scale,0,0,scale,originX,originY);
  mask.beginPath();
  for (const island of profile.islands) {
    mask.moveTo(island[0],island[1]);
    for(let i=2;i<island.length;i+=2)mask.lineTo(island[i],island[i+1]);
    mask.closePath();
  }
  mask.fill();
  mask.resetTransform();
  mask.globalCompositeOperation="destination-in";
  mask.drawImage(image,x,y,w,h,0,0,w,h);
  // One cached material pass. Scuffs run along the machined faces and stay
  // attached to the part as the whole registered image turns. No pixel readback.
  const [ax,ay,bx,by]=profile.axis;
  const angle=Math.atan2(by-ay,bx-ax), span=Math.hypot(w,h);
  finish.save(); finish.translate(w/2,h/2); finish.rotate(angle);
  const bronze=profile.alloy==="bronze", bone=profile.alloy==="bone";
  const tint=finish.createLinearGradient(0,-span*.32,0,span*.32);
  tint.addColorStop(0,bronze?"#47190566":"#08101961");
  tint.addColorStop(.38,bronze?"#ffce8538":bone?"#fff1c729":"#bdd4e227");
  tint.addColorStop(.52,"#100e1226");tint.addColorStop(.78,profile.alloy==="dark"?"#05091294":"#0b111658");
  tint.addColorStop(1,"#0508101a");
  finish.fillStyle=tint;finish.fillRect(-span,-span,2*span,2*span);
  let seed=Math.floor(ax*1000+ay);
  const random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
  for(let i=0;i<span*span/320;i++){
    const u=(random()-.5)*span,v=(random()-.5)*span;
    const length=1+random()**5*(bone?6:36),depth=.65+random()*1.5;
    finish.fillStyle="#05070486";finish.fillRect(u,v,length,depth);
    finish.fillStyle=bronze||bone?"#ffe5b677":"#d6ecff78";finish.fillRect(u,v-depth,length*.67,depth*.76);
  }
  finish.restore();
  finish.globalCompositeOperation="destination-in";
  finish.drawImage(mask.canvas,0,0);
  return {id,image,x,y,w,h,mask,finish,light,originX,originY};
}

// Bounded by the number of active views. Switching equipment releases the
// three tightly cropped buffers, including when a texture gets replaced.
const surfaces=new WeakMap<HTMLCanvasElement,NonNullable<ReturnType<typeof prepare>>>();
export function paintFpsWeaponFinishV1(ctx:Context, fg:Pick<FpsReferenceForegroundV1,"id">,
  image:HTMLImageElement, frame:FpsHandsFrameV1) {
  const doc=ctx.canvas?.ownerDocument;
  const profile=metalwork[keyOf(fg.id)];
  if(!doc||!profile||frame.cloaked)return;
  let cache=surfaces.get(ctx.canvas);
  if(cache?.id!==fg.id || cache.image!==image){
    cache=prepare(doc,fg.id,image,profile);
    if(!cache)return;
    surfaces.set(ctx.canvas,cache);
  }
  const {x,y,w,h,mask,finish,light,originX,originY}=cache;
  ctx.drawImage(finish.canvas,x,y);
  const reduced=frame.surface?.reducedMotion;
  const strike=reduced?0:Math.sin(unit(frame.attack)*Math.PI);
  const flash=reduced?0:unit(frame.illumination?.flash);
  const heat=unit(frame.weaponHeat), charge=unit(frame.charge);
  const release=!reduced && frame.shotAge!==undefined && frame.shotAge>=0?unit(1-frame.shotAge/.155):0;
  const treatment=frame.medicalAction?unit(frame.medicalAction.progress):0;
  if(!(strike||flash||heat||charge||release||treatment))return;
  light.clearRect(0,0,w,h);
  light.save(); light.setTransform(scale,0,0,scale,originX,originY);
  const [ax,ay,bx,by]=profile.axis;
  const glow=(cx:number,cy:number,radius:number,color:string,power:number)=>{
    if(!power)return;
    const grad=light.createRadialGradient(cx,cy,0,cx,cy,radius);
    grad.addColorStop(0,"#fff8df");grad.addColorStop(.17,color);grad.addColorStop(1,color+"00");
    light.globalAlpha=unit(power);light.fillStyle=grad;light.fillRect(cx-radius,cy-radius,radius*2,radius*2);
  };
  if(profile.panel){
    const [px,py]=profile.panel;
    // The four keys sit under the controller hand. Fill from the wrist up.
    for(let i=0;i<4;i++)glow(px,py+8*(3-i),7,"#ff240c",unit(charge*4-i)*.88+release*.55);
  } else if(profile.discharge){
    const [mx,my,,,color]=profile.discharge;
    glow((mx+bx)/2,(my+by)/2,42,"#df4c18",heat**2*.64);
    glow(mx,my,17+release*28,color,charge*.57+release);
  } else if(frame.medicalAction){
    for(const px of [80,119])glow(px,147,15,"#5bd5ff",.45+treatment*.5);
  }
  if(strike||flash||release){
    const k=profile.discharge?1-release:unit(frame.attack);
    const line=light.createLinearGradient(ax,ay,bx,by);
    for(const [delta,c] of [[-.19,"#abddff00"],[0,"#ecf5ff"],[.09,"#abddff00"]] as const)
      line.addColorStop(unit(.19+.71*k+delta),c);
    light.globalAlpha=unit(.34*strike+.42*flash+.52*release);
    light.fillStyle=line;light.fillRect(-10,-10,230,340);
  }
  light.restore();
  light.save();light.globalCompositeOperation="destination-in";light.drawImage(mask.canvas,0,0);light.restore();
  ctx.drawImage(light.canvas,x,y);
}
