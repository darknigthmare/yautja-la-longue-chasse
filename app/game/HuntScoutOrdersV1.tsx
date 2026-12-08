"use client";

import {
  HUNT_SCOUT_PROFILES_V1,
  huntScoutCommandMessageV1,
  type HuntScoutCommandV1, type HuntScoutKindV1, type HuntScoutPhaseV1, type HuntScoutStateV1,
  type HuntScoutPointV1, type HuntScoutOrderPreviewV4,
} from "./systems/huntScoutV1";
import styles from "./HuntScoutOrdersV1.module.css";

export interface HuntScoutOrdersV1Props {
  scout: HuntScoutStateV1 | null;
  kind: HuntScoutKindV1;
  disabled?: boolean;
  owner: { x: number; y: number; facing: -1 | 1 };
  onCommand: (command: HuntScoutCommandV1) => void;
  /** A point selected in the actual hunt, never a live enemy reference. */
  target?: HuntScoutPointV1 | null;
  onRequestTarget?: (type: "scout" | "patrol") => void;
  orderPreviews?: Partial<Record<"scout" | "patrol", HuntScoutOrderPreviewV4>>;
}
const PHASE_LABELS: Record<HuntScoutPhaseV1, string> = {
  docked: "Prêt au départ", deploying: "Déploiement", following: "En accompagnement", holding: "En observation",
  scouting: "Reconnaissance", patrolling: "En patrouille", returning: "Retour en cours", landed: "Au sol",
  damaged: "Hors de combat", spent: "Unité consommée",
};

/** Commands remain native buttons; the simulation accepts/refuses and charges
 * the action. This view never creates a scout or mutates a mission reserve. */
