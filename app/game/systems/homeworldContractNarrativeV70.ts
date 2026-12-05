import { HOMEWORLD_CHAIN_CONTRACTS_V69, contractRegionNameV68, contractRequirementsV69,
  isHomeworldContractsV68, normalizeHomeworldContractsV68, type ContractFieldActionV68,
  type ContractFieldEventV68 } from './homeworldContractsV68';

/** Original dialogue for this game's existing commissions. Presentation only:
 * dialogue never submits a receipt, pays marks, changes rank or opens a gate. */
export const HOMEWORLD_CONTRACT_VOICES_V70 = {
  "v69-return-1": {
    "motive": "L’Artisane prépare les attaches que les chasseurs emportent dehors. Pour aider la Soigneuse à préparer les retours, elle veut connaître les signes encore lisibles dans la cendre et la vapeur.",
    "relation": "L’Artisane prépare les prochains départs avec la Soigneuse.",
    "briefing": "Une piste peut disparaître sous la cendre sans que la bête ait quitté les lieux. Suis le cuirassé des Cendres, puis regarde ce que la vapeur laisse voir dans les Grottes. Compare tes repères avec ceux des guides avant de revenir.",
    "delivery": "Montre-moi les appuis du cuirassé, puis ce que tu as retrouvé sous la vapeur. Je veux pouvoir expliquer la différence à celle qui attend les blessés.",
    "thanks": "Tu as suivi les traces jusque dans ce qui les brouillait. La Soigneuse aura tes observations ; retrouve-la à la maison des délégations. Elle sait ce qu’un chasseur épuisé peut encore lire sur son chemin."
  },
  "v69-return-2": {
    "motive": "La Soigneuse pense à celui qui rentre en portant un compagnon. Les racines des Marais lui demandent des appuis sûrs ; elle veut aussi retrouver les balises de la vieille cordée.",
    "relation": "La Soigneuse reprend les observations confiées à l’Artisane.",
    "briefing": "L’Artisane m’a transmis ce que tu as vu. Avec un frère sur l’épaule, on ne cherche plus la piste de la même façon. Tiens les deux balises des Marais, puis ramène celles de la cordée dans la Couronne. Laisse ses effets personnels en place.",
    "delivery": "Dis-moi comment les balises ont tenu dans les Marais, puis pose ici la caisse de la Couronne. Rapporte aussi ce que les guides t’ont confirmé au retour.",
    "thanks": "Les deux repères des Marais ont tenu pendant ton passage, et la caisse de la cordée est revenue. Je confie ton récit à l’Officier des quais. Va le voir : sa route est encore battue par les rafales."
  },
  "v69-return-3": {
    "motive": "L’Officier des quais doit savoir où les chasseurs retrouvent leurs repères et où une présence côtière coupe leur approche. Les retours transmis par la Soigneuse lui donnent un point de départ.",
    "relation": "L’Officier des quais prépare la suite du retour avec la Soigneuse.",
    "briefing": "La Soigneuse m’a parlé de ton retour. Aux Orages, refixe les deux balises avant que le vent frappe. Puis suis les traces du rivage et observe ce qui y passe. Reste sur la terre ferme : reconnais l’approche sans prendre le large.",
    "delivery": "Commence par les balises : quand as-tu dû quitter leur pied ? Puis montre-moi la piste du rivage et ton poste d’observation. Je transmettrai ces repères à la Forge.",
    "thanks": "Je sais ce que tu as tenu dans le vent et ce que tu as vu sur la côte. La Maîtresse des parures recevra ce récit. Rejoins-la à la Forge : il lui reste des relais à examiner."
  },
  "v69-return-4": {
    "motive": "La Maîtresse des parures veut retrouver les boîtiers utilisables et comprendre ce qui passe près des relais. Les marques anciennes des Ruines lui imposent aussi de choisir ce qu’elle laissera en place.",
    "relation": "La Forge réunit le matériel revenu et les observations des trois postes.",
    "briefing": "Rapporte les boîtiers des Grottes. Au Verre, regarde où ressort le fouisseur : je ne veux pas placer une attache sur son passage. Dans les Ruines, relève les marques sans les arracher. Ce qui porte la mémoire d’un autre ne devient pas notre matériau.",
    "delivery": "Pose les boîtiers. Montre ensuite les passages du fouisseur et les marques restées dans les Ruines. Je dois reconnaître ce que je peux reprendre et ce que je dois laisser.",
    "thanks": "Le matériel est ici, les passages sont décrits et les marques sont restées à leur place. Tu as tenu ta part jusqu’au dernier retour. Je garde ton nom avec ce travail ; ces chemins demanderont encore de la vigilance."
  },
  "v69-measure-1": {
    "motive": "L’Artisane veut savoir si le chasseur reconnaît l’instant où une proie change de mouvement. Elle lui demande de regarder avant que la Forge ne l’envoie éprouver sa distance au combat.",
    "relation": "L’Artisane prépare l’approche ; la Forge demandera ensuite la confrontation.",
    "briefing": "Regarde le cuirassé avant sa charge et le sol avant que le fouisseur reparaisse. Approche sans les provoquer. Reviens avec les repères que tu as vus, après les avoir comparés à ceux de chaque guide.",
    "delivery": "Montre-moi ce qui t’a fait t’arrêter devant chaque bête. Si tu confonds leurs distances, tu le paieras au premier engagement. Je veux entendre les deux approches.",
    "thanks": "Tu sais maintenant ce que chacune t’a laissé voir. Garde ces distances en mémoire. La Forge peut te faire éprouver celle du fouisseur ; l’observer était le premier temps de cette sortie."
  },
  "v69-measure-2": {
    "motive": "La Maîtresse des parures éprouve la distance étudiée auprès de l’Artisane : esquiver le fouisseur et trouver trois ouvertures. Elle veut ensuite voir le chasseur retrouver une piste que sa vision thermique distingue mal.",
    "relation": "La Forge met à l’épreuve ce que le chasseur a appris à observer.",
    "briefing": "Au Verre, laisse passer deux charges et touche dans trois ouvertures différentes. Cette épreuve s’arrête quand le fouisseur se retire. Puis gagne la Couronne : si ta visière hésite, lis ce que la bête a laissé au sol.",
    "delivery": "Raconte les ouvertures prises au Verre, puis les empreintes qui t’ont conduit à la bête de la Couronne. La Conservatrice doit savoir ce que tu as affronté et ce que tu as seulement observé.",
    "thanks": "Tu as trouvé tes ouvertures, puis repris la piste sur un autre terrain. Je reconnais ces deux gestes. La Conservatrice t’attend : ce qu’elle garde exige aussi de savoir où arrêter sa main."
  },
  "v69-measure-3": {
    "motive": "La Conservatrice garde les marques de chasseurs absents. Elle demande de lire les traces des Ruines et de récupérer la caisse du relais extérieur, en respectant les lieux dont elle ne confie pas la garde au joueur.",
    "relation": "La Conservatrice reçoit le récit de la Forge et confie la garde des marques.",
    "briefing": "Dans les Ruines, regarde ce que d’autres ont laissé. Garde leurs marques en place. Pour atteindre le relais de la Réserve, reviens d’abord de l’enquête du convoi : les Marches, puis le journal, la diversion et le passage du Verre. Je te confie la récupération de sa caisse extérieure ; les archives et les enclos restent scellés.",
    "delivery": "Montre les traces des Ruines, puis pose ici la caisse du relais. Dis où tu t’es arrêté. Un récit qui respecte ses limites m’est plus utile qu’une histoire de ce que personne n’a vu.",
    "thanks": "Les marques sont restées en place et la caisse du relais est revenue. Je garde ton témoignage avec celui des guides. Retrouve l’Officier des quais ; il t’attend pour la dernière sortie."
  },
  "v69-measure-4": {
    "motive": "L’Officier des quais confie une sortie qui demande de combattre, de garder les repères puis d’observer. Il veut un chasseur capable de poursuivre sa tâche quand l’occasion d’une prise pourrait l’en détourner.",
    "relation": "L’Officier des quais attend les gestes appris auprès des trois autres postes.",
    "briefing": "Sur la côte, évite deux charges et trouve trois ouvertures. Laisse ensuite la bête se retirer. Dans la Jungle, tiens les deux balises. Aux Orages, observe le planeur. Ne perds pas le but de ta sortie en voyant passer une autre proie.",
    "delivery": "Dis comment tu as tenu devant la proie côtière, puis devant les balises de la Jungle. Termine par ce que le planeur t’a laissé voir. Chaque guide doit avoir reçu le retour qui le concerne.",
    "thanks": "Tu es revenu de tes trois tâches : la confrontation, les repères et l’observation. Je reconnais la maîtrise que tu y as montrée. Le travail promis est terminé ; tes prochains adversaires demanderont leur propre lecture."
  }
} as const;

