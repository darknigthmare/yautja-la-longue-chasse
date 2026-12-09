/** V258 proof: actual HuntCanvas loader/retry, and disclosed render-only copies
 * using its real treatment/rig/body renderer. No campaign progress is asserted. */
import { useState } from "react";
import { createRoot } from "react-dom/client";
import HuntCanvas from "../../app/game/HuntCanvas";
import { defaultSave } from "../../app/game/save";
import { MISSION_BY_ID } from "../../app/game/data";
import { selectUserHunterVariant } from "../../app/game/userHunterVariants";
import { FERAL_MEDICAL_V257, selectFeralMedicalV257, feralMedicalImagesReadyV257, sampleFeralMedicalUseV257 } from "../../app/game/hunterFeralMedicalV257";
import { poseFeralMedicalV257 } from "../../app/game/hunterFeralMedicalPoseV257";
import { createHuntMeleeState } from "../../app/game/systems/huntMeleeCombat";
import { MEDICOMP_PHASE_SECONDS_V270 } from "../../app/game/systems/medicompPresentationV270";
import type { HunterAppearance } from "../../app/game/types";

const save = defaultSave("2026-12-09T00:00:00.000Z"), body = new URL(location.href).searchParams.get("body") ?? "classic";
let appearance: HunterAppearance = { ...save.appearance, bodyMorphId: "classic", userVariant: undefined,
  trophyAdornmentId: "none" as const, biomaskId: null };
