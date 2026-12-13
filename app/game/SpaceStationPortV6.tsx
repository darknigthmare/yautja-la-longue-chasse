"use client";

import { useCallback, useRef, useState } from "react";
import { GEAR } from "./data";
import StationInteriorTraverseV7 from "./StationInteriorTraverseV7";
import { stationWalkSpawnV7, type StationWalkPointV7 } from "./systems/stationInteriorTraversalV7";
import { stationServicesInRoomV7 } from "./systems/stationRoomServicesV7";
import { galaxyFlightPointFromMapPosition, isGalaxyFlightNear, type GalaxyFlightPoint } from "./galaxyFlight";
import { GALAXY_SYSTEM_REGISTRY } from "./galaxyRegistry";
import { isShipId } from "./shipCatalogue";
import { STATION_SHOP_V6, SPACE_STATION_PORTS_V6, stationPortSpecV6 } from "./systems/spaceStationPortV6";
import { stationLocationV3 } from './systems/spaceStationOpsV3';
import type { SpaceRoutesActionV159, SpaceRoutesResultV159, SpaceRoutesStateV159 } from "./systems/spaceRoutesV159";
import type { GearId, UpgradeLevel } from "./types";
import styles from "./SpaceStationPortV6.module.css";

export default function SpaceStationPortV6({
  displayedSystemId, routes, shipId, disabled, flightPosition, aspect,
  confirmedYear, marks, unlockedGearIds, gearUpgrades, elapsedGameMs,
  onAction, onApproach,
}:{
  displayedSystemId:string|null; routes:SpaceRoutesStateV159;
  shipId:string|null; disabled:boolean; flightPosition:GalaxyFlightPoint;
  aspect:number; confirmedYear:number|null; marks:number;
  elapsedGameMs?:number;
  unlockedGearIds:readonly GearId[];
  gearUpgrades:Readonly<Record<GearId,UpgradeLevel>>;
  onAction:(action:SpaceRoutesActionV159)=>SpaceRoutesResultV159;
  onApproach:(stationId:string,label:string)=>void;
}) {
  const [message,setMessage]=useState<string|null>(null);
  const [atCounter,setAtCounter]=useState(false);
  const [nearServices,setNearServices]=useState<readonly string[]>([]);
  const floorPosition=useRef<StationWalkPointV7>(stationWalkSpawnV7());
  const onFloorMove=useCallback((point:StationWalkPointV7)=>{floorPosition.current=point;},[]);
  const active=routes.stationPortV6?.active ?? null;
  const ports=SPACE_STATION_PORTS_V6.filter(port=>GALAXY_SYSTEM_REGISTRY.some(system=>
    system.id===displayedSystemId&&system.bodies.some(body=>body.id===port.stationId)));
  if(!ports.length&&!active)return null;
  const action=(input:SpaceRoutesActionV159)=>{const result=onAction(input);setMessage(result.message);};
  const hull=isShipId(shipId)?shipId:null;
  if(active){
    const port=stationPortSpecV6(active.stationId);
    const current=port?.rooms.find(room=>room.id===active.roomId);
    return <section className={styles.root} data-station-port-v6="interior">
      <div className={styles.heading}>
        <div><small>Accostage confirmé · {port?.title}</small><h2>À bord de la station</h2>
          <p>Une suite de compartiments reliés, réellement visités et enregistrés.</p></div>
        <button type="button" disabled={disabled||!hull||active.roomId!=="airlock"} className={styles.undock}
          onClick={()=>hull&&action({kind:"station-undock",flightHull:hull})}>Désamarrer</button>
      </div>
      {current&&<>
        <StationInteriorTraverseV7
          key={active.stationId+":"+active.roomId}
          room={current}
          rooms={port?.rooms ?? []}
          stationId={active.stationId}
          completedServiceIds={(routes.stationPortV6?.servicesV7??[]).map(item=>item.serviceId)}
          disabled={disabled||!hull}
          onCounterNearChange={setAtCounter}
          onServicesNearChange={setNearServices}
          onPositionChange={onFloorMove}
          onEnterRoom={(id,point)=>{
            if(hull&&!disabled)action({kind:"station-move",roomId:id,flightHull:hull,
              position:point});
          }}
        />
        <div className={styles.roomDescription}>
          <h3>{current.label}</h3>
          <p>{current.description}</p>
          <small>{active.visited.length}/{port?.rooms.length} salles découvertes. Les passages sont
            maintenant accessibles uniquement après déplacement jusqu'aux portes.</small>
        </div>
        {stationServicesInRoomV7(active.stationId,active.roomId).length>0&&
          <section className={styles.shop} data-station-services-v7>
            <h3>Opérations du compartiment</h3>
            <p>Approche un terminal pour effectuer l'opération correspondante. Les rapports sont archivés une seule fois,
              sans gain fictif de trophée, de navire ou de ressources.</p>
            <div className={styles.shopGrid}>
              {stationServicesInRoomV7(active.stationId,active.roomId).map(service=>{
                const completed=routes.stationPortV6?.servicesV7?.some(entry=>entry.serviceId===service.id)??false;
                const near=nearServices.includes(service.id);
                return <article className={styles.offer} key={service.id} data-station-service={service.id}>
                  <strong>{service.title}</strong>
                  <p>{service.description}</p>
                  <small>{completed?"Opération consignée":near?"Terminal à portée":"Approche le terminal dans la pièce"}</small>
                  <button type="button" disabled={disabled||!hull||completed||!near}
                    onClick={()=>hull&&near&&action({kind:"station-service",
                      serviceId:service.id,flightHull:hull,position:floorPosition.current})}>
                    {completed?"Archivé":near?"Effectuer l'opération":"Approche requise"}
                  </button>
                </article>;
              })}
            </div>
          </section>}
        {active.roomId==="market"&&port?.commerce&&<section className={styles.shop}>
          <h3>Comptoir · {marks} marques de clan</h3>
          <p>Améliorations réelles du jeu, au même prix que l'armurerie. Une transaction applique le palier, débite le solde et inscrit son reçu ensemble.</p>
          <p role="status">{atCounter ? "Vendeur à portée : les transactions sont disponibles." :
            "Approche physiquement le comptoir de la salle pour consulter et acheter les améliorations."}</p>
          <div className={styles.shopGrid}>
            {STATION_SHOP_V6.filter(item=>item.stationId===active.stationId).map(item=>{
              const gear=GEAR.find(entry=>entry.id===item.gearId)!;
              const owned=unlockedGearIds.includes(item.gearId);
              const level=gearUpgrades[item.gearId]??0;
              const maxed=level>=2;
              const price=maxed?null:gear.upgradeCosts[level as 0|1];
              const ready=!!hull&&!disabled&&atCounter&&owned&&!maxed&&price!==null&&marks>=price;
              return <div className={styles.offer} key={item.gearId} data-station-offer={item.gearId}>
                <strong>{gear.name}</strong><p>{gear.description}</p>
                <small>Niveau {level}/2 · {price===null?"Amélioration maximale":price+" marques pour le niveau "+(level+1)}</small>
                <button type="button" disabled={!ready}
                  onClick={()=>hull&&atCounter&&action({kind:"station-purchase",gearId:item.gearId,
                    flightHull:hull,position:floorPosition.current})}>
                  {!atCounter?"Approcher le comptoir":!owned?"Équipement verrouillé":maxed?"Niveau maximal":price!==null&&marks<price?"Solde insuffisant":"Améliorer"}
                </button>
              </div>;
            })}
          </div>
        </section>}
      </>}
      {message&&<p role="status" className={styles.status}>{message}</p>}
    </section>;
  }
  return <section className={styles.root} data-station-port-v6="approach">
    <div className={styles.heading}><div><small>Stations accostables · protocole V6</small>
      <h2>Sas et compartiments de station</h2>
      <p>Une coque acquise, les trois observations et une approche réelle sont obligatoires.</p></div></div>
    <div className={styles.portList}>
      {ports.map(port=>{
        const station=stationLocationV3(port.stationId,elapsedGameMs)?.station;
        const recon=routes.stationReconV3?.find(entry=>entry.stationId===port.stationId);
        const near=!!station&&isGalaxyFlightNear(
          galaxyFlightPointFromMapPosition(flightPosition,aspect),
          galaxyFlightPointFromMapPosition(station.position,aspect),7);
        const era=!port.era||(confirmedYear!==null&&confirmedYear>=port.era[0]&&confirmedYear<=port.era[1]);
        const ready=!!station&&!!hull&&routes.currentSystemId===displayedSystemId&&
          routes.location.kind==="system"&&!routes.trip&&!routes.spaceHuntsV4?.active&&
          recon?.stage===3&&recon.shipId===hull&&near&&era&&!disabled;
        const reason=!hull?"Coque non attestée":!era?"Époque non confirmée":
          recon?.stage!==3?"Trois relevés requis":recon.shipId!==hull?"Autre coque détectée":
          !near?"Hors de portée":routes.trip?"Trajet actif":"";
        return <article key={port.stationId} className={styles.port} data-port={port.stationId}>
          <h3>{port.title}</h3><p>{station?.summary??"Accès limité."}</p>
          <small>{port.rooms.length} salles · {port.commerce?"comptoir neutre":"aucun commerce autorisé"}</small>
          {port.era&&<small>Époque compatible : {port.era[0]}–{port.era[1]}</small>}
          <div className={styles.actions}>
            <button type="button" disabled={!hull||near||disabled}
              onClick={()=>onApproach(port.stationId,port.title)}>{near?"À portée":"Approcher le sas"}</button>
            <button type="button" disabled={!ready} data-dock-station={port.stationId}
              onClick={()=>hull&&action({kind:"station-dock",stationId:port.stationId,
                flightHull:hull,position:flightPosition,aspect})}>Accoster</button>
          </div>
          {!ready&&reason&&<small className={styles.warning}>{reason}</small>}
        </article>;
      })}
    </div>
    {message&&<p role="status" className={styles.status}>{message}</p>}
  </section>;
}
