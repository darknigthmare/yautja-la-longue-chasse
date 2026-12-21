import { BRIDGE_CROSSING, BRIDGE_EXIT, BRIDGE_PAD } from './bridge';
import { enuToGeo, MONACO, type GeoPoint, type Site } from './geo';
import { VIADUC_ID, type GroundPoint } from './osm';

// A viaduct mission still uses Port Hercule's tangent frame. The camera and
// chart must move to the crossing without rebasing the saved local positions.
function world({x,z}:GroundPoint) {
  const {lat,lon}=enuToGeo({east:x,north:-z,up:0},MONACO);
  return {lat,lon,altitude:0};
}

export const bridgeFrame={
  crossing:world(BRIDGE_CROSSING),
  landing:world(BRIDGE_PAD),
  pickup:world(BRIDGE_EXIT),
  span:1280,
};

export function isBridgeSite(point: GeoPoint & {id?:string}): point is Site {
  return point.id===VIADUC_ID&&point.lon===MONACO.lon&&point.lat===MONACO.lat;
}
