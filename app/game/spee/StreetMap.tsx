import { useLayoutEffect, useRef } from 'react';
import { ecefToGeo, geoToECEF, localFrame, type GeoPoint, type Site } from './geo';
import { RIVIERA_ID, RIVIERA_DISTRICTS, VIADUC_ID, osmRegion, type GroundPoint } from './osm';
import { bridgeLegend, bridgeView, paintBridge, type BridgeChart } from './BridgeChart';
import { paintDistricts, type DistrictView } from './DistrictChart';
import { districtNames } from './RivieraAtlas';

type Region = NonNullable<ReturnType<typeof osmRegion>>;
type Props = DistrictView & BridgeChart & {
  site: Site;
  pickup?: GroundPoint;
  detail?: number;
  onProbe?: (point: GeoPoint) => void;
};

// A single raster in the extract's tangent frame survives changes of position,
// heading and destination. Pixel coordinates and game coordinates both face south.
function raster(region: Region) {
  const [lon,lat] = region.origin;
  const frame = localFrame({lon,lat,altitude:0});
  function project([lon,lat]: number[]) {
    const p = frame.toENU(geoToECEF({lon,lat,altitude:0}));
    return {x:p.east,z:-p.north};
  }
  const [w,s,e,n] = region.bounds;
  const corners=[project([w,n]),project([e,n]),project([e,s]),project([w,s])];
  const top={x:Math.min(...corners.map(p=>p.x)),z:Math.min(...corners.map(p=>p.z))};
  const width=Math.max(...corners.map(p=>p.x))-top.x, height=Math.max(...corners.map(p=>p.z))-top.z;
  const scale = 2048 / Math.max(width,height);
  const image = document.createElement('canvas');
  image.width = Math.ceil(width*scale);
  image.height = Math.ceil(height*scale);
  const g = image.getContext('2d');
  if (!g) return;
  // The regional overview has 3 m pixels. Keep projected paths for a
  // rolling close-up tile, so a footpath stays sharp at walking scale.
  const shapes:{path:Path2D;color:string;stroke:number;x0:number;x1:number;z0:number;z1:number}[]=[];
  function shape(points:number[][],color:string,stroke=0,holes?:number[][][]) {
    const path=new Path2D();
    let x0=Infinity,x1=-Infinity,z0=Infinity,z1=-Infinity;
    function trace(ring:number[][]){
      for(let i=0;i<ring.length;i++){
        const {x,z}=project(ring[i]);
        if(i===0) path.moveTo(x,z);else path.lineTo(x,z);
        x0=Math.min(x,x0);x1=Math.max(x,x1);
        z0=Math.min(z,z0);z1=Math.max(z,z1);
      }
      if(!stroke) path.closePath();
    }
    trace(points);
    holes?.forEach(trace);
    shapes.push({path,color,stroke,x0,x1,z0,z1});
  }
  for(const p of region.parks) shape(p.ring,'#397563',0,p.holes);
  for(const p of region.water) shape(p.ring,'#0a2737',0,p.holes);
  for(const way of region.roads) shape(way.line,way.width>=6?'#bcb796':'#829798',Math.max(1,way.width));
  for(const p of region.buildings) shape(p.ring,'#586e73',0,p.holes);
  for (const coords of region.trees) {
    const {x,z}=project(coords);
    const path=new Path2D();
    path.arc(x,z,2.4,0,Math.PI*2);
    shapes.push({path,color:'#54987a',stroke:0,x0:x-2.4,x1:x+2.4,z0:z-2.4,z1:z+2.4});
  }
  function draw(ctx:CanvasRenderingContext2D,x:number,z:number,ratio:number) {
    const w=ctx.canvas.width/ratio,h=ctx.canvas.height/ratio;
    ctx.setTransform(ratio,0,0,ratio,-x*ratio,-z*ratio);
    ctx.fillStyle='#283c41';
    ctx.fillRect(x,z,w,h);
    ctx.lineJoin=ctx.lineCap='round';
    for(const entry of shapes) {
      const {path,color,stroke,x0,z0,x1,z1}=entry;
      if(x0>x+w+stroke||x1<x-stroke||z0>z+h+stroke||z1<z-stroke) continue;
      if(stroke) {
        ctx.lineWidth=stroke;
        ctx.strokeStyle=color;
        ctx.stroke(path);
      } else {
        ctx.fillStyle=color;
        ctx.fill(path,'evenodd');
      }
    }
  }
  draw(g,top.x,top.z,scale);
  if(region.id!==RIVIERA_ID) shapes.length=0;
  let tile:{image:HTMLCanvasElement;x:number;z:number;size:number}|undefined;
  function local(center:GroundPoint,size:number){
    if(!tile||tile.size!==size||Math.max(Math.abs(center.x-tile.x),Math.abs(center.z-tile.z))>size/4) {
      const surface=tile?.image??document.createElement('canvas');
      surface.width=surface.height=640;
      draw(surface.getContext('2d')!,center.x-size/2,center.z-size/2,640/size);
      tile={image:surface,x:center.x,z:center.z,size};
    }
    return tile;
  }
  return {image,frame,project,top,width,height,local,corners,bounds:region.bounds};
}

