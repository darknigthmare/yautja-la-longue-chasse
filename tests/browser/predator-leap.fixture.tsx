/** The production modular preview consumes the exact shared leap solver. */
import { useState } from "react";
import { createRoot } from "react-dom/client";
import { HunterRigPreview } from "../../app/game/HunterRigPreview";
import { solvePredatorLeapRig } from "../../app/game/hunterLeapPose";
import { defaultSave } from "../../app/game/save";
import type { HunterBodyMorphId, HunterAppearance } from "../../app/game/types";
import type { PredatorLeapState } from "../../app/game/systems/predatorLeap";

export const LEAP_REVIEW_MORPHS: HunterBodyMorphId[] = ["classic", "elder", "super", "feral", "huntress", "young"];
const phases: { label: string; state: PredatorLeapState; velocityY: number }[] = [
  { label: "Repos", state: { phase: "idle", charge: 0, elapsedSeconds: 0, requiresRelease: false }, velocityY: 0 },
  { label: "Préparation", state: { phase: "aim", charge: 1, elapsedSeconds: 0.65, requiresRelease: false }, velocityY: 0 },
  { label: "Impulsion", state: { phase: "flight", charge: 1, elapsedSeconds: 0.07, requiresRelease: false }, velocityY: -780 },
  { label: "En vol", state: { phase: "flight", charge: 1, elapsedSeconds: 0.4, requiresRelease: false }, velocityY: -40 },
  { label: "Réception", state: { phase: "land", charge: 1, elapsedSeconds: 0.04, requiresRelease: false }, velocityY: 0 },
];

export function LeapReviewRow({ morph, facing }: { morph: HunterBodyMorphId; facing: -1 | 1 }) {
  const save = defaultSave("2026-12-08T00:00:00Z");
  const appearance: HunterAppearance = { ...save.appearance, userVariant: undefined, bodyMorphId: morph, headStyleId: "reference",
    biomaskId: morph === "feral" ? "feral" : "jungle",
    piecesV146: { ...save.appearance.piecesV146,
      caster: { primary: "#42786c", secondary: "#263b42", accent: "#d2b279", light: "#ea6655" },
      wristblades: { primary: "#567479", secondary: "#263b42", accent: "#d2b279", light: null },
    },
  };
  return <section className="poses" data-leap-poses data-morph={morph} data-facing={facing}>
    {phases.map(({ label, state, velocityY }, index) => {
      const rigFrame = solvePredatorLeapRig({ pose: "idle", phase: 0, facing, verticalVelocity: velocityY }, state);
      return <figure key={label} data-leap-phase={state.phase} data-leap-index={index}>
        <div className="rig"><HunterRigPreview appearance={appearance} armorId="hunter"
          weaponIds={["plasma-caster", "wristblades", "combistick"]} gearIds={["motion-sensor"]}
          rigFrame={rigFrame} facing={facing} maskWorn bladesExtended={false} size="100%" style={{ height: "100%" }} />
          <div className="ground" aria-hidden /></div>
        <figcaption>{label}</figcaption>
      </figure>;
    })}
  </section>;
}
function Fixture() {
  const [morph, setMorph] = useState<HunterBodyMorphId>(() => {
    const requested = typeof window === "undefined" ? null : new URLSearchParams(window.location.search).get("morph");
    return LEAP_REVIEW_MORPHS.includes(requested as HunterBodyMorphId) ? requested as HunterBodyMorphId : "classic";
  });
  const [facing, setFacing] = useState<-1 | 1>(1);
  return <main><h1>Bond Yautja · personnage modulaire</h1>
    <p>Préparation, impulsion, repli et réception — pièces, pigments et équipement natifs.</p>
    <nav><label>Morphologie <select data-leap-morph value={morph} onChange={event => setMorph(event.target.value as HunterBodyMorphId)}>
      {LEAP_REVIEW_MORPHS.map(id => <option key={id}>{id}</option>)}</select></label>
      <button data-leap-facing onClick={() => setFacing(value => value === 1 ? -1 : 1)}>Changer de côté</button>
      <span>{facing === 1 ? "Droite" : "Gauche"}</span></nav>
    <LeapReviewRow morph={morph} facing={facing} />
    <footer>Étude de mouvement adaptée au moteur 2D ; aucun sprite PHG ou capture de mouvement PHG.</footer>
  </main>;
}
if (typeof document !== "undefined") createRoot(document.getElementById("root")!).render(<Fixture />);
