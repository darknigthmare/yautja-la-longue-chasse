import { HOMEWORLD_BUILDINGS } from './homeworldCity';
import { homeworldInteriorForBuildingV64 } from './homeworldInteriorsV64';
import { homeworldResidentActivityV69, type HomeworldResidentV69 } from './homeworldLifeV69';
import type { HomeworldElementRecordV64 } from './homeworldElementCodexV64';

export const HOMEWORLD_RESIDENT_TOPICS_V75 = [
  { id: 'daily', label: 'Ton travail' },
  { id: 'places', label: 'Les lieux proches' },
  { id: 'customs', label: 'Les usages du clan' },
] as const;
export type HomeworldResidentTopicV75 = typeof HOMEWORLD_RESIDENT_TOPICS_V75[number]['id'];

/** Authored everyday life of this playable clan. These are local adaptations,
 * never a universal Yautja government, invented canon rite or free reward. */
const districts = {
  port: {
    daily: ['Quand les moteurs couvrent les appels, regarde les équipes du quai : elles attendent que la charge repose avant de passer dessous. Le chemin longe le pad.', 'Les gros appareils restent en orbite. Ici, nous attendons leurs navettes ; une coque brûlante peut encore cacher une attache rompue. Les équipes vérifient la charge avant le prochain départ.'],
    customs: 'Ici, nous identifions le destinataire avant d’ouvrir une caisse. Un bien confié au convoi ne devient pas un trophée du porteur.',
    buildings: ['dock-control'],
  },
  market: {
    daily: ['Sous la halle, les porteurs déposent leurs charges à l’écart des lames exposées. Pour préparer une sortie, rejoins l’armurerie voisine : les demandes y attendent leurs chasseurs.', 'Une ligature peut tenir pendant tout un échange et céder au premier bond. Prends le temps de regarder l’usure sous les parures avant de repartir en chasse.'],
    customs: 'Dans ce marché, une parure ne prouve ni un rang ni une chasse. Les matériaux se négocient ; les exploits restent attachés à ceux qui les ont accomplis.',
    buildings: ['market-canopy', 'market-armory'],
  },
  forges: {
    daily: ['Écoute les coups derrière l’entrée de la forge. Le travail s’interrompt quand une lame revient fendue : les artisans cherchent où l’effort a porté avant de refaire sa fixation.', 'Les parures reposent loin du poste des lames. La maîtresse laisse visibles les anciennes réparations quand leur porteur veut les garder ; la nouvelle pièce doit pourtant tenir sous le choc.'],
    customs: 'Les artisans de ce quartier conservent les marques des commandes. Modifier une arme n’autorise pas à revendiquer l’histoire de son ancien porteur.',
    buildings: ['deep-forge'],
  },
  clans: {
    daily: ['À la maison commune, laisse libre le passage vers l’aile des soins. Une délégation peut rentrer avec un blessé avant que les autres aient fini leur récit.', 'Les visiteurs attendent la réponse de leurs anciens avant de reprendre la route des villages. Leurs armes restent à portée ; leur présence ici ne les fait pas entrer dans notre maison.'],
    customs: 'Sous ce toit, nous recevons plusieurs clans. Nos anciens répondent de notre maison ; chaque délégation porte la parole de la sienne et peut refuser un engagement.',
    buildings: ['clan-lodge'],
  },
  memory: {
    daily: ['Devant une prise sans nom, la conservatrice laisse une place vide au registre. Elle attend le récit de celui qui l’a rapportée ou d’un témoin de la chasse.', 'Ceux qui reviennent reconnaissent parfois une ancienne réparation sur un masque avant de reconnaître son porteur dans le récit. La conservatrice les écoute dans la salle des archives.'],
    customs: 'Nous gardons ensemble le nom du chasseur et le récit de sa prise. Celui qui l’a portée jusqu’ici peut avoir sauvé la mémoire d’un autre ; ce mérite a aussi son nom.',
    buildings: ['memory-vault'],
  },
  terraces: {
    daily: ['Les aspirants reprennent leurs appuis dans le dojo. Depuis le chemin, on entend la cadence se briser quand l’un frappe trop tôt. Leur maître les fait recommencer avant le départ.', 'Au retour, le maître écoute la cohorte avant de parler. Celui qui a atteint la proie doit aussi expliquer où il a laissé les autres et comment il a retrouvé le chemin.'],
    customs: 'Dans notre cohorte, le maître veut voir quand tu frappes et quand tu retiens ta lame. Une ouverture perdue se travaille ; prétendre l’avoir saisie ne t’apprendra rien.',
    buildings: ['training-hall'],
  },
  temple: {
    daily: ['La gardienne reçoit les chasseurs dans le sanctuaire. Ceux qui attendent restent dans le vestibule ; laisse le seuil libre pour le retour de la prochaine cohorte.', 'Les braseros brûlent près des supports du sanctuaire. Une prise arrive parfois avant son récit ; la gardienne attend que son porteur puisse parler pour la présenter.'],
    customs: 'La gardienne de ce sanctuaire reçoit la marque et le récit de notre épreuve. Si les chasseurs se contredisent, elle les fait parler avant d’accorder sa reconnaissance.',
    buildings: ['rite-sanctum'],
  },
  arenas: {
    daily: ['Près de la Fosse, les visiteurs se serrent pour laisser passer les combattants. Garde un œil sur les gardiens de l’entrée : une sortie doit rester libre même quand l’attente grandit.', 'Les Chroniques reprennent des combats anciens. Certains viennent pour les affronter ; d’autres observent la distance à laquelle le vainqueur de chaque récit avait choisi de frapper.'],
    customs: 'Dans la Fosse, reprendre un combat des Chroniques permet d’éprouver sa maîtrise. Le nom de la chasse racontée demeure celui de ses participants ; ta propre chasse t’attend ailleurs.',
    buildings: ['pit-gate'],
  },
  undercity: {
    daily: ['Dans les galeries, un pas résonne bien avant que son auteur apparaisse. Au refuge, nous attendons de voir qui arrive avant de l’appeler par son nom.', 'Le refuge garde une place à l’écart du passage pour ceux qui veulent parler. Certains surveillent encore la porte pendant leur récit ; les habitants leur laissent le temps.'],
    customs: 'Ici, demande à celui qui accuse d’où il a vu la scène. Un nom transmis de bouche en bouche peut devenir une cible avant que le premier témoin ait été entendu.',
    buildings: ['undercity-refuge'],
  },
  enforcers: {
    daily: ['Au bastion, ceux qui reviennent d’intervention déposent leurs relevés dans la salle des preuves. Les gardiens cherchent qui a donné l’ordre et ce qui s’est réellement passé sur place.', 'Une marque arrachée peut désigner son porteur ou celui qui l’a dépouillé. Les gardiens gardent le fragment avec le récit de sa découverte jusqu’à ce que leurs traces concordent.'],
    customs: 'Le capitaine engage les siens sur un mandat du clan. Si tu veux franchir une route gardée, présente-toi à son seuil : ceux qui la tiennent répondent de son accès.',
    buildings: ['enforcer-bastion'],
  },
  citadel: {
    daily: ['Les émissaires se tiennent dans l’aile publique avant l’audience. Ils observent qui traverse le seuil avec eux : une réponse du chef peut engager leurs chasseurs loin d’ici.', 'Après l’audience, chaque délégation emporte la réponse vers les siens. Il faut encore qu’elle soit reçue dans les villages ; la cour ne connaît pas toutes les rivalités qui les divisent.'],
    customs: 'Le chef répond pour notre clan. Un émissaire porte la parole de ses anciens ; avant de compter sur ses chasseurs, nous devons savoir quel engagement il peut prendre.',
    buildings: ['throne-audience'],
  },
  'convoy-works': {
    daily: ['Les caisses passent du dépôt à l’atelier avant de reprendre la route. Les équipes attendent sous l’abri de cour ; les porteurs ont besoin de toute la largeur du passage.', 'Regarde le dessous d’une caisse avant sa remise. Une pierre prise dans la ligature peut l’avoir entamée pendant le trajet ; les outils à réparer attendent à part du prochain convoi.'],
    customs: 'Dans ces ateliers, la garde d’un colis engage son porteur. Les biens confiés ne sont ni un butin personnel ni une preuve de chasse.',
    buildings: ['convoy-workshop', 'convoy-store', 'convoy-south-shelter'],
  },
  'rampart-walk': {
    daily: ['Depuis le poste des remparts, les équipes comparent les passages observés avant de repartir. Celui qui a vu une piste depuis le relais n’a pas forcément éprouvé le sol qui la porte.', 'La lumière écrase les écarts entre les rochers. Suis la voie jusqu’au prochain relais ; de là, tu distingueras le passage et le vide que la crête dissimule.'],
    customs: 'Nos guides repèrent le retour avant de quitter les voies hautes. Montrer une route depuis le rempart engage celui qui la conseille ; au seuil gardé, le passage reste à obtenir.',
    buildings: ['rampart-watch', 'rampart-north-lodge', 'rampart-south-lodge'],
  },
  esplanade: {
    daily: ['Au mausolée, le héraut écoute ceux qui reconnaissent une prise ou son porteur. Il demande ce qu’ils ont vu avant d’ajouter leur récit auprès du trophée.', 'Certains visiteurs s’arrêtent devant une marque longtemps avant de chercher le nom. Le héraut attend : ils ont parfois chassé avec celui dont elle garde le souvenir.'],
    customs: 'Une place laissée vide attend encore un récit. Nous ne la remplissons pas du trophée d’un autre ; ceux qui reviennent doivent pouvoir reconnaître ce qui leur appartient.',
    buildings: ['trophy-mausoleum'],
  },
} as const;
export const HOMEWORLD_DISTRICT_CONVERSATIONS_V75 = districts;

