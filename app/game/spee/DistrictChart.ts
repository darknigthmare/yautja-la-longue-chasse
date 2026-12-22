import { RIVIERA_DISTRICTS, type GroundPoint } from './osm';
import type { TerrainModel } from './terrainModel';
import { districtNames } from './RivieraAtlas';

export type DistrictView = {
  ship?:GroundPoint;
  shipYaw?:number;
  target?:number;
  onTarget?:(index:number)=>void;
  districts?:TerrainModel['districts'];
  verified?:number;
  overview?:boolean;
  route?:readonly GroundPoint[];
};
type Dot = {x:number;y:number};
type Chart = DistrictView & {
  player?:GroundPoint;
  goal?:GroundPoint;
  yaw?:number;
};
type Screen = {
  width:number;height:number;zoom:number;
  project:(point:GroundPoint)=>Dot;
  local:boolean;
};
type Ink = CanvasRenderingContext2D;

function stroke(g:Ink,a:Dot,b:Dot) {
  g.beginPath();
  g.moveTo(a.x,a.y);
  g.lineTo(b.x,b.y);
  g.stroke();
}

function clipped(p:Dot,{width,height}:Screen,margin=10) {
  const x=width/2,y=height/2,dx=p.x-x,dy=p.y-y;
  const k=Math.min(1,(x-margin)/Math.abs(dx),(y-margin)/Math.abs(dy));
  return {x:x+dx*k,y:y+dy*k,off:k<1};
}

// Top-view outline in metres, matching the survey craft's nose at Z=-7,
// rear nozzles at +5 and outer fins at ±5. The locator halo stays readable
// when the craft is a fraction of a pixel in the sector overview.
function craft(g:Ink,p:Dot,screen:Screen,yaw:number) {
  const {x,y,off}=clipped(p,screen);
  const size=screen.zoom;
  g.save();
  g.translate(x,y);
  g.rotate(off?Math.atan2(p.x-x,y-p.y):yaw);
  g.strokeStyle='#041521';
  g.lineWidth=2;
  g.fillStyle='#73dfff';
  g.beginPath();
  if (off) {
    g.moveTo(0,-6);g.lineTo(5,3);g.lineTo(-5,3);
  } else {
    g.moveTo(0,-7*size);
    for(const [a,b] of [[2,-4],[5,1],[4,5],[2,4],[-2,4],[-4,5],[-5,1],[-2,-4]]) {
      g.lineTo(a*size,b*size);
    }
  }
  g.closePath();
  g.stroke();g.fill();
  if(off||size<.85) {
    g.beginPath();g.arc(0,0,6,0,2*Math.PI);
    g.strokeStyle='#0a1a28';g.lineWidth=3;g.stroke();
    g.strokeStyle='#80ddff';g.lineWidth=1.5;g.stroke();
  }
  g.restore();
}

function pointer(g:Ink,p:Dot,yaw:number) {
  g.save();
  g.translate(p.x,p.y);
  g.rotate(yaw);
  g.lineWidth=2;
  g.strokeStyle='#061d24';
  g.fillStyle='#92ffe0';
  g.beginPath();
  g.moveTo(0,-8);g.lineTo(5,5);g.lineTo(0,2);g.lineTo(-5,5);
  g.closePath();
  g.stroke();g.fill();
  g.restore();
}

function bearings(g:Ink,chart:Chart,screen:Screen,stops:Dot[]) {
  const {player,goal,route}=chart;
  const {project,local}=screen;
  g.save();
  g.lineCap='round';
  // Walking guidance only follows the checked waypoints supplied by the
  // simulation. Dashed rays are bearings, including across open water.
  if(route?.length && player) {
    const p=project(player);
    g.beginPath();
    g.moveTo(p.x,p.y);
    for(const step of route) {
      const q=project(step);
      g.lineTo(q.x,q.y);
    }
    g.lineWidth=4;
    g.strokeStyle='#061d24';
    g.stroke();
    g.lineWidth=2;
    g.strokeStyle='#85ffd5';
    g.stroke();
  } else {
    const segments=player&&goal?[[project(player),project(goal)]]:
      local?[]:[[stops[0],stops[1]],[stops[0],stops[2]]];
    for(const [a,b] of segments){
      g.strokeStyle='#081621';
      g.lineWidth=3;
      stroke(g,a,b);
      g.strokeStyle='#ffce72';
      g.lineWidth=1.5;
      g.setLineDash([4,3]);
      stroke(g,a,b);
      g.setLineDash([]);
    }
  }
  if(player&&goal&&local) {
    const q=project(route?.[0]??goal);
    const {x,y}=clipped(q,screen,9);
    g.translate(x,y);g.rotate(Math.PI/4);
    g.fillStyle=route?.length?'#aaefcf':'#ffce72';
    g.strokeStyle='#051a22';
    g.lineWidth=1.5;
    g.fillRect(-4,-4,8,8);
    g.strokeRect(-4,-4,8,8);
  }
  g.restore();
}