if (FERAL_MEDICAL_V257.nativeOwners.includes(body)) appearance.bodyMorphId = body as typeof appearance.bodyMorphId;
else appearance = selectUserHunterVariant(appearance, body);
appearance = selectFeralMedicalV257(appearance, FERAL_MEDICAL_V257.referenceId);
const loadout = { ...save.loadout, weaponIds: ["wristblades", "combistick"] as typeof save.loadout.weaponIds, gearIds: [] };
const audit: { handle?: any; generation: number } = { generation: 0 };
const clone = (value: unknown) => structuredClone(value);
Object.assign(window, {
  __onFeralMedicalHuntV258(handle: unknown) { audit.handle = handle; audit.generation += 1; },
  feralMedicalQA: {
    state() {
      const handle = audit.handle; if (!handle) return null;
      const game = handle.game;
      return clone({ generation: audit.generation, loaded: handle.loaded, alive: handle.alive, elapsed: game.elapsed,
        health: game.player.health, charges: game.player.medicomps, treatment: game.player.medicompTreatment ?? null,
        ready: feralMedicalImagesReadyV257(appearance, handle.assets.hunterProducedArsenal), appearance, loadout });
    },
    render(phase: "preparation" | "application" | "idle" | "interrupted" | "climb", progress = .4, facing: -1 | 1 = 1) {
      const handle = audit.handle; if (!handle?.loaded) throw Error("Real HuntCanvas assets must finish loading first");
      const staged = clone(handle.game) as any;
      Object.assign(staged, { phase: "target", elapsed: 10, trophyExtracting: false, trophyVictory: null,
        trophyCarried: false, trophyClaim: null, projectiles: [], riteMenuCorpseId: null });
      Object.assign(staged.player, { health: 50, maxHealth: 100, x: 200, y: 112, width: 144, height: 600, facing,
        grounded: true, climbing: phase === "climb", canopySwing: null, velocityX: 0, velocityY: 0,
        aiming: false, maskOn: false, activeWeaponSlot: 0, weaponCooldown: 0, gauntletOpen: 0,
        melee: createHuntMeleeState(), bladeExtension: 0, medicompTreatment: phase === "idle" ? undefined : {
          phase: phase === "preparation" ? "preparation" : "application",
          remainingSeconds: MEDICOMP_PHASE_SECONDS_V270[phase === "preparation" ? "preparation" : "application"] * (1 - progress),
          interrupted: phase === "interrupted",
        } });
      staged.huntRites.operation = null; staged.huntRites.carryingCorpseId = null;
      if (staged.fieldGadgetsV1) staged.fieldGadgetsV1.operation = null;
      if (phase === "climb") handle.native.interruptPlayerMedicomp(staged);
      const a = document.querySelector<HTMLCanvasElement>("[data-proof-opaque]")!, b = document.querySelector<HTMLCanvasElement>("[data-proof-cloak]")!;
      const drawn: string[] = [];
      for (const [canvas, alpha] of [[a, 1], [b, .27]] as const) {
        const context = canvas.getContext("2d")!; context.clearRect(0, 0, canvas.width, canvas.height);
        const original = context.drawImage.bind(context);
        if (alpha === 1) context.drawImage = ((image: CanvasImageSource, ...args: number[]) => {
          if ("src" in image && typeof image.src === "string") drawn.push(image.src);
          (original as (...args: unknown[]) => void)(image, ...args);
        }) as typeof context.drawImage;
        try { handle.native.drawHunterLayered(context, staged, loadout, appearance, handle.assets, alpha, false); }
        finally { context.drawImage = original; }
      }
      const left = a.getContext("2d")!.getImageData(0, 0, a.width, a.height).data;
      const right = b.getContext("2d")!.getImageData(0, 0, b.width, b.height).data;
      let pixels = 0, alphaError = 0, opaquePixels = 0, ghostPixels = 0;
      for (let i = 3; i < left.length; i += 4) {
        if (left[i]) { pixels += 1; alphaError = Math.max(alphaError, Math.abs(right[i] - Math.round(left[i] * .27))); }
        if (left[i] >= 250) opaquePixels += 1;
        if (!left[i] && right[i]) ghostPixels += 1;
      }
      const use = handle.native.huntFeralMedicalUseV257(staged);
      const frame = handle.native.solvePlayerRigFrame(staged, staged.player, undefined, undefined, appearance);
      const assembly = use && feralMedicalImagesReadyV257(appearance, handle.assets.hunterProducedArsenal)
        ? poseFeralMedicalV257(appearance, frame, sampleFeralMedicalUseV257(staged.player.medicompTreatment)) : null;
      document.querySelector("[data-proof-description]")!.textContent = `${body} · ${phase} ${progress} · ${facing === 1 ? "droite" : "gauche"}`;
      return { body, phase, progress, facing, pixels, opaquePixels, alphaError, ghostPixels,
        toolDrawn: drawn.some(src => src.includes("feral-camo-medical-device.png")),
        handDrawn: drawn.find(src => src.includes("mounted-grip-hands")) ?? null,
        contact: assembly ? { hand: assembly.hand.asset.id, grip: assembly.contact, application: assembly.application,
          target: assembly.target, reach: assembly.reach, visibility: assembly.visibility } : null };
    },
  },
});

function Fixture() {
  const [generation, setGeneration] = useState(0);
  return <>
    <h1>Dispositif médical Feral · vérification V258</h1>
    <p>Chargement réel de HuntCanvas et copies de rendu déclarées. Geste de jeu interprété, sans certification artistique 1:1.</p>
    <button data-remount onClick={() => setGeneration(value => value + 1)}>Recréer les images de la chasse</button>
    <section data-proof><h2 data-proof-description>Copie de rendu</h2><div className="proof-images">
      <figure><figcaption>Opaque</figcaption><canvas data-proof-opaque width={800} height={840}/></figure>
      <figure><figcaption>Camouflage à 0,27</figcaption><canvas data-proof-cloak width={800} height={840}/></figure>
    </div></section>
    <HuntCanvas key={generation} mission={MISSION_BY_ID["jungle-vey"]} encounterRun={0} loadout={loadout} inventory={save.inventory}
      appearance={appearance} difficulty="hunter" reducedGore={true} screenShake={false} highContrastVision={false}
      explorationProgress={save.exploration} onFinish={() => undefined} onAbort={() => undefined}/>
  </>;
}
createRoot(document.getElementById("root")!).render(<Fixture/>);
