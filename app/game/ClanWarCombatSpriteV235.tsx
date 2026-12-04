import { resolveCombatArtV235, combatFrameV235, type CombatMotionV235 } from "./systems/clanWarCombatArtV235";
import ClanWarUnitSprite from "./ClanWarUnitSprite";
import type { ClanWarUnitFacing } from "./systems/clanWarUnitSprites";

export default function ClanWarCombatSpriteV235({ unitId, facing, bodyHeight = 66, motion = "idle", actionSemantic, time = 0, label, decorative = false, className }: {
  unitId: string; facing: ClanWarUnitFacing; bodyHeight?: number; motion?: CombatMotionV235;
  actionSemantic?: string; time?: number; label?: string; decorative?: boolean; className?: string;
}) {
  const art = resolveCombatArtV235(unitId, facing, motion, actionSemantic);
  if (!art) return <ClanWarUnitSprite unitId={unitId} facing={facing} bodyHeight={bodyHeight} label={label} decorative={decorative} className={className}/>;
  const frame = combatFrameV235(art, time), scale = bodyHeight / art.referenceBodyHeight;
  return <svg className={className} width={frame.width * scale} height={frame.height * scale}
    viewBox={`0 0 ${frame.width} ${frame.height}`} preserveAspectRatio="xMidYMax meet" overflow="hidden"
    role={decorative ? undefined : "img"} aria-hidden={decorative || undefined} aria-label={decorative ? undefined : label}
    data-clan-war-unit={unitId} data-clan-war-facing={facing} data-clan-war-pose={art.motion} data-clan-war-source={frame.src}>
    <image href={frame.src} width={frame.width} height={frame.height}/>
  </svg>;
}
