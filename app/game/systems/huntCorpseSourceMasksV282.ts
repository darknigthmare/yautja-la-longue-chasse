export interface HuntCorpseSourcePointV282 { x:number; y:number }
export interface HuntCorpseSourceRegistrationV282 {
  speciesId:string;
  imageSrc:string;
  imageWidth:number;
  imageHeight:number;
  sha256:string;
  deathCell:{index:number;width:number;height:number};
  /** Measured with the same alpha >= 24 rule as riteDeathCellV77. */
  alphaBounds:{left:number;top:number;width:number;height:number};
  pivot:HuntCorpseSourcePointV282;
  /** Visible head pixels only: the flattened image does not expose hidden art. */
  headPolygon:readonly (readonly [number,number])[];
  headCutPoint:HuntCorpseSourcePointV282;
  observation:string;
}

/** Registrations of inspected, exact death cells. This is art metadata, not
 * an anatomy/admission catalogue. No related species or alias inherits it. */
const registrations:readonly HuntCorpseSourceRegistrationV282[] = [
  {
    speciesId:'colonial-marine',
    imageSrc:'/game/sprites/v7/enemies/humanoid-badblood/colonial-marine-sheet.png',
    imageWidth:1536,imageHeight:192,
    sha256:'ee0549e4e4c97c4a9ec625069a785f3300313a99b12adbc275d46619ddacdb22',
    deathCell:{index:5,width:256,height:192},
    alphaBounds:{left:17,top:120,width:222,height:67},pivot:{x:128,y:187},
    headPolygon:[[196,145],[209,146],[219,153],[224,164],[224,179],[220,186],
      [207,187],[201,181],[195,178],[186,177],[182,173],[183,166],[188,159],[194,157]],
    headCutPoint:{x:189,y:159},
    observation:'Armoured marine lying on the left side, boots to the left, helmeted head to the right. The visible head/helmet is clipped above the near forearm; armour, shoulder plate, arm and boots remain original pixels. Other human sheets are not registered.',
  },
  {
    speciesId:'weyland-synth',
    imageSrc:'/game/sprites/v7/enemies/flora-other/weyland-synth-sheet.png',
    imageWidth:1536,imageHeight:192,
    sha256:'33f43fc22a82f48dfa9d90f89878a8d59c6f1759e3316e79437b8c58f62ba752',
    deathCell:{index:5,width:256,height:192},
    alphaBounds:{left:42,top:59,width:114,height:126},pivot:{x:99,y:185},
    headPolygon:[[114,64],[118,55],[136,54],[145,62],[150,77],[144,89],
      [135,98],[121,98],[115,90],[112,80],[112,70]],
    headCutPoint:{x:114,y:86},
    observation:'Kneeling death pose, head lowered to the right. Head outline leaves shoulder, collar, both arms and both hands in the source image.',
  },
  {
    speciesId:'xeno-drone',
    imageSrc:'/game/sprites/v7/enemies/flora-other/xeno-drone-sheet.png',
    imageWidth:1536,imageHeight:192,
    sha256:'5c8c72333dd0eead9721e90d1024f96cfc0e33aaec30ff10d2b09cb94d6dd9f9',
    deathCell:{index:5,width:256,height:192},
    alphaBounds:{left:16,top:121,width:199,height:65},pivot:{x:115.5,y:186},
    headPolygon:[[173,143],[182,147],[189,154],[194,162],[194,171],
      [185,176],[175,172],[167,168],[162,165],[161,156],[166,149]],
    headCutPoint:{x:169.5,y:146},
    observation:'Prone, tail to the left. The round bright region at 162,136 is the shoulder and stays intact. The head bends below it; the nearer forearm occludes the lower head and is retained.',
  },
  {
    speciesId:'bad-blood-duelist',
    imageSrc:'/game/sprites/v7/enemies/humanoid-badblood/bad-blood-duelist-sheet.png',
    imageWidth:1536,imageHeight:192,
    sha256:'0a5c0bd72b7ac615ffc46c72ed137c6bc932b9b73f9f68138982f549a0820d4b',
    deathCell:{index:5,width:256,height:192},
    alphaBounds:{left:23,top:115,width:209,height:72},pivot:{x:127.5,y:187},
    headPolygon:[[158,123],[170,128],[182,132],[193,142],[198,151],[204,146],
      [205,155],[200,162],[193,168],[192,176],[183,181],[169,178],[160,176],
      [151,172],[147,166],[150,157],[158,154],[166,157],[179,157],[185,151],
      [181,139],[172,132],[159,128]],
    headCutPoint:{x:153,y:158},
    observation:'Exact duelist death cell, prone with visible mask/face and exposed dreadlocks to the right. The round shoulder at 154,141, foreground wrist device, fingers and both wrist blades stay on the body. Upper dreadlocks overlap the flattened torso; this registration cannot reconstruct hidden scalp or shoulder pixels and does not apply to other Bad Blood variants.',
  },
  {
    speciesId:'hell-hound-stalker',
    imageSrc:'/game/sprites/v7/enemies/fauna/hell-hound-stalker-sheet.png',
    imageWidth:1536,imageHeight:192,
    sha256:'fb86911af183500053142280869a7a8676b077d83e512d501539475564e02204',
    deathCell:{index:5,width:256,height:192},
    alphaBounds:{left:24,top:62,width:207,height:68},pivot:{x:127.5,y:130},
    headPolygon:[[170,96],[181,98],[197,103],[208,109],[223,119],[232,123],
      [228,129],[210,131],[193,129],[177,125],[168,118],[164,108]],
    headCutPoint:{x:166,y:108},
    observation:'Exact stalker death cell with a low skull to the right, spines on the back, curled tail to the left and foreground paw below the shoulder. This art registration adds no head-harvest permission: the existing fauna catalogue remains authoritative.',
  },
];

