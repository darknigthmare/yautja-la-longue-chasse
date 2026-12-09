/* Native territory art, projected from the same access points and perches as
 * the controller. Every item keeps its ground depth independently of height. */
/* eslint-disable @next/next/no-img-element */
import type { ReserveHuntFieldV1 } from "./systems/reserveHuntSimulationV1";
import { reserveHuntHabitatReadoutV1 } from "./systems/reserveHuntHabitatV1";
import { RESERVE_HABITAT_ART_V1 } from "./systems/reserveHuntHabitatWorldsV1";
import { reserveHuntHabitatSceneForRulesV1 } from "./systems/reserveHuntHabitatWorldsV2";
import { reserveHuntHabitatPerchSegmentV2 } from "./systems/reserveHuntHabitatGeometryV2";
import { reserveSceneProjectV2, reserveSceneBoundsV2, type ReserveHuntSceneV2, type ReserveHuntWorldV2, type ReservePointV2 } from "./systems/reserveHuntWorldsV2";
import styles from "./ReserveHuntHabitatLayerV1.module.css";

const { trunk: TRUNK, crown: CROWN, reeds: REEDS, fern: FERN, foliage: FOLIAGE } = RESERVE_HABITAT_ART_V1;
const coverArt = (cover: { kind: string; art?: string }) => cover.art ?? (cover.kind === "canopy" ? FOLIAGE : cover.kind === "reeds" ? REEDS : FERN);
export function reserveHuntHabitatAssetsV1(world: ReserveHuntWorldV2, version: 1 | 2 | 3 = 1): string[] {
  return [...new Set(world.scenes.flatMap(scene => {
    const habitat = reserveHuntHabitatSceneForRulesV1(scene.id, version);
    return habitat ? [...habitat.trees.map(tree => tree.art ?? TRUNK), ...(habitat.perches.length ? [CROWN] : []), ...habitat.covers.map(coverArt)] : [];
  }))];
}
const plane = (scene: ReserveHuntSceneV2, point: ReservePointV2) => scene.mode === "side" ? "lane" : scene.mode === "isometric" ? "isometric"
  : point.y < scene.height / 3 ? "back" : point.y > scene.height * 2 / 3 ? "front" : "middle";

/** These are control directions. Height never changes which direction selects
 * a linked perch, and the iso vertical scale must not bias the eight-way cue. */
export function reserveHuntHabitatLinkDirectionV2(scene: ReserveHuntSceneV2, from: ReservePointV2, to: ReservePointV2): string {
  const a = reserveSceneProjectV2(scene, from), b = reserveSceneProjectV2(scene, to);
  const dx = b.x - a.x, dy = (b.y - a.y) * (scene.mode === "isometric" ? 2 : 1);
  const directions = ["→ DROITE", "↘ BAS + DROITE", "↓ BAS", "↙ BAS + GAUCHE", "← GAUCHE", "↖ HAUT + GAUCHE", "↑ HAUT", "↗ HAUT + DROITE"];
  return directions[(Math.round(Math.atan2(dy, dx) / (Math.PI / 4)) + 8) % 8];
}

