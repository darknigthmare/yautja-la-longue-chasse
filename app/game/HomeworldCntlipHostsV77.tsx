import HomeworldCivilianV72 from './HomeworldCivilianV72';
import {homeworldProjectGroundV64} from './systems/homeworldGeometryV64';
import {homeworldCntlipHostV77} from './systems/homeworldCntlipPhysicalV77';
import type {HomeworldInteriorV64} from './systems/homeworldInteriorsV64';
import HomeworldNativePropV64 from './HomeworldNativePropV64';
import {HOMEWORLD_FURNITURE_ART_V72} from './systems/homeworldFurnitureV72';
import {homeworldCityPropCellV1,HOMEWORLD_CITY_CNTLIP_SERVICE_V1} from './systems/homeworldCityArtV1';

/** Preserved whole native civilian plates; no assembled CSS body or duplicate
 * named service NPC. Sit/pour/sip atlases remain explicitly unproduced. */
export default function HomeworldCntlipHostsV77({room,seconds=0,reducedMotion=false}:{room:HomeworldInteriorV64;seconds?:number;reducedMotion?:boolean}) {
  const host=homeworldCntlipHostV77(room);if(!host)return null;
  const point=homeworldProjectGroundV64(host);
  // City art V1: the C'ntlip service set rests on the host's existing meal table (visual only).
  const table=room.furniture?.find(item=>item.id===host.tableId);
  const tableHeight=table?HOMEWORLD_FURNITURE_ART_V72[table.artId].heightWorld*(table.scale??1):0;
  const tableFoot=table?homeworldProjectGroundV64(table):null;
  return <>{table&&tableFoot&&<HomeworldNativePropV64 id={`${host.tableId}:city-v1-cntlip-service`} artId="city-v1:cntlip-service"
    art={homeworldCityPropCellV1('cntlip-service',tableHeight*HOMEWORLD_CITY_CNTLIP_SERVICE_V1.heightOfTable)}
    x={tableFoot.x} y={tableFoot.y-tableHeight*HOMEWORLD_CITY_CNTLIP_SERVICE_V1.topLiftOfTable} depth={Math.round(table.y)+1}
    heightWorld={tableHeight*HOMEWORLD_CITY_CNTLIP_SERVICE_V1.heightOfTable}/>}
  <div data-homeworld-cntlip-host-v77={host.id} data-cntlip-native-table={host.tableId} title={`${host.name} · réception originale du clan`}
    style={{position:'absolute',left:point.x,top:point.y,zIndex:Math.round(host.y)+2,pointerEvents:'none'}}>
    <HomeworldCivilianV72 seconds={seconds} reducedMotion={reducedMotion} npcId={host.id} role={host.role} facing={-1} height={100}/>
  </div></>;
}
