'use client';

import {useEffect,useRef} from 'react';
import {advanceGeo,type LatLon} from './planetGeodesy';
import {surfacePoint} from './planetSurface';
import css from './PlanetChart.module.css';

// North-up azimuthal equidistant inset. Clicks and pixels follow identical
// geodesics, even on a polar approach or a shoreline crossing the date line.
export function approachPoint(p:LatLon,span:number,u:number,v:number) {
  const east=(u-.5)*span,north=(.5-v)*span*.5;
  return advanceGeo(p,Math.atan2(east,north),Math.hypot(north,east));
}

const cols=256,rows=cols/2;
export function PlanetApproach({lat,lon,span}:{lat:number;lon:number;span:number}){
  const view=useRef<HTMLCanvasElement>(null);
  useEffect(()=>{
    const canvas=view.current!;
    const ctx=canvas.getContext('2d');
    if(!ctx)return;
    const frame=ctx.createImageData(cols,rows);
    const origin={lat,lon};
    const interval=span<=800?5:span<=3200?20:100;
    const scale=cols/span;
    const last=new Float64Array(cols);
    let y=0,timer=0;
    canvas.dataset.ready='false';
    ctx.clearRect(0,0,cols,rows);
    function draw(){
      if(!ctx)return;
      const start=performance.now(),from=y;
      // Chunk the scan to keep cancellation and steering responsive.
      do {
        let left=0;
        for(let x=0;x<cols;x++){
          const p=approachPoint(origin,span,(x+.5)/cols,(y+.5)/rows);
          const {height:h,shore,wet}=surfacePoint(p.lat,p.lon);
          const i=4*(y*cols+x);
          if(wet){
            const glow=1/(1-Math.min(shore,0)*scale/7);
            frame.data[i]=13+glow*20;
            frame.data[i+1]=52+glow*97;
            frame.data[i+2]=83+glow*104;
          }else{
            const a=x?left:h,b=y?last[x]:h;
            const contour=Math.floor(h/interval);
            const line=contour!==Math.floor(a/interval)||contour!==Math.floor(b/interval);
            const grade=Math.max(-1,Math.min(1,(2*h-a-b)*scale*2));
            const shade=grade*35+(line?35:0)+(shore*scale<1.6?65:0);
            frame.data[i]=36+shade*.94;
            frame.data[i+1]=84+shade;
            frame.data[i+2]=75+shade*.84;
          }
          frame.data[i+3]=255;
          last[x]=left=h;
        }
        y++;
      }while(y<rows&&performance.now()-start<9);
      ctx.putImageData(frame,0,0,0,from,cols,y-from);
      if(y<rows)timer=window.setTimeout(draw,0);
      else canvas.dataset.ready='true';
    }
    timer=window.setTimeout(draw,0);
    return ()=>window.clearTimeout(timer);
  },[lat,lon,span]);
  return <>
    <canvas className={css.scan} width={cols} height={rows} ref={view} data-testid="planet-chart-scan" aria-hidden="true"/>
    <span className={css.north} aria-hidden="true">↑ N</span>
    <span className={css.rule} aria-hidden="true">{span/4} m</span>
    <span className={css.aim} aria-hidden="true"/>
  </>;
}
