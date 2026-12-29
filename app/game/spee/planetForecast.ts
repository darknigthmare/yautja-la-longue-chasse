import {surfaceBiome,surfaceWet} from './planetSurface.ts';
import {weather} from './weather.ts';
import type {LatLon} from './planetGeodesy.ts';

// Keep the visible weather, pickup warnings and winch loads on one clock.
// The terrain elevation is the weather station's height, never the aircraft's.
export function surfaceWeather({lat,lon}:LatLon,jd:number,altitude:number) {
  const biome=surfaceBiome(lat,lon,altitude,altitude===0&&surfaceWet(lat,lon));
  return weather({id:'earth-recall',name:'Terre',fictional:false,lat,lon,altitude,biome:biome==='ocean'?'wetland':biome},jd);
}
