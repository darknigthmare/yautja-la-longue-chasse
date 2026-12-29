import * as T from 'three';
import type {ExoChart} from './ExoGround';
import {fieldBand,fieldX,CAMP_OFFSET} from './fieldLayout';
import type {PlanetaryTerrainV1} from '../systems/planetaryDestinationsV1';

type Wash=[sand:number,gravel:number,humidity:number];
const paint:Record<PlanetaryTerrainV1,Wash>={
  canopy:[0x525133,0x293d32,.58],savanna:[0xb69256,0x665234,.19],karst:[0x8e9286,0x4d5650,.26],
  'ice-shelf':[0xaed0de,0x366280,.56],basalt:[0x514b49,0x382828,.07],marsh:[0x554331,0x294338,.79],
  dunes:[0xc98656,0x95513b,.04],tidal:[0x9b8165,0x324852,.82],fungal:[0x624b61,0x28373e,.61],
  ruins:[0x908168,0x595557,.16],storm:[0x63657c,0x3f3345,.38],industrial:[0x665e54,0x363841,.24],
};
export function fieldUniforms(){
  return {
    fieldAt:{value:new T.Vector3()},fieldAlong:{value:new T.Vector3()},fieldRight:{value:new T.Vector3()},
    fieldSize:{value:new T.Vector4()},fieldTrack:{value:new T.Vector4()},
    fieldSand:{value:new T.Color()},fieldGravel:{value:new T.Color()},
  };
}
/** Near and far disks may still have different origins after a recenter. */
export function bindField(shader:ReturnType<typeof fieldUniforms>,chart:ExoChart){
  const c=chart.centre,u=chart.terrain.fields?.at(c.x,c.y,c.z,4600)?.site;
  const size=shader.fieldSize.value;
  if(!u){size.x=0;return;}
  const t=paint[u.terrain],m=u.centre,scale=u.radius/(u.radius+u.origin.level),v=u.survey;
  shader.fieldAt.value.set(c.x-m.x-c.x%256,c.y-m.y-c.y%256,c.z-m.z-c.z%256);
  shader.fieldAlong.value.copy(u.along).multiplyScalar(scale);
  shader.fieldRight.value.copy(u.right).multiplyScalar(scale);
  size.set(u.end,u.half,t[2],Number(!!v));
  shader.fieldSand.value.setHex(t[0]);shader.fieldGravel.value.setHex(t[1]);
  if(v)shader.fieldTrack.value.set(v.fork,v.evidence,v.bridge,v.landmark);
  else shader.fieldTrack.value.set(u.origin.level,u.lanes?.channels.length??0,0,0);
}

export const fieldDefinitions=`
  uniform vec3 fieldAt,fieldAlong,fieldRight,fieldSand,fieldGravel;
  uniform vec4 fieldSize,fieldTrack;
`;
export const fieldColour=`
  if(fieldSize.x>0.){
    vec3 fieldDelta=rock+fieldAt;
    vec2 local=vec2(dot(fieldDelta,fieldAlong),dot(fieldDelta,fieldRight));
    float edge=max(abs(local.y)-fieldSize.y,max(-25.-local.x,local.x-fieldSize.x));
    float track=abs(local.y);
    float pad=length(local);
    if(fieldSize.w>.5){
      pad=min(pad,length(local-vec2(${CAMP_OFFSET.x.toFixed(5)},${CAMP_OFFSET.z.toFixed(5)})));
      float split=${fieldBand.toFixed(4)}*min(clamp((local.x-fieldTrack.x)/(fieldTrack.y-fieldTrack.x),0.,1.),
                  clamp((fieldTrack.w-local.x)/(fieldTrack.w-fieldTrack.z),0.,1.));
      track=abs(track-split);
      if(local.y<0.)track=min(track,max(-24.-local.y,abs(local.x-${fieldX(790).toFixed(4)})));
    }
    edge=min(edge,pad-19.);
    float gain=(1.-smoothstep(-2.,32.,edge+12.*(coarse-.5)+3.*(fine-.5)))*(1.-clamp(exoDig,0.,1.));
    float gritPath=1.-smoothstep(1.16,2.7,track+.64*(fine-.5)+1.4*(coarse-.5));
    float solidPad=1.-smoothstep(8.67,9.24,pad);
    float wear=max(solidPad,gritPath);
    vec3 subsoil=mix(fieldGravel,fieldSand,clamp(.17+.37*coarse+.69*fine+.32*grit-.38*wear,0.,1.));
    subsoil*=.58+.3*coarse+.26*fine+.63*grit+1.6*(micro-.5);
    c=mix(c,subsoil,gain);
    soilWet=mix(soilWet,fieldSize.z*(1.-.39*wear),gain);
    if(fieldSize.w<.5&&fieldTrack.y>.5&&edge<0.){
      float deep=fieldTrack.x-exoHigh;
      if(deep>.011){
        float shore=smoothstep(.011,.29,deep);
        vec2 tile=1.94*local+vec2(fine*1.04,coarse*.52);
        float a=exoSmooth(grainMap,vec3(tile,exoClock*.35));
        float b=exoSmooth(grainMap,vec3(tile.yx*1.61+a*.57,6.+exoClock*.51));
        float arc=pow(1.-clamp(abs(a+b-1.)*2.,0.,1.),5.)*(1.-smoothstep(.085,.44,pixelSize));
        float lit=shore*(1.-smoothstep(4.,8.,deep));
        soilWet=max(soilWet,.96*shore);
        c=mix(c,c*vec3(.39,.89,.82)+vec3(.03,.24,.21)*arc*lit,shore);
        streamShine+=vec3(.014,.059,.067)*arc*lit;
      }
    }
    soilHeight=mix(soilHeight,(.4*coarse+.18*fine+.041*grit+.015*micro)*(1.-.4*wear),gain);
  }
`;
