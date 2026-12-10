import { anatomyPartDescriptorV282, anatomyProfileForSpeciesV282 } from './anatomyProfilesV282.ts';
import type { HeldTrophyPartV281 } from './huntTrophyPartsV281.ts';

/** Original small-scale game artwork, not a tracing, texture or anatomical
 * validation of a film prop. The admission catalogue owns species and slots. */
export type AnatomyPathCommandV282 = readonly ['M' | 'L', number, number]
  | readonly ['Q', number, number, number, number]
  | readonly ['C', number, number, number, number, number, number]
  | readonly ['Z'];
interface AnatomyPrimitiveStyleV282 {
  id: string;
  /** Chosen removable part, or a separately retained anatomical feature. */
  partId: string;
  fill: string;
  stroke: string;
  strokeWidth: number;
}
export type AnatomyTrophyPrimitiveV282 = AnatomyPrimitiveStyleV282 & (
  { kind: 'path'; d: string; commands: readonly AnatomyPathCommandV282[] }
  | { kind: 'ellipse'; cx: number; cy: number; rx: number; ry: number }
);
export interface AnatomyTrophyGeometryOptionsV282 {
  stage?: string;
  excludedPartIds?: readonly string[];
  reducedGore?: boolean;
}
export interface AnatomyTrophyGeometryV282 {
  version: 1;
  provenance: 'original-procedural-v282';
  speciesId: string;
  anatomyId: string;
  family: 'human' | 'synthetic' | 'xenomorph' | 'yautja' | 'fauna';
  bodyPlan: string;
  partId: string;
  stage: string;
  excludedPartIds: readonly string[];
  /** Coordinates are percentages of the field renderer's input.size.
   * Preview consumers use this tight viewBox; they do not rescale each path. */
  viewBox: { x: number; y: number; width: number; height: number };
  anchor: { x: number; y: number };
  primitives: readonly AnatomyTrophyPrimitiveV282[];
  /** Optional intact legacy human texture. Missing parts always disable it. */
  nativeHumanPart?: HeldTrophyPartV281;
}

const stageSet = new Set(['raw', 'cleaned', 'treated', 'dried', 'mounted']);
const knownParts = new Set(['head','skull','spine','limb','finger','ear','eye','tooth','hand',
  'mandible','claw','horn','jaw','component','bone','hide','tissue']);
const pathText = (commands: readonly AnatomyPathCommandV282[]) => commands.map(command => command.join(' ')).join(' ');