export type ContractNarrativePhaseV70 = 'locked' | 'briefing' | 'departure' | 'field' | 'guide' | 'delivery' | 'paused' | 'thanks';
const PHASE_NAMES: Record<ContractNarrativePhaseV70, string> = { locked: 'Un engagement à terminer', briefing: 'Avant le départ',
  departure: 'Prochaine sortie', field: 'Sur le terrain', guide: 'Retour au guide', delivery: 'Raconter le retour', paused: 'Demande mise de côté', thanks: 'Ce que reconnaît ton interlocuteur' };
const EVIDENCE: Record<ContractFieldActionV68, readonly string[]> = {
  survey: ['Écouter le guide et inspecter les trois indices dans l’ordre.', 'Revenir au même guide après le relevé.'],
  track: ['Écouter le guide et inspecter les trois indices dans l’ordre.', 'Observer calmement la proie à distance puis consigner son observation.', 'Revenir au même guide ; l’animal reste vivant.'],
  ward: ['Écouter le guide et inspecter les trois indices dans l’ordre.', 'Fixer les deux balises distinctes pendant leurs avertissements.', 'Quitter physiquement la zone avant le danger, puis revenir au guide.'],
  recover: ['Écouter le guide et inspecter les trois indices dans l’ordre.', 'Entrer pendant l’avertissement et quitter physiquement la zone avant le danger.', 'Relever la caisse pendant l’accalmie, puis revenir au guide.'],
  challenge: ['Écouter le guide, inspecter les trois indices et consigner l’observation.', 'Éviter au moins deux charges et placer trois touches dans trois reprises différentes.', 'Laisser la proie se retirer vivante, puis revenir au guide.'],
};
export function contractEvidenceInstructionsV70(action: ContractFieldActionV68): readonly string[] { return EVIDENCE[action]; }
/** Correct the inherited displayed timing without rewriting a published V68
 * definition or an accepted checkpoint. The physical reducer remains authoritative. */