export function paintDistricts(g:Ink,chart:Chart,screen:Screen) {
  const {target=0,verified=0,districts,ship,shipYaw=0,player,yaw=0}=chart;
  const {width,height,project,local}=screen;
  const stops=RIVIERA_DISTRICTS.map((origin,i)=>project(districts?.[i]?.pad??origin));
  const taps:{index:number;left:number;right:number;top:number;bottom:number}[]=[];
  g.save();
  g.beginPath();g.rect(0,0,width,height);g.clip();
  bearings(g,chart,screen,stops);
  for(const [i,p] of stops.entries()) {
    const x=p.x,y=p.y;
    if(x<0||x>width||y<0||y>height) continue;
    const active=i===target;
    const done=(verified&(1<<i))!==0;
    const color=done?'#80ffcf':active?'#ffce72':'#eaf6ff';
    g.strokeStyle=color;
    g.fillStyle='#071b25';
    if(local){
      g.beginPath();g.arc(x,y,9*screen.zoom,0,Math.PI*2);
      g.lineWidth=1;g.stroke();
      const beacon=districts?.[i]?.beacon;
      if(beacon){
        const q=project(beacon);
        g.fillStyle=color;
        g.fillRect(q.x-2.5,q.y-2.5,5,5);
      }
    } else {
      const radius=width<150?6:8;
      g.lineWidth=active?2:1;
      g.beginPath();g.arc(x,y,radius,0,Math.PI*2);g.fill();g.stroke();
      g.fillStyle=color;
      g.font='bold 10px system-ui,sans-serif';
      g.textAlign='center';
      g.fillText(done?'✓':String(i+1),x,y+3.5);
      taps.push({index:i,left:x-11,right:x+11,top:y-11,bottom:y+11});
      // Place short names on the inside of the frame. In the compact
      // overview the numbered landing pads match the orbit captions.
      if(width>=175&&height>=120) {
        const name=districtNames[i];
        const w=Math.ceil(g.measureText(name).width)+8;
        const left=i===2?x-w-10:x+10;
        if(left>=0&&left+w<=width) {
          const top=Math.max(0,Math.min(height-16,y-8));
          g.fillStyle='#04151fe6';g.fillRect(left,top,w,16);
          g.fillStyle=color;
          g.fillText(name,left+w/2,top+11);
          taps.push({index:i,left,right:left+w,top,bottom:top+16});
        }
      }
    }
  }
  if(local&&chart.onTarget){
    // During final approach the other landing pads are off the chart.
    // Keep direct target selection available without inventing their positions.
    for(let i=0;i<stops.length;i++) {
      const left=3+i*24;
      const color=i===target?'#ffce72':(verified&(1<<i))?'#86f9d0':'#eaf6ff';
      g.fillStyle='#03101ad9';
      g.fillRect(left,3,22,21);
      g.fillStyle=color;
      g.font='bold 11px system-ui,sans-serif';
      g.textAlign='center';
      g.fillText(String(i+1),left+11,17);
      if(i===target)g.fillRect(left,22,22,2);
      taps.push({index:i,left,right:left+22,top:3,bottom:24});
    }
  }
  if(ship) craft(g,project(ship),screen,shipYaw);
  if(player){
    const same=ship&&Math.hypot(ship.x-player.x,ship.z-player.z)<.1;
    if(!same||screen.zoom<.85) pointer(g,project(player),yaw);
  }
  g.restore();
  return (x:number,y:number)=>taps.find(b=>x>=b.left&&x<=b.right&&y>=b.top&&y<=b.bottom)?.index;
}
