/** Focused harness for the production Pit component and the exact combat renderer. */
import { useMemo, useState } from "react";
import { createRoot } from "react-dom/client";
import PitCanvas from "../../app/game/PitCanvas";
import { createPitPersonalFighterV147 } from "../../app/game/systems/pitPersonalFighterV147";
import { normalizeControlBindings } from "../../app/game/systems/controlBindings";
import { pitPersonalAppearance } from "../../app/game/pitPersonalFighterArt";
import { USER_HUNTER_VARIANTS } from "../../app/game/userHunterVariants";
export * from "../../app/game/pitPersonalFighterRenderingV147";
export * from "../../app/game/pitPersonalFighterArt";
export * from "../../app/game/userHunterVariants";
export * from "../../app/game/userHunterColors";
export * from "../../app/game/hunterRig";
export * from "../../app/game/hunterChromaticsV113";
export * from "../../app/game/producedArsenal";
export { createPitCombatState, serializePitCombat, PIT_ARENAS, PIT_FIGHTERS } from "../../app/game/systems/pitCombat";
export * from "../../app/game/pitFinisherRenderingV80";
export * from "../../app/game/systems/pitFinishersV80";

const controls = normalizeControlBindings(undefined).bindings;
function Fixture() {
  const [appearance, setAppearance] = useState(() => pitPersonalAppearance({
    userVariant: { variantId: "series03-black-panther-horned-leader", partOverrides: {} },
    piecesV146: { skin: { primary: "#789847", secondary: null, accent: null, light: null },
      chest: { primary: "#c45934", secondary: null, accent: null, light: null } },
  }));
  const [live, setLive] = useState(new URL(location.href).searchParams.has("live"));
  const personal = useMemo(() => createPitPersonalFighterV147({ hunterName: "Chasseur de vérification",
    appearance, appearanceSource: "campaign", outfitName: null,
    loadout: { armorId: "hunter" as const, weaponIds: ["wristblades" as const, "plasma-caster" as const], gearIds: [] } }), [appearance]);
  return <main>
    <header className="fixture-controls"><h1>THE PIT · apparence personnelle</h1>
      <label>Variante <select data-qa-variant value={appearance.userVariant?.variantId ?? "native"} onChange={event => {
        const id = event.target.value;
        setAppearance(current => ({ ...current, userVariant: id === "native" ? undefined : { variantId: id, partOverrides: {} } }));
      }}><option value="native">Corps natif</option>{USER_HUNTER_VARIANTS.map(variant => <option key={variant.id} value={variant.id}>{variant.name}</option>)}</select></label>
      <button data-qa-blue onClick={() => setAppearance(current => ({ ...current, piecesV146: { ...current.piecesV146,
        chest: { primary: "#3669d0", secondary: "#132458", accent: "#d8eaf7", light: null } } }))}>Plastron bleu</button>
      <button data-qa-live onClick={() => setLive(value => !value)}>{live ? "Fermer le duel" : "Ouvrir THE PIT"}</button>
    </header>
    {live ? <PitCanvas key="production-pit" controlBindings={controls} highContrast={false} reducedGore screenShake={false}
      personalFighterV147={personal} onExit={() => setLive(false)} /> : <section id="pixel-plates" aria-label="Contrôles pixels" />}
    <output hidden data-qa-appearance>{JSON.stringify(appearance)}</output>
  </main>;
}
createRoot(document.querySelector("#root")!).render(<Fixture />);
