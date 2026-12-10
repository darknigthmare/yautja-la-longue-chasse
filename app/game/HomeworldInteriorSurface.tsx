/* eslint-disable @next/next/no-img-element -- owned trophy art is individually preserved */
import type { CSSProperties } from 'react';
import type { TrophyRecord } from './types';
import { HOMEWORLD_POINTS, homeworldTrophyDisplays } from './systems/homeworld';
import { HOMEWORLD_PROP_ART_V64 } from './systems/homeworldArtV64';
import { HOMEWORLD_GEOMETRY_V64, homeworldProjectGroundV64, type HomeworldGroundPointV64 } from './systems/homeworldGeometryV64';
import { homeworldInteriorPropArtIdV64, homeworldInteriorTrophySlotsV64, type HomeworldInteriorV64 } from './systems/homeworldInteriorsV64';
import { homeworldInteriorShellV64 } from './systems/homeworldInteriorShellV64';
import HomeworldNativePropV64 from './HomeworldNativePropV64';
import HomeworldPointVisualV64 from './HomeworldPointVisualV64';
import HomeworldInteriorPartitionsV72 from './HomeworldInteriorPartitionsV72';
import HomeworldFurnitureV72 from './HomeworldFurnitureV72';
import HomeworldInteriorDecorV76 from './HomeworldInteriorDecorV76';
import HomeworldCntlipHostsV77 from './HomeworldCntlipHostsV77';
import HomeworldCivilianV72 from './HomeworldCivilianV72';
import { HOMEWORLD_STREET_DECOR_ART_V83, homeworldStreetDecorPolygonV83 } from './systems/homeworldStreetDecorV83';
import { homeworldPortNativePropArtV84, homeworldPortNativePolygonV84 } from './systems/homeworldPortPublicComplexV84';
import styles from './HomeworldCity.module.css';
import returnStyles from './HomeworldReturnM039.module.css';
import coordinationStyles from './HomeworldCoordinationM028.module.css';
import { HOMEWORLD_RETURN_CONTACTS_M039, type HomeworldReturnM039 } from './systems/homeworldReturnM039';
import { COORDINATION_WORKSHOP_M028, type HomeworldCoordinationM028 } from './systems/homeworldCoordinationM028';

