"use client";

import { useId, useRef, useState } from "react";
import BiomaskWorkshopPreviewV2, { biomaskWorkshopIdentityV2 } from "./BiomaskWorkshopPreviewV2";
import { initializeBiomaskCampaignV2, quoteBiomaskWorkshopV2 } from "./systems/biomaskCampaignV2";
import { hunterBiomaskIdentityV2 } from "./systems/biomaskIdentityV2";
import type { HunterAppearance } from "./types";
import styles from "./BiomaskWorkshopPanelV2.module.css";

type Command = Parameters<typeof quoteBiomaskWorkshopV2>[1];
type Context = Parameters<typeof quoteBiomaskWorkshopV2>[2];
type Quote = ReturnType<typeof quoteBiomaskWorkshopV2>;
export interface BiomaskWorkshopPanelV2Props {
  state: unknown;
  ownerCreatedAt: string;
  selectedMaskId?: string | null;
  appearance?: HunterAppearance;
  clanMarks: number;
  /** Scene owner supplies current, physically observed service access. */
  context: Context;
  disabled?: boolean;
  disabledReason?: string;
  onCommand: (command: Command) => { ok: boolean; message: string } | Promise<{ ok: boolean; message: string }>;
  onClose?: () => void;
}
const marks = (value: number) => Number.isFinite(value) ? new Intl.NumberFormat("fr-FR").format(value) : "—";
const conditionLabel = (value: number) => value <= 0 ? "Hors service" : value <= 25 ? "Très endommagé"
  : value <= 60 ? "Fissuré" : value < 100 ? "Marqué par la chasse" : "En état de chasse";

