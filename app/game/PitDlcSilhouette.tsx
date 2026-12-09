import { useId } from "react";
import { getPitDlcPack } from "./systems/pitDlcCatalogue";
import atlas from "./data/pitDlcSilhouetteAtlas.json";
import styles from "./PitSelectionFlow.module.css";

const cells = new Map(atlas.fighters.map((id, index) => [id, index]));

/** The selection can render each locked pose using only core artwork. */
export default function PitDlcSilhouette({ fighterId, stage = false }: { fighterId?: string; stage?: boolean }) {
  const human = fighterId && getPitDlcPack(fighterId)?.silhouetteKind === "human";
  const index = !stage && fighterId ? cells.get(fighterId) : undefined;
  const clipId = useId();
  const x = index === undefined ? 0 : index % atlas.columns * atlas.cellWidth;
  const y = index === undefined ? 0 : Math.floor(index / atlas.columns) * atlas.cellHeight;
  return <span className={styles.dlcSilhouette} data-pit-dlc-silhouette={stage ? "stage" : human ? "human" : "yautja"} aria-hidden="true">
    {stage ? <svg viewBox="0 0 240 135" focusable="false">
      <path d="M0 106 31 78 48 90 68 49 91 80 117 47 137 69 161 30 181 77 204 56 240 106V135H0Z" />
      <path d="M40 103V73H58V103M191 102V70H208V102M98 100V65H140V100" />
    </svg> : index !== undefined ? <svg viewBox={`${x} ${y} ${atlas.cellWidth} ${atlas.cellHeight}`} data-pit-dlc-pose={fighterId} focusable="false">
      <defs><clipPath id={clipId}><rect x={x} y={y} width={atlas.cellWidth} height={atlas.cellHeight} /></clipPath></defs>
      <image clipPath={`url(#${clipId})`} href="/game/interface/the-pit/silhouettes.webp" width={atlas.columns * atlas.cellWidth} height={atlas.rows * atlas.cellHeight} />
    </svg> : human ? <svg viewBox="0 0 120 170" focusable="false">
      <path d="M49 18Q61 8 73 21L70 39 64 46 68 52 84 58 89 82 112 79 115 90 89 96 77 82 72 108 85 151 80 162 66 161 55 122 46 144 48 161H29L29 147 40 108 36 79 26 108 14 103 26 63 45 52 52 46 45 38Z" />
      <path d="M101 75H116V81H101Z" />
    </svg> : <svg viewBox="0 0 120 170" focusable="false">
      <path d="M44 14 55 8 69 9 79 17 85 31 80 42 72 49 72 55 88 61 94 85 115 76 119 88 98 103 84 101 78 91 74 111 84 147 92 156 90 164 71 164 61 125 52 142 52 160 29 163 27 155 37 144 43 113 36 91 26 105 7 102 3 92 21 90 27 66 46 56 47 48 39 40 36 27Z" />
      <path d="M40 23 31 51 36 72 42 59 44 35M46 19 39 64 46 72 49 43M76 20 94 45 88 64 80 42M80 24 103 49 99 70 92 55 79 36M31 80 7 64 2 69 27 94M29 86 3 76 0 83 28 101" />
    </svg>}
  </span>;
}
