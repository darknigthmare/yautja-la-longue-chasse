import { useState } from "react";
import { createRoot } from "react-dom/client";
import { HunterRigPreview } from "../../app/game/HunterRigPreview";
import MountedHunterPreview from "../../app/game/MountedHunterPreview";
import { USER_HUNTER_MOUNT_ANIMATIONS } from "../../app/game/userHunterMountAnimations";
import { defaultSave } from "../../app/game/save";
import { selectUserHunterVariant } from "../../app/game/userHunterVariants";
import { applyHunterOfficialVariantV181 } from "../../app/game/hunterOfficialVariantsV181";
import { selectJungleKneePairV259 } from "../../app/game/hunterKneeGuardsV259";
import HunterPieceForgeV146 from "../../app/game/HunterPieceForgeV146";

const query = new URL(location.href).searchParams;
const mounted = query.get("mounted") === "1";
const forge = query.get("forge") === "1";
const initialSave = defaultSave("2026-12-10T00:00:00.000Z");
const initial = initialSave.appearance;
const boarId = "armure-piece-necaother-boar-plastron-amovible-neca";
const cityId = "v183-city-gauntlet-city-hunter-gauntlet-ouvrant";

function Fixture() {
  const [open, setOpen] = useState(false);
  const [bare, setBare] = useState(false);
  return <>
    <h1>Équipements indépendants · {forge ? "forge" : mounted ? "monture" : "aperçu"}</h1>
    <p>Boar, ordinateur City actif et deux genouillères Jungle · sources conservées · fidélité artistique à valider.</p>
    {!mounted && !forge && <nav>
      <button data-toggle-open onClick={() => setOpen(value => !value)}>Ouvrir / fermer le brassard</button>
      <button data-toggle-armor onClick={() => setBare(value => !value)}>Retirer / remettre l’armure</button>
    </nav>}
    <main>
      {[null, "observations-spiked-tail"].map((body, index) => {
        const base = selectUserHunterVariant({ ...initial, biomaskId: null, trophyAdornmentId: "none" }, body);
        const equipped = applyHunterOfficialVariantV181(applyHunterOfficialVariantV181(base, boarId), cityId);
        const appearance = forge ? equipped : selectJungleKneePairV259(equipped);
        return <article key={body ?? "native"} data-body={body ?? "native"} data-bare={bare}>
          <h2>{body ? "Spiked Tail · inversé" : "Natif · orientation initiale"}</h2>
          {forge ? <HunterPieceForgeV146 save={{ ...initialSave, appearance }} onCommit={() => false} /> : <div className="portrait">
            {mounted ? <MountedHunterPreview mount={USER_HUNTER_MOUNT_ANIMATIONS[0]} appearance={appearance}
              armorId="hunter" gauntletVariantId="city-hunter" weaponIds={[]} gearIds={[]} action="idle"
              facing={index === 0 ? 1 : -1} cycleMs={0} bodyProfile={false} />
              : <HunterRigPreview appearance={appearance} armorId="hunter" gauntletVariantId="city-hunter"
                weaponIds={[]} gearIds={[]} showArmor={!bare} showGauntlet={!bare} maskWorn={false}
                gauntletOpen={open} pose="idle" phase={.2} facing={index === 0 ? 1 : -1} size="100%" framing="contain" />}
          </div>}
          <output hidden data-appearance>{JSON.stringify(appearance)}</output>
        </article>;
      })}
    </main>
  </>;
}
createRoot(document.getElementById("root")!).render(<Fixture />);