type Raster = NonNullable<ReturnType<typeof raster>>;
function paint(canvas: HTMLCanvasElement, map: Raster, props:Props) {
  const {site,player,yaw=0,goal,detail=1,target=0,overview=false}=props;
  const riviera=site.id===RIVIERA_ID,viaduct=site.id===VIADUC_ID;

  const width=canvas.clientWidth, height=canvas.clientHeight;
  const g=canvas.getContext('2d');
  if (!g || width<1 || height<1) return;
  const ratio=Math.min(2,window.devicePixelRatio || 1);
  const pixelsX=Math.round(width*ratio), pixelsY=Math.round(height*ratio);
  if (canvas.width!==pixelsX || canvas.height!==pixelsY) {
    canvas.width=pixelsX;
    canvas.height=pixelsY;
  }
  g.setTransform(ratio,0,0,ratio,0,0);
  g.fillStyle='#0a141b';
  g.fillRect(0,0,width,height);
  const point=map.project([site.lon,site.lat]);
  const chartHeight=height-14;
  const atControls=player&&props.ship&&Math.hypot(player.x-props.ship.x,player.z-props.ship.z)<.1;
  // Show the connected sector while crossing between districts. Close
  // to the selected pad, show the approach and the nine-metre clear area.
  const crossing=riviera&&atControls&&goal&&Math.hypot(goal.x-player.x,goal.z-player.z)>300;
  const local=!!player&&!overview&&!crossing;
  const span=riviera?(atControls?420:88):135;
  const margin=riviera?18:0;
  const bridgeCamera=viaduct?bridgeView(props,local,width,chartHeight,detail):undefined;
  const zoom=bridgeCamera?bridgeCamera.zoom:local?Math.min(width,chartHeight)/span:
    detail*Math.max(.0001,Math.min((width-margin)/map.width,(chartHeight-margin)/map.height));
  const cx=width/2,cy=chartHeight/2;
  const district=riviera&&(props.districts?.[target]?.pad??RIVIERA_DISTRICTS[target]);
  const center=bridgeCamera?bridgeCamera.center:local?{x:point.x+player.x,z:point.z+player.z}:detail>1?(district||point):
    {x:map.top.x+map.width/2,z:map.top.z+map.height/2};
  const project=({x,z}:GroundPoint)=>({x:cx+(point.x+x-center.x)*zoom,y:cy+(point.z+z-center.z)*zoom});
  const left=cx+(map.top.x-center.x)*zoom,top=cy+(map.top.z-center.z)*zoom;
  g.save();
  g.beginPath();
  map.corners.forEach(({x,z},i)=>{
    const a=cx+(x-center.x)*zoom,b=cy+(z-center.z)*zoom;
    if(i===0)g.moveTo(a,b);else g.lineTo(a,b);
  });
  g.closePath();
  g.clip();
  if(viaduct||local&&riviera) {
    const span=2*Math.max(width,chartHeight)/zoom;
    // Keep the same close-up raster through small changes of approach scale.
    const tile=map.local(center,viaduct?2**Math.ceil(Math.log2(span)):Math.ceil(span));
    g.drawImage(tile.image,cx+(tile.x-tile.size/2-center.x)*zoom,cy+(tile.z-tile.size/2-center.z)*zoom,
      tile.size*zoom,tile.size*zoom);
  } else g.drawImage(map.image,left,top,map.width*zoom,map.height*zoom);
  g.restore();
  g.lineJoin='round';
  let districtAt:ReturnType<typeof paintDistricts>|undefined;
  if(viaduct){
    paintBridge(g,props,{width,height:chartHeight,zoom,project,local});
  } else if(riviera) {
    g.lineWidth=1.5;
    g.strokeStyle='#7edfc9';
    g.stroke();
    districtAt=paintDistricts(g,props,{width,height:chartHeight,zoom,project,local});
  } else {
    if (local && goal) {
      const dx=(goal.x-player.x)*zoom, dy=(goal.z-player.z)*zoom;
      const k=Math.min(1,(cx-10)/Math.abs(dx),(cy-10)/Math.abs(dy));
      const x=cx+dx*k, y=cy+dy*k;
      g.save();
      g.setLineDash([3,3]);
      g.strokeStyle='#ffcf70';
      g.lineWidth=1.5;
      g.beginPath();
      g.moveTo(cx,cy); g.lineTo(x,y); g.stroke();
      g.restore();
      g.save();
      g.translate(x,y);
      g.rotate(Math.PI/4);
      g.fillStyle='#ffcc76';
      g.fillRect(-4,-4,8,8);
      g.strokeStyle='#322111';
      g.strokeRect(-4,-4,8,8);
      g.restore();
    }
    g.save();
    const anchor=project(player??{x:0,z:0});
    g.translate(anchor.x,anchor.y);
    g.rotate(yaw);
    g.lineWidth=2;
    g.strokeStyle='#061d24';
    g.fillStyle='#92ffe0';
    g.beginPath();
    if (player) {
      g.moveTo(0,-9); g.lineTo(6,6); g.lineTo(0,3); g.lineTo(-6,6); g.closePath();
    } else {
      g.arc(0,0,5,0,Math.PI*2);
    }
    g.stroke(); g.fill();
    g.restore();

    if(!player&&goal) {
      // Landing radius and offset are metric, clamped to a minimum screen
      // radius so the clearance ring survives the neighbourhood overview.
      const x=cx+(point.x-center.x)*zoom, y=cy+(point.z-center.z)*zoom;
      const px=x+goal.x*zoom, py=y+goal.z*zoom;
      g.save();
      g.beginPath();
      g.moveTo(x,y);g.lineTo(px,py);
      g.strokeStyle='#ffcb73';
      g.lineWidth=1.5;
      g.setLineDash([3,3]);g.stroke();
      g.setLineDash([]);
      g.beginPath();
      g.arc(px,py,Math.max(8,9*zoom),0,Math.PI*2);
      g.stroke();
      g.restore();
    }

  }
  if(local&&props.pickup) {
    // Keep the recovery ring at the measured position, even very close
    // to the player. The compass handles targets outside the minimap.
    const {x,y}=project(props.pickup);
    g.save();
    g.beginPath();
    g.arc(x,y,4.5,0,Math.PI*2);
    g.strokeStyle='#042229';
    g.lineWidth=4;
    g.stroke();
    g.strokeStyle='#86ffdd';
    g.lineWidth=2;
    g.stroke();
    g.restore();
  }
  const metres=[1,2,5,10,20,50,100,200,500,1000,2000,5000].filter(m=>m*zoom<=width*.32).pop()??1;
  g.fillStyle='#051218de';
  g.fillRect(0,chartHeight,width,14);
  const scaleX=riviera&&!local?width-Math.max(38,metres*zoom+12):4;
  g.fillRect(scaleX,chartHeight-22,Math.max(34,metres*zoom+8),20);
  g.fillRect(width-22,4,18,24);
  g.fillStyle='#e2f5f2';
  g.font='bold 10px system-ui,sans-serif';
  g.textAlign='center';
  g.beginPath();
  g.moveTo(width-13,6);g.lineTo(width-9,15);g.lineTo(width-13,13);g.lineTo(width-17,15);
  g.fill();
  g.fillText('N',width-13,25);
  g.textAlign='left';
  g.fillText(metres>=1000?(metres/1000)+' km':metres+' m',scaleX+4,chartHeight-10);
  g.fillRect(scaleX+4,chartHeight-7,metres*zoom,2);
  g.font='10px system-ui,sans-serif';
  g.textAlign='center';
  g.fillText('© OpenStreetMap contributors',cx,height-3,width-4);
  return (x:number,y:number) => {
    const index=districtAt?.(x,y);
    if(index!==undefined) {
      if(props.onTarget) return props.onTarget(index);
      if(props.onProbe) {
        const {lat,lon}=RIVIERA_DISTRICTS[index];
        return props.onProbe({lat,lon,altitude:0});
      }
    }
    if(!props.onProbe||x<left||x>left+map.width*zoom||y<top||y>top+map.height*zoom||y>chartHeight) return;
    const result=ecefToGeo(map.frame.toECEF({east:center.x+(x-cx)/zoom,north:-center.z-(y-cy)/zoom,up:0}));
    const [w,s,e,n]=map.bounds;
    if(result.lon>=w&&result.lon<=e&&result.lat>=s&&result.lat<=n) props.onProbe({...result,altitude:0});
  };
}

