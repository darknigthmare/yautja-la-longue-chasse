"use client";

import { useId, useRef, useState } from "react";
import HunterRigPreview from "./HunterRigPreview";
import PlayerOcularDiagramV1 from "./PlayerOcularDiagramV1";
import { playerProstheticsVisualV1 } from "./playerProstheticsVisualV1";
import type { HunterAppearance } from "./types";
import {
  emptyPlayerProstheticsV1, inspectPlayerProstheticsV1, PLAYER_BODY_LABELS_V1, PLAYER_BODY_SLOTS_V1,
  PLAYER_PROSTHESIS_MODELS_V1, playerLimbNeedsCareV1, playerLimbStatusV1, playerProsthesisFitsV1,
  playerProsthesisModelV1, playerProstheticsCareSlotV1, playerProstheticsEffectsV1, playerWorkshopLocationV1, quotePlayerProsthesisV1,
  type PlayerBodySlotV1, type PlayerInjuryModeV1, type PlayerProstheticsCommandV1, type PlayerWorkshopPresenceV1,
} from "./systems/playerProstheticsV1";
import styles from "./ProstheticsWorkshopPanelV1.module.css";

export interface ProstheticsWorkshopPanelV1Props {
  state: unknown;
  ownerCreatedAt: string;
  /** Actual campaign appearance, supplied only by the owning player scene. */
  appearance?: HunterAppearance;
  clanMarks: number;
  isBadBlood: boolean;
  /** Derived by the scene owner from actual proximity, not chosen inside this panel. */
  presence: PlayerWorkshopPresenceV1;
  disabled?: boolean;
  onCommand: (command: PlayerProstheticsCommandV1) => { ok: boolean; message: string } | Promise<{ ok: boolean; message: string }>;
  onClose?: () => void;
}

const MODES: readonly { id: PlayerInjuryModeV1; label: string; description: string }[] = [
  { id: "assisted", label: "Récupération assistée", description: "Les blessures restent dans votre histoire, sans ralentir les déplacements." },
  { id: "standard", label: "Standard", description: "Une seule séquelle gêne légèrement les déplacements. Aucune perte de membre." },
  { id: "severe", label: "Chasses à risque", description: "Une perte de membre peut suivre un traumatisme grave identifié. La reconstruction essentielle reste gratuite." },
];

