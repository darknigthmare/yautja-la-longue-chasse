import { BRIDGE_CROSSING, BRIDGE_PAD, BRIDGE_EXIT, type BridgeStop } from './bridge';
import type { GroundPoint } from './osm';
import type { TerrainModel } from './terrainModel';

type Level='upper'|'lower';
type Mark=GroundPoint & { y?:number };
type Ink=CanvasRenderingContext2D;
type Dot={ x:number; y:number };
type Screen={width:number;height:number;zoom:number;project:(p:GroundPoint)=>Dot;local:boolean};
export type BridgeChart = {
  bridge?:TerrainModel['bridge'];
  level?:Level;
  objective?:BridgeStop;
  player?:Mark;
  ship?:GroundPoint;
  shipYaw?:number;
  goal?:GroundPoint;
  yaw?:number;
  verified?:number;
  route?:readonly Mark[];
};
const amber='#ffd080',mint='#84ffcf',aqua='#76dff4',paper='#e0eeff',ink='#051523';
const labels={deck:'Tablier',beacon:'Dessous',exit:'Extraction',ramp:'Rampe'};

function task({verified=0,objective}:BridgeChart):BridgeStop{
  return objective??(!(verified&1)?'deck':!(verified&2)?'beacon':'exit');
}

function floor(chart:BridgeChart,p?:Mark):Level {
  if(chart.level&&p===chart.player) return chart.level;
  return p?.y!==undefined&&chart.bridge?.onDeck(p.x,p.z,p.y)?'upper':'lower';
}

function aboard({player,ship}:BridgeChart) {
  return !!(ship&&player&&Math.hypot(ship.x-player.x,ship.z-player.z)<.1);
}

export function bridgeLegend(chart:BridgeChart) {
  const flying=aboard(chart);
  const level=flying?'en vol':chart.player?(floor(chart,chart.player)==='upper'?'sur le tablier':'au sol'):'deux niveaux';
  const target=flying?'Pose':labels[task(chart)];
  return ', viaduc du Larvotto, '+level+', 1 sur le tablier, 2 dessous, P pose, R rampe, X extraction, objectif '+target;
}

export function bridgeView(chart:BridgeChart,local:boolean,width:number,height:number,detail:number) {
  const {player,bridge,goal}=chart;
  if(local&&player) {
    // Keep the landing sight in frame on the long approach.
    const pad=goal??bridge?.pad??BRIDGE_PAD;
    const span=aboard(chart)?Math.max(300,Math.hypot(pad.x-player.x,pad.z-player.z)*2.65):105;
    return {center:player,zoom:Math.min(width,height)/span};
  }
  const center=detail>1&&player?player:BRIDGE_CROSSING;
  return {center,zoom:detail*Math.max(.05,Math.min((width-44)/196,(height-36)/228))};
}

function line(g:Ink,a:Dot,b:Dot,color:string,width:number){
  g.beginPath();g.moveTo(a.x,a.y);g.lineTo(b.x,b.y);
  g.lineWidth=width;g.strokeStyle=color;g.stroke();
}

function badge(g:Ink,p:Dot,text:string,color:string,r=8) {
  g.fillStyle=ink;
  g.beginPath();g.arc(p.x,p.y,r,0,Math.PI*2);g.fill();
  g.lineWidth=1.5;g.strokeStyle=color;g.stroke();
  g.fillStyle=color;
  g.fillText(text,p.x,p.y+3.4);
}

function arrow(g:Ink,p:Dot,yaw:number,ship:boolean,zoom:number) {
  g.save();
  g.translate(p.x,p.y);
  g.rotate(yaw);
  g.beginPath();
  if(ship){
    g.moveTo(0,-7*zoom);
    for(const [x,z] of [[5,1],[4,5],[0,4],[-4,5],[-5,1]])g.lineTo(x*zoom,z*zoom);
  } else {
    g.moveTo(0,-8);g.lineTo(5,5);g.lineTo(0,2);g.lineTo(-5,5);
  }
  g.closePath();
  g.fillStyle=ship?aqua:mint;
  g.strokeStyle=ink;g.lineWidth=2;
  g.stroke();g.fill();g.restore();
}

function drawStructure(g:Ink,chart:BridgeChart,screen:Screen,upper:boolean){
  const b=chart.bridge;
  if(!b) return;
  const {project,zoom}=screen;
  const axis=b.points.map(project);
  if(!axis.length) return;
  const thickness=Math.max(2,b.width*zoom);
  g.save();
  g.beginPath();
  for(const p of axis) g.lineTo(p.x,p.y);
  g.lineWidth=thickness+2;
  if(!upper) g.setLineDash([6,3]);
  g.strokeStyle=upper?aqua:'#7ce2ff87';
  g.stroke();
  g.setLineDash([]);
  g.strokeStyle=upper?'#164457':'#102938af';
  g.lineWidth=thickness;
  g.stroke();
  if(!upper){
    for(const pier of b.piers){
      const p=project(pier);
      g.fillStyle='#061521';
      g.beginPath();g.arc(p.x,p.y,Math.max(1.4,pier.radius*zoom),0,Math.PI*2);g.fill();
    }
  }
  // Opposing chevrons identify the two ends of the sloped bridge.
  for(const i of [0,axis.length-1]){
    const p=axis[i], q=axis[i?i-1:1];
    g.save();g.translate(p.x,p.y);g.rotate(Math.atan2(q.x-p.x,p.y-q.y));
    for(const y of [0,-4]){
      g.beginPath();g.moveTo(-4,y+2);g.lineTo(0,y-1);g.lineTo(4,y+2);
      g.strokeStyle=ink;g.lineWidth=3.5;g.stroke();
      g.strokeStyle=aqua;g.lineWidth=1.6;g.stroke();
    }
    g.restore();
  }
  g.restore();
}