export function contractBriefDisplayV70(id: string, original: string): string {
  return id === 'pillar-jungle-ward' ? 'Jungle des Piliers · Après les trois relevés, fixe les deux balises pendant les avertissements du danger local. Quitte sa zone avant le déclenchement, puis reviens au guide.' : original;
}
function proofSummary(proof: ContractFieldEventV68) {
  if (proof.action === 'track') return 'Observation calme consignée après trois indices ; durée reconnue sur place.';
  if (proof.action === 'ward') return `Deux balises distinctes fixées ; ${proof.evaded} danger${proof.evaded > 1 ? 's' : ''} évité${proof.evaded > 1 ? 's' : ''}.`;
  if (proof.action === 'challenge') return `${proof.evaded} charges évitées et trois touches distinctes ; retrait vivant de la proie.`;
  if (proof.action === 'recover') return 'Caisse relevée après trois indices et un danger physiquement évité.';
  return 'Trois indices inspectés dans l’ordre, après l’entretien avec le guide.';
}

/** Derived only from the strictly validated durable ledger. Invalid or future
 * data never yields a fictional acknowledgement, thanks or unlock. */
export function contractChapterNarrativeV70(value: unknown, id: string) {
  if (value !== undefined && !isHomeworldContractsV68(value)) return null;
  const definition = HOMEWORLD_CHAIN_CONTRACTS_V69.find(item => item.id === id);
  if (!definition) return null;
  const voice = HOMEWORLD_CONTRACT_VOICES_V70[id as keyof typeof HOMEWORLD_CONTRACT_VOICES_V70];
  if (!voice) return null;
  const state = normalizeHomeworldContractsV68(value), entry = state.entries.find(item => item.id === id), requirements = contractRequirementsV69(state, id);
  const index = entry?.status === 'abandoned' ? 0 : entry?.stages.findIndex(stage => stage.reportTick === null) ?? 0;
  const stage = entry && index >= 0 ? entry.stages[index] : null;
  const phase: ContractNarrativePhaseV70 = !entry ? requirements.met ? 'briefing' : 'locked' : entry.status === 'completed' ? 'thanks'
    : entry.status === 'abandoned' ? 'paused' : index === -1 ? 'delivery' : stage?.proof ? 'guide' : stage?.runId ? 'field' : 'departure';
  const objective = definition.objectives[index >= 0 ? index : 0], region = contractRegionNameV68(objective.regionId);
  const confirmedReports = (entry?.status === 'abandoned' ? [] : entry?.stages ?? []).flatMap(item => item.reportTick !== null && item.proof
    ? [`${contractRegionNameV68(item.regionId)} : ${proofSummary(item.proof)} Retour confirmé par le guide.`] : []);
  const accessNotice = id === 'v69-measure-3' ? 'Accès sensible à la Réserve : inspecte le trophée du convoi au Contrôle d’amarrage, rapporte l’enquête complète des Marches, puis celle du Désert de Verre (journal, diversion et passage). Les seuls rapports des villages ne la remplacent pas. Ces enquêtes autonomes attendent leur autorisation adulte ; cette demande ne donne ni rang ni dérogation.' : null;
  const reply = (phase === 'thanks' ? voice.thanks : phase === 'delivery' ? voice.delivery : phase === 'locked' ? requirements.message
    : phase === 'paused' ? 'La demande reste dans ton carnet. Reviens auprès de celui qui te l’a confiée avant de repartir sur ces pistes.'
    : phase === 'guide' ? `Ton geste dans ${region} est consigné. Reviens au guide de ce village pour lui raconter ce que tu as fait.`
    : phase === 'field' ? `Tu es parti pour ${region}. ${objective.text}`
    : phase === 'departure' && index > 0 ? `Le retour précédent est confirmé. Poursuis maintenant vers ${region} : ${objective.text}` : voice.briefing)
    + (phase === 'departure' && index === 1 && accessNotice ? ` ${accessNotice}` : '');
  return { id, title: definition.title, speaker: definition.giverName, phase, phaseLabel: PHASE_NAMES[phase], reply, motive: voice.motive, relation: voice.relation,
    stageIndex: index >= 0 ? index : null, requiredEvidence: index >= 0 ? EVIDENCE[objective.action]
      : definition.objectives.flatMap(item => EVIDENCE[item.action].map(line => `${contractRegionNameV68(item.regionId)} · ${line}`)), confirmedReports,
    reportIntroduction: voice.delivery, accessNotice, rewardMarks: definition.rewardMarks, pointId: definition.pointId, buildingId: definition.buildingId };
}