export default function BiomaskWorkshopPanelV2({ state: raw, ownerCreatedAt, selectedMaskId, appearance,
  clanMarks, context, disabled = false, disabledReason, onCommand, onClose }: BiomaskWorkshopPanelV2Props) {
  const uid = useId(), inFlight = useRef(false);
  const equippedId = selectedMaskId === undefined && appearance ? hunterBiomaskIdentityV2(appearance) : selectedMaskId ?? null;
  const [chosenId, setChosenId] = useState<string | null>(equippedId);
  const [pending, setPending] = useState(false);
  const [feedback, setFeedback] = useState<{ ok: boolean; message: string } | null>(null);
  const inspection = initializeBiomaskCampaignV2(raw, ownerCreatedAt);
  const state = inspection.state, pieces = state?.pieces ?? [];
  const selected = pieces.find(piece => piece.maskId === chosenId)
    ?? pieces.find(piece => piece.maskId === equippedId) ?? pieces.find(piece => piece.disposition === "lost" || piece.condition < 100) ?? pieces[0];
  const identity = selected ? biomaskWorkshopIdentityV2(selected.maskId) : null;
  const lost = selected?.disposition === "lost", condition = selected?.condition ?? 0;
  const tone = condition === 0 || lost ? "error" : condition < 75 ? "warning" : "ready";
  const physical = context.kind !== "remote" && context.inInteractionRange;
  const blocked = disabled || pending || !inspection.ok || !state || !physical;
  const command = (type: Command["type"]): Command => ({ type, maskId: selected?.maskId ?? "", expectedRevision: state?.revision ?? 0 });
  const repair = state && selected ? quoteBiomaskWorkshopV2(state, command("repair"), context, clanMarks) : null;
  const restore = state && selected ? quoteBiomaskWorkshopV2(state, command("restore"), context, clanMarks) : null;
  const availableCount = pieces.filter(piece => piece.disposition === "carried" && piece.condition > 0).length;

  async function act(type: Command["type"]) {
    const quote = type === "restore" ? restore : repair;
    if (blocked || !quote?.ok || inFlight.current) return;
    inFlight.current = true; setPending(true); setFeedback(null);
    try { setFeedback(await onCommand(command(type))); }
    catch { setFeedback({ ok: false, message: "L’intervention n’a pas pu être confirmée. Relisez le dossier avant une nouvelle tentative." }); }
    finally { inFlight.current = false; setPending(false); }
  }

  function service(type: Command["type"], quote: Quote) {
    const restoring = type === "restore", priced = quote.cost > 0;
    const affordable = Number.isFinite(clanMarks) && clanMarks >= quote.cost;
    const title = restoring ? "Reconstitution d’équipement" : condition === 0 ? "Réparer la coque brisée" : "Réparer le biomask";
    return <article className={styles.service} data-restore={restoring || undefined} data-biomask-workshop-service={type}>
      <div className={styles.serviceTitle}><div><h4>{title}</h4><p>{restoring
        ? "L’atelier remet ce modèle à disposition dans l’état consigné. Les dommages restent à réparer."
        : condition === 0 ? "Remettre la coque et les capteurs en état avant de porter à nouveau ce masque."
          : "Reprendre les dommages et rétablir les capteurs pour la prochaine chasse."}</p></div>
        <strong className={styles.price} data-biomask-workshop-price={type}>{priced ? marks(quote.cost) : "—"}<small>{priced ? "marques de clan" : "devis à l’établi"}</small></strong></div>
      {(priced || quote.ok) && <div className={styles.result}>
        <span>État après intervention <strong>{quote.conditionAfter === null ? "—" : `${quote.conditionAfter} %`}</strong></span>
        {priced && <span>{affordable ? <>Solde après intervention <strong>{marks(clanMarks - quote.cost)} marques</strong></>
          : <>Il manque <strong>{marks(quote.cost - clanMarks)} marques</strong></>}</span>}
      </div>}
      <button type="button" className={styles.primary} disabled={blocked || !quote.ok}
        data-biomask-workshop-command={type} onClick={() => void act(type)}>
        {restoring ? "Remettre à disposition" : condition === 0 ? "Réparer la coque" : "Confirmer la réparation"}{priced ? ` · ${marks(quote.cost)} marques` : ""}
      </button>
      {!quote.ok && <p className={styles.blocked} data-biomask-workshop-refusal={type}>{quote.message}</p>}
    </article>;
  }

  return <section className={styles.workshop} aria-labelledby={`${uid}-title`} aria-busy={pending}
    data-biomask-workshop="v2" data-biomask-workshop-revision={state?.revision ?? "unavailable"}>
    <header className={styles.header}><div><p className={styles.eyebrow}>{context.kind === "ship-armory"
      ? "Armurerie du vaisseau · établi de maintenance" : context.kind === "homeworld-forge"
        ? "Forge du Homeworld · entretien de l’équipement" : "Établi de maintenance"}</p>
      <h2 id={`${uid}-title`}>Atelier du biomask</h2><p>Examinez l’état conservé au retour, faites établir un devis et préparez votre masque pour la prochaine chasse.</p></div>
      {onClose && <button type="button" className={styles.close} disabled={pending} onClick={onClose}>Fermer</button>}
    </header>
    <div className={styles.overview}>
      <div><strong data-biomask-workshop-balance>{marks(clanMarks)}</strong><span>marques disponibles</span></div>
      <div><strong>{availableCount} / {pieces.length}</strong><span>masques utilisables</span></div>
      <div><strong>{physical ? "Poste accessible" : "Hors de l’établi"}</strong><span>{physical ? "Intervention sur place" : "Diagnostic consultable"}</span></div>
    </div>
    {!inspection.ok && <p className={styles.notice} role="alert">{inspection.message}</p>}
    {!physical && <p className={styles.notice} role="status">Approchez l’établi de l’armurerie de votre vaisseau ou le service de la forge du Homeworld pour demander une intervention.</p>}
    {inspection.ok && equippedId && !pieces.some(piece => piece.maskId === equippedId) && <p className={styles.notice} role="status" data-biomask-workshop-unregistered>
      Le masque actuellement choisi n’est pas encore enregistré dans cet atelier. Fermez puis rouvrez l’établi pour présenter cette pièce.
    </p>}
    {disabled && <p className={styles.notice} role="status">{disabledReason ?? "Terminez l’activité en cours et confirmez la sauvegarde pour utiliser l’atelier."}</p>}
    {selected && identity ? <div className={styles.columns}>
      <aside className={styles.identity}>
        <div className={styles.model}>
          <BiomaskWorkshopPreviewV2 key={`${selected.maskId}:${condition}`} identity={identity} condition={condition} lost={lost} />
          <p className={styles.modelLabel}>{lost ? "Modèle enregistré · équipement absent" : "Vue du modèle enregistré"}</p>
        </div>
        <div className={styles.identityText}><p className={styles.eyebrow}>{selected.maskId === equippedId ? "Votre sélection actuelle" : lost ? "Modèle enregistré" : "Pièce conservée"}</p>
          <h3 data-biomask-workshop-identity>{identity.label}</h3><p>{identity.detail}</p>
          <span className={styles.availability} data-tone={lost ? "error" : condition === 0 ? "warning" : "ready"}>
            {lost ? "Indisponible après le retour" : condition === 0 ? "Conservé · réparation nécessaire" : "Disponible"}</span></div>
      </aside>
      <div className={styles.diagnosis}>
        <div className={styles.diagnosisTitle}><div><p className={styles.eyebrow}>Diagnostic de la pièce</p><h3>{conditionLabel(condition)}</h3></div>
          <strong className={styles.conditionValue} data-tone={tone} data-biomask-workshop-condition>{condition}<small> %</small></strong></div>
        <div className={styles.conditionTrack} data-tone={tone} role="meter" aria-label="État du biomask" aria-valuemin={0} aria-valuemax={100} aria-valuenow={condition}><i style={{ width: `${condition}%` }} /></div>
        <dl className={styles.facts}>
          <div><dt>Disponibilité</dt><dd>{lost ? "Déclaré perdu au retour" : "Dans votre équipement conservé"}</dd></div>
          <div><dt>Capteurs</dt><dd>{lost ? "Indisponibles : masque absent" : condition === 0 ? "Hors service" : "Utilisables une fois le masque porté"}</dd></div>
          <div><dt>Coque</dt><dd>{condition === 0 ? "Réparation complète nécessaire" : condition < 100 ? "Dommages conservés" : "Aucun dommage consigné"}</dd></div>
          <div><dt>Prochaine chasse</dt><dd>{lost ? "Remise à disposition nécessaire" : condition === 0 ? "Départ sans ce masque fonctionnel" : condition < 60 ? "Optiques endommagées si vous le portez" : "Masque utilisable"}</dd></div>
        </dl>
        {lost && restore && service("restore", restore)}
        {condition < 100 && repair && service("repair", repair)}
        {!lost && condition === 100 && <div className={styles.ready}><strong>Aucune intervention nécessaire</strong><p>Le masque est disponible et en état. Vous pouvez préparer votre prochaine chasse.</p></div>}
      </div>
    </div> : inspection.ok && <div className={styles.empty}><h3>Aucun biomask enregistré à examiner</h3><p>Choisissez un masque disponible dans votre équipement. Le diagnostic retrouvera sa pièce et son état conservé.</p></div>}

    {pieces.length > 1 && <section className={styles.pieces} aria-labelledby={`${uid}-pieces`}><h4 id={`${uid}-pieces`}>Vos pièces enregistrées</h4>
      <p>Examinez un autre masque pour connaître son état et son devis.</p><div className={styles.pieceList}>
        {pieces.map(piece => <button key={piece.maskId} type="button" disabled={pending}
          aria-pressed={piece.maskId === selected?.maskId} className={piece.maskId === selected?.maskId ? styles.selected : undefined}
          data-biomask-workshop-piece={piece.maskId} onClick={() => { setChosenId(piece.maskId); setFeedback(null); }}>
          <strong>{biomaskWorkshopIdentityV2(piece.maskId).label}</strong><span>{piece.disposition === "lost" ? "Indisponible" : conditionLabel(piece.condition)} · {piece.condition} %</span>
          {piece.maskId === equippedId && <span className={styles.selectedTag}>Masque choisi pour l’équipement</span>}
        </button>)}
      </div></section>}
    <p className={styles.feedback} role="status" aria-live="polite" data-biomask-workshop-feedback
      data-outcome={feedback ? feedback.ok ? "success" : "error" : "idle"}>
      {pending ? "Intervention et confirmation de la sauvegarde…" : feedback?.message ?? "Le diagnostic ne dépense aucune marque."}
    </p>
    <details className={styles.rules}><summary>Ce que l’atelier conserve</summary>
      <p>Le retour de chasse garde les dommages et la disponibilité de chaque masque. Changer de modèle ne répare pas les autres pièces.</p>
      <p>La remise à disposition d’un modèle indisponible garde son état consigné. Elle ne constitue pas une récupération jouée de l’objet abandonné.</p>
      <p>L’intervention et son paiement sont confirmés ensemble dans votre campagne. Une chasse suspendue doit être reprise ou terminée avant une intervention.</p>
    </details>
  </section>;
}
