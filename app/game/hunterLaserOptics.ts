import { maskOriginForCustomizationV135, normalizeHunterChromaticsV113 } from "./hunterChromaticsV113.ts";
import { normalizeHexV146 } from "./hunterPiecesV146.ts";
import { relativeBoneMatrix, solveHunterRig, transformPoint, type HunterRigFrame, type RigPoint } from "./hunterRig.ts";
import socketData from "./data/biomaskSocket.json" with { type: "json" };
import { hunterMaskFitV1 } from "./hunterVisuals.ts";
import type { BiomaskFitProfilesV1 } from "./biomaskFitProfilesV1.ts";
import type { BiomaskId, HunterBodyMorphId, HunterAppearance, LaserColorId } from "./types";

export const HUNTER_LASER_SPECTRA = [
  { id: "crimson", label: "Rouge classique", detail: "Triple pointeur classique", swatch: "#ff302a" },
  { id: "electric", label: "Bleu électrique", detail: "Optique de poursuite", swatch: "#2989ff" },
  { id: "amber", label: "Ambre", detail: "Spectre des anciens", swatch: "#ffb12b" },
  { id: "violet", label: "Violet", detail: "Spectre nocturne", swatch: "#b847ff" },
  { id: "cyan", label: "Cryo-cyan", detail: "Contraste des mondes glacés", swatch: "#40efff" },
] as const satisfies readonly { id: LaserColorId; label: string; detail: string; swatch: string }[];

type LaserAppearance = Pick<HunterAppearance, "laserColorId" | "lightsV146">;

export function hunterLaserSpectrum(appearance: LaserAppearance) {
  return HUNTER_LASER_SPECTRA.find(item => item.id === appearance.laserColorId) ?? HUNTER_LASER_SPECTRA[0];
}

export function customHunterLaserHex(appearance: LaserAppearance): string | null {
  return normalizeHexV146(appearance.lightsV146?.laser);
}

export function hunterLaserHex(appearance: LaserAppearance): string {
  return customHunterLaserHex(appearance) ?? hunterLaserSpectrum(appearance).swatch;
}

export function setHunterLaserAppearance(
  appearance: HunterAppearance, spectrum: LaserColorId, custom: string | null,
): HunterAppearance {
  const lights = { ...appearance.lightsV146 };
  const hex = normalizeHexV146(custom);
  if (hex) lights.laser = hex;
  else delete lights.laser;
  const chromaticsV113 = normalizeHunterChromaticsV113(appearance.chromaticsV113);
  chromaticsV113.maskOriginId = maskOriginForCustomizationV135(appearance);
  return { ...appearance, presetId: "custom", chromaticsV113, laserColorId: spectrum, lightsV146: lights };
}

/** Observer-facing sockets on the tracked, registered mask layers in the 256×384 rig.
 * The small common housing serves project masks whose illustration has no dedicated optic plate. */
const MASK_LASER_SOCKETS: Partial<Record<BiomaskId, RigPoint>> = {
  jungle: { x: 130, y: 57 },
  city: { x: 126, y: 55 },
  scar: { x: 127, y: 57 },
  celtic: { x: 129, y: 60 },
  chopper: { x: 132, y: 57 },
  wolf: { x: 126, y: 54 },
  feral: { x: 131, y: 48 },
  boar: { x: 125, y: 56 },
  snake: { x: 123, y: 60 },
  falconer: { x: 125, y: 58 },
  berserker: { x: 129, y: 56 },
  fugitive: { x: 123, y: 59 },
  dek: { x: 125, y: 55 },
  enforcer: { x: 120, y: 54 },
  "clan-voile-argent": { x: 169, y: 58 },
  "clan-cuivre-remparts": { x: 139, y: 61 },
  "clan-entrelacs-forge": { x: 131, y: 54 },
  "clan-os-grave": { x: 134, y: 51 },
  "clan-cendre-balafree": { x: 135, y: 55 },
  "clan-arete-acier": { x: 135, y: 52 },
  "clan-veilleur-cendres": { x: 135, y: 56 },
  "clan-carapace-sombre": { x: 132, y: 56 },
  "clan-filigrane-cuivre": { x: 133, y: 58 },
  "clan-patine-dunes": { x: 133, y: 57 },
  "clan-gardien-ivoire": { x: 133, y: 53 },
};

const BIND_FRAME = solveHunterRig({ pose: "idle", facing: 1, phase: 0 });
const PORT_OFFSETS = [{ x: 0, y: -1.5 }, { x: -1.6, y: 1.2 }, { x: 1.6, y: 1.2 }] as const;
const RETICLE_OFFSETS = [{ x: 0, y: -8 }, { x: -7, y: 5 }, { x: 7, y: 5 }] as const;

type LaserPorts = readonly [RigPoint, RigPoint, RigPoint];

const fittedEmitters: Partial<Record<BiomaskId, readonly number[]>> = socketData.emitters;
export function hunterLaserEmitter(
  frame: HunterRigFrame, maskId: BiomaskId, morphId?: HunterBodyMorphId,
  headStyleId: "reference" | "legacy-clan" = "reference",
  profiles?: BiomaskFitProfilesV1,
): LaserPorts {
  const socket = MASK_LASER_SOCKETS[maskId] ?? { x: 126, y: 56 };
  const head = relativeBoneMatrix(frame, BIND_FRAME, "head");
  const mark = fittedEmitters[maskId];
  const socketSet = headStyleId === "legacy-clan" ? socketData.clan : socketData.reference;
  const [baseX, baseY] = socketData.reference.classic;
  const [targetX, targetY, scaleX, scaleY = scaleX] = morphId ? socketSet[morphId] : socketData.reference.classic;
  const origin = morphId && mark ? { x: mark[0], y: mark[1] } : socket;
  const fit = morphId ? hunterMaskFitV1({ biomaskId: maskId, bodyMorphId: morphId,
    headStyleId, biomaskFitsV1: profiles }).matrix : null;
  const port = ({ x, y }: RigPoint) => {
    const point = {
      x: targetX + (origin.x + x - baseX) * scaleX,
      y: targetY + (origin.y + y - baseY) * scaleY,
    };
    return transformPoint(head, fit ? transformPoint(fit, point) : point);
  };
  return [port(PORT_OFFSETS[0]), port(PORT_OFFSETS[1]), port(PORT_OFFSETS[2])];
}

export function hunterLaserRays(origins: LaserPorts, target: RigPoint) {
  return RETICLE_OFFSETS.map((offset, index) => ({
    origin: origins[index], point: { x: target.x + offset.x, y: target.y + offset.y },
  }));
}
