/** Native rig review: production components, matrices and campaign serializer. */
import { useState } from "react";
import { createRoot } from "react-dom/client";
import { HunterRigPreview } from "../../app/game/HunterRigPreview";
import HomeworldModularHunter from "../../app/game/HomeworldModularHunter";
import { HUNTER_ALLOWED_BUILDS_V180 } from "../../app/game/hunterCustomizationV180";
import { defaultSave, loadSave, writeSaveWithStatus } from "../../app/game/save";
import { PHG_CHROMATIC_MATERIALS_V113, normalizeHunterChromaticsV113 } from "../../app/game/hunterChromaticsV113";
import { normalizePieceColorsV146 } from "../../app/game/hunterPiecesV146";
import { Y_A_U_T_J_A_DECALS_V133 } from "../../app/game/yautjaDecalsV133";
import type { HunterBodyMorphId, HunterBodyBuildIdV180, ArmorId } from "../../app/game/types";
import type { HunterArmorPlateStyles } from "../../app/game/hunterArmorAppearance";
import type { HunterRigPose } from "../../app/game/hunterRig";

const KEY = "native-outfit-masters-20261206";
function Fixture() {
  const [save, setSave] = useState(() => localStorage.getItem(KEY) ? loadSave(localStorage, KEY) : defaultSave("2026-12-06T00:00:00Z"));
  const [pose, setPose] = useState<HunterRigPose>("idle");
  const [facing, setFacing] = useState<1 | -1>(1);
  const [mask, setMask] = useState(true);
  const [weapons, setWeapons] = useState(false);
  const [armorId, setArmorId] = useState<ArmorId>("hunter");
  const [surface, setSurface] = useState("native");
  const material = PHG_CHROMATIC_MATERIALS_V113.find(item => item.channel === "armor" && item.status === "integrated" && item.src);
  const decal = Y_A_U_T_J_A_DECALS_V133.find(item => item.zone === "armor");
  const appearance = { ...save.appearance, userVariant: undefined, headStyleId: "reference" as const, biomaskId: "jungle" as const,
    ...(surface === "pigment" ? { chromaticsV113: normalizeHunterChromaticsV113({ ...save.appearance.chromaticsV113, armorHex: "#607b8a", armorMaterialId: material?.id, armorDecalId: decal?.id }) } : {}),
    ...(surface === "zones" ? { piecesV146: normalizePieceColorsV146({ chest: { primary: "#6c7785", secondary: "#c6a76e", accent: "#9e3f40" },
      shoulder: { primary: "#6c7785", secondary: "#c6a76e", accent: "#9e3f40" }, shin: { primary: "#6c7785", secondary: "#c6a76e", accent: "#9e3f40" } }) } : {}),
  };
  const choose = (morph: HunterBodyMorphId, build: HunterBodyBuildIdV180) => {
    const next = { ...save, appearance: { ...appearance, presetId: "custom" as const, bodyMorphId: morph, bodyBuildIdV180: build } };
    if (writeSaveWithStatus(next, localStorage, KEY).persisted) setSave(loadSave(localStorage, KEY));
  };
  const plate = (slot: "chest" | "shoulder", value: string) => {
    const next = { ...save, appearance: { ...save.appearance, presetId: "custom" as const,
      armorPlateStyles: { ...save.appearance.armorPlateStyles, [slot]: value } as HunterArmorPlateStyles } };
    if (writeSaveWithStatus(next, localStorage, KEY).persisted) setSave(loadSave(localStorage, KEY));
  };
  return <main>
    <h1>Équipement des six gabarits natifs</h1>
    <div className="controls">
      <label>Gabarit <select data-native-morph value={appearance.bodyMorphId} onChange={event => choose(event.target.value as HunterBodyMorphId, "balanced")}>
        {Object.keys(HUNTER_ALLOWED_BUILDS_V180).map(id => <option key={id}>{id}</option>)}
      </select></label>
      <label>Corpulence <select data-native-build value={appearance.bodyBuildIdV180 ?? "balanced"} onChange={event => choose(appearance.bodyMorphId, event.target.value as HunterBodyBuildIdV180)}>
        {HUNTER_ALLOWED_BUILDS_V180[appearance.bodyMorphId].map(id => <option key={id}>{id}</option>)}
      </select></label>
      <label>Pose <select data-native-pose value={pose} onChange={event => setPose(event.target.value as HunterRigPose)}>
        {["idle", "run", "jump", "fall", "climb", "extract"].map(id => <option key={id}>{id}</option>)}
      </select></label>
      <button data-native-facing onClick={() => setFacing(value => value === 1 ? -1 : 1)}>Changer de côté</button>
      <label><input data-native-mask type="checkbox" checked={mask} onChange={event => setMask(event.target.checked)} />Masque</label>
      <label><input data-native-weapons type="checkbox" checked={weapons} onChange={event => setWeapons(event.target.checked)} />Armes</label>
      <label>Plastron <select data-native-chest value={save.appearance.armorPlateStyles?.chest ?? "chest-classic"} onChange={event => plate("chest", event.target.value)}>
        {["classic", "city", "avp", "super"].map(style => <option key={style} value={`chest-${style}`}>{style}</option>)}
      </select></label>
      <label>Épaulière <select data-native-shoulder value={save.appearance.armorPlateStyles?.shoulder ?? "shoulder-classic"} onChange={event => plate("shoulder", event.target.value)}>
        {["classic", "avp", "super", "feral"].map(style => <option key={style} value={`shoulder-${style}`}>{style}</option>)}
      </select></label>
      <label>Tenue <select data-native-armor value={armorId} onChange={event => setArmorId(event.target.value as ArmorId)}>
        {["scout", "hunter", "berserker"].map(id => <option key={id}>{id}</option>)}
      </select></label>
      <label>Surface <select data-native-surface value={surface} onChange={event => setSurface(event.target.value)}>
        {["native", "pigment", "zones"].map(id => <option key={id}>{id}</option>)}
      </select></label>
    </div>
    <div className="columns">
      <section><h2>Rig animé · comparaison de corpulence</h2><div data-native-preview className="rig">
        <HunterRigPreview appearance={appearance} armorId={armorId} weaponIds={weapons ? ["wristblades", "plasma-caster", "combistick"] : []}
          gearIds={[]} previewBodyBuildV186 framing="contain" size="100%" pose={pose} phase={pose === "idle" ? 0 : .34}
          facing={facing} speed={pose === "run" ? 240 : 0} verticalVelocity={pose === "fall" ? 400 : 0}
          extractionProgress={pose === "extract" ? .5 : 0} maskWorn={mask} bladesExtended heavyWearV146={surface === "zones" ? { chest: 2, shoulder: 1, shin: 2 } : undefined} />
      </div></section>
      <section><h2>Monde natal · corps d’origine au repos</h2><div data-native-homeworld className="rig">
        <HomeworldModularHunter morphId={appearance.bodyMorphId} dreadStyleId={appearance.dreadStyleId}
          appearance={{ ...appearance, biomaskId: mask ? appearance.biomaskId : null }}
          showArmor armorId={armorId} hasWristblades={weapons}
          style={{ position: "absolute", left: "10%", top: "5%", width: "80%", aspectRatio: "2 / 3", transform: `scaleX(${facing})` }} />
      </div></section>
    </div>
    <output hidden data-native-state>{JSON.stringify({ morph: appearance.bodyMorphId, build: appearance.bodyBuildIdV180 ?? "balanced", pose, facing, mask, weapons,
      chest: appearance.armorPlateStyles?.chest ?? "chest-classic", shoulder: appearance.armorPlateStyles?.shoulder ?? "shoulder-classic", armorId, surface })}</output>
  </main>;
}
createRoot(document.getElementById("root")!).render(<Fixture />);
