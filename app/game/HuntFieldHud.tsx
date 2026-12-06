import { explorationMapSnapshot } from "./systems/explorationMap";
import { worldScreensFor } from "./worldScreens";
import { referenceBiomaskV62 } from "./biomaskCatalogueV62";
import { findBiomaskEdition } from "./biomaskEditions.ts";
import editionCells from "./data/fieldBiomaskCellsV214.json";
import { hunterMaskThumbnailPath } from "./hunterVisuals";
import { producedArsenalVisualFor } from "./producedArsenal";
import type { BiomaskId, HunterAppearance, MissionId, WeaponId } from "./types";
import type { AcheronSignalKind } from "./systems/acheronVacuum";
import type { TrophyRitualAction } from "./systems/trophyRitual";
import type { FieldEdgeHazard } from "./systems/worldBlueprints";
import styles from "./HuntFieldHud.module.css";

type FieldGlyph = "integrity" | "endurance" | "energy" | "mask-on" | "mask-off" |
  "cloak-on" | "cloak-off" | "chronometer" | "map-hunter" | "map-pin" | "medicomp" |
  `sentinel-${AcheronSignalKind | "clear"}` | `rite-${TrophyRitualAction}` |
  `target-${"searching" | "acquiring" | "locked" | "manual" | "jammed"}`;

export function HuntGlyph({ name, size = 20 }: { name: FieldGlyph; size?: number }) {
  return <span aria-hidden="true" data-field-glyph={name} className={styles.glyph}
    style={{ width: size, height: size, backgroundImage: `url(/game/hud/field/${name}.webp)` }} />;
}

type FieldPin = { x: number; label: string };

function FieldMinimap({ missionId, playerX, visits, pin }: {
  missionId: MissionId; playerX: number; visits: readonly string[]; pin: FieldPin | null;
}) {
  const map = explorationMapSnapshot(missionId, playerX, visits);
  const worldWidth = worldScreensFor(missionId).worldWidth;
  const pinRatio = pin && Math.max(0, Math.min(1, pin.x / worldWidth));
  return <div className={styles.map} role="img" data-field-minimap={missionId}
    aria-label={`Minicarte · ${map.currentScreenLabel} · ${map.visitedCount}/${map.totalCount} secteurs explorés${pin ? " · Repère : " + pin.label : ""}`}>
    <span className={styles.sectors} aria-hidden="true">
      {map.rooms.map(room => <span key={room.id} className={styles.sector}
        data-visited={room.visited} data-current={room.current}
        style={{ left: `${room.startRatio * 100}%`, width: `${(room.endRatio - room.startRatio) * 100}%` }} />)}
      <span className={styles.pointer} style={{ left: `${map.playerRatio * 100}%` }}>
        <HuntGlyph name="map-hunter" size={18} />
      </span>
      {pinRatio !== null && <span className={styles.pin} style={{ left: `${pinRatio * 100}%` }}>
        <HuntGlyph name="map-pin" size={17} />
      </span>}
    </span>
    <small>{map.currentScreenLabel}</small>
  </div>;
}

const fieldEditionCells: Readonly<Record<string, number>> = editionCells;

function FieldBiomask({ maskId }: { maskId: BiomaskId }) {
  const edition = findBiomaskEdition(maskId);
  const slot = fieldEditionCells[maskId];
  if (edition && slot !== undefined) {
    const page = String(Math.floor(slot / 32)).padStart(2, "0");
    const label = edition.label + " · " + edition.editionLabel;
    return <span className={styles.maskPortrait} data-field-mask={maskId} data-field-edition-slot={slot}
      role="img" aria-label={label} title={label} style={{
        backgroundImage: `url(/game/interface/v214/biomasks/page-${page}.webp)`,
        backgroundSize: "800% 400%", backgroundRepeat: "no-repeat",
        backgroundPosition: `${(slot % 8) * 100 / 7}% ${(Math.floor(slot / 8) % 4) * 100 / 3}%`,
      }} />;
  }
  const reference = referenceBiomaskV62(maskId);
  return <img className={styles.maskPortrait} alt="" width={32} height={32} data-field-mask={maskId}
    src={reference ? "/game/interface/v213/biomasks/" + reference.id + ".webp" : hunterMaskThumbnailPath(maskId)} />;
}

export function HuntFieldReadout({ classic, maskOn, maskId, cloaked, clock, missionId, playerX, visits, pin }: {
  classic: boolean; maskOn: boolean; maskId: BiomaskId | null; cloaked: boolean; clock: string;
  missionId: MissionId; playerX: number; visits: readonly string[]; pin: FieldPin | null;
}) {
  const visor = maskOn && maskId !== null;
  return <div className={styles.field} data-readout={classic ? "classic" : visor ? "biomask" : "wristcomp"}>
    <span className={styles.instrument}>{visor && maskId ? <FieldBiomask maskId={maskId} />
      : <HuntGlyph name="mask-off" size={26} />}
      {visor ? "Biomask actif" : maskId ? "Vision directe" : "Sans biomask"}</span>
    <span className={styles.instrument}><HuntGlyph name={cloaked ? "cloak-on" : "cloak-off"} size={24} />
      {cloaked ? "Camouflé" : "Visible"}</span>
    <span className={styles.clock} aria-label={`Durée de chasse : ${clock}`}>
      <HuntGlyph name="chronometer" size={22} />{clock}</span>
    {classic && <FieldMinimap missionId={missionId} playerX={playerX} visits={visits} pin={pin} />}
  </div>;
}


export function FrostedFieldEdge({ highContrast }: { highContrast: boolean }) {
  return <div className={styles.frost} data-hunt-whiteout-edge data-high-contrast={highContrast} aria-hidden="true">
    <i /><i /><i /><i />
  </div>;
}

const edgeArt = { "glass-storm": "silice", "rogue-wave": "embruns", "spore-cloud": "spores" } as const;

export function HuntFieldEdge({ kind, highContrast }: { kind: FieldEdgeHazard; highContrast: boolean }) {
  if (kind === "whiteout") return <FrostedFieldEdge highContrast={highContrast} />;
  return <div className={styles.weatherEdge} aria-hidden="true" data-field-hazard={kind}
    data-high-contrast={highContrast}
    style={{ backgroundImage: `url(/game/interface/v210/climat/${edgeArt[kind]}.webp)` }} />;
}

const HISTORICAL_HUNT_WEAPON_ICON_IDS: readonly WeaponId[] = [
  "wristblades", "combistick", "plasma-caster", "smart-disc", "yautja-bow",
];

export function HuntWeaponIcon({ id, shotLocked, appearance }: {
  id: WeaponId; shotLocked: boolean; appearance?: Pick<HunterAppearance, "producedArsenalSelections">;
}) {
  const produced = producedArsenalVisualFor(appearance ?? {}, id);
  const source = produced?.src ?? (HISTORICAL_HUNT_WEAPON_ICON_IDS.includes(id)
    ? `/game/interface/v209/climat/arme-${id}.webp` : undefined);
  return <span aria-hidden="true" data-hunt-weapon-icon={id} data-launch-locked={shotLocked}
    data-produced-asset={produced?.id} className={styles.weaponIcon}
    style={{ backgroundImage: source ? `url(${source})` : undefined }} />;
}