/** Null is intentional: an unknown actor never receives a human skeleton. */
export function anatomyTrophyGeometryV282(speciesId: string, partId: string,
  options: AnatomyTrophyGeometryOptionsV282 = {}): AnatomyTrophyGeometryV282 | null {
  const profile = anatomyProfileForSpeciesV282(speciesId);
  const part = anatomyPartDescriptorV282(speciesId, partId);
  if (!profile || !part || !knownParts.has(partId)) return null;
  const excluded = [...new Set((options.excludedPartIds ?? []).filter(id => knownParts.has(id)))].sort();
  if (excluded.includes(partId)) return null;
  const absent = new Set(excluded);
  const stage = stageSet.has(options.stage ?? '') ? options.stage! : 'raw';
  const raw = stage === 'raw' && partId !== 'skull';
  const synthetic = profile.family === 'synthetic';
  const xeno = profile.family === 'xenomorph';
  const yautja = profile.family === 'yautja';
  const hardShell = xeno || profile.bodyPlan === 'arthropod';
  const edge = synthetic ? '#d2ded9' : hardShell ? '#a4b8aa' : '#ded3a8';
  const hard = synthetic ? '#788f8b' : hardShell ? '#404e48' : '#bcb58e';
  const surface = synthetic ? '#8a9e97' : hardShell ? '#35423c'
    : raw ? yautja ? '#74754b' : '#9a7661' : hard;
  const shade = synthetic ? '#213b39' : '#242b25';
  const accent = synthetic ? '#a9dbca' : hardShell ? '#718778' : '#eee0ae';
  // Field size is the inherited V281 62-unit trophy reference, not a promise
  // that every piece fills a head-sized box. Keep these authored proportions
  // constant when a child is missing; a cropped hand must never grow again.
  // SVG uses the same coordinates and its tight viewBox for legible previews.
  const fieldCalibration = partId==='head' ? synthetic ? .55 : .7
    : partId==='finger' ? yautja ? .46 : .4
    : partId==='hand' ? yautja ? .45 : .38
    : partId==='ear' ? .26
    : partId==='eye' ? synthetic ? .30 : .27
    : partId==='tooth' ? profile.family==='fauna' ? .5 : xeno ? .34 : yautja ? .31 : .24
    : partId==='mandible' ? yautja ? .34 : .48
    : partId==='jaw' ? xeno ? .45 : .35
    : partId==='claw' ? .36 : partId==='horn' ? .55
    : partId==='component' ? .55 : partId==='limb' ? .7 : 1;
  const coordinate=(value:number)=>Math.round(value*fieldCalibration*10000)/10000;
  const calibratedCommand=(command:AnatomyPathCommandV282):AnatomyPathCommandV282=>{
    switch(command[0]){
      case 'M':case 'L':return [command[0],coordinate(command[1]),coordinate(command[2])];
      case 'Q':return ['Q',coordinate(command[1]),coordinate(command[2]),coordinate(command[3]),coordinate(command[4])];
      case 'C':return ['C',coordinate(command[1]),coordinate(command[2]),coordinate(command[3]),coordinate(command[4]),coordinate(command[5]),coordinate(command[6])];
      case 'Z':return command;
    }
  };
  const primitives: AnatomyTrophyPrimitiveV282[] = [];
  const path = (id: string, belongs: string, commands: readonly AnatomyPathCommandV282[],
    fill = surface, stroke = edge, strokeWidth = 1.15) => {
    const calibrated=commands.map(calibratedCommand);
    primitives.push({kind:'path',id,partId:belongs,d:pathText(calibrated),commands:calibrated,fill,stroke,strokeWidth:coordinate(strokeWidth)});
  };
  const ellipse = (id:string, belongs:string, cx:number,cy:number,rx:number,ry:number,
    fill=surface,stroke=edge,strokeWidth=1.1) => {
    primitives.push({kind:'ellipse',id,partId:belongs,cx:coordinate(cx),cy:coordinate(cy),rx:coordinate(rx),ry:coordinate(ry),
      fill,stroke,strokeWidth:coordinate(strokeWidth)});
  };
  const line = (id:string,belongs:string,points:readonly (readonly [number,number])[],stroke=edge,width=1) =>
    path(id,belongs,points.map(([x,y],index) => [index ? 'L' : 'M',x,y] as AnatomyPathCommandV282),'none',stroke,width);
  const owns = (id:string) => !!anatomyPartDescriptorV282(speciesId,id);
  const selectedToothAvailable = !absent.has('tooth') && !(yautja ? absent.has('mandible') : absent.has('jaw'));

  function tooth(id:string, belongs:string, x:number,y:number,scale=1,curved=false) {
    path(id,belongs,[['M',x-3*scale,y],['Q',x-5*scale,y+7*scale,x+(curved?4:0)*scale,y+15*scale],
      ['Q',x+5*scale,y+6*scale,x+3*scale,y],['Z']],hard,edge,.8);
  }
  function teeth(x:number,y:number,count=5,scale=.35,containsSelected=true,prefix='tooth') {
    for(let i=0;i<count;i++) {
      const selected=containsSelected&&i===1;
      if(selected&&!selectedToothAvailable)continue;
      tooth(prefix+'-'+i,selected?'tooth':'retained-tooth',x+i*4.4,y,scale,xeno||yautja);
    }
  }
  function eye(id:string,belongs:string,x:number,y:number,size=3) {
    ellipse(id+'-socket','socket',x,y,size+1,size*.8,shade,edge,.65);
    if(belongs==='eye'&&absent.has('eye'))return;
    if(raw){ellipse(id,belongs,x,y,size*.58,size*.57,synthetic?accent:'#d7d0ac',shade,.5);
      ellipse(id+'-iris',belongs,x+.2,y,size*.22,size*.4,synthetic?'#d7f4e3':'#392f18','none',0);}
  }
  function humanoidHead() {
    path('cranium','head',[['M',-19,28],['C',-28,8,-14,-2,0,0],['C',20,-2,28,12,19,29],
      ['L',12,33],['L',-12,33],['Z']],surface);
    line('brow','head',[[-16,16],[-6,14],[0,18],[7,14],[17,16]],shade,2);
    eye('chosen-eye','eye',-8,22,3.8);eye('other-eye','retained-eye',8,22,3.8);
    path('nose','head',[['M',0,24],['L',-3,30],['L',3,30],['Z']],shade,'none',0);
    if(!absent.has('jaw')) {
      path('lower-jaw','jaw',[['M',-15,31],['L',-12,41],['Q',0,47,12,41],['L',15,31],['L',9,34],['L',-9,34],['Z']],raw?surface:hard);
      teeth(-9,33,5,.31);
    }
    if(raw&&!options.reducedGore&&owns('ear')) {
      if(!absent.has('ear'))ellipse('chosen-ear','ear',-22,24,3,7,surface);
      ellipse('other-ear','retained-ear',22,24,3,7,surface);
    }
    if(raw)path('scalp','head',[['M',-20,12],['Q',-21,0,0,0],['Q',20,-1,22,12],['Q',0,4,-20,12],['Z']],shade,'none',0);
  }
  function predatorHead() {
    path('broad-cranium','head',[['M',-24,28],['C',-33,11,-22,-1,0,0],['C',25,-1,33,13,24,29],
      ['L',16,40],['L',-16,40],['Z']],surface);
    line('crest','head',[[-23,13],[-13,8],[0,14],[14,8],[23,13]],accent,2);
    eye('chosen-eye','eye',-10,23,3);eye('other-eye','retained-eye',10,23,3);
    ellipse('mouth','head',0,34,10,9,shade,edge,.8);
    for(const [index,side,lower] of [[0,-1,false],[1,1,false],[2,-1,true],[3,1,true]] as const) {
      const selected=index===2;
      if(selected&&absent.has('mandible'))continue;
      const y=lower?35:25,end=lower?49:13;
      path('mandible-'+index,selected?'mandible':'retained-mandible',[
        ['M',side*13,y],['Q',side*32,y+(lower?8:-5),side*29,end],
        ['L',side*23,end+(lower?-5:5)],['Q',side*22,y+3,side*12,y+5],['Z']],raw?surface:hard);
      if(!selected||selectedToothAvailable)tooth('mandible-tusk-'+index,selected?'tooth':'retained-tooth',side*28,end,lower?.36:.28,true);
    }
    if(!absent.has('jaw'))line('central-jaw','jaw',[[-8,40],[0,43],[8,40]],hard,3);
  }
  function syntheticHead() {
    path('synthetic-chassis','head',[['M',-19,9],['L',-11,0],['L',11,0],['L',20,10],['L',19,31],
      ['L',10,44],['L',-9,44],['L',-19,31],['Z']],surface);
    path('face-plate','head',[['M',-14,12],['L',13,12],['L',15,30],['L',7,38],['L',-8,38],['L',-15,28],['Z']],hard);
    line('panel-seam','head',[[0,0],[0,9],[7,13]],accent,.9);
    for(const side of [-1,1]){
      const selected=side===-1,x=side*8;
      ellipse('optic-socket-'+side,'head',x,20,4.7,3.8,shade,edge,.75);
      if(!(selected&&absent.has('eye'))){
        ellipse('optic-'+side,selected?'eye':'retained-eye',x,20,2.8,2.8,accent,edge,.75);
        ellipse('optic-lens-'+side,selected?'eye':'retained-eye',x+.3,20,1.1,1.7,'#edf6d9','none',0);
      }
    }
    line('vent','head',[[-5,32],[5,32]],shade,2);
    path('neck-socket','head',[['M',-6,43],['L',6,43],['L',6,50],['L',-6,50],['Z']],hard);
    for(let i=0;i<3;i++)path('neck-conduit-'+i,'head',[['M',-5+i*5,49],
      ['C',-11+i*7,55,9-i*3,59,-5+i*6,63]],'none',i===1?accent:edge,1.7);
  }
  function xenoHead() {
    path('elongated-dome','head',[['M',-49,20],['C',-59,-1,-30,-7,9,2],['C',27,7,37,18,29,26],
      ['L',5,31],['Q',-32,29,-49,20],['Z']],surface);
    path('dome-highlight','head',[['M',-46,11],['C',-22,-1,12,7,25,17]],'none',accent,2.4);
    for(let i=0;i<6;i++)path('cranial-rib-'+i,'head',[
      ['M',-32+i*8,24],['Q',-28+i*8,33,-22+i*8,28]],'none',hard,2.1);
    path('outer-jaw','retained-jaw',[['M',5,29],['L',30,25],['L',31,37],['L',4,39],['L',-5,33],['Z']],hard);
    teeth(8,28,5,.3,false,'outer-tooth');
    if(!absent.has('jaw')) {
      path('inner-jaw','jaw',[['M',22,33],['L',42,31],['L',47,34],['L',42,38],['L',22,36],['Z']],accent,shade,.9);
      teeth(38,33,2,.22,true,'inner-tooth');
    }
  }
  function animalHead() {
    const plan=profile!.bodyPlan;
    if(plan==='arthropod') {
      path('carapace-head','head',[['M',-23,9],['L',-10,0],['L',15,3],['L',25,20],['L',12,39],['L',-15,35],['L',-25,20],['Z']],surface);
      line('carapace-seam','head',[[0,3],[2,31]],accent,1.8);
      if(owns('eye')){eye('chosen-eye','eye',-13,15,4);eye('other-eye','retained-eye',14,16,4);}
      if(owns('mandible'))for(const side of [-1,1]){
        if(side===-1&&absent.has('mandible'))continue;
        path('mandible-'+side,side===-1?'mandible':'retained-mandible',[['M',side*13,29],['Q',side*28,45,side*2,47],['L',side*12,37],['Z']],hard);
      }
    }else if(plan==='amphibian') {
      path('broad-amphibian-head','head',[['M',-29,23],['Q',-35,3,-15,2],['Q',0,8,15,2],['Q',35,3,29,23],['Q',0,38,-29,23],['Z']],surface);
      eye('chosen-eye','eye',-18,11,6);eye('other-eye','retained-eye',18,11,6);
      if(!absent.has('jaw'))path('wide-jaw','jaw',[['M',-26,24],['Q',0,32,26,24],['Q',0,43,-26,24],['Z']],hard);
    }else if(plan==='winged') {
      path('avian-cranium','head',[['M',-20,28],['C',-32,6,-6,-5,9,9],['L',15,23],['Z']],surface);
      path('beak','head',[['M',9,12],['Q',30,16,39,30],['L',8,25],['Z']],hard);
      eye('chosen-eye','eye',0,17,3.5);
      if(!absent.has('jaw'))path('beak-lower','jaw',[['M',8,28],['L',34,31],['Q',19,37,4,34],['Z']],hard);
    }else if(plan==='serpentine'||plan==='aquatic') {
      path('long-flat-head','head',[['M',-30,18],['Q',-28,0,-10,3],['L',28,14],['L',34,25],['L',-20,29],['Z']],surface);
      eye('chosen-eye','eye',-4,14,3.5);
      if(!absent.has('jaw')){path('long-jaw','jaw',[['M',-19,29],['L',33,27],['L',23,35],['L',-20,33],['Z']],hard);if(owns('tooth'))teeth(2,27,6,.35);}
      if(plan==='aquatic')for(let i=0;i<3;i++)line('gill-'+i,'head',[[-24+i*4,11],[-20+i*4,24]],shade,1.3);
    }else{
      path('quadruped-cranium','head',[['M',-22,29],['C',-30,10,-16,-4,1,1],['L',11,17],['L',31,21],['L',34,30],['L',4,34],['Z']],surface);
      eye('chosen-eye','eye',-4,19,4);
      if(owns('ear')&&raw&&!absent.has('ear'))path('chosen-ear','ear',[['M',-20,9],['L',-18,-9],['L',-7,5],['Z']],surface);
      if(!absent.has('jaw')){path('animal-lower-jaw','jaw',[['M',-10,33],['L',33,32],['L',22,42],['L',-10,39],['Z']],hard);if(owns('tooth'))teeth(6,32,5,.4);}
      if(owns('horn')&&!absent.has('horn'))path('chosen-horn','horn',[['M',-14,4],['Q',-34,-12,-23,-24],['Q',-22,-5,-7,1],['Z']],hard);
    }
  }
  function spine(y=0) {
    const count=xeno?9:8;
    line('spine-axis','spine',[[0,y],[0,y+54]],hard,2.5);
    for(let i=0;i<count;i++){
      const width=(xeno?11:8)*(1-i/count*.55),row=y+i*6.4;
      path('vertebral-segment-'+i,'spine',[['M',-width,row],['L',-width*.6,row+3],['L',-3,row+5],
        ['L',3,row+5],['L',width*.6,row+3],['L',width,row],['L',3,row-1],['L',-3,row-1],['Z']],hard,edge,.8);
    }
  }
  function fingerShape(id:string,belongs:string,x:number,y:number,length:number,width:number,mechanical=false) {
    path(id,belongs,[['M',x-width,y],['L',x-width,y+length-3],['Q',x,y+length+2,x+width,y+length-3],['L',x+width,y],['Z']],mechanical?hard:surface);
    for(let joint=1;joint<3;joint++)line(id+'-joint-'+joint,belongs,[[x-width,y+length*joint/3],[x+width,y+length*joint/3]],shade,.8);
    if(mechanical)line(id+'-actuator',belongs,[[x,y+2],[x,y+length-4]],accent,.9);
    if(yautja||xeno)path(id+'-claw',belongs,[['M',x-width,y+length-3],['L',x+1,y+length+4],['L',x+width,y+length-4],['Z']],hard,edge,.7);
  }
  function hand(y=0) {
    path('palm','hand',[['M',-8,y],['L',9,y],['L',12,y+21],['L',-10,y+22],['Z']],surface);
    const fingers=[[-8,18,18],[-2,19,22],[4,19,20],[10,18,16]] as const;
    fingers.forEach(([x,offset,length],index)=>{
      if(index===0&&absent.has('finger'))return;
      fingerShape('digit-'+index,index===0?'finger':'retained-finger',x,y+offset,length,2.7,synthetic);
    });
    path('thumb','retained-finger',[['M',-8,y+5],['L',-17,y+14],['L',-15,y+25],['L',-10,y+22],['L',-11,y+16],['L',-5,y+12],['Z']],surface);
    if(synthetic){
      path('palm-access-panel','hand',[['M',-4,y+4],['L',5,y+4],['L',6,y+16],['L',-4,y+16],['Z']],hard,shade,.8);
      line('palm-conduit','hand',[[0,y+1],[0,y+19]],accent,1.1);
    }
    if(!raw&&!synthetic)line('metacarpals','hand',[[-6,y+5],[-5,y+19],[0,y+5],[0,y+20],[6,y+5],[6,y+19]],edge,.75);
  }

  if(partId==='head'||partId==='skull') {
    if(!absent.has('head')){
      if(synthetic)syntheticHead();else if(xeno)xenoHead();else if(yautja)predatorHead();else if(profile.family==='human')humanoidHead();else animalHead();
    }
    if(partId==='skull'&&!absent.has('spine'))spine(47);
  }else if(partId==='spine'){
    if(synthetic||hardShell)return null;
    spine();
  }else if(partId==='limb'){
    path('forearm','limb',[['M',-9,0],['Q',-14,18,-8,40],['L',-7,49],['L',8,49],['Q',13,17,9,0],['Z']],surface);
    if(!raw)line('radius-ulna','limb',[[-4,3],[-4,44],[4,44],[4,3]],edge,2);
    if(!absent.has('hand'))hand(47);
  }else if(partId==='hand')hand();
  else if(partId==='finger')fingerShape('chosen-digit','finger',0,0,23,4,synthetic);
  else if(partId==='ear'){
    path('pinna','ear',[['M',-5,0],['C',11,-7,15,6,7,17],['Q',5,26,-3,22],['Q',-11,13,-5,0],['Z']],surface);
    path('pinna-fold','ear',[['M',-2,4],['Q',8,0,5,10],['Q',-1,8,0,18]],'none',shade,1.2);
  }else if(partId==='eye'){
    if(synthetic){
      path('optic-housing','eye',[['M',-8,1],['L',-4,-3],['L',5,-3],['L',9,2],['L',8,12],['L',4,16],['L',-5,16],['L',-9,11],['Z']],hard);
      ellipse('optic-lens','eye',0,6,5.4,5.4,shade,accent,1.4);
      ellipse('optic-reflector','eye',1,5,2,2,accent,'none',0);
      path('optic-cable','eye',[['M',0,16],['Q',6,21,0,26]],'none',edge,1.5);
    }else{
      ellipse('eye-globe','eye',0,8,8,8,raw?'#d4cda9':hard);
      ellipse('eye-iris','eye',0,8,4,4,yautja?'#bb9b32':'#6e8364',shade,.9);
      ellipse('eye-pupil','eye',0,8,yautja?1.2:1.9,2.8,shade,'none',0);
      if(raw&&!options.reducedGore)line('optic-remnant','eye',[[0,16],[2,21],[0,24]],surface,2);
    }
  }else if(partId==='tooth')tooth('chosen-tooth','tooth',0,0,1.35,xeno||yautja);
  else if(partId==='claw'){
    path('curved-claw','claw',[['M',-5,0],['Q',17,-5,14,14],['Q',12,23,0,28],['Q',9,13,1,7],['L',-6,7],['Z']],hard);
    path('claw-ridge','claw',[['M',2,3],['Q',12,6,6,20]],'none',accent,1);
  }else if(partId==='horn'){
    path('curved-horn','horn',[['M',-8,2],['Q',9,14,12,-4],['Q',16,-17,9,-27],['Q',28,-12,21,8],['Q',10,25,-8,17],['Z']],hard);
    for(let i=0;i<4;i++)line('horn-ring-'+i,'horn',[[-4+i*4,4+i*1.6],[-5+i*4,13+i*.5]],shade,.9);
  }else if(partId==='mandible'){
    path('single-mandible','mandible',[['M',-10,0],['Q',15,-3,18,19],['Q',18,32,6,37],['L',8,28],['Q',9,13,-6,9],['Z']],surface);
    if(selectedToothAvailable&&owns('tooth'))tooth('mandible-tooth','tooth',8,27,.7,true);
  }else if(partId==='jaw'){
    if(xeno){
      path('inner-jaw-shaft','jaw',[['M',-5,0],['L',-5,25],['L',-9,30],['L',-8,40],['L',8,40],['L',9,30],['L',5,25],['L',5,0],['Z']],hard);
      for(let i=0;i<5;i++)line('jaw-shaft-ring-'+i,'jaw',[[-5,i*5],[5,i*5]],accent,1.2);
      teeth(-6,35,4,.32);
    }else{
      path('u-shaped-jaw','jaw',[['M',-21,0],['L',-14,4],['L',-10,24],['Q',0,31,10,24],['L',14,4],['L',21,0],
        ['L',17,28],['Q',0,41,-17,28],['Z']],hard);
      teeth(-9,24,5,.45);
    }
  }else if(partId==='component'){
    path('component-housing','component',[['M',-14,2],['L',-8,-4],['L',12,-2],['L',18,7],['L',16,26],['L',5,32],['L',-13,25],['Z']],hard);
    ellipse('component-core','component',1,12,8,8,shade,accent,1.5);
    ellipse('component-lens','component',1,12,3,3,accent,edge,.6);
    for(let i=0;i<3;i++)path('conduit-'+i,'component',[['M',-8+i*7,26],['C',-15+i*8,34,12-i*4,37,-3+i*8,44]],'none',i===1?accent:edge,1.8);
    for(let i=0;i<3;i++)ellipse('fastener-'+i,'component',-10+i*10,3,1.3,1.3,shade,edge,.6);
  }else if(partId==='bone'){
    if(xeno&&part.slotId==='thoracic-spur'){
      path('thoracic-spur','bone',[['M',-8,0],['Q',14,3,7,18],['L',20,32],['L',3,25],
        ['Q',-7,18,-8,0],['Z']],hard);
      line('thoracic-ridge','bone',[[-3,5],[2,17],[12,26]],accent,1.3);
    }else if(xeno){
      for(let i=0;i<5;i++)path('caudal-segment-'+i,'bone',[['M',-8+i,7*i],['L',-4,7*i+6],['L',4,7*i+6],['L',8-i,7*i],['L',0,7*i-2],['Z']],hard);
      path('caudal-spur','bone',[['M',-3,32],['L',7,40],['L',2,28],['Z']],hard);
    }else if(profile.bodyPlan==='serpentine'||profile.id==='fauna-reptile'||profile.id==='earth-reptile'){
      path('vertebral-body','bone',[['M',-7,0],['L',7,0],['L',10,10],['L',4,18],['L',-4,18],['L',-10,10],['Z']],hard);
      path('vertebral-process','bone',[['M',-7,6],['L',-19,11],['L',-7,13],['L',0,20],['L',7,13],['L',19,11],['L',7,6],['Z']],hard);
      ellipse('vertebral-opening','bone',0,8,3,4,shade,edge,.8);
    }else if(profile.id==='fauna-heavy'||profile.id==='fauna-primate'){
      path('supporting-phalanx','bone',[['M',-6,0],['Q',0,-5,6,0],['L',4,22],['Q',11,30,4,33],['L',-4,33],['Q',-11,30,-4,22],['Z']],hard);
    }else if(profile.id==='fauna-fanged-quadruped'){
      path('nasal-bone-fragment','bone',[['M',-3,0],['L',9,9],['L',5,27],['L',-8,31],['L',-5,15],['Z']],hard);
      line('nasal-ridge','bone',[[0,5],[1,21]],accent,1.2);
    }else{
      path('curved-rib','bone',[['M',-5,0],['C',24,-6,27,31,3,41],['C',19,24,14,8,-5,7],['Z']],hard);
    }
  }else if(partId==='hide'){
    path('folded-hide','hide',[['M',-18,0],['L',-6,6],['L',8,1],['L',23,7],['L',16,20],['L',22,38],['L',9,41],['L',-5,34],['L',-21,40],['L',-16,21],['Z']],surface);
    line('hide-fold','hide',[[-6,6],[1,20],[-5,34]],shade,1.2);
  }else if(partId==='tissue'){
    path('contained-sample','tissue',[['M',-11,0],['Q',15,-3,12,15],['Q',15,30,-8,27],['Q',-18,16,-11,0],['Z']],surface);
    for(let i=0;i<3;i++)path('sample-fibre-'+i,'tissue',[['M',-8+i*6,5],['Q',4-i*2,16,-3+i*5,23]],'none',accent,.8);
  }
  if(!primitives.length)return null;

  const xs:number[]=[],ys:number[]=[];
  for(const primitive of primitives){
    const pad=primitive.strokeWidth/2+1;
    if(primitive.kind==='ellipse'){
      xs.push(primitive.cx-primitive.rx-pad,primitive.cx+primitive.rx+pad);
      ys.push(primitive.cy-primitive.ry-pad,primitive.cy+primitive.ry+pad);
    }else for(const command of primitive.commands){
      for(let i=1;i<command.length;i+=2){
        const x=command[i] as number,y=command[i+1] as number;
        xs.push(x-pad,x+pad);ys.push(y-pad,y+pad);
      }
    }
  }
  const minX=Math.min(...xs),minY=Math.min(...ys),maxX=Math.max(...xs),maxY=Math.max(...ys);
  const nativePart: HeldTrophyPartV281 | undefined = profile.family==='human'&&!excluded.length&&!options.reducedGore
    ? partId==='skull'?'skull-spine':partId==='spine'?'spine':partId==='head'&&raw?'head':partId==='limb'&&raw?'limb':undefined
    : undefined;
  return {version:1,provenance:'original-procedural-v282',speciesId,anatomyId:part.anatomyId,
    family:profile.family,bodyPlan:profile.bodyPlan,partId,stage,excludedPartIds:excluded,
    viewBox:{x:minX,y:minY,width:maxX-minX,height:maxY-minY},anchor:{x:0,y:0},primitives,
    ...(nativePart?{nativeHumanPart:nativePart}:{})};
}