function drawGuidance(g:Ink,chart:BridgeChart,screen:Screen,level:Level){
  const {route,goal,player}=chart;
  const {project,width,height,local}=screen;
  if(!player) return;
  const start=project(player);
  let p=start;
  if(route?.length){
    // Draw only the supplied path. Fade segments on the other level.
    for(const step of route){
      const q=project(step);
      const active=step.y===undefined||floor(chart,step)===level;
      line(g,p,q,ink,active?4:2);
      line(g,p,q,active?mint:'#799bae',active?2:1);
      p=q;
    }
  }
  const next=route?.[0]??goal;
  if(!next||!local) return;
  const q=project(next),dx=q.x-start.x,dy=q.y-start.y;
  const k=Math.min(1,(width/2-9)/Math.abs(dx),(height/2-11)/Math.abs(dy));
  const edge={x:start.x+dx*k,y:start.y+dy*k};
  if(!route?.length){
    g.setLineDash([4,3]);
    line(g,start,edge,amber,1.5);
    g.setLineDash([]);
  }
  if(k<1){
    g.save();g.translate(edge.x,edge.y);g.rotate(Math.PI/4);
    g.fillStyle=route?.length?mint:amber;
    g.fillRect(-3,-3,6,6);g.restore();
  }
}

export function paintBridge(g:Ink,chart:BridgeChart,screen:Screen) {
  const {bridge:b,player,verified=0,ship}=chart;
  const {width,height,zoom,local,project}=screen;
  const level=floor(chart,player),objective=task(chart);
  const flying=aboard(chart);
  const upper=!player||flying||level==='upper';
  g.save();
  g.beginPath();g.rect(0,0,width,height);g.clip();
  g.font='bold 10px system-ui,sans-serif';g.textAlign='center';
  drawStructure(g,chart,screen,upper);
  drawGuidance(g,chart,screen,level);
  const pad=project(b?.pad??BRIDGE_PAD),exit=project(b?.exit??BRIDGE_EXIT);
  g.beginPath();g.arc(pad.x,pad.y,9*zoom,0,Math.PI*2);
  g.strokeStyle=aqua;g.lineWidth=1.5;g.stroke();
  function tag(p:Dot,letter:string,color:string,offset:number) {
    const q={x:p.x+offset,y:p.y};
    if(offset) {
      line(g,p,q,ink,3);line(g,p,q,color,1.2);
    }
    badge(g,q,letter,color,7);
  }
  if(!local||!ship||flying)tag(pad,'P',flying?amber:aqua,ship?19:0);
  const onExit=player&&Math.hypot(exit.x-project(player).x,exit.y-project(player).y)<16;
  tag(exit,'X',objective==='exit'?amber:paper,onExit?-19:0);
  if(b&&local&&!flying)tag(project(b.ramp),'R',objective==='ramp'?amber:aqua,-19);
  // The two beacons share a horizontal position. Their leaders end at the
  // exact projected coordinates, while their numbers remain separately legible.
  for(const [id,n,side] of [['deck',1,1],['beacon',2,-1]] as const) {
    const p=project(b?.[id]??BRIDGE_CROSSING);
    if(p.x<0||p.y<0||p.x>width||p.y>height) continue;
    const q={x:Math.min(width-9,Math.max(9,p.x+side*20)),y:p.y-side*5};
    const done=verified&n;
    const color=done?mint:objective===id?amber:paper;
    line(g,p,q,ink,3);line(g,p,q,color,1.2);
    badge(g,q,done?'✓':String(n),color,7);
  }
  if(ship) arrow(g,project(ship),chart.shipYaw??0,true,zoom);
  if(player) arrow(g,project(player),chart.yaw??0,false,zoom);
  if(local){
    const name=flying?'VOL':upper?'TABLIER':'SOL';
    const target=flying?'Pose':labels[objective];
    g.fillStyle='#06121deb';
    const levelWidth=upper&&!flying?57:32;
    g.fillRect(3,3,levelWidth,16);
    const w=g.measureText(target).width+10;
    g.fillRect(width-w-3,height-19,w,16);
    g.fillStyle=upper?aqua:paper;g.fillText(name,3+levelWidth/2,14);
    g.fillStyle=amber;g.fillText(target,width-w/2-3,height-8);
  }
  g.restore();
}
