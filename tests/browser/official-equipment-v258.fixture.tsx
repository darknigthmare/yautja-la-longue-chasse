import { createRoot } from "react-dom/client";
import { HunterRigPreview } from "../../app/game/HunterRigPreview";
import { defaultSave } from "../../app/game/save";
import { selectUserHunterVariant } from "../../app/game/userHunterVariants";
import { applyHunterOfficialVariantV181 } from "../../app/game/hunterOfficialVariantsV181";
import type { WeaponId } from "../../app/game/types";

const query = new URL(location.href).searchParams;
const kind = query.get("kind") ?? "boar";
const actualGauntlet = query.get("gate") ?? (kind === "city" ? "city-hunter" : "jungle-hunter");
const keepInactiveCity = query.get("inactiveCity") === "1";
const cases: Record<string, { label: string; referenceId: string; modelId?: string; weapon?: WeaponId }> = {
  boar: { label: "Plastron Boar", referenceId: "armure-piece-necaother-boar-plastron-amovible-neca" },
  jungle: { label: "Ordinateur Jungle Hunter", referenceId: "gauntlet-necajungle-jungle-hunter-gauntlet-ouvrant" },
  city: { label: "Ordinateur City Hunter", referenceId: "v183-city-gauntlet-city-hunter-gauntlet-ouvrant" },
  lasershot: { label: "Main Lasershot", referenceId: "trophee-necalaser-lasershot-griffes-amovibles", modelId: "lasershot-cyber-claw", weapon: "wristblades" },
  feral: { label: "Bouclier Feral", referenceId: "v184-feral-bouclier-feral-bouclier-replie", modelId: "feral-wrist-shield", weapon: "wrist-shield" },
};
const spec = cases[kind];
const initial = defaultSave("2026-12-10T00:00:00.000Z").appearance;

function Fixture() {
  return <>
    <h1>{spec.label} · raccord sur deux corps</h1>
    <p>Source conservée · adaptation de jeu non certifiée 1:1 · brassard réellement équipé : {actualGauntlet}</p>
    {keepInactiveCity && <p>Choix City conservé dans la sauvegarde, actuellement inactif ; le plastron Boar reste porté.</p>}
    <main>
      {[null, "observations-spiked-tail"].map(body => {
        const appearance = selectUserHunterVariant({ ...initial, biomaskId: null }, body);
        const primarySelection = applyHunterOfficialVariantV181(appearance, spec.referenceId, spec.modelId);
        const selected = keepInactiveCity ? applyHunterOfficialVariantV181(primarySelection, cases.city.referenceId) : primarySelection;
        return ["baseline", "closed", "open"].map(mode => <article key={`${body}:${mode}`} data-body={body ?? "native"} data-mode={mode}>
          <h2>{body ? "Spiked Tail" : "Natif"} · {mode === "baseline" ? "avant choix" : mode === "closed" ? "fermé / replié" : "ouvert / déployé"}</h2>
          <div className="portrait">
            <HunterRigPreview appearance={mode === "baseline" ? appearance : selected} armorId="hunter"
              weaponIds={spec.weapon ? [spec.weapon] : []} gearIds={[]} maskWorn={false} showArmor
              showGauntlet gauntletVariantId={actualGauntlet} gauntletOpen={mode === "open"}
              bladesExtended={mode === "open"} aiming={kind === "feral" && mode === "open"}
              pose="idle" phase={.2} facing={1} size="100%" framing="contain" />
          </div>
          <output hidden data-appearance>{JSON.stringify(mode === "baseline" ? appearance : selected)}</output>
        </article>);
      })}
    </main>
  </>;
}
createRoot(document.getElementById("root")!).render(<Fixture />);