/** Contextual field/guide presentation. A matching accepted run is mandatory;
 * service dialogue, visiting a region or a pending uncommitted event is not a proof. */
export function contractRegionNarrativesV70(value: unknown, context: { regionId: string; runId: string; suspended?: boolean }) {
  if (!isHomeworldContractsV68(value) || context.suspended) return [];
  const state = normalizeHomeworldContractsV68(value);
  return state.entries.filter(entry => entry.status === 'active').flatMap(entry => {
    const definition = HOMEWORLD_CHAIN_CONTRACTS_V69.find(item => item.id === entry.id);
    if (!definition) return [];
    const index = entry.stages.findIndex(stage => stage.regionId === context.regionId && stage.runId === context.runId);
    if (index < 0) return [];
    const stage = entry.stages[index], objective = definition.objectives[index], narrative = contractChapterNarrativeV70(state, entry.id)!;
    const status = stage.reportTick !== null ? 'reported' : stage.proof ? 'guide' : 'field';
    return [{ id: entry.id, title: definition.title, giverName: definition.giverName, stageIndex: index, action: objective.action, status,
      instruction: status === 'reported' ? `Retour confirmé pour « ${definition.title} ». ${narrative.phase === 'delivery' ? `Rejoins ${definition.giverName} et raconte ton retour.` : narrative.reply}`
        : status === 'guide' ? `Action consignée pour « ${definition.title} ». Reviens au guide de ce village ; ${definition.giverName} attend encore ton retour.` : objective.text,
      requiredEvidence: EVIDENCE[objective.action], confirmedReport: stage.reportTick !== null && stage.proof ? proofSummary(stage.proof) : null,
      speakerReply: narrative.reply }];
  });
}