/** Room coordinates are local unprojected ground coordinates, never district coordinates. */
export default function HomeworldInteriorSurface({ room, activePointId, trophies = [], actorPosition, returnM039, coordinationM028, seconds = 0, reducedMotion = false }: {
  room: HomeworldInteriorV64; actorPosition: HomeworldGroundPointV64;
  activePointId: string | null; trophies?: readonly TrophyRecord[];
  returnM039?: HomeworldReturnM039;
  coordinationM028?: HomeworldCoordinationM028; seconds?: number; reducedMotion?: boolean;
}) {
  const displayed = room.buildingId === 'trophy-mausoleum' ? homeworldTrophyDisplays(trophies).slice(-8) : [];
  const exit = homeworldProjectGroundV64(room.exit);
  const trophySlots = homeworldInteriorTrophySlotsV64(room);
  const shell = homeworldInteriorShellV64(room);
  const officerPost = HOMEWORLD_RETURN_CONTACTS_M039.officer;
  const relayPoint = returnM039 && room.buildingId === officerPost.roomId
    ? room.points.find(point => point.pointId === officerPost.pointId)
    : null;
  const relayPosition = relayPoint ? homeworldProjectGroundV64(relayPoint) : null;
  const relayActive = returnM039?.phase === 'commissioned' || returnM039?.phase === 'reported';
  const trialPhase = coordinationM028?.phase;
  const workshopGate = room.buildingId === COORDINATION_WORKSHOP_M028.roomId && trialPhase && trialPhase !== 'briefed'
    ? homeworldProjectGroundV64(COORDINATION_WORKSHOP_M028.position)
    : null;
  const gateOpen = trialPhase === 'cleared' || trialPhase === 'recovering' || trialPhase === 'returned';
  return <>
    <div className={styles.interiorFloorV64} data-interior-floor={room.buildingId}
      data-homeworld-monument-interior-v81={room.monumentLayoutV81?room.buildingId:undefined}
      data-homeworld-monument-spaces-v81={room.monumentLayoutV81?room.zones?.length:undefined}
      data-homeworld-public-fittings-v82={room.publicFittingsV82?room.buildingId:undefined}
      data-homeworld-public-fittings-validation-v82={room.publicFittingsV82?.validation}
      data-homeworld-public-complex-v83={room.publicComplexV83?.kind}
      data-homeworld-public-complex-spaces-v83={room.publicComplexV83?room.zones?.length:undefined}
      data-homeworld-public-complex-validation-v83={room.publicComplexV83?.validation}
      data-homeworld-port-complex-v84={room.portComplexV84?.kind}
      data-homeworld-port-complex-spaces-v84={room.portComplexV84?room.zones?.length:undefined}
      data-homeworld-port-complex-validation-v84={room.portComplexV84?.validation}
      data-homeworld-secondary-interior-v74={room.secondaryLayoutV74?room.buildingId:undefined}
      data-homeworld-layout-archetype-v74={room.secondaryLayoutV74?.archetype}
      data-homeworld-layout-spaces-v74={room.secondaryLayoutV74?room.zones?.length:undefined} style={{
      width: shell.floor.width, height: shell.floor.depth, transform: `scaleY(${HOMEWORLD_GEOMETRY_V64.depthScale})`,
      backgroundSize: `${shell.floor.art.tileWorldSize}px ${shell.floor.art.tileWorldSize}px`,
      '--homeworld-pavement': `url('${shell.floor.art.src}')`,
    } as CSSProperties} />
    {shell.groups.map(group => <div key={group.side}
      className={group.side === 'north' ? styles.interiorNorthV64 : styles.interiorSideV64}
      data-interior-panel-group={group.side} style={group.clip}>
      {group.panels.map(panel => <HomeworldNativePropV64 key={panel.id} id={panel.id} artId={panel.artId} art={panel.art}
        x={panel.localPaintPivot.x} y={panel.localPaintPivot.y} depth={0} />)}
    </div>)}
    <HomeworldInteriorPartitionsV72 room={room}/>
    <HomeworldCntlipHostsV77 room={room} seconds={seconds} reducedMotion={reducedMotion}/>
    {(room.monumentInhabitantsV81??[]).map(npc => <div key={npc.id} data-homeworld-monument-inhabitant-v81={npc.id}
      data-native-role={npc.role} data-interactive="false" data-native-animation-status={npc.motion} title={npc.label}
      style={{position:'absolute',left:npc.x,top:npc.y*HOMEWORLD_GEOMETRY_V64.depthScale,zIndex:Math.round(npc.y)+2,pointerEvents:'none'}}>
      <HomeworldCivilianV72 seconds={seconds} reducedMotion={reducedMotion} npcId={npc.id} role={npc.role} facing={npc.facing} height={100}/>
    </div>)}
    {(room.furniture??[]).map(item=><HomeworldFurnitureV72 key={item.id} {...item} actor={actorPosition}/>)}
    {(room.orientedDecorV76??[]).map(item=><HomeworldInteriorDecorV76 key={item.id} item={item} actor={actorPosition}/>)}
    {(room.publicComplexV83?.nativeProps??[]).map(item=>{
      const art=HOMEWORLD_STREET_DECOR_ART_V83[item.artId],pivot=homeworldProjectGroundV64(item),polygon=homeworldStreetDecorPolygonV83(item);
      const left=Math.min(...polygon.map(p=>p.x)),right=Math.max(...polygon.map(p=>p.x));
      const faded=actorPosition.y<item.y&&actorPosition.x>left-24&&actorPosition.x<right+24
        &&(item.y-actorPosition.y)*HOMEWORLD_GEOMETRY_V64.depthScale<art.heightWorld*item.scale+16;
      return <span key={item.id} data-homeworld-native-interior-prop-v83={item.id}
        data-native-interior-facing-v83={art.facing} data-native-interior-validation-v83={room.publicComplexV83?.validation}
        data-native-interior-ground-v83={polygon.map(p=>`${p.x},${p.y}`).join(' ')} title={`${item.label} · ${item.purpose}`}>
        <HomeworldNativePropV64 id={item.id} artId={`interior-v83:${item.artId}`} art={art} x={pivot.x} y={pivot.y}
          depth={item.y} heightWorld={art.heightWorld*item.scale} style={{opacity:faded?.28:1}}/>
      </span>;
    })}
    {(room.portComplexV84?.nativeProps??[]).map(item=>{
      const art=homeworldPortNativePropArtV84(item),pivot=homeworldProjectGroundV64(item),polygon=homeworldPortNativePolygonV84(item);
      const left=Math.min(...polygon.map(p=>p.x)),right=Math.max(...polygon.map(p=>p.x));
      const faded=actorPosition.y<item.y&&actorPosition.x>left-24&&actorPosition.x<right+24
        &&(item.y-actorPosition.y)*HOMEWORLD_GEOMETRY_V64.depthScale<art.heightWorld*item.scale+16;
      return <span key={item.id} data-homeworld-native-interior-prop-v84={item.id}
        data-native-interior-facing-v84={art.facing} data-native-interior-validation-v84={room.portComplexV84?.validation}
        data-native-interior-ground-v84={polygon.map(p=>`${p.x},${p.y}`).join(' ')} title={`${item.label} · ${item.purpose}`}>
        <HomeworldNativePropV64 id={item.id} artId={`interior-v84:${item.artId}`} art={art} x={pivot.x} y={pivot.y}
          depth={item.y} heightWorld={art.heightWorld*item.scale} style={{opacity:faded?.28:1}}/>
      </span>;
    })}
    {(room.monumentDecorV81??[]).map(item=><HomeworldInteriorDecorV76 key={item.id} item={item} actor={actorPosition}/>)}
    {(room.publicFittingsV82?.furniture??[]).map(item=><span key={item.id} data-homeworld-public-furniture-v82={item.id}
      data-public-furniture-group-v82={item.group} data-public-furniture-validation-v82={room.publicFittingsV82?.validation} title={`${item.label} · ${item.purpose}`}>
      <HomeworldFurnitureV72 {...item} actor={actorPosition}/>
    </span>)}
    {(room.publicFittingsV82?.decor??[]).map(item=><span key={item.id} data-homeworld-public-decor-v82={item.id}
      data-public-furniture-validation-v82={room.publicFittingsV82?.validation} title={item.purpose}>
      <HomeworldInteriorDecorV76 item={item} actor={actorPosition}/>
    </span>)}
    {(room.zones??[]).map(zone=><span key={zone.id} data-homeworld-interior-zone-v72={zone.id}
      data-homeworld-interior-zone-v74={room.secondaryLayoutV74?zone.id:undefined}
      data-homeworld-floor-caption-v74={zone.id} title={zone.label} style={{position:'absolute',left:zone.x+zone.width/2,
      // Keep the two caption lines inside the floor and north of the exit band.
      // This is typography only: it never changes a zone, doorway or collision.
      top:Math.min(zone.y+zone.depth-36,room.exit.y-60)*HOMEWORLD_GEOMETRY_V64.depthScale,
      width:Math.max(48,zone.width-24),maxHeight:20,overflow:'hidden',lineHeight:'10px',textAlign:'center',
      transform:'translateX(-50%)',fontSize:8,fontFamily:'ui-monospace,monospace',letterSpacing:'.06em',color:'#a89979',pointerEvents:'none',zIndex:0}}>{zone.label}</span>)}
    {room.buildingId === 'market-armory' && <img src="/game/homeworld/v68/hunt-board.png" alt="" draggable={false} data-homeworld-hunt-board-v68
      style={{ position:'absolute', maxWidth:'none', left:room.width * .22 - 1182 * .094 / 2, top:-1300 * .094,
        width:1182 * .094, height:1330 * .094, zIndex:1, pointerEvents:'none' }} />}
    {displayed.map((trophy, i) => <img key={trophy.claimId} className={styles.interiorTrophyV64}
      data-trophy-claim-id={trophy.claimId} alt="" title={trophy.label} src={trophy.asset} draggable={false}
      style={{ left: trophySlots[i].x - trophySlots[i].width / 2, top: -trophySlots[i].elevation,
        width: trophySlots[i].width, height: trophySlots[i].height, zIndex: 1 }} />)}
    {displayed.length > 0 && <span className={styles.interiorCollectionV64}>{displayed.length} prises exposées · collection complète auprès du Héraut</span>}
    {room.props.map(prop => {
      const artId = homeworldInteriorPropArtIdV64(prop.kind), p = homeworldProjectGroundV64(prop);
      return <HomeworldNativePropV64 key={prop.id} id={prop.id} artId={artId} art={HOMEWORLD_PROP_ART_V64[artId]}
        x={p.x} y={p.y} depth={prop.y} heightWorld={prop.height} />;
    })}
    {room.points.map(placement => {
      const point = HOMEWORLD_POINTS.find(point => point.id === placement.pointId);
      return point ? <HomeworldPointVisualV64 seconds={seconds} reducedMotion={reducedMotion} key={point.id} point={{ ...point, x: placement.x, y: placement.y }} active={point.id === activePointId} /> : null;
    })}
    {workshopGate && (
      <span className={coordinationStyles.gate} data-homeworld-coordination-gate-m028={gateOpen ? 'open' : 'jammed'}
        style={{ left: workshopGate.x, top: workshopGate.y }}>{gateOpen ? 'Passage dégagé' : 'Verrou coincé'}</span>
    )}
    {relayPosition && (
      <span role="img" aria-label={relayActive ? 'Relais du quai en service' : 'Relais du quai hors service'}
        data-homeworld-relay-m039={relayActive ? 'online' : 'offline'} className={returnStyles.relay}
        style={{ left: relayPosition.x, top: relayPosition.y }} />
    )}
    <div className={styles.interiorExitV64} data-homeworld-physical-exit={room.buildingId}
      style={{ left: exit.x, top: exit.y }}><i /><span>VERS LA CITÉ</span></div>
  </>;
}