export default function ReserveHuntHabitatLayerV1({ field, scene, readout, interactionAvailable = true, viewScale = 1 }: {
  field: ReserveHuntFieldV1; scene: ReserveHuntSceneV2; readout: ReturnType<typeof reserveHuntHabitatReadoutV1>;
  interactionAvailable?: boolean; viewScale?: number;
}) {
  const rules = field.hybrid?.habitat;
  const habitat = rules && reserveHuntHabitatSceneForRulesV1(scene.id, rules.version);
  if (!habitat) return null;
  const expanded = rules?.version === 3;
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
        {near && readout.mode === "ground" && readout.canInteract && interactionAvailable && <span className={styles.access} aria-hidden="true"
          data-access-z={expanded ? field.hybrid!.player.z : undefined} style={expanded ? { bottom: 30 + field.hybrid!.player.z } : undefined}><i>↟</i><b>{tree.label}</b></span>}
      </div>;
    })}
    {habitat.perches.map(perch => {
      const foot = reserveSceneProjectV2(scene, perch, perch.z), segment = reserveHuntHabitatPerchSegmentV2(perch);
      const from = reserveSceneProjectV2(scene, segment.from, segment.from.z), to = reserveSceneProjectV2(scene, segment.to, segment.to.z);
      const width = expanded ? Math.hypot(to.x - from.x, to.y - from.y) : perch.width, height = width * 276 / 768;
      return <div key={perch.id} className={styles.branch} data-reserve-perch={perch.id} data-perch-active={readout.perchId === perch.id}
        data-perch-z={perch.z} data-habitat-plane={plane(scene, perch)} data-perch-geometry={expanded ? "segment" : "legacy"}
        style={{ left: foot.x - width / 2, top: foot.y, width, height, zIndex: depth(perch) - 1 }}>
        <img src={CROWN} alt="" draggable={false} style={{ width, height, top: -height * .17 }} />
        {expanded ? <svg className={styles.branchSupport} width={width} height="1" aria-hidden="true" data-perch-support={perch.id}
          data-support-from-x={from.x} data-support-from-y={from.y} data-support-to-x={to.x} data-support-to-y={to.y}>
          <path d={`M${from.x - foot.x + width / 2} ${from.y - foot.y}L${to.x - foot.x + width / 2} ${to.y - foot.y}`}
            opacity={focused.has(perch.id) ? .9 : .3} vectorEffect="non-scaling-stroke" />
        </svg> : <i className={styles.branchEdge} style={{ opacity: focused.has(perch.id) ? .85 : .2 }} />}
      </div>;
    })}
    {habitat.covers.flatMap(cover => {
      const living = !["rocks", "wreckage"].includes(cover.kind), canopy = cover.kind === "canopy";
      // Three thin rows preserve near/middle/far occlusion without putting the
      // entire cover footprint above every actor. No creature coordinate is read.
      const singleLane = expanded && scene.mode === "side";
      const rows = canopy || singleLane ? 1 : living ? 3 : 2, columns = canopy ? 1 : Math.max(2, Math.min(7, Math.ceil(cover.width / (living ? 72 : 125))));
      return Array.from({ length: rows * columns }, (_, index) => {
        const row = Math.floor(index / columns), column = index % columns;
        const point = { x: cover.x + (column + (canopy ? .5 : .42) + (row % 2) * .14) / columns * cover.width,
          y: singleLane ? scene.height / 2 : cover.y + (row + (canopy ? .72 : .5)) / rows * cover.height };
        const projected = reserveSceneProjectV2(scene, point, cover.minZ);
        const height = canopy ? cover.width * 1.1 * 328 / 392 : living ? (cover.kind === "fern" ? 85 : 104) + ((index * 13 + row * 7) % 25) : 100;
        const width = canopy ? cover.width * 1.1 : living ? height * (cover.kind === "reeds" ? 625 / 768 : 392 / 328) : Math.min(160, cover.width / columns * 1.65);
        const occludes = (singleLane || depth(point) > depth(field.player)) && Math.abs(projected.x - player.x) < width * .65
          && player.y > projected.y - height && player.y - 115 < projected.y;
        return <img key={`${cover.id}:${index}`} src={coverArt(cover)} alt="" draggable={false} className={styles.cover}
          data-reserve-cover={cover.id} data-cover-kind={cover.kind} data-cover-row={row} data-habitat-plane={plane(scene, point)}
          data-cover-occludes-player={occludes} data-cover-base-z={expanded ? cover.minZ : undefined} style={{ left: projected.x - width / 2, top: projected.y - height, width, height,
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
          <text x={end.x} y={end.y - 29} textAnchor="middle" style={expanded ? { fontSize: 10 / Math.max(.25, viewScale) } : undefined}
            data-canopy-link-direction={expanded ? reserveHuntHabitatLinkDirectionV2(scene, field.player, perch) : undefined}>
            {expanded && scene.mode !== "belt" ? reserveHuntHabitatLinkDirectionV2(scene, field.player, perch)
              : target.depth === "back" ? "ARRIÈRE" : target.depth === "front" ? "AVANT" : target.direction < 0 ? "GAUCHE" : "DROITE"}
          </text>
        </g>;
      })}
    </svg>}
  </>;
}
