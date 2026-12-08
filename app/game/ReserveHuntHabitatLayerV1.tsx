/* Native territory art, projected from the same access points and perches as
 * the controller. Every item keeps its ground depth independently of height. */
/* eslint-disable @next/next/no-img-element */
import type { ReserveHuntFieldV1 } from "./systems/reserveHuntSimulationV1";
import { reserveHuntHabitatReadoutV1 } from "./systems/reserveHuntHabitatV1";
import { reserveHuntHabitatSceneV1, RESERVE_HABITAT_ART_V1 } from "./systems/reserveHuntHabitatWorldsV1";
import { reserveSceneProjectV2, reserveSceneBoundsV2, type ReserveHuntSceneV2, type ReserveHuntWorldV2, type ReservePointV2 } from "./systems/reserveHuntWorldsV2";
import styles from "./ReserveHuntHabitatLayerV1.module.css";

const { trunk: TRUNK, crown: CROWN, reeds: REEDS, fern: FERN, foliage: FOLIAGE } = RESERVE_HABITAT_ART_V1;
const coverArt = (cover: { kind: string; art?: string }) => cover.art ?? (cover.kind === "canopy" ? FOLIAGE : cover.kind === "reeds" ? REEDS : FERN);
export function reserveHuntHabitatAssetsV1(world: ReserveHuntWorldV2): string[] {
  return [...new Set(world.scenes.flatMap(scene => {
    const habitat = reserveHuntHabitatSceneV1(scene.id);
    return habitat ? [...habitat.trees.map(tree => tree.art ?? TRUNK), ...(habitat.perches.length ? [CROWN] : []), ...habitat.covers.map(coverArt)] : [];
  }))];
}
const plane = (scene: ReserveHuntSceneV2, point: ReservePointV2) => point.y < scene.height / 3 ? "back" : point.y > scene.height * 2 / 3 ? "front" : "middle";

