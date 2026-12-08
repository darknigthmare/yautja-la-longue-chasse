"use client";

import {useId, type KeyboardEvent, type PointerEvent} from 'react';
import type {SpaceRoutesActionV159} from './systems/spaceRoutesV159';
import type {RescueSortieReadoutR1EB} from './systems/spaceRescueSortieR1EB';
import {
  RESCUE_INTERVENTION_MAX_ORDERS_R1EF, RESCUE_INTERVENTION_THRESHOLD_R1EF,
  RESCUE_INTERVENTION_MOVE_LIMIT_R1EF,
  rescueInterventionManifestR1EF, stepRescueInterventionR1EF,
  type RescueInterventionOrderR1EF,
} from './systems/spaceRescueInterventionR1EF';
import {SHIP_INTERIOR_25D_ROOMS, shipInterior25dRoomRoute, planShipInterior25dPath} from './systems/shipInterior25d';
import styles from './SpaceRescueInterventionPanelR1EF.module.css';

/** A tactical view of the existing authored floor geometry. The persisted
 * command journal owns both actors; this component owns no actor position. */
export default function SpaceRescueInterventionPanelR1EF({readout, disabled, send}: {
  readout: RescueSortieReadoutR1EB;
  disabled: boolean;
  send: (action: SpaceRoutesActionV159) => void;
}) {
  const titleId = useId();
  const instructionsId = useId();
  const info = readout.intervention;
  if (!info && (readout.phase !== 'on-station' || readout.docking?.phase !== 'open')) return null;
  const stopped = disabled || readout.safeReturnSteps !== undefined ||
    readout.phase !== 'on-station' || readout.docking?.phase !== 'open' ||
    (readout.interventionOrdersUsed ?? 0) >= RESCUE_INTERVENTION_MAX_ORDERS_R1EF;
  const act = (order: RescueInterventionOrderR1EF) => {
    if (stopped) return;
    if (order.kind === 'intervention-move') send({kind:'rescue-sortie', command:order.kind, x:order.x, y:order.y});
    else if (order.kind === 'intervention-door') send({kind:'rescue-sortie', command:order.kind, doorId:order.doorId});
    else send({kind:'rescue-sortie', command:order.kind});
  };
  const can = (order: RescueInterventionOrderR1EF) =>
    !stopped && !!info && !!stepRescueInterventionR1EF(info, order);
  const rescuer = info?.rescuer.kind === 'source' ? info.rescuer : null;
  const room = rescuer ? SHIP_INTERIOR_25D_ROOMS[rescuer.roomId] : null;
  const player = info?.player.kind === 'source' && info.player.roomId === rescuer?.roomId ? info.player : null;
  const closePair = !!player && !!rescuer &&
    Math.hypot(player.actor.x-rescuer.actor.x, player.actor.y-rescuer.actor.y) < 110;
  const manifest = info ? rescueInterventionManifestR1EF(info) : [];
  const objectiveRoom = info?.escorting ? 'launch-airlock' : info?.player.kind === 'source' ? info.player.roomId : null;
  const route = rescuer && objectiveRoom ? shipInterior25dRoomRoute(rescuer.roomId, objectiveRoom) : [];
  const move = (x: number, y: number) => {
    if (!rescuer) return;
    const path = planShipInterior25dPath(rescuer.roomId, rescuer.actor, {x,y});
    const point = path?.points.find(item => Math.hypot(item.x-rescuer.actor.x, item.y-rescuer.actor.y) > 1e-6);
    if (!point) { act({kind:'intervention-move', x, y}); return; }
    const span = Math.hypot(point.x-rescuer.actor.x, point.y-rescuer.actor.y);
    const ratio = Math.min(1, RESCUE_INTERVENTION_MOVE_LIMIT_R1EF / span);
    act({kind:'intervention-move', x:rescuer.actor.x+(point.x-rescuer.actor.x)*ratio,
      y:rescuer.actor.y+(point.y-rescuer.actor.y)*ratio});
  };
  const onFloor = (event: PointerEvent<SVGSVGElement>) => {
    if (stopped || !rescuer || event.button !== 0) return;
    const matrix = event.currentTarget.getScreenCTM();
    if (!matrix) return;
    const point = event.currentTarget.createSVGPoint();
    point.x = event.clientX; point.y = event.clientY;
    const local = point.matrixTransform(matrix.inverse());
    event.currentTarget.focus();
    move(local.x, local.y);
  };
  const onKey = (event: KeyboardEvent<SVGSVGElement>) => {
    if (stopped || !rescuer || event.altKey || event.ctrlKey || event.metaKey) return;
    const directions: Record<string, readonly [number, number]> = {
      ArrowLeft:[-120,0], ArrowRight:[120,0], ArrowUp:[0,-120], ArrowDown:[0,120],
      a:[-120,0], q:[-120,0], d:[120,0], w:[0,-120], z:[0,-120], s:[0,120],
    };
    const direction = directions[event.key];
    if (!direction) return;
    event.preventDefault();
    if (!event.repeat) move(rescuer.actor.x + direction[0], rescuer.actor.y + direction[1]);
  };
  return <section className={styles.panel} aria-labelledby={titleId}
    data-rescue-intervention-r1ef data-intervention-room={rescuer?.roomId ?? 'cutter'}>
    <p className={styles.eyebrow}>SYS-02 / R1E-F1 / Intervention intérieure</p>
    <h4 id={titleId}>Suture Noire à bord</h4>
    <p>Rejoins le chasseur, propose-lui un accompagnement, puis guide-le jusqu&apos;au sas.
      L&apos;embarquement au cotre est réversible. Une fois à bord, prépare le passage au clan
      et le retour vers ta coque, ou ramène le chasseur dans sa coque avant le repli sans passager.</p>
    {!info ? <>
      <p>Le sas est ouvert et sous pression. Cette scène commence avec Suture Noire au seuil
        et le chasseur au point de rassemblement de la passerelle.</p>
      <button type="button" disabled={stopped} onClick={() => act({kind:'intervention-start'})}>
        Faire entrer Suture Noire par le sas
      </button>
    </> : <>
      <dl className={styles.metrics}>
        <div><dt>Secouriste</dt><dd>{rescuer ? room?.label : 'À bord du cotre'}</dd></div>
        <div><dt>Chasseur de cette campagne</dt><dd>{info.player.kind === 'source'
          ? SHIP_INTERIOR_25D_ROOMS[info.player.roomId].label : 'À bord du cotre — embarquement provisoire'}</dd></div>
        <div><dt>Accompagnement</dt><dd>{info.escorting ? 'Consenti — rester ensemble aux portes' : 'Non engagé'}</dd></div>
        <div><dt>Passagers enregistrés</dt><dd>{manifest.length}/2 — aucun soin accordé</dd></div>
      </dl>
      {room && rescuer && <>
        <p id={instructionsId}>Clique au sol ou utilise les flèches, ZQSD ou WASD lorsque le plan
          a le focus. Chaque ordre parcourt au plus 160 unités autour des obstacles.
          Les portes se franchissent avec leur bouton, une fois le groupe au seuil.</p>
        <svg className={styles.floor} viewBox="0 0 1200 800" tabIndex={stopped ? -1 : 0}
          role="group" aria-label={`Plan de ${room.label}. Suture Noire contrôlée.`}
          aria-describedby={instructionsId} aria-disabled={stopped}
          onPointerDown={onFloor} onKeyDown={onKey}>
          <title>{room.label} — déplacements tactiques</title>
          <rect x="24" y="24" width="1152" height="752" rx="24" fill="#102523" stroke="#76a69a" strokeWidth="3"/>
          <path d="M24 200H1176M24 400H1176M24 600H1176M240 24V776M480 24V776M720 24V776M960 24V776"
            fill="none" stroke="#27483f" strokeWidth="2"/>
          {room.fixtures.map(fixture => <g key={fixture.id}>
            <rect x={fixture.footprint.x} y={fixture.footprint.y} width={fixture.footprint.width}
              height={fixture.footprint.depth} fill="#506566" stroke="#a5b7ad" strokeWidth="3"/>
            <text x={fixture.x} y={fixture.footprint.y - 12} textAnchor="middle" fill="#bfd1ca" fontSize="18">
              {fixture.artKey === 'navigationConsole' ? 'Console' : fixture.artKey === 'medbayBed' ? 'Couchette'
                : fixture.artKey === 'armoryRack' ? 'Râtelier' : fixture.artKey === 'forgeStation' ? 'Forge'
                  : fixture.artKey === 'archiveTerminal' ? 'Terminal' : 'Équipement'}
            </text>
          </g>)}
          {room.doors.map(door => <g key={door.id}>
            <circle cx={door.x} cy={door.y} r="32" fill="#7e633b" stroke="#e9c88d" strokeWidth="3"/>
            <text x={door.x} y={door.y + 7} textAnchor="middle" fill="#fff1cd" fontSize="24">
              {door.kind === 'lift' ? '↕' : door.side === 'west' ? '←' : '→'}
            </text>
          </g>)}
          {room.id === 'launch-airlock' && <g>
            <rect x={RESCUE_INTERVENTION_THRESHOLD_R1EF.x - 75} y={RESCUE_INTERVENTION_THRESHOLD_R1EF.y - 32}
              width="150" height="64" rx="12" fill="#284f65" stroke="#97d2ec" strokeWidth="3"/>
            <text x={RESCUE_INTERVENTION_THRESHOLD_R1EF.x + 94} y={RESCUE_INTERVENTION_THRESHOLD_R1EF.y + 8}
              fill="#d5f3ff" fontSize="22">COTRE</text>
          </g>}
          {player && <g data-rescue-player-position={`${player.actor.x},${player.actor.y}`}>
            <circle cx={player.actor.x} cy={player.actor.y} r="24" fill="#e6bd77" stroke="#fff0c7" strokeWidth="4"/>
            <text x={player.actor.x} y={player.actor.y - 38} textAnchor="middle" fill="#ffe6af" fontSize="22">Chasseur</text>
          </g>}
          <g data-rescue-medic-position={`${rescuer.actor.x},${rescuer.actor.y}`}>
            <path d={`M${rescuer.actor.x} ${rescuer.actor.y-25}l25 25-25 25-25-25Z`}
              fill="#8edacb" stroke="#e1fff6" strokeWidth="4"/>
            <text x={rescuer.actor.x} y={rescuer.actor.y + (closePair ? 46 : -40)}
              textAnchor="middle" fill="#d4fff0" fontSize="22">Suture Noire</text>
          </g>
        </svg>
        <p className={styles.route}>Parcours conseillé : {route.map(id => SHIP_INTERIOR_25D_ROOMS[id].label).join(' → ')}.</p>
        <div className={styles.actions} aria-label="Déplacement tactile de Suture Noire">
          <button type="button" disabled={stopped} onClick={() => move(rescuer.actor.x - 120, rescuer.actor.y)}>← Gauche</button>
          <button type="button" disabled={stopped} onClick={() => move(rescuer.actor.x, rescuer.actor.y - 120)}>↑ Haut</button>
          <button type="button" disabled={stopped} onClick={() => move(rescuer.actor.x, rescuer.actor.y + 120)}>↓ Bas</button>
          <button type="button" disabled={stopped} onClick={() => move(rescuer.actor.x + 120, rescuer.actor.y)}>→ Droite</button>
          {player && <button type="button" disabled={stopped} onClick={() => move(player.actor.x, player.actor.y)}>Approcher le chasseur</button>}
        </div>
        <div className={styles.doors}>
          {room.doors.map(door => <div key={door.id}>
            <span>{door.kind === 'lift' ? 'Ascenseur' : 'Porte'} · {door.label}</span>
            <button type="button" disabled={stopped} onClick={() => move(door.x, door.y)}>Approcher</button>
            <button type="button" disabled={!can({kind:'intervention-door', doorId:door.id})}
              onClick={() => act({kind:'intervention-door', doorId:door.id})}>Franchir avec le groupe</button>
          </div>)}
        </div>
      </>}
      <div className={styles.actions}>
        <button type="button" disabled={!can({kind:'intervention-assist'})}
          onClick={() => act({kind:'intervention-assist'})}>Accepter l&apos;accompagnement de Suture Noire</button>
        {rescuer?.roomId === 'launch-airlock' && <button type="button" disabled={stopped}
          onClick={() => move(RESCUE_INTERVENTION_THRESHOLD_R1EF.x, RESCUE_INTERVENTION_THRESHOLD_R1EF.y)}>Rejoindre le seuil du cotre</button>}
        <button type="button" disabled={!can({kind:'intervention-board'})}
          onClick={() => act({kind:'intervention-board'})}>Embarquer ensemble — passage réversible</button>
        {info.player.kind === 'cutter' && <button type="button" disabled={!can({kind:'intervention-leave-player'})}
          onClick={() => act({kind:'intervention-leave-player'})}>Regagner la coque avec Suture Noire</button>}
        {info.escorting && <button type="button" disabled={!can({kind:'intervention-release'})}
          onClick={() => act({kind:'intervention-release'})}>Terminer l&apos;accompagnement au sas</button>}
        <button type="button" disabled={!can({kind:'intervention-return-rescuer'})}
          onClick={() => act({kind:'intervention-return-rescuer'})}>Faire regagner le cotre à Suture Noire</button>
      </div>
      {(readout.interventionOrdersUsed ?? 0) >= RESCUE_INTERVENTION_MAX_ORDERS_R1EF && <p role="status">
        Le journal d&apos;exploration est plein. Le retour guidé conserve sa réserve pour terminer le repli.
      </p>}
      <p className={styles.note}>Plan de gameplay original et repères tactiques. Les pièces utilisent leurs
        collisions existantes ; les repères ne constituent pas des sprites ni des animations de marche validés.
        Aucun autre survivant, blessure ou cargo n&apos;est créé.</p>
    </>}
  </section>;
}
