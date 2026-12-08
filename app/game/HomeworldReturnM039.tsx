import {
  HOMEWORLD_RETURN_CONTACTS_M039,
  HOMEWORLD_RETURN_LINKS_M039,
  type HomeworldReturnActionM039,
  type HomeworldReturnM039 as ReturnReceipt,
} from "./systems/homeworldReturnM039";
import type { MissionDefinition } from "./types";
import styles from "./HomeworldCity.module.css";
import SkillCheckV208 from "./SkillCheckV208";

const goals = {
  assigned: "Rejoins la maîtresse des parures à l’Atelier des parures.",
  "part-ready": "Rapporte la pièce à l’Officier des quais au Contrôle d’amarrage.",
  mounted: "Mets le relais sous charge depuis le Contrôle d’amarrage.",
  commissioned: "Remets le rapport et choisis le lien que tu veux renouer.",
  reported: "Le relais est en service. Le rapport a été remis.",
} as const;

export function HomeworldReturnJournalM039({ receipt, disabled, onGuide }: {
  receipt: ReturnReceipt;
  disabled: boolean;
  onGuide: (landmarkId: string) => void;
}) {
  const destination = receipt.phase === "assigned" ? HOMEWORLD_RETURN_CONTACTS_M039.artisan : HOMEWORLD_RETURN_CONTACTS_M039.officer;
  return (
    <section className={styles.help} aria-label="Retour au Homeworld" data-homeworld-return-journal-m039={receipt.phase}>
      <strong>Revenir chez les siens</strong> · {goals[receipt.phase]}
      {receipt.phase !== "reported" && (
        <button type="button" className="ghost-button small" disabled={disabled} onClick={() => onGuide("point:" + destination.pointId)}>
          Indiquer le chemin
        </button>
      )}
    </section>
  );
}

export default function HomeworldReturnM039({ contact, receipt, hunts, disabled, onAction, onRealtime }: {
  contact: "officer" | "artisan";
  receipt?: ReturnReceipt;
  hunts: readonly MissionDefinition[];
  disabled: boolean;
  onAction: (action: HomeworldReturnActionM039) => void;
  /** R2-M039 real-time run (2026-12-06), offered beside the classic buttons; the choice is never stored. */
  onRealtime?: () => void;
}) {
  if (!hunts.length || (contact === "artisan" && !receipt)) return null;
  const phase = receipt?.phase ?? "offer";
  const mentioned = receipt ? hunts.filter(hunt => receipt.huntIds.includes(hunt.id)) : hunts;
  const completedLink = receipt?.phase === "reported" && HOMEWORLD_RETURN_LINKS_M039.find(link => link.id === receipt.link);

  return (
    <section className={styles.notice} aria-label="Revenir chez les siens" data-homeworld-return-m039={phase}>
      <h4>Revenir chez les siens</h4>
      {contact === "officer" && (
        <p>« Les rapports du quai attestent ton retour de chasse. Mondes visités : {mentioned.map(hunt => hunt.planetName).join(", ")}. Le relais a besoin de tes mains. »</p>
      )}
      {contact === "artisan" && (
        <p>« J’ai croisé le rapport de ton retour de {mentioned[0]?.planetName}. Pose le relevé de la platine ici. »</p>
      )}
      {phase === "offer" && <button type="button" disabled={disabled} onClick={() => onAction({ kind: "accept" })}>Prendre en charge le relais du quai</button>}
      {phase === "assigned" && contact === "artisan" && (
        <SkillCheckV208 label="Ajuster et prendre le disjoncteur" spec={{ hits: 2, zone: [.4, .6], period: 1.6 }} disabled={disabled} onSuccess={() => onAction({ kind: "receive-part" })} />
      )}
      {phase === "part-ready" && contact === "officer" && <SkillCheckV208 label="Monter le disjoncteur" spec={{ hits: 2, zone: [.35, .55], period: 1.4 }} disabled={disabled} onSuccess={() => onAction({ kind: "mount" })} />}
      {phase === "mounted" && contact === "officer" && <SkillCheckV208 label="Tester le relais sous charge" spec={{ hits: 3, zone: [.42, .62], period: 1.2 }} disabled={disabled} onSuccess={() => onAction({ kind: "test" })} />}
      {phase === "commissioned" && contact === "officer" && (
        <div>
          <p>À qui transmets-tu le rapport de remise en service ?</p>
          {HOMEWORLD_RETURN_LINKS_M039.map(link => (
            <button key={link.id} type="button" disabled={disabled} onClick={() => onAction({ kind: "report", link: link.id })}>{link.label}</button>
          ))}
        </div>
      )}
      {onRealtime && contact === "officer" && (
        <div data-homeworld-return-realtime-choice-m039>
          <p>Ou mène toi-même la remise en service, en temps réel : quai, atelier, relais et témoin. Le registre est le même.</p>
          <button type="button" disabled={disabled} data-homeworld-return-realtime-launch-m039 onClick={onRealtime}>Mener la remise en service · temps réel</button>
        </div>
      )}
      {phase !== "offer" && <p>{goals[phase]}</p>}
      {completedLink && <p data-homeworld-return-link-m039={completedLink.id}>{completedLink.reply}</p>}
    </section>
  );
}