export default function ReserveHuntHabitatLayerV1({ field, scene, readout, interactionAvailable = true }: {
  field: ReserveHuntFieldV1; scene: ReserveHuntSceneV2; readout: ReturnType<typeof reserveHuntHabitatReadoutV1>;
  interactionAvailable?: boolean;
}) {
  const habitat = field.hybrid?.habitat && reserveHuntHabitatSceneV1(scene.id);
  if (!habitat) return null;
  const bounds = reserveSceneBoundsV2(scene);
  const depth = (point: ReservePointV2) => 100 + Math.round(reserveSceneProjectV2(scene, point).depth);
  const player = reserveSceneProjectV2(scene, field.player, field.hybrid!.player.z);
  const focused = new Set([readout.perchId, ...readout.leapTargets.map(target => target.perchId)].filter(Boolean));
  return <>
    {habitat.trees.map(tree => {
      const perch = habitat.perches.find(candidate => candidate.id === tree.entryPerchId)!;
      const foot = reserveSceneProjectV2(scene, tree), height = tree.height ?? perch.z + 108, width = tree.width ?? height * 307 / 768;
      const near = readout.treeId === tree.id;
      // The trunk sits behind its own climb path. Other foreground trunks soften
      // only when they overlap the local hunter, never because a prey is hidden.
      const occludes = !near && depth(tree) > depth(field.player) && Math.abs(foot.x - player.x) < width * .42
        && player.y > foot.y - height && player.y - 115 < foot.y;
      return <div key={tree.id} className={styles.tree} data-reserve-tree={tree.id} data-habitat-plane={plane(scene, tree)}
        data-tree-near={near} style={{ left: foot.x, top: foot.y, zIndex: depth(tree) - 2 }}>
        <img src={tree.art ?? TRUNK} alt="" draggable={false} style={{ left: -width / 2, top: -height + 8, width, height, opacity: occludes ? .38 : 1 }} />
        {near && readout.mode === "ground" && interactionAvailable && <span className={styles.access} aria-hidden="true"><i>↟</i><b>{tree.label}</b></span>}
      </div>;
    })}
    {habitat.perches.map(perch => {
      const foot = reserveSceneProjectV2(scene, perch, perch.z), height = perch.width * 276 / 768;
      return <div key={perch.id} className={styles.branch} data-reserve-perch={perch.id} data-perch-active={readout.perchId === perch.id}
        data-perch-z={perch.z} data-habitat-plane={plane(scene, perch)} style={{ left: foot.x - perch.width / 2, top: foot.y,
          width: perch.width, height, zIndex: depth(perch) - 1 }}>
        <img src={CROWN} alt="" draggable={false} style={{ width: perch.width, height, top: -height * .17 }} />
        <i className={styles.branchEdge} style={{ opacity: focused.has(perch.id) ? .85 : .2 }} />
      </div>;
    })}
    {habitat.covers.flatMap(cover => {
      const living = !["rocks", "wreckage"].includes(cover.kind), canopy = cover.kind === "canopy";
      // Three thin rows preserve near/middle/far occlusion without putting the
      // entire cover footprint above every actor. No creature coordinate is read.
      const rows = canopy ? 1 : living ? 3 : 2, columns = canopy ? 1 : Math.max(2, Math.min(7, Math.ceil(cover.width / (living ? 72 : 125))));
      return Array.from({ length: rows * columns }, (_, index) => {
        const row = Math.floor(index / columns), column = index % columns;
        const point = { x: cover.x + (column + (canopy ? .5 : .42) + (row % 2) * .14) / columns * cover.width,
          y: cover.y + (row + (canopy ? .72 : .5)) / rows * cover.height };
        const projected = reserveSceneProjectV2(scene, point, cover.minZ);
        const height = canopy ? cover.width * 1.1 * 328 / 392 : living ? (cover.kind === "fern" ? 85 : 104) + ((index * 13 + row * 7) % 25) : 100;
        const width = canopy ? cover.width * 1.1 : living ? height * (cover.kind === "reeds" ? 625 / 768 : 392 / 328) : Math.min(160, cover.width / columns * 1.65);
        const occludes = depth(point) > depth(field.player) && Math.abs(projected.x - player.x) < width * .65
          && player.y > projected.y - height && player.y - 115 < projected.y;
        return <img key={`${cover.id}:${index}`} src={coverArt(cover)} alt="" draggable={false} className={styles.cover}
          data-reserve-cover={cover.id} data-cover-kind={cover.kind} data-cover-row={row} data-habitat-plane={plane(scene, point)}
          data-cover-occludes-player={occludes} style={{ left: projected.x - width / 2, top: projected.y - height, width, height,
            zIndex: depth(point) + 1, opacity: occludes ? .48 : row === 0 ? .78 : .94,
            transform: `scaleX(${index % 3 === 0 ? -1 : 1})`, filter: `brightness(${row === 0 ? .68 : .83}) saturate(.82)` }} />;
      });
    })}
    {readout.mode === "perch" && interactionAvailable && <svg className={styles.connections} width={bounds.width} height={bounds.height} viewBox={`0 0 ${bounds.width} ${bounds.height}`} aria-hidden="true">
      {readout.leapTargets.map(target => {
        const perch = habitat.perches.find(candidate => candidate.id === target.perchId);
        if (!perch) return null;
        const end = reserveSceneProjectV2(scene, perch, perch.z);
        const midX = (player.x + end.x) / 2, midY = Math.min(player.y, end.y) - 55;
        return <g key={perch.id} data-canopy-link-target={perch.id}>
          <path d={`M${player.x} ${player.y - 9}Q${midX} ${midY} ${end.x} ${end.y - 9}`} fill="none" stroke="#b4c9a6" strokeWidth="1.5" strokeDasharray="4 9" strokeOpacity=".56" />
          <path d={`m${end.x} ${end.y - 19} 7 7-7 7-7-7Z`} fill="#1c3524" stroke="#d7dab0" strokeWidth="1.5" />
          <text x={end.x} y={end.y - 29} textAnchor="middle">{target.depth === "back" ? "ARRIÈRE" : target.depth === "front" ? "AVANT" : target.direction < 0 ? "GAUCHE" : "DROITE"}</text>
        </g>;
      })}
    </svg>}
  </>;
}