export function huntCorpseSourceRegistrationV282(speciesId:string):HuntCorpseSourceRegistrationV282|null {
  return registrations.find(registration=>registration.speciesId===speciesId)??null;
}

export interface HuntCorpseSourcePlacementV282 {
  speciesId:string;
  corpse:HuntCorpseSourcePointV282;
  /** Actual native enemy dimensions, not the sprite dimensions. */
  width:number;
  height:number;
}
export interface HuntCorpseSourceMaskInputV282 extends HuntCorpseSourcePlacementV282 {
  imageSrc:string;
  imageWidth:number;
  imageHeight:number;
}
export interface HuntCorpseSourceMaskV282 {
  registration:HuntCorpseSourceRegistrationV282;
  sourceRect:{x:number;y:number;width:number;height:number};
  origin:HuntCorpseSourcePointV282;
  scale:number;
  bounds:{x:number;y:number;width:number;height:number};
  headPolygon:readonly HuntCorpseSourcePointV282[];
  cutPoint:HuntCorpseSourcePointV282;
}

function sourcePath(src:string):string|null {
  try {return new URL(src,'https://repository.invalid').pathname;}catch{return null;}
}

/** Same scale and bottom-centre pivot as riteDeathCellV77. A drawing with the
 * wrong source or dimensions must keep its existing safe fallback. */
export function resolveHuntCorpseSourceMaskV282(input:HuntCorpseSourceMaskInputV282):HuntCorpseSourceMaskV282|null {
  const registration=huntCorpseSourceRegistrationV282(input.speciesId);
  if(!registration||!input.corpse||![input.corpse.x,input.corpse.y,input.width,input.height].every(Number.isFinite)
    ||input.width<=0||input.height<=0||input.imageWidth!==registration.imageWidth||input.imageHeight!==registration.imageHeight
    ||typeof input.imageSrc!=='string'||sourcePath(input.imageSrc)!==registration.imageSrc)return null;
  const {deathCell,alphaBounds,pivot}=registration;
  const scale=Math.min(input.width/alphaBounds.width,input.height/alphaBounds.height);
  const origin={x:input.corpse.x-pivot.x*scale,y:input.corpse.y-pivot.y*scale};
  const point=({x,y}:HuntCorpseSourcePointV282)=>({x:origin.x+x*scale,y:origin.y+y*scale});
  return {registration,sourceRect:{x:deathCell.width*deathCell.index,y:0,width:deathCell.width,height:deathCell.height},
    origin,scale,bounds:{...origin,width:deathCell.width*scale,height:deathCell.height*scale},
    headPolygon:registration.headPolygon.map(([x,y])=>point({x,y})),cutPoint:point(registration.headCutPoint)};
}

/** Simulation socket from the inspected nominal source. Render-time calls
 * still validate the loaded image independently with the full resolver. */
export function huntCorpseSourceHeadSocketV282(input:HuntCorpseSourcePlacementV282):HuntCorpseSourcePointV282|null {
  const registration=huntCorpseSourceRegistrationV282(input.speciesId);
  if(!registration)return null;
  return resolveHuntCorpseSourceMaskV282({...input,imageSrc:registration.imageSrc,
    imageWidth:registration.imageWidth,imageHeight:registration.imageHeight})?.cutPoint??null;
}

/** Clip in world coordinates before painting the original death cell. The
 * caller owns save/restore, just as for other source masks. No body is redrawn
 * or fabricated behind a head that overlapped the flattened source image. */
export function clipHuntCorpseSourceHeadV282(context:CanvasRenderingContext2D,input:HuntCorpseSourceMaskInputV282):boolean {
  const mask=resolveHuntCorpseSourceMaskV282(input);
  if(!mask)return false;
  const {bounds,headPolygon}=mask;
  context.beginPath();context.rect(bounds.x,bounds.y,bounds.width,bounds.height);
  headPolygon.forEach((point,index)=>{
    if(index===0)context.moveTo(point.x,point.y);else context.lineTo(point.x,point.y);
  });
  context.closePath();context.clip('evenodd');return true;
}
