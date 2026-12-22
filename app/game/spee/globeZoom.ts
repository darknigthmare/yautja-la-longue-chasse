import {WGS84,wrapLongitude} from './geo.ts';

const rad=Math.PI/180;
const k=(WGS84.a/WGS84.b)**2;

/** Nadir camera, local image plane (east,north,-1). Longitude is a rotation
 * about Z so only latitude belongs in the iterative solve. Use the other
 * quadratic root for metre precision at the closest orbital altitude. */
export function globeRay(lat:number,lon:number,height:number,east:number,north:number){
  const c=Math.cos(lat*rad),s=Math.sin(lat*rad);
  const a=WGS84.a/Math.sqrt(1-WGS84.e2*s*s);
  const x=c*(a+height),z=s*(a*(1-WGS84.e2)+height);
  const dx=-c-north*s,dz=-s+north*c;
  const A=dx*dx+east*east+k*dz*dz,B=x*dx+k*z*dz,C=x*x+k*z*z-WGS84.a**2;
  const d=B*B-A*C;
  if(d<0||B>=0)return null;
  const t=C/(-B+Math.sqrt(d));
  const X=x+dx*t,Y=east*t,Z=z+dz*t;
  return {lat:Math.atan2(k*Z,Math.hypot(X,Y))/rad,lon:wrapLongitude(lon+Math.atan2(Y,X)/rad)};
}

export function zoomCenter(lat:number,point:{lat:number;lon:number},height:number,east:number,north:number){
  for(let i=0;i<8;i++){
    const hit=globeRay(lat,0,height,east,north);
    if(!hit)return null;
    const dy=point.lat-hit.lat;
    if(Math.abs(dy)<1e-10)return {lat,lon:wrapLongitude(point.lon-hit.lon)};
    lat+=dy;
    if(Math.abs(lat)>90)return null;
  }
  return null;
}