export default function ProstheticsWorkshopPanelV1({ state: raw, ownerCreatedAt, appearance, clanMarks, isBadBlood,
  presence, disabled = false, onCommand, onClose }: ProstheticsWorkshopPanelV1Props) {
  const uid = useId();
  const commandSequence = useRef(0);
  const inFlight = useRef(false);
  const [selected, setSelected] = useState<PlayerBodySlotV1>(() => playerProstheticsCareSlotV1(raw, ownerCreatedAt) ?? "left-arm");
  const [acknowledgedSlot, setAcknowledgedSlot] = useState<PlayerBodySlotV1 | null>(null);
  const [pending, setPending] = useState(false);
  const [previewFacing, setPreviewFacing] = useState<1 | -1>(1);
  const [feedback, setFeedback] = useState<{ ok: boolean; message: string } | null>(null);
  const inspection = inspectPlayerProstheticsV1(raw, ownerCreatedAt);
  const supported = inspection.status === "legacy" || inspection.status === "ready";
  const state = inspection.state ?? emptyPlayerProstheticsV1(ownerCreatedAt);
  const location = playerWorkshopLocationV1(presence);
  const blocked = disabled || pending || !supported || !location;
  const limb = state.limbs[selected];
  const examiningEye = selected === "left-eye" || selected === "right-eye";
  const needsCare = playerLimbNeedsCareV1(limb);
  const models = PLAYER_PROSTHESIS_MODELS_V1.filter(model => playerProsthesisFitsV1(model, selected));
  const effects = playerProstheticsEffectsV1(state);
  const reconstructionVisual = playerProstheticsVisualV1(raw, ownerCreatedAt);

  async function act(command: Omit<PlayerProstheticsCommandV1, "id" | "expectedRevision">) {
    if (blocked || inFlight.current) return;
    inFlight.current = true; setPending(true); setFeedback(null);
    const id = `prosthetics:${uid}:${state.revision}:${++commandSequence.current}`;
    try {
      const result = await onCommand({ ...command, id, expectedRevision: state.revision });
      setFeedback(result);
      if (result.ok) setAcknowledgedSlot(null);
    } catch {
      setFeedback({ ok: false, message: "L’intervention n’a pas pu être confirmée. Votre dossier doit être relu avant une nouvelle tentative." });
    } finally { inFlight.current = false; setPending(false); }
  }

  return <section className={styles.workshop} aria-labelledby={`${uid}-title`} aria-busy={pending} data-player-prosthetics-workshop="v1">
    <header className={styles.header}>
      <div><p className={styles.eyebrow}>{location === "ship-medbay" ? "Infirmerie du vaisseau" : "Maison des soins · chambre de reconstruction"}</p>
        <h2 id={`${uid}-title`}>Retrouver la chasse</h2>
        <p>Examinez vos blessures, réparez une prothèse ou choisissez une reconstruction.</p></div>
      {onClose && <button type="button" className={styles.close} onClick={onClose} disabled={pending}>Fermer</button>}
    </header>

    <div className={styles.summary}>
      <span><strong>{effects.unresolvedInjuries}</strong> zone{effects.unresolvedInjuries > 1 ? "s" : ""} à soigner</span>
      <span><strong>{clanMarks}</strong> marques</span>
      <span><strong>Gratuits</strong> soins essentiels</span>
    </div>

    {!supported && <p className={styles.notice} role="alert">Ce dossier ne peut pas être modifié dans cette version. Votre historique est conservé.</p>}
    {!location && <p className={styles.notice} role="status">Approchez le soigneur dans la Maison des soins, ou le poste médical de votre vaisseau, pour recevoir une intervention.</p>}

    <div className={styles.columns}>
      <nav className={styles.bodyList} aria-label="Membre à examiner">
        {PLAYER_BODY_SLOTS_V1.map(id => <button key={id} type="button" aria-pressed={selected === id}
          className={selected === id ? styles.selected : undefined}
          onClick={() => { setSelected(id); setAcknowledgedSlot(null); setFeedback(null); }} disabled={pending}>
          <strong>{PLAYER_BODY_LABELS_V1[id]}</strong><span>{playerLimbStatusV1(state.limbs[id])}</span>
        </button>)}
      </nav>

      <div className={styles.diagnosis}>
        {!examiningEye && appearance && reconstructionVisual && <figure className={styles.reconstruction}>
          <div className={styles.reconstructionStage}>
            <HunterRigPreview appearance={appearance} prostheticsVisualV1={reconstructionVisual}
              armorId="scout" showArmor={false} showNativeArmor={false} showGauntlet={false}
              weaponIds={[]} gearIds={[]} size="100%" framing="contain" facing={previewFacing}
              label="Votre chasseur et son état clinique" />
          </div>
          <figcaption>{[...reconstructionVisual.missingArms.map(slot => `${PLAYER_BODY_LABELS_V1[slot]} · membre absent`),
            ...reconstructionVisual.arms.map(arm => `${PLAYER_BODY_LABELS_V1[arm.slot]} · ${arm.damaged ? "prothèse à réparer" : "prothèse fonctionnelle"}`),
            ...(reconstructionVisual.missingLegs ?? []).map(slot => `${PLAYER_BODY_LABELS_V1[slot]} · membre absent`),
            ...(reconstructionVisual.legs ?? []).map(leg => `${PLAYER_BODY_LABELS_V1[leg.slot]} · ${leg.damaged ? "prothèse à réparer" : "prothèse fonctionnelle"}`)].join(" — ")}</figcaption>
          <button type="button" onClick={() => setPreviewFacing(value => value === 1 ? -1 : 1)}>
            Tourner le chasseur
          </button>
        </figure>}
        <div className={styles.diagnosisTitle}><div><p className={styles.eyebrow}>Diagnostic</p><h3>{PLAYER_BODY_LABELS_V1[selected]}</h3></div>
          <span className={needsCare ? styles.careBadge : styles.readyBadge}>{playerLimbStatusV1(limb)}</span></div>
        {examiningEye && <PlayerOcularDiagramV1 inspection={inspection} slot={selected} className={styles.ocular} />}
        {examiningEye && <p className={styles.notice} data-prosthesis-ocular-appearance="unrepresented">
          Le diagnostic et les soins de cet œil sont conservés. Ce modèle ne modifie pas encore l’apparence du visage.
        </p>}
        {limb.prosthesis && <p>{playerProsthesisModelV1(limb.prosthesis.modelId)?.label} · {limb.prosthesis.reason === "elective" ? "choix volontaire" : "reconstruction"}</p>}
        {needsCare ? <>
          <p>La marche et les actions essentielles restent possibles. Le soigneur peut rétablir vos fonctions sans perte d’honneur ni paiement.</p>
          <div className={styles.actions}>
            <button type="button" disabled={blocked || limb.stabilized} onClick={() => void act({ action: "stabilize", slot: selected })}>Stabiliser · gratuit</button>
            <button type="button" className={styles.primary} disabled={blocked} onClick={() => void act({ action: "restore", slot: selected })}>
              {limb.prosthesis ? "Réparer la prothèse" : limb.condition === "missing" ? "Poser une reconstruction" : "Restaurer les fonctions"} · gratuit
            </button>
          </div>
        </> : <p>Aucune blessure active. Les capacités de ce membre sont disponibles.</p>}

        {models.length > 0 && <div className={styles.models}>
          <h4>Reconstruction mécanique</h4>
          {models.map(model => {
            const quote = quotePlayerProsthesisV1(state, selected, model.id, isBadBlood)!;
            const fitted = limb.prosthesis?.modelId === model.id && !limb.prosthesis.damaged;
            const wrongLocation = quote.reason === "elective" && location !== "clan-lodge";
            return <article key={model.id} className={styles.model}>
              <div><strong>{model.label}</strong><p>{model.description}</p></div>
              {quote.needsConsent && !fitted && <div className={styles.consent}>
                <p>Ce remplacement est volontaire. {quote.standingDelta
                  ? "Le clan traditionaliste exprimera une défiance locale de 4 points. Votre rang et votre honneur acquis restent intacts."
                  : isBadBlood ? "Votre statut Bad Blood vous dispense de cette sanction traditionnelle." : "Aucune nouvelle sanction traditionnelle pour ce membre."}</p>
                <label><input type="checkbox" checked={acknowledgedSlot === selected} disabled={blocked}
                  onChange={event => setAcknowledgedSlot(event.target.checked ? selected : null)} />
                  Je choisis cette transformation et accepte ses conséquences.</label>
              </div>}
              {wrongLocation && !fitted && <p className={styles.hint}>Rejoignez l’atelier de la Maison des soins pour une transformation volontaire.</p>}
              <button type="button" disabled={blocked || fitted || wrongLocation || clanMarks < quote.cost || (quote.needsConsent && acknowledgedSlot !== selected)}
                onClick={() => void act({ action: "install", slot: selected, modelId: model.id, acknowledgeElective: acknowledgedSlot === selected })}>
                {fitted ? "Prothèse fonctionnelle" : quote.cost ? `Poser · ${quote.cost} marques` : "Poser · prise en charge médicale"}
              </button>
            </article>;
          })}
        </div>}
      </div>
    </div>

    <p className={styles.feedback} role="status" aria-live="polite" data-outcome={feedback ? feedback.ok ? "success" : "error" : "idle"}>
      {pending ? "Intervention et enregistrement du dossier…" : feedback?.message ?? "Le diagnostic ne dépense aucune ressource."}
    </p>

    <details className={styles.rules}><summary>Récupération et coutumes du clan</summary>
      <p>Une reconstruction après une blessure ne déshonore pas le chasseur. La défiance envers une transformation volontaire exprime la coutume de ce clan ; elle ne suffit pas à vous déclarer Bad Blood.</p>
      <p>Défiance traditionaliste locale : <strong>{state.traditionalistStanding}</strong>. Les réparations ne répètent jamais cette conséquence.</p>
      <fieldset disabled={blocked}><legend>Conséquences des prochaines blessures graves</legend>
        {MODES.map(item => <label key={item.id} className={styles.mode}>
          <input type="radio" name={`${uid}-recovery-mode`} checked={state.mode === item.id}
            onChange={() => void act({ action: "set-mode", mode: item.id })} />
          <span><strong>{item.label}</strong><small>{item.description}</small></span>
        </label>)}
      </fieldset>
      <p>Les blessures légères ne provoquent pas de mutilation. Les exercices et les premières leçons restent protégés. Le traitement ne demande aucun délai en temps réel.</p>
    </details>

    <details className={styles.history}><summary>Historique du chasseur · {state.traumas.length} traumatisme{state.traumas.length > 1 ? "s" : ""}</summary>
      {state.traumas.length === 0 ? <p>Aucun traumatisme grave consigné.</p> : <ul>{state.traumas.slice(-12).reverse().map(trauma => <li key={trauma.id}>
        <strong>{PLAYER_BODY_LABELS_V1[trauma.slot]}</strong> · {trauma.severity === "severed" ? "perte de membre" : "traumatisme grave"} · {trauma.missionId}
      </li>)}</ul>}
      {state.receipts.length > 0 && <p>{state.receipts.length} intervention{state.receipts.length > 1 ? "s" : ""} consignée{state.receipts.length > 1 ? "s" : ""}. Les cicatrices restent dans votre histoire après les soins.</p>}
    </details>
  </section>;
}
