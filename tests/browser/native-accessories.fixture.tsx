/** Real DOM consumers and the production Canvas layer painter, isolated from campaign progression. */
import { useEffect, useRef, useState } from "react";
import { createRoot } from "react-dom/client";
import { HunterRigPreview } from "../../app/game/HunterRigPreview";
import HomeworldModularHunter from "../../app/game/HomeworldModularHunter";
import { defaultSave, loadSave, writeSaveWithStatus } from "../../app/game/save";
import { HUNTER_EQUIPMENT_V3, HUNTER_GAUNTLET_HINGE, hunterWristbladeRegistrationMatrix } from "../../app/game/hunterVisuals";
import { gauntletFrontArmMatrixV145, gauntletRigColorsV139, gauntletRigSpriteV139 } from "../../app/game/systems/gauntletRigSpritesV139";
import { hunterNativeAccessoryAsset, loadHunterNativeAccessory } from "../../app/game/hunterNativeAccessories";
import { pieceCanvasSourceV148 } from "../../app/game/hunterPieceZonesV148";
import { solveHunterRig } from "../../app/game/hunterRig";
import type { HunterBodyMorphId, HunterAppearance } from "../../app/game/types";
import type { HunterRigPose } from "../../app/game/hunterRig";
// The QA builder extracts this exact function from HuntCanvas; no alternate painter.
// @ts-expect-error Virtual module is supplied by scripts/qa-native-accessories.mjs.
import { drawRegisteredLayer } from "native-accessory-canvas";