export function StreetMap(props:Props) {
  const {site,onProbe,onTarget,target=0}=props;
  const interactive=!!(onProbe||onTarget);
  const legend=site.id===VIADUC_ID?bridgeLegend(props):site.id===RIVIERA_ID?
    (props.route?.length?', itinéraire pédestre, ':', visées, ')+districtNames.map((name,i)=>
      (i+1)+' '+name+((props.verified??0)&(1<<i)?' relevé':'')).join(', ')+', cible '+districtNames[target]:'';
  const region=osmRegion(site);
  const ref=useRef<HTMLCanvasElement>(null);
  const cache=useRef<Raster | undefined>(undefined);
  const pick=useRef<ReturnType<typeof paint>>(undefined);
  const repaint=useRef<()=>void>(()=>{});
  useLayoutEffect(()=>{
    const canvas=ref.current;
    if (!region || !canvas) return;
    const map=raster(region);
    cache.current=map;
    const watch=new ResizeObserver(()=>repaint.current());
    watch.observe(canvas);
    return ()=>{
      watch.disconnect();
      if (map) map.image.width=map.image.height=1;
      cache.current=undefined;
      pick.current=undefined;
    };
  },[region]);
  useLayoutEffect(()=>{
    repaint.current=()=>{
      if (ref.current && cache.current) pick.current=paint(ref.current,cache.current,props);
    };
    repaint.current();
  });
  if (!region) return null;
  return <canvas ref={ref} style={{width:'100%',height:'100%',display:'block',pointerEvents:interactive?'auto':'none',
    cursor:interactive?'crosshair':'default',touchAction:'manipulation'}}
    aria-label={'Carte de '+region.name+', nord en haut'+legend+(onTarget?', touches 1 à 3 pour choisir la cible':onProbe?', choisir un point':'')}
    role={interactive?'button':'img'} tabIndex={interactive?0:undefined}
    onKeyDown={event=>{
      if(onTarget&&/^[123]$/.test(event.key)){
        event.preventDefault();
        event.stopPropagation();
        onTarget(Number(event.key)-1);
      } else if (interactive && (event.key==='Enter'||event.key===' ')) {
        event.preventDefault();
        if(onTarget) onTarget(target);else onProbe?.(site);
      }
    }}
    onClick={event=>{
      if (!interactive) return;
      const rect=event.currentTarget.getBoundingClientRect();
      pick.current?.(event.clientX-rect.left,event.clientY-rect.top);
    }}/>;
}
