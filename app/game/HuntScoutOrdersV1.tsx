"use client";

import {
  HUNT_SCOUT_PROFILES_V1,
  type HuntScoutCommandV1, type HuntScoutKindV1, type HuntScoutPhaseV1, type HuntScoutStateV1,
} from "./systems/huntScoutV1";
import styles from "./HuntScoutOrdersV1.module.css";

export interface HuntScoutOrdersV1Props {
  scout: HuntScoutStateV1 | null;
  kind: HuntScoutKindV1;
  disabled?: boolean;
  owner: { x: number; y: number; facing: -1 | 1 };
  onCommand: (command: HuntScoutCommandV1) => void;
}
const PHASE_LABELS: Record<HuntScoutPhaseV1, string> = {
  docked: "Prêt au départ", deploying: "Déploiement", following: "En accompagnement", holding: "En observation",
  scouting: "Reconnaissance", patrolling: "En patrouille", returning: "Retour en cours", landed: "Au sol",
  damaged: "Hors de combat", spent: "Unité consommée",
};

/** Commands remain native buttons; the simulation accepts/refuses and charges
 * the action. This view never creates a scout or mutates a mission reserve. */
export default function HuntScoutOrdersV1({ scout, kind, disabled = false, owner, onCommand }: HuntScoutOrdersV1Props) {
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
        <button type="button" data-scout-command="scout" disabled={orderLocked} aria-pressed={phase === "scouting"}
          onClick={() => onCommand({ type: "scout", point: { x: owner.x + owner.facing * 360, y: owner.y - 72 } })}>Reconnaître devant</button>
        <button type="button" data-scout-command="patrol" disabled={orderLocked} aria-pressed={phase === "patrolling"}
          onClick={() => onCommand({ type: "patrol", point: { x: owner.x + owner.facing * 270, y: owner.y - 80 } })}>Patrouiller</button>
        <button type="button" data-scout-command="recall" disabled={disabled || !matching || !linked || phase === "returning"}
          title={profile.reusable ? "Faire revenir l’éclaireur jusqu’au porteur." : "Éteindre ce drone jetable ; aucune unité ne sera remboursée."}
          onClick={() => onCommand({ type: "recall" })}>{profile.reusable ? "Rappeler" : "Désactiver"}</button>
      </>}
      {ground && <button type="button" className={styles.primary} data-scout-command="recover"
        disabled={disabled || !matching || !recoverNear} title={recoverNear ? "Récupération de proximité, sans réparation ni recharge." : "Rapproche-toi de l’éclaireur au sol."}
        onClick={() => onCommand({ type: "recover" })}>Récupérer</button>}
    </div>
    <p className={styles.hint}>{ground ? "Approche-toi pour le récupérer. La récupération ne le répare pas et ne recharge pas sa batterie."
      : profile.technology ? "Les repères indiquent la dernière position observée."
        : "Animal de clan · repos au portage, retour avant épuisement."}</p>
  </section>;
}
