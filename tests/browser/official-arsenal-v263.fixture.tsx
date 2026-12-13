import { useState } from "react";
import { createRoot } from "react-dom/client";
import HunterPieceForgeV146, { type CustomizationApplyV146 } from "../../app/game/HunterPieceForgeV146";
import { HunterRigPreview } from "../../app/game/HunterRigPreview";
import { hunterOfficialArsenalLinksV251 } from "../../app/game/hunterOfficialArsenalLinksV251";
import { applyHunterMorphologyProfileV185 } from "../../app/game/hunterMorphologyProfilesV185";
import { HUNTER_OFFICIAL_WORKSHOP_VARIANTS_V181 } from "../../app/game/hunterOfficialVariantsV181";
import { traversalInspectionAppearanceV260 } from "../../app/game/homeworldTraversalAvatarV246";
import { USER_HUNTER_BODY_SLOTS } from "../../app/game/userHunterVariants";
import { defaultSave, normalizeSave } from "../../app/game/save";
import type { HunterAppearance } from "../../app/game/types";

const query = new URL(location.href).searchParams;
const referenceId = query.get("reference") ?? "arme-phganubis-anubis-eye-of-ra";
const body = query.get("body") === "modular" ? "hornhead-life-and-death" : query.get("body") === "super" ? "super-berserker-screen" : "classic-jungle-screen";
const requestedPose = query.get("pose");
const pose = requestedPose === "run" || requestedPose === "climb" || requestedPose === "extract" ? requestedPose : "idle";
const facing = query.has("facing") ? query.get("facing") === "-1" ? -1 : 1 : query.get("body") === "modular" ? -1 : 1;
const storageKey = `qa:official-arsenal-v263:${body}:${referenceId}`;
const reference = HUNTER_OFFICIAL_WORKSHOP_VARIANTS_V181.find(item => item.id === referenceId)!;
const link = hunterOfficialArsenalLinksV251(referenceId)[0];
const weaponId = link.entry.binding.kind === "weapon" ? link.entry.binding.id : "plasma-caster";

const showStudiedGauntlet = link.visuals[0].registration.anchor === "wrist-gauntlet";
const aiming = query.has("aim") || weaponId === "wrist-shield";

function initialSave() {
  const saved = localStorage.getItem(storageKey);
  if (saved) return normalizeSave(JSON.parse(saved));
  const base = defaultSave("2026-12-10T00:00:00.000Z");
  return normalizeSave({ ...base, appearance: {
    ...applyHunterMorphologyProfileV185(base.appearance, body), biomaskId: null, trophyAdornmentId: "none",
  } });
}

function Fixture() {
  const [save, setSave] = useState(initialSave);
  const [preview, setPreview] = useState<HunterAppearance | null>(null);
  const [commits, setCommits] = useState(0);
  const appearance = preview ?? save.appearance;
  // Presentation copy only: Forge still edits and persists the original appearance.
  const inspectionAppearance = traversalInspectionAppearanceV260(appearance);
  const persist = (apply: CustomizationApplyV146) => {
    const changed = apply(save);
    if (!changed) return false;
    const next = normalizeSave(JSON.parse(JSON.stringify(changed)));
    localStorage.setItem(storageKey, JSON.stringify(next));
    setSave(next); setCommits(value => value + 1);
    return true;
  };
  return <>
    <style>{`[data-arsenal-inspection-v263] [data-rig-slot^="net-"],
      [data-arsenal-inspection-v263] [data-piece-zones-v148="fishnet"] { display: none !important; }`}</style>
    <h1>Forge · {reference.label}</h1>
    <p>Référence reliée à son illustration et son montage existants ; aucun modèle physique ajouté. Inspection sans armure ni filet visible, avec le seul équipement étudié. Les déblocages et l’emport restent ceux de la sauvegarde témoin.</p>
    <main data-fixture-body={body} data-fixture-reference={referenceId} data-commits={commits}>
      <aside className="portrait" data-rig-inspection data-arsenal-inspection-v263>
        <HunterRigPreview appearance={inspectionAppearance} armorId="hunter" gauntletVariantId="jungle-hunter"
          weaponIds={appearance.producedArsenalSelections?.[weaponId] === link.entry.id ? [weaponId] : []}
          gearIds={[]} showArmor={false} showNativeArmor={false} showGauntlet={showStudiedGauntlet} gauntletOpen bladesExtended
          maskWorn={false} pose={pose} phase={.2} facing={facing} aiming={aiming} aimAngle={Number(query.get("aim") ?? 0)}
          size="100%" framing="contain" />
      </aside>
      <section data-real-forge><HunterPieceForgeV146 save={save} onPreview={setPreview} onCommit={persist} /></section>
    </main>
    <output hidden data-saved>{JSON.stringify(save)}</output>
    <output hidden data-preview>{JSON.stringify(appearance)}</output>
    <output hidden data-inspection-appearance>{JSON.stringify(inspectionAppearance)}</output>
    <output hidden data-inspection-anatomy-slots>{JSON.stringify([...USER_HUNTER_BODY_SLOTS, "dreads", "facial-tendrils", "tail"])}</output>
    <output hidden data-studied-model>{JSON.stringify({ modelId: link.entry.id, weaponId, showStudiedGauntlet, aiming })}</output>
    <output hidden data-storage-key>{storageKey}</output>
  </>;
}

createRoot(document.getElementById("root")!).render(<Fixture />);