const KEY = "native-accessories-proof-20261206";
const morphs: HunterBodyMorphId[] = ["classic", "elder", "super", "feral", "huntress", "young"];
const loadImage = (src: string): Promise<HTMLImageElement | null> => new Promise(resolve => {
  const image = new Image(); image.onload = () => resolve(image); image.onerror = () => resolve(null); image.src = src;
});
function AccessoryCanvas({ appearance, pose, facing, open, extended, model, equipped }: {
  appearance: HunterAppearance; pose: HunterRigPose; facing: 1 | -1; open: boolean; extended: boolean; model: string; equipped: boolean;
}) {
  const ref = useRef<HTMLCanvasElement>(null), [result, setResult] = useState<object | null>(null);
  useEffect(() => {
    let alive = true;
    void (async () => {
      const morph = appearance.bodyMorphId, context = ref.current?.getContext("2d");
      if (!context) return;
      const frame = solveHunterRig({ pose, facing, phase: pose === "idle" ? 0 : .37, aimAngle: facing > 0 ? -.3 : Math.PI + .3,
        speed: pose === "run" ? 240 : 0, verticalVelocity: pose === "fall" ? 400 : 0 });
      const livery = gauntletRigColorsV139(appearance);
      const items = [
        ...["base", "lid"].map(part => ({ key: `gauntlet-${part}`, source: gauntletRigSpriteV139(model, part as "base" | "lid", livery),
          bone: "armFrontLower", options: { registration: gauntletFrontArmMatrixV145(morph, true),
            ...(part === "lid" ? { pivot: HUNTER_GAUNTLET_HINGE, rotation: open ? -1.12 : 0 } : {}) } })),
        ...(equipped ? [
          ...["blade-housing", "blades"].map(key => ({ key, source: hunterNativeAccessoryAsset(morph, key as "blades" | "blade-housing").source,
            bone: "armBackLower", options: { registration: hunterWristbladeRegistrationMatrix(morph),
              ...(key === "blades" ? { translateX: extended ? 0 : -46, alpha: extended ? 1 : 0 } : {}),
              pieceTint: { appearance, piece: "wristblades" } } })),
          ...Object.keys(HUNTER_EQUIPMENT_V3.plasma).filter(key => key !== "laser").map(key => {
            const asset = hunterNativeAccessoryAsset(morph, `caster-${key}` as "caster-mount");
            return { key: asset.key, source: asset.source, bone: asset.bone, options: { pieceTint: { appearance, piece: "caster" } } };
          }),
        ] : []),
      ];
      const images = await Promise.all(items.map(item => loadHunterNativeAccessory(morph, item.source, loadImage)));
      if (!alive) return;
      context.clearRect(0, 0, 256, 384);
      items.forEach((item, index) => drawRegisteredLayer(context, images[index], frame, item.bone, item.options));
      // Reconstruct the real compact mask on the canonical canvas, then require
      // V148 recolouring to preserve alpha at every pixel, including margins.
      const alphaChecks = [];
      for (const key of ["blade-housing", "caster-cannon"] as const) {
        const asset = hunterNativeAccessoryAsset(morph, key), image = await loadImage(asset.src);
        if (!image) throw Error(`Missing ${asset.src}`);
        const plate = document.createElement("canvas"); plate.width = 256; plate.height = 384;
        const ctx = plate.getContext("2d", { willReadFrequently: true })!;
        const p = asset.placement; ctx.drawImage(image, p.x, p.y, p.width, p.height);
        const original = ctx.getImageData(0, 0, 256, 384).data;
        const zoned = pieceCanvasSourceV148(image, { primary: "#d45c3d", secondary: "#214b68", accent: "#dcd49f", light: null }, p)!;
        const colored = zoned.getContext("2d")!.getImageData(0, 0, 256, 384).data;
        let alphaMismatch = 0, rgbChanged = 0;
        for (let i = 0; i < original.length; i += 4) {
          if (original[i + 3] !== colored[i + 3]) alphaMismatch++;
          if (original[i + 3] && (original[i] !== colored[i] || original[i + 1] !== colored[i + 1] || original[i + 2] !== colored[i + 2])) rgbChanged++;
        }
        alphaChecks.push({ key, alphaMismatch, rgbChanged });
      }
      if (alive) setResult({ morph, pose, facing, open, extended, model, equipped, zones: !!appearance.piecesV146?.caster?.primary,
        loaded: images.every(Boolean), sources: images.map(image => image?.src), alphaChecks });
    })();
    return () => { alive = false; };
  }, [appearance, pose, facing, open, extended, model, equipped]);
  return <><canvas ref={ref} width={256} height={384} data-accessory-canvas /><output hidden data-canvas-state>{JSON.stringify(result)}</output></>;
}
function Fixture() {
  const [save, setSave] = useState(() => localStorage.getItem(KEY) ? loadSave(localStorage, KEY) : defaultSave("2026-12-06T00:00:00Z"));
  const [pose, setPose] = useState<HunterRigPose>("idle"), [facing, setFacing] = useState<1 | -1>(1);
  const [open, setOpen] = useState(false), [extended, setExtended] = useState(true), [equipped, setEquipped] = useState(true);
  const [zones, setZones] = useState(false), [model, setModel] = useState("jungle-hunter");
  const appearance: HunterAppearance = { ...save.appearance, userVariant: undefined, headStyleId: "reference", biomaskId: "jungle",
    trophyAdornmentId: "skull-spine", ...(zones ? { piecesV146: {
      caster: { primary: "#d45c3d", secondary: "#214b68", accent: "#dcd49f", light: null },
      wristblades: { primary: "#468f7c", secondary: "#313b52", accent: "#dcd49f", light: null },
      gauntlet: { primary: "#8e443c", secondary: "#648b9e", accent: "#d5bb78", light: "#7af1d5" },
    } } : {}) };
  const weapons = equipped ? ["wristblades", "plasma-caster", "combistick"] as const : [];
  const gear = equipped ? ["netgun", "motion-sensor"] as const : [];
  const choose = (morph: HunterBodyMorphId) => {
    const next = { ...save, appearance: { ...save.appearance, bodyMorphId: morph } };
    if (writeSaveWithStatus(next, localStorage, KEY).persisted) setSave(loadSave(localStorage, KEY));
  };
  return <main><h1>Accessoires natifs — rendu réel et contrôle d’ancrage</h1><div className="controls">
    <label>Gabarit <select data-morph value={appearance.bodyMorphId} onChange={event => choose(event.target.value as HunterBodyMorphId)}>{morphs.map(morph => <option key={morph}>{morph}</option>)}</select></label>
    <label>Pose <select data-pose value={pose} onChange={event => setPose(event.target.value as HunterRigPose)}>{["idle", "run", "climb"].map(value => <option key={value}>{value}</option>)}</select></label>
    <label>Gantelet <select data-model value={model} onChange={event => setModel(event.target.value)}>{["jungle-hunter", "wolf"].map(value => <option key={value}>{value}</option>)}</select></label>
    <button data-facing onClick={() => setFacing(value => value === 1 ? -1 : 1)}>Changer de côté</button>
    <label><input data-open type="checkbox" checked={open} onChange={event => setOpen(event.target.checked)} />Ouvert</label>
    <label><input data-extended type="checkbox" checked={extended} onChange={event => setExtended(event.target.checked)} />Lames sorties</label>
    <label><input data-zones type="checkbox" checked={zones} onChange={event => setZones(event.target.checked)} />Couleurs</label>
    <label><input data-equipped type="checkbox" checked={equipped} onChange={event => setEquipped(event.target.checked)} />Équipé</label>
  </div><div className="columns">
    <section><h2>Aperçu articulé</h2><div className="rig" data-preview><HunterRigPreview appearance={appearance} armorId="hunter" weaponIds={weapons} gearIds={gear}
      gauntletVariantId={model} gauntletOpen={open} bladesExtended={extended} pose={pose} phase={pose === "idle" ? 0 : .37} facing={facing}
      speed={pose === "run" ? 240 : 0} size="100%" style={{ height: "100%" }} /></div></section>
    <section><h2>Monde natal · joueur équipé</h2><div className="rig" data-homeworld style={{ transform: `scaleX(${facing})` }}>
      <HomeworldModularHunter morphId={appearance.bodyMorphId} dreadStyleId={appearance.dreadStyleId} appearance={appearance} showArmor
        armorId="hunter" weaponIds={weapons} gearIds={gear} gauntletVariantId={model} motionPhase={.37} speed={pose === "run" ? 240 : 0}
        style={{ position: "absolute", inset: 0, width: "100%", height: "100%" }} /></div></section>
    <section><h2>Référence statique · même cadre</h2><div className="rig" data-static style={{ transform: `scaleX(${facing})` }}>
      <HomeworldModularHunter morphId={appearance.bodyMorphId} dreadStyleId={appearance.dreadStyleId} appearance={appearance} showArmor
        armorId="hunter" gauntletVariantId={model} hasWristblades={equipped} style={{ position: "absolute", inset: 0, width: "100%", height: "100%" }} /></div></section>
    <section><h2>Canvas · couches accessoires</h2><div className="rig" data-canvas><AccessoryCanvas appearance={appearance} pose={pose} facing={facing} open={open}
      extended={extended} model={model} equipped={equipped} /></div></section>
  </div><output hidden data-state>{JSON.stringify({ morph: appearance.bodyMorphId, pose, facing, open, extended, zones, model, equipped })}</output></main>;
}
createRoot(document.getElementById("root")!).render(<Fixture />);
