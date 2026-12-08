"use client";

import styles from "./SpaceTravelContactV1.module.css";
import { spaceTravelContactViewV1, type SpaceTravelContactV1 as Contact } from "./systems/spaceTravelBoardingV1";

/**
 * Prompt of a ship met on a space route (space exploration): the sighting, what
 * a boarding can win or cost, and the player's choice. A passing ship can be
 * boarded or left alone; a hostile one has boarded the player's ship and leaves
 * a single answer. Presentation only: the owner mounts the on-foot boarding and
 * writes the save (`systems/spaceTravelBoardingV1.ts`).
 *
 * @example
 * <SpaceTravelContactV1 contact={contact} onEngage={openBoarding} onPass={letPass} onSettle={retrySave} />
 */
export interface SpaceTravelContactV1Props {
  contact: Contact;
  disabled?: boolean;
  /** A boarding of this contact was fought but its result is not saved yet: only the retry is offered. */
  unsettled?: boolean;
  /** Exact still-pending contact has an owner-bound saved boarding. */
  resumeAvailable?: boolean;
  resumePhase?: "hunt" | "decision" | "return";
  /** Start the boarding: attack for a passing ship, defence for a hostile one. */
  onEngage(): void;
  /** Let a passing ship go and sail the next leg. Never offered for a hostile ship. */
  onPass(): void;
  /** Retry saving the fought boarding. */
  onSettle(): void;
  /** The user explicitly discards an interrupted return without a reward. */
  onDiscardResume?(): void;
}

/** See {@link SpaceTravelContactV1Props}. */
export default function SpaceTravelContactV1({ contact, disabled = false, unsettled = false,
  resumeAvailable = false, resumePhase = "return", onEngage, onPass, onSettle,
  onDiscardResume }: SpaceTravelContactV1Props) {
  const view = spaceTravelContactViewV1(contact);
  return (
    <article className={styles.contact} aria-labelledby="space-travel-contact-v1-title" data-space-travel-contact={contact.contactId}
      data-stance={contact.stance} data-direction={contact.direction} data-at-leg={contact.atLeg} data-unsettled={unsettled}>
      <p className={styles.eyebrow}>{view.eyebrow}</p>
      <h3 id="space-travel-contact-v1-title">{contact.shipName}</h3>
      <p className={styles.stance}>{view.stanceLabel}</p>
      <p>{contact.sighting}</p>
      <p className={styles.hail}>{contact.hail}</p>
      <p className={styles.note}>{view.summary}</p>
      {resumeAvailable && <p role="status" className={styles.note} data-space-boarding-resume-v4>
        {resumePhase === "hunt"
          ? "Le combat d’abordage est enregistré. Reprends avec ton équipement engagé, tes blessures, les adversaires et le temps écoulé conservés."
          : resumePhase === "decision"
            ? "L’objectif est atteint et ton choix est en attente. L’état de la coque et de ses occupants est conservé."
            : "Le retour au sas est enregistré. Reprends l’évacuation avec tes blessures, les adversaires et le chronomètre conservés."}
        {" "}Ce navire reste engagé tant que l’abordage est en cours.
        {resumePhase === "hunt" && " Pour te replier, reprends la rencontre puis regagne physiquement le sas."}
      </p>}
      <ul className={styles.stakes} aria-label="Enjeux de l’abordage">
        {view.stakes.map((line) => <li key={line}>{line}</li>)}
      </ul>
      {unsettled ? (
        <>
          <p className={styles.note} role="status">{view.unsettled}</p>
          <div className={styles.actions}>
            <button type="button" className="alien-button" disabled={disabled} data-space-travel-settle onClick={onSettle}>
              {view.actions.settle}
            </button>
          </div>
        </>
      ) : (
        <div className={styles.actions}>
          <button type="button" className="alien-button" disabled={disabled}
            data-space-travel-engage={contact.direction} onClick={onEngage}>
            {resumeAvailable ? resumePhase === "return" ? "Reprendre l’évacuation" : "Reprendre l’abordage" :
              contact.stance === "hostile" ? view.actions.defend : view.actions.board}
          </button>
          {resumeAvailable && onDiscardResume && <button type="button"
            className="ghost-button" disabled={disabled}
            data-space-travel-discard-resume onClick={onDiscardResume}>
            Abandonner ce point de reprise (progression perdue)
          </button>}
          {contact.stance === "passant" && !resumeAvailable && (
            <button type="button" className="ghost-button" disabled={disabled} data-space-travel-pass onClick={onPass}>
              {view.actions.pass}
            </button>
          )}
        </div>
      )}
    </article>
  );
}
