"use client";

import { useRef, useState } from "react";
import ShipBoardingV1 from "../game/ShipBoardingV1";
import { DEFAULT_SHIP_ID } from "../game/shipCatalogue";
import type { GameSfxId } from "../game/sound";
import { spaceBattleBoardingToShipBoardingV1, type ShipBoardingDirectionV1,
  type ShipBoardingResultV1 } from "../game/systems/shipBoardingV1";
import type { SaveGame } from "../game/types";
import { useHomeworldReducedMotionV77 } from "../game/useHomeworldReducedMotionV77";
import styles from "./session.module.css";

// Only the contact is prepared. The attack seed has a cargo bay and its original captive.
export const DEV_BOARDING_CONTACTS = {
  attack: spaceBattleBoardingToShipBoardingV1({ outcome: "boarding-attack", targetShipClassId: "barge-ecorcheuse", seed: 5 }),
  defence: spaceBattleBoardingToShipBoardingV1({ outcome: "boarding-defence", attackerShipClassId: "rodeur-epine", seed: 42 }),
};

const outcomeLabels: Record<ShipBoardingResultV1["outcome"], string> = {
  captured: "Prise revendiquée", repelled: "Abordage repoussé", lost: "Abordage perdu",
  withdrawn: "Retraite effectuée", extracted: "Extraction réussie", destroyed: "Coque détruite",
};

interface Props {
  save: SaveGame;
  suspended: boolean;
  onSound: (sound: GameSfxId) => void;
}

export default function DevBoardingExercise({ save, suspended, onSound }: Props) {
  const [direction, setDirection] = useState<ShipBoardingDirectionV1>("attack");
  const [stage, setStage] = useState<"setup" | "running" | ShipBoardingResultV1>("setup");
  const openRef = useRef<HTMLButtonElement>(null);
  const returnToSetup = (next: "setup" | ShipBoardingResultV1) => {
    setStage(next);
    requestAnimationFrame(() => openRef.current?.focus({ preventScroll: true }));
  };
  const reducedMotion = useHomeworldReducedMotionV77();
  const { settings } = save;
  return <section data-dev-space-boarding inert={suspended}>
    {stage === "running" ? <ShipBoardingV1 {...DEV_BOARDING_CONTACTS[direction]}
      playerShipId={DEFAULT_SHIP_ID} loadout={save.loadout} inventory={save.inventory}
      appearance={save.appearance} difficulty={settings.difficultyId}
      controlBindings={settings.controlBindings} huntAccessibility={settings.huntAccessibility}
      reducedGore={settings.reducedGore} screenShake={settings.screenShake}
      highContrastVision={settings.highContrastVision} reducedMotion={reducedMotion}
      suspended={suspended} onSound={onSound} onExit={() => returnToSetup("setup")} onComplete={returnToSetup} /> :
      <div className={styles.campaignLab}>
        {stage !== "setup" && <p role="status" data-dev-boarding-result={stage.outcome}
          data-dev-boarding-returned={stage.returnedToAirlock}>
          {outcomeLabels[stage.outcome]}. {stage.returnedToAirlock && "Retour au sas confirmé."}
          {stage.boardingCaptivesOutcomeV10 && <> Captifs évacués · {stage.boardingCaptivesOutcomeV10.rescued.length}</>}
        </p>}
        <label>Rencontre d’essai
          <select data-dev-boarding-kind disabled={suspended} value={direction} onChange={event => {
            const value = event.target.value;
            if (value === "attack" || value === "defence") { setDirection(value); setStage("setup"); }
          }}>
            <option value="attack">Attaque · {DEV_BOARDING_CONTACTS.attack.enemyName}</option>
            <option value="defence">Défense face au {DEV_BOARDING_CONTACTS.defence.enemyName}</option>
          </select>
        </label>
        <p>{direction === "attack"
          ? "Choisis ton approche au briefing. Cherche le captif dans la soute. Pour tester un repli, ouvre la pause et choisis de décrocher. Regagne le sas à pied, règle le sort du captif puis maintiens le bouton Interagir pour fermer le sas. Maintiens la poussée pour quitter l’amarrage."
          : "Pars des quartiers du clan. Relève trois traces, reprends les râteliers et repousse les intrus jusqu’à la dernière brèche."}</p>
        <p>Chasse 2D en temps réel, en solo. La rencontre et son bilan restent dans cet essai. Aucune sauvegarde ni récompense de campagne.</p>
        <button ref={openRef} type="button" data-dev-boarding-open data-dev-boarding-reset={stage !== "setup" || undefined}
          disabled={suspended} onClick={() => setStage("running")}>
          {stage === "setup" ? "Ouvrir le briefing" : "Recommencer l’abordage"}
        </button>
      </div>}
  </section>;
}
