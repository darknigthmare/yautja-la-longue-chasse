'use client';

/* eslint-disable @next/next/no-img-element -- authored native game silhouettes, without substitutes */
import { memo, useState } from 'react';
import { huntSupportSpriteV1, type HuntSupportSpriteV1 } from './huntSupportArtV1';
import { huntSupportFacilityArtV2, type HuntSupportFacilityArtIdV2 } from './huntSupportFacilitiesArtV2';
import { CLAN_SHIP_INTERIOR_ROOMS, type ClanShipInteriorFixture } from './systems/clanShipInterior';
import type { ClanShipRoomId } from './systems/clanShipDocking';
import type { HuntScoutKindV1 } from './systems/huntScoutV1';
import type { HuntSupportFacilitiesV2 } from './systems/huntSupportFacilitiesV2';
import styles from './HuntSupportFacilitySceneV2.module.css';
import FieldSupplyCaseV3 from './FieldSupplyCaseV3';
import type { FieldSupplyV3 } from './systems/fieldSupplyV3';

export interface HuntSupportFacilityOccupantV2 {
  kind: HuntScoutKindV1;
  spriteId: string;
  name: string;
  status: string;
  x: number;
  y: number;
  width: number;
  depth: number;
  charging: boolean;
}
/** Socket coordinates are measured on the delivered prop PNG, then transformed
 * with the same alpha-crop scale as NativeArt. Resizing a perch keeps its bird
 * on the branch instead of stretching the image to a guessed height. */
function fixtureSocket(fixture: ClanShipInteriorFixture, artId: HuntSupportFacilityArtIdV2, sourceX: number, sourceY: number) {
  const asset = huntSupportFacilityArtV2(artId), bounds = asset.alphaBounds;
  const scale = Math.min(fixture.width / bounds.width, fixture.height / bounds.height);
  return { x: fixture.x + (sourceX - bounds.x - bounds.width / 2) * scale,
    y: fixture.y + (sourceY - bounds.y - bounds.height) * scale };
}
export function huntSupportFacilityOccupantsV2(state: HuntSupportFacilitiesV2, roomId: ClanShipRoomId): HuntSupportFacilityOccupantV2[] {
  const fixtures = CLAN_SHIP_INTERIOR_ROOMS[roomId].fixtures;
  const deployed = state.activeSortie?.lease.kind;
  if (roomId === 'voliere') {
    const animal = state.animals['clan-wing-scout-original'];
    if (!animal || animal.condition === 'missing' || deployed === animal.kind) return [];
    const care = animal.condition === 'critical' || state.operation?.kind === animal.kind && state.operation.type === 'heal';
    const fixture = fixtures.find(entry => entry.id === (care ? 'aviary-care-station' : 'aviary-perch-west'))!;
    const socket = care ? fixtureSocket(fixture, 'aviary-care-station', 796, 420)
      : fixtureSocket(fixture, 'aviary-perch', 768, 154);
    return [{ kind: animal.kind, spriteId: 'clan-wing-scout-perched-right', name: animal.name,
      status: animal.condition === 'critical' ? 'Soins nécessaires' : state.operation?.kind === animal.kind ? 'Au repos'
        : state.preparedKind === animal.kind ? 'Prêt pour la prochaine sortie' : 'Au perchoir',
      ...socket, width: 110, depth: fixture.y + 1, charging: false }];
  }
  if (roomId !== 'reconnaissance') return [];
  const result: HuntSupportFacilityOccupantV2[] = [];
  for (const kind of ['falconer-drone', 'witch-scout-drone-phg'] as const) {
    const machine = state.machines[kind];
    if (!machine || machine.condition === 'lost' || deployed === kind || kind === 'witch-scout-drone-phg' && machine.charges === 0) continue;
    const fixture = fixtures.find(entry => entry.id === (kind === 'falconer-drone' ? 'recon-charge-cradle' : 'recon-reserve-cradle'))!;
    const socket = fixtureSocket(fixture, 'drone-charge-cradle', 600, 560);
    result.push({ kind, spriteId: kind === 'falconer-drone' ? 'falconer-flight-right' : 'witch-scout-drone-phg',
      name: kind === 'falconer-drone' ? 'Falconer' : 'Réserve de la Sorcière',
      status: state.operation?.kind === kind ? 'Service en cours' : kind === 'witch-scout-drone-phg'
        ? `${machine.charges} unité${machine.charges === 1 ? '' : 's'} en réserve`
        : machine.health === 0 ? 'Réparation nécessaire' : state.preparedKind === kind ? 'Préparé pour la sortie' : 'Au berceau',
      ...socket, width: kind === 'falconer-drone' ? 100 : 80, depth: fixture.y + 1,
      charging: state.operation?.kind === kind && state.operation.type === 'recharge' });
  }
  return result;
}

function NativeSupport({ asset, occupant }: { asset: HuntSupportSpriteV1; occupant: HuntSupportFacilityOccupantV2 }) {
  const [failed, setFailed] = useState(false);
  const scale = occupant.width / asset.bounds.width;
  return <div className={styles.occupant} data-support-facility-occupant={occupant.kind}
    data-support-native-art={asset.id} data-art-unavailable={failed || undefined} data-support-charging={occupant.charging}
    style={{ left: occupant.x, top: occupant.y, zIndex: Math.round(occupant.depth) }}>
    {!failed && <span className={styles.bitmap} style={{ left: -occupant.width / 2, top: -asset.bounds.height * scale,
      width: occupant.width, height: asset.bounds.height * scale }}>
      <img src={asset.src} alt={occupant.name} draggable={false} decoding="async" onError={() => setFailed(true)}
        style={{ left: -asset.bounds.x * scale, top: -asset.bounds.y * scale,
          width: asset.width * scale, height: asset.height * scale }} />
    </span>}
    <span className={styles.label}><strong>{occupant.name}</strong><span>{occupant.status}</span></span>
  </div>;
}

export default memo(function HuntSupportFacilitySceneV2({ state, roomId, fieldSupplies, caseOpen = false }: {
  state: HuntSupportFacilitiesV2; roomId: ClanShipRoomId; fieldSupplies?: FieldSupplyV3; caseOpen?: boolean;
}) {
  const bench = roomId === 'reconnaissance' ? CLAN_SHIP_INTERIOR_ROOMS[roomId].fixtures.find(item => item.id === 'recon-workbench') : undefined;
  const caseSocket = bench ? fixtureSocket(bench, 'drone-workbench', 820, 438) : null;
  return <>{bench && caseSocket && fieldSupplies && <FieldSupplyCaseV3 state={fieldSupplies} open={caseOpen}
    x={caseSocket.x} y={caseSocket.y} depth={Math.round(bench.y) + 2} />}{huntSupportFacilityOccupantsV2(state, roomId).map(occupant => {
    const asset = huntSupportSpriteV1(occupant.spriteId);
    return asset ? <NativeSupport key={occupant.kind} asset={asset} occupant={occupant} /> : null;
  })}</>;
});