export function homeworldResidentPlacesV75(resident: HomeworldResidentV69) {
  const district = districts[resident.districtId as keyof typeof districts];
  return (district?.buildings ?? []).flatMap(id => {
    const building = HOMEWORLD_BUILDINGS.find(candidate => candidate.id === id);
    const interior = homeworldInteriorForBuildingV64(id);
    return building && interior ? [{ id: `building:${id}`, buildingId: id, label: building.label, description: interior.description }] : [];
  });
}
export function homeworldResidentConversationV75(resident: HomeworldResidentV69, topic: HomeworldResidentTopicV75, seconds: number) {
  const district = districts[resident.districtId as keyof typeof districts];
  if (!district) return 'Je connais cette cité mieux que ta route. Suis les repères jusqu’au prochain seuil ; ceux qui gardent le lieu pourront te dire ce qui t’y attend.';
  if (topic === 'customs') return district.customs;
  if (topic === 'places') return homeworldResidentPlacesV75(resident).map(place => `${place.label} — ${place.description}`).join(' ') + ' Rejoins la porte par les voies de la cité. Présente-toi à celui qui garde le seuil et dis-lui ce qui t’amène.';
  const slot = Math.floor((Math.max(0, seconds) + resident.phaseSeconds) / 60) % 2;
  return `${resident.name ?? resident.role} — ${homeworldResidentActivityV69(resident, seconds)}. ${district.daily[slot]}`;
}

export const HOMEWORLD_CONVERSATION_CODEX_V75: readonly (HomeworldElementRecordV64 & { associatedElementIds: readonly string[] })[] = Object.entries(districts).map(([districtId, content]) => ({
  id: `conversation-v75:${districtId}`, label: `Vie du quartier · ${districtId}`, category: 'panel', districtId, spaceId: 'world',
  position: { x: 0, y: 0, z: 0 }, dimensions: { width: 0, depth: 0, height: 0 }, footprint: null, door: null,
  lore: 'original-adaptation', source: [], asset: null, associatedElementIds: content.buildings,
  constraints: ['Trois sujets accessibles auprès des habitants réels : travail, lieux proches, usages locaux.',
    'Deux récits de travail alternent avec l’horloge de cité et la phase existante du résident. Aucun minuteur ni sauvegarde supplémentaire.',
    'Les repères correspondent aux bâtiments et pièces existants ; ils ne déplacent pas le personnage, ne donnent aucun rang, trophée, récompense ou permission.',
    'Les propos décrivent les usages de cette cité originale, pas un code universel ou une institution canonique nouvelle.',
    ...content.daily, content.customs],
}));
