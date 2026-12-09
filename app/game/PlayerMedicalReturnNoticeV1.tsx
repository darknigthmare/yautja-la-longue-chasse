import { playerMedicalReturnViewV1, type PlayerMedicalReturnIdentityV1 } from "./systems/playerProstheticsReturnV1";

export default function PlayerMedicalReturnNoticeV1({ state, ownerCreatedAt, identity, persisted }: {
  state: unknown; ownerCreatedAt: string; identity: PlayerMedicalReturnIdentityV1 | null; persisted: boolean;
}) {
  const view = playerMedicalReturnViewV1(state, ownerCreatedAt, identity, persisted);
  if (!view) return null;
  if (view.status === "pending") return <aside className="source-badge" aria-label="Bilan médical du retour"
    data-player-medical-return-v1="pending" role="status">
    <h2>Retour médical en attente</h2>
    <p>La sauvegarde du retour n’est pas encore confirmée. Réessayez son enregistrement avant de rejoindre les soins ; le résultat de cette chasse reste conservé.</p>
  </aside>;
  return <aside className="source-badge" aria-label="Bilan médical du retour" data-player-medical-return-v1="confirmed">
    <h2>{view.label} · {view.action === "reconstruct" ? "Reconstruction disponible"
      : view.action === "repair" ? "Réparation disponible" : view.needsCare ? "Soins disponibles" : "Fonctions restaurées"}</h2>
    <p>{view.condition}. Le traumatisme de cette sortie est inscrit dans votre dossier.</p>
    {view.needsCare && <>
      <p>Rejoignez le poste de l’infirmerie de votre vaisseau ou le soigneur de la Maison des soins.
        {view.action === "reconstruct" ? " La prothèse nécessaire est prise en charge."
          : view.action === "repair" ? " La réparation de votre prothèse est prise en charge." : " Les soins essentiels sont pris en charge."}
        {" "}Aucune marque, aucun honneur et aucun rang ne sont retirés pour ce traitement.</p>
      <p>{view.movementPenaltyPercent ? `La marche est ralentie de ${view.movementPenaltyPercent} %.` : "La récupération assistée conserve votre vitesse de marche."}
        {" "}Le saut, l’esquive et les actions essentielles restent disponibles.</p>
    </>}
  </aside>;
}