export default function HuntScoutOrdersV1({ scout, kind, disabled = false, owner, onCommand,
  target = null, onRequestTarget, orderPreviews }: HuntScoutOrdersV1Props) {
  const profile = HUNT_SCOUT_PROFILES_V1[kind];
  const matching = scout === null || scout.kind === kind;
  const state = matching ? scout : null;
  const phase = state?.phase ?? "docked";
  const resource = Math.round((state?.resource ?? 1) * 100);
  const charges = state?.charges ?? 2;
  const active = ["deploying", "following", "holding", "scouting", "patrolling", "returning"].includes(phase);
  const ground = phase === "landed" || phase === "damaged";
  const linked = !state || state.linkLostSeconds === 0;
  const broken = (state?.health ?? profile.maxHealth) <= 0;
  const tired = profile.reusable && (state?.resource ?? 1) < profile.returnThreshold + 0.1;
  const depleted = !profile.reusable && charges === 0;
  const canLaunch = (phase === "docked" || phase === "spent" && !profile.reusable) && !(profile.reusable && broken) && !tired && !depleted;
  const orderLocked = disabled || !matching || !linked || !active || phase === "deploying" || (state?.resource ?? 1) <= profile.returnThreshold;
  const recoverNear = !!state && Math.hypot(state.x - owner.x, state.y - owner.y) <= 52;
  const status = !matching ? "Équipement en cours de changement" : phase === "docked" && broken
    ? profile.technology ? "Réparation nécessaire" : "Soins nécessaires"
    : phase === "docked" && tired ? profile.technology ? "Batterie insuffisante" : "Au repos"
      : phase === "spent" && charges > 0 ? "Unité de réserve prête" : PHASE_LABELS[phase];
  const launchTitle = profile.reusable && broken ? "Réparation ou soins nécessaires." : tired ? profile.technology
    ? "Batterie insuffisante pour un nouveau départ pendant cette chasse." : "Laisse l’animal se reposer avant un nouveau départ."
    : depleted ? "Aucun drone jetable en réserve." : "Déployer l’éclaireur équipé.";
  const pointOrder = (type: "scout" | "patrol") => {
    if (target) onCommand({ type, point: { x: target.x, y: target.y } });
    else if (onRequestTarget) onRequestTarget(type);
    else onCommand({ type, point: { x: owner.x + owner.facing * (type === "scout" ? 360 : 270),
      y: owner.y - (type === "scout" ? 72 : 80) } });
  };
  const pointOrderDisabled = (type: "scout" | "patrol") => orderLocked ||
    !!target && orderPreviews?.[type]?.accepted === false;
  const pointOrderTitle = (type: "scout" | "patrol") => target && orderPreviews?.[type]?.reason
    ? huntScoutCommandMessageV1(orderPreviews[type]!.reason)
    : target ? "Envoyer l’éclaireur au point choisi." : onRequestTarget ? "Désigner un point dans le terrain de chasse." : undefined;
  return <section className={styles.orders} aria-label={`Ordres de ${profile.label}`}
    data-hunt-scout-orders="v1" data-scout-kind={kind} data-scout-phase={phase} data-scout-linked={linked}>
    <div className={styles.heading}>
      <strong>{profile.label}</strong>
      <span className={styles.phase} role="status">{status}</span>
    </div>
    <div className={styles.resources}>
      <label className={styles.gauge}>
        <span>{profile.technology ? "Batterie" : "Endurance"} {resource} %</span>
        <progress value={resource} max={100} aria-label={`${profile.technology ? "Batterie" : "Endurance"} de ${profile.label}`} />
      </label>
      <span className={styles.health}>PV {Math.ceil(state?.health ?? profile.maxHealth)} / {profile.maxHealth}</span>
      {!profile.reusable && <span data-scout-charges={charges}>{charges} {charges === 1 ? "unité en réserve" : "unités en réserve"}</span>}
      {state?.cloaked && <span className={styles.camo}>Camouflage actif</span>}
    </div>
    {state && !linked && active && <p className={styles.notice} role="status">{profile.technology ? "Liaison interrompue" : "Hors de portée des ordres"}
      {profile.reusable ? " · retour autonome" : " · extinction si le lien ne revient pas"}</p>}
    <div className={styles.buttons} role="group" aria-label="Commandes de l’éclaireur">
      {!active && !ground && <button type="button" className={styles.primary} data-scout-command="deploy"
        disabled={disabled || !matching || !canLaunch} title={launchTitle} onClick={() => onCommand({ type: "deploy" })}>
        {profile.technology ? "Déployer" : "Envoyer l’éclaireur"}</button>}
      {active && <>
        <button type="button" data-scout-command="follow" disabled={orderLocked} aria-pressed={phase === "following"}
          onClick={() => onCommand({ type: "follow" })}>Suivre</button>
        <button type="button" data-scout-command="hold" disabled={orderLocked} aria-pressed={phase === "holding"}
          onClick={() => onCommand({ type: "hold" })}>Rester</button>
        <button type="button" data-scout-command="scout" disabled={pointOrderDisabled("scout")} aria-pressed={phase === "scouting"}
          title={pointOrderTitle("scout")} onClick={() => pointOrder("scout")}>
          {target ? "Reconnaître ici" : onRequestTarget ? "Choisir un point" : "Reconnaître devant"}</button>
        <button type="button" data-scout-command="patrol" disabled={pointOrderDisabled("patrol")} aria-pressed={phase === "patrolling"}
          title={pointOrderTitle("patrol")} onClick={() => pointOrder("patrol")}>
          {target ? "Patrouiller ici" : onRequestTarget ? "Choisir une patrouille" : "Patrouiller"}</button>
        <button type="button" data-scout-command="recall" disabled={disabled || !matching || !linked || phase === "returning"}
          title={profile.reusable ? "Faire revenir l’éclaireur jusqu’au porteur." : "Éteindre ce drone jetable ; aucune unité ne sera remboursée."}
          onClick={() => onCommand({ type: "recall" })}>{profile.reusable ? "Rappeler" : "Désactiver"}</button>
      </>}
      {ground && <button type="button" className={styles.primary} data-scout-command="recover"
        disabled={disabled || !matching || !recoverNear} title={recoverNear ? "Récupération de proximité, sans réparation ni recharge." : "Rapproche-toi de l’éclaireur au sol."}
        onClick={() => onCommand({ type: "recover" })}>Récupérer</button>}
      {active && target && onRequestTarget && <button type="button" data-scout-command="choose-point"
        disabled={orderLocked} onClick={() => onRequestTarget("scout")}>Changer de point</button>}
    </div>
    {active && target && <div className={styles.target} data-scout-target="selected" aria-label="Point de reconnaissance choisi">
      <strong>Point choisi dans le terrain</strong>
      {(["scout", "patrol"] as const).map(type => {
        const preview = orderPreviews?.[type];
        if (!preview) return null;
        return <p key={type} data-scout-preview={type} data-scout-order-accepted={preview.accepted}
          className={preview.accepted ? styles.estimate : styles.notice}>
          <span>{type === "scout" ? "Reconnaissance" : "Patrouille"} : </span>
          {preview.requiredResource !== null && <span>réserve minimale {Math.ceil(preview.requiredResource * 100)} %
            {profile.reusable && preview.returnSeconds !== null ? ` · retour estimé ${Math.ceil(preview.returnSeconds)} s` : ""}. </span>}
          {!preview.accepted && <span>{huntScoutCommandMessageV1(preview.reason)}</span>}
        </p>;
      })}
      {orderPreviews && <p className={styles.hint}>{profile.reusable
        ? "La réserve tient compte des détours et du retour au porteur. Le terrain et tes déplacements peuvent la modifier."
        : "La réserve couvre le trajet et un relevé. Ce drone jetable ne revient pas en réserve."}</p>}
    </div>}
    <p className={styles.hint}>{ground ? "Approche-toi pour le récupérer. La récupération ne le répare pas et ne recharge pas sa batterie."
      : profile.technology ? "Les repères indiquent la dernière position observée."
        : "Animal de clan · repos au portage, retour avant épuisement."}</p>
  </section>;
}
