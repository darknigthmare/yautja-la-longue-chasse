import type { HunterAppearance, Loadout, MissionId } from '../types';
import { acolyteAppearanceV1, acolyteLoadoutV1 } from './acolyteProfilesV1';
import { MISSION_BY_ID } from '../data';
import { applyCompanionArmorDyesV22 } from './companionArmorDyesV22';
import { applyCompanionArmorDetailsV23 } from './companionArmorDetailsV23';

/** Twenty ORIGINAL people. A phenotype describes the proposed anatomy, never
 * a clan-wide temperament, inherited rank or moral alignment. All are young
 * adult learners; none receives a film character's identity or Blooded mark. */
export const APPRENTICE_TEACHING_STYLES_V2 = ['demonstrate', 'question', 'challenge'] as const;
export type ApprenticeTeachingStyleV2 = typeof APPRENTICE_TEACHING_STYLES_V2[number];
export const APPRENTICE_STYLE_LABELS_V2: Record<ApprenticeTeachingStyleV2, string> = {
  demonstrate: 'Montrer, puis lui rendre la place', question: 'Laisser observer et discuter la piste', challenge: 'Fixer une épreuve et une limite de retour',
};
export interface ApprenticeProfileV2 {
  id: string; name: string; sex: 'femelle' | 'mâle'; phenotype: 'classique' | 'Feral' | 'Super';
  origin: string; clan: string; specialty: string; history: string; mentality: string;
  appearance: string; accent: string; preferredStyle: ApprenticeTeachingStyleV2;
  stats: { tracking: number; agility: number; endurance: number; resolve: number; craft: number };
  missionId: MissionId; chapters: readonly [string, string, string];
  reactions: { confidence: string; caution: string; setback: string };
  legacyCadet: 'cadet-sable' | 'cadet-cendre' | null;
  provenance: 'original-game'; portrait: string;
}
type Entry = Omit<ApprenticeProfileV2, 'provenance' | 'portrait'>;
const define = (entry: Entry): ApprenticeProfileV2 => ({ ...entry, provenance: 'original-game',
  portrait: `/game/assets/life-paths-v2/apprentices/${entry.id}.webp` });

export const APPRENTICE_ROSTER_V2: readonly ApprenticeProfileV2[] = [
  define({ id: 'cadet-sable', name: 'Saar-Kesh', sex: 'mâle', phenotype: 'classique', origin: 'Dunes de Serekh-9', clan: 'Pisteurs du Sable', specialty: 'Lecture de piste',
    history: 'Il a gardé le relevé d’une piste qui disparaissait sous la dune. Il veut apprendre à défendre ce qu’il a réellement observé, même devant un chasseur plus assuré.',
    mentality: 'Patient sur une trace ; incisif quand quelqu’un transforme une supposition en certitude.', appearance: 'Corps fin, peau ocre mouchetée, dreadlocks annelées, plaques bronze sans marque Blooded.', accent: '#cda25c', preferredStyle: 'question',
    stats: { tracking: 9, agility: 7, endurance: 5, resolve: 6, craft: 5 }, missionId: 'desert-sandmaw', chapters: ['La trace recouverte', 'Le partenaire hors de vue', 'Choisir sa propre piste'], legacyCadet: 'cadet-sable',
    reactions: { confidence: 'Saar-Kesh conserve les marques vérifiées et reprend lui-même la lecture.', caution: '« Le sable a bougé. Je veux regarder depuis cet appui. »', setback: 'Il revient vers sa dernière marque sûre avant de reprendre.' } }),
  define({ id: 'cadet-cendre', name: 'Vrakh-Sen', sex: 'mâle', phenotype: 'classique', origin: 'Passages de Cinder-12', clan: 'Veilleurs des Cendres', specialty: 'Arrière-garde',
    history: 'Son ancien mentor a disparu pendant une contre-chasse. Vrakh-Sen conserve le nom des derniers chasseurs revenus ; il refuse de remplacer un absent par un coupable commode.',
    mentality: 'Concentré au seuil, exigeant sur l’identité d’une menace ; le bruit d’un repli précipité le déstabilise.', appearance: 'Peau cendrée mouchetée, dreadlocks tressées, biomask de novice et plaques gris métal.', accent: '#94a1a7', preferredStyle: 'demonstrate',
    stats: { tracking: 6, agility: 4, endurance: 8, resolve: 9, craft: 5 }, missionId: 'volcano-bad-blood', chapters: ['Le masque qui accuse', 'Tenir le dernier passage', 'Rendre le seuil au suivant'], legacyCadet: 'cadet-cendre',
    reactions: { confidence: 'Vrakh-Sen laisse passer le partenaire avant de changer de position.', caution: '« Montre-moi ce qui approche. Je ne tirerai pas sur un nom. »', setback: 'Il annonce le recul et attend que tu répondes avant de reprendre sa garde.' } }),
  define({ id: 'apprentice-kaira', name: 'Kaïra-Thal', sex: 'femelle', phenotype: 'Feral', origin: 'Plateaux de grès', clan: 'Corniches Rouges', specialty: 'Franchissement',
    history: 'Elle transportait les cordes entre des haltes en falaise. Une chute de matériel a fermé sa route favorite ; elle cherche un mentor qui éprouve aussi le second passage.',
    mentality: 'Rapide dans l’approche et attentive aux prises ; elle demande un vrai obstacle, pas une victoire arrangée.', appearance: 'Front large Feral, peau sable, dreadlocks courtes et corde de franchissement sur l’épaule.', accent: '#d38c61', preferredStyle: 'challenge',
    stats: { tracking: 6, agility: 10, endurance: 6, resolve: 5, craft: 5 }, missionId: 'desert-sandmaw', chapters: ['La corde laissée au vent', 'Deux corniches, un retour', 'Le passage qu’elle choisit'], legacyCadet: null,
    reactions: { confidence: 'Kaïra indique la prochaine prise avant d’y engager son poids.', caution: '« Cette prise oui. Celle derrière, je ne l’ai pas éprouvée. »', setback: 'Elle garde la corde, recule d’un appui et repart avec moins d’élan.' } }),
  define({ id: 'apprentice-drauk', name: 'Drauk-Ven', sex: 'mâle', phenotype: 'Super', origin: 'Terrasses basaltiques', clan: 'Porteurs du Basalte', specialty: 'Soutien du pack',
    history: 'On lui confiait toujours le matériel le plus lourd. Il veut apprendre à lire la chasse avant qu’on lui demande de porter quelqu’un.',
    mentality: 'Réservé, méthodique ; il se ferme quand son mentor le réduit à sa force.', appearance: 'Gabarit massif Super, peau gris sombre, front haut, épaulière brute équilibrée par une sangle de portage.', accent: '#9da2ad', preferredStyle: 'question',
    stats: { tracking: 5, agility: 4, endurance: 10, resolve: 8, craft: 5 }, missionId: 'ruins-ancient-guardian', chapters: ['Ce qu’il voit avant de porter', 'La charge et le passage', 'Un ordre venu de lui'], legacyCadet: null,
    reactions: { confidence: 'Drauk dépose la charge et désigne lui-même le détour praticable.', caution: '« Je peux le porter. Dis-moi d’abord où nous allons le ramener. »', setback: 'Il reprend son souffle sans abandonner le matériel confié.' } }),
  define({ id: 'apprentice-selka', name: 'Selka-Rin', sex: 'femelle', phenotype: 'classique', origin: 'Canopée des pluies', clan: 'Branches Profondes', specialty: 'Approche silencieuse',
    history: 'Elle gardait les passages entre les plateformes et connaît le bruit de leurs attaches. Elle a été repérée une fois en voulant revenir trop vite.',
    mentality: 'Discrète, précise ; elle apprécie un geste montré une fois, puis la liberté de l’essayer.', appearance: 'Peau bleu ardoise mouchetée, longues dreadlocks libres, protège-bras étroits et filet sombre.', accent: '#78a5ba', preferredStyle: 'demonstrate',
    stats: { tracking: 8, agility: 9, endurance: 4, resolve: 6, craft: 5 }, missionId: 'jungle-vey', chapters: ['L’attache qui résonne', 'La branche sans témoin', 'Revenir sans révéler le pack'], legacyCadet: null,
    reactions: { confidence: 'Selka attend que l’attache cesse de vibrer, puis franchit seule.', caution: '« Écoute. Ce bruit vient de notre passage. »', setback: 'Elle s’immobilise ; quand le bruit retombe, elle te montre la cause.' } }),
  define({ id: 'apprentice-torek', name: 'Torek-Sa', sex: 'mâle', phenotype: 'Feral', origin: 'Ravines sèches', clan: 'Crocs de la Ravine', specialty: 'Traque rapprochée',
    history: 'Une proie lui a échappé lorsqu’il a confondu deux pistes. Il garde les deux empreintes sur une même plaque pour ne pas effacer l’erreur.',
    mentality: 'Compétitif, capable de reconnaître un meilleur angle quand il l’a lui-même éprouvé.', appearance: 'Peau brun cuivre, crâne large, protection osseuse originale sans trophée de rite, dreads regroupées.', accent: '#b67b50', preferredStyle: 'challenge',
    stats: { tracking: 8, agility: 8, endurance: 6, resolve: 5, craft: 5 }, missionId: 'desert-sandmaw', chapters: ['Deux traces dans la ravine', 'La cible qui se retourne', 'Savoir interrompre sa course'], legacyCadet: null,
    reactions: { confidence: 'Torek ralentit de lui-même devant la bifurcation.', caution: '« Laisse-moi vérifier celle-ci. Après, je te montre pourquoi. »', setback: 'Il raye son premier trajet, sans effacer l’empreinte qui l’avait trompé.' } }),
  define({ id: 'apprentice-yhara', name: 'Yhara-Kel', sex: 'femelle', phenotype: 'Super', origin: 'Quais des marées noires', clan: 'Seuils de l’Écume', specialty: 'Protection de passage',
    history: 'Elle a aidé à maintenir une passerelle pendant une évacuation de matériel. Depuis, elle veut connaître la charge qu’elle protège avant de prendre un poste.',
    mentality: 'Directe, attentive aux autres ; un défi bien borné l’engage davantage qu’une injonction vague.', appearance: 'Épaules fortes, peau olive, mandibules larges, plaques de cuivre oxydé et dreadlocks attachées bas.', accent: '#80a58a', preferredStyle: 'challenge',
    stats: { tracking: 5, agility: 5, endurance: 9, resolve: 9, craft: 4 }, missionId: 'ocean-leviathan', chapters: ['La passerelle chargée', 'Le dernier à traverser', 'Choisir quand lâcher le poste'], legacyCadet: null,
    reactions: { confidence: 'Yhara compte les traversées et choisit le moment de reculer.', caution: '« Donne un signal de retour. Je le tiendrai jusque-là. »', setback: 'Elle nomme le passage perdu et propose celui qu’elle peut encore couvrir.' } }),
  define({ id: 'apprentice-keshri', name: 'Keshri-Na', sex: 'femelle', phenotype: 'classique', origin: 'Jardins de mousse chaude', clan: 'Veines Vertes', specialty: 'Observation du vivant',
    history: 'Elle compare des traces minuscules autour des grands territoires de chasse. Une vieille piste lui a appris que savoir nommer une bête ne donne pas sa position.',
    mentality: 'Curieuse, peu sensible aux titres ; elle demande ce qui a changé depuis le dernier relevé.', appearance: 'Peau vert sombre finement tachée, dreads courtes, sangles étroites et étui à relevés.', accent: '#83b57b', preferredStyle: 'question',
    stats: { tracking: 10, agility: 6, endurance: 4, resolve: 5, craft: 7 }, missionId: 'fungal-hivemind', chapters: ['La petite trace sous la grande', 'Quand le milieu change', 'Le relevé qu’elle refuse de compléter'], legacyCadet: null,
    reactions: { confidence: 'Keshri laisse un blanc dans le relevé et montre ce qu’elle a vu.', caution: '« Il y a eu un passage. Je n’ai pas encore la direction suivante. »', setback: 'Elle reprend la mesure à un endroit qui n’a pas été piétiné.' } }),
  define({ id: 'apprentice-vorr', name: 'Vorr-Tek', sex: 'mâle', phenotype: 'classique', origin: 'Ateliers du bord extérieur', clan: 'Marques du Fer', specialty: 'Réparation en chasse',
    history: 'Il a grandi près des établis et garde une fixation qu’il a mal fermée. Il veut que ses outils résistent à une sortie, pas seulement au regard du forgeron.',
    mentality: 'Pragmatique, impatient avec les éloges ; il préfère voir une pièce réellement éprouvée.', appearance: 'Peau rouille, plaques réparées propres, câble de fixation court et biomask de novice asymétrique.', accent: '#c77c59', preferredStyle: 'demonstrate',
    stats: { tracking: 5, agility: 6, endurance: 6, resolve: 5, craft: 10 }, missionId: 'ruins-ancient-guardian', chapters: ['La fixation oubliée', 'Une réparation sous pression', 'Rendre un outil sûr'], legacyCadet: null,
    reactions: { confidence: 'Vorr vérifie la fermeture à la main avant de rendre l’outil.', caution: '« Attends. Le bruit vient de ma fixation. »', setback: 'Il conserve la pièce défaillante pour l’examiner au retour.' } }),
  define({ id: 'apprentice-mahka', name: 'Mahka-Ruun', sex: 'femelle', phenotype: 'Feral', origin: 'Baies rocheuses', clan: 'Voix du Ressac', specialty: 'Signaux de groupe',
    history: 'Sur ses routes, les cris disparaissent entre deux falaises. Elle a préparé des gestes de relais après avoir reçu un ordre incomplet.',
    mentality: 'Vive et sociable avec les siens ; elle ne confond pas silence et accord.', appearance: 'Peau brun sable, visage Feral, anneaux turquoise sur quelques dreads et épaulière légère.', accent: '#68bbb2', preferredStyle: 'question',
    stats: { tracking: 6, agility: 7, endurance: 6, resolve: 8, craft: 5 }, missionId: 'ocean-leviathan', chapters: ['Le signal coupé', 'Passer l’ordre de proche en proche', 'Attendre la réponse du dernier'], legacyCadet: null,
    reactions: { confidence: 'Mahka répète le signal reçu, puis attend celui du partenaire.', caution: '« Je t’ai vu. Lui non. Décale-toi. »', setback: 'Elle revient dans la ligne de vue au lieu de crier plus fort.' } }),
  define({ id: 'apprentice-narek', name: 'Narek-Voss', sex: 'mâle', phenotype: 'Super', origin: 'Bastions hauts', clan: 'Pierres de Veille', specialty: 'Maîtrise de la pression',
    history: 'Il s’est précipité pendant un exercice dont les signaux se contredisaient. Il demande maintenant de répéter l’ordre avant de tenir le seuil.',
    mentality: 'Calme quand le plan est clair ; il questionne une consigne contradictoire plutôt que d’obéir aveuglément.', appearance: 'Peau sombre, marque claire naturelle sur un côté du front, dreads épaisses et brassards larges.', accent: '#b2aaa1', preferredStyle: 'demonstrate',
    stats: { tracking: 4, agility: 5, endurance: 8, resolve: 10, craft: 5 }, missionId: 'volcano-bad-blood', chapters: ['Deux ordres, un seuil', 'Attendre le signal utile', 'Donner un ordre qu’on peut suivre'], legacyCadet: null,
    reactions: { confidence: 'Narek répète l’ordre avec son point de fin, puis agit.', caution: '« Tu m’as donné deux retours. Lequel gardons-nous ? »', setback: 'Il arrête la poursuite et reformule ce qu’il peut encore accomplir.' } }),
  define({ id: 'apprentice-tseya', name: 'Tseya-Ka', sex: 'femelle', phenotype: 'classique', origin: 'Vallées de glace', clan: 'Échos du Givre', specialty: 'Piste froide',
    history: 'Les traces de sa région restent longtemps visibles. Elle distingue une route ancienne d’un départ récent et veut éprouver cette lecture ailleurs.',
    mentality: 'Réfléchie, peu bavarde ; elle accepte une contradiction si on lui montre l’indice.', appearance: 'Peau pâle mouchetée, tresse latérale, plaques gris clair et toile isolante sur les épaules.', accent: '#9acbd1', preferredStyle: 'question',
    stats: { tracking: 9, agility: 5, endurance: 7, resolve: 6, craft: 5 }, missionId: 'ice-cryostalker', chapters: ['L’empreinte restée ouverte', 'Le passage sous le vent', 'Dater ce qu’elle voit'], legacyCadet: null,
    reactions: { confidence: 'Tseya marque la différence entre les deux bords de glace.', caution: '« Cette trace tient depuis longtemps. Regarde son bord. »', setback: 'Elle renonce à dater le passage avec un seul indice.' } }),
  define({ id: 'apprentice-rekhan', name: 'Rekhan-Sol', sex: 'mâle', phenotype: 'classique', origin: 'Citernes de pierre', clan: 'Gardiens des Sources', specialty: 'Retour des blessés',
    history: 'Une blessure d’exercice a ralenti son apprentissage. Il connaît les appuis qu’on peut choisir avec un bras ménagé et refuse que le soin efface l’effort accompli.',
    mentality: 'Tenace, attentif à la fatigue ; il préfère une limite précise à une protection qui décide de tout à sa place.', appearance: 'Peau brune, sangle de soin amovible au bras gauche, équipement léger et dreads courtes annelées.', accent: '#aa9e6d', preferredStyle: 'challenge',
    stats: { tracking: 6, agility: 4, endurance: 6, resolve: 9, craft: 7 }, missionId: 'swamp-hydra', chapters: ['Un appui pour le bras ménagé', 'Le chemin des deux vivants', 'Demander et doser l’aide'], legacyCadet: null,
    reactions: { confidence: 'Rekhan choisit son appui et t’indique quand il a besoin de couverture.', caution: '« Je peux passer ici. Garde seulement cet angle. »', setback: 'Il s’arrête avant de perdre sa prise et annonce ce qu’il doit ménager.' } }),
  define({ id: 'apprentice-veyra', name: 'Veyra-Neth', sex: 'femelle', phenotype: 'Feral', origin: 'Galeries de grès jaune', clan: 'Parois de l’Aube', specialty: 'Écoute en galerie',
    history: 'Elle a suivi un écho jusqu’à une paroi close. Son apprentissage porte sur la différence entre l’endroit d’où vient un son et celui où elle peut passer.',
    mentality: 'Indépendante, minutieuse ; un exemple concret la convainc plus qu’une assurance de vétéran.', appearance: 'Peau grise striée, visage large, biomask court graphite, anneaux sombres et cape courte de toile.', accent: '#9894b1', preferredStyle: 'demonstrate',
    stats: { tracking: 8, agility: 7, endurance: 5, resolve: 7, craft: 5 }, missionId: 'ruins-ancient-guardian', chapters: ['L’écho derrière la pierre', 'Le détour qui garde le son', 'Nommer ce qui reste caché'], legacyCadet: null,
    reactions: { confidence: 'Veyra oriente le masque vers le son puis regarde le passage distinct.', caution: '« Je l’entends de l’autre côté. Je ne vois pas ce qui l’a produit. »', setback: 'Elle revient au dernier embranchement dont elle connaît l’issue.' } }),
  define({ id: 'apprentice-orrak', name: 'Orrak-Tesh', sex: 'mâle', phenotype: 'Super', origin: 'Versants de lave refroidie', clan: 'Dos de Cuivre', specialty: 'Endurance du retour',
    history: 'Il connaît de longues routes sur les pentes chaudes. Il veut apprendre à imposer une halte avant que le plus rapide du groupe ne la rende nécessaire.',
    mentality: 'Placide jusqu’à une rupture du rythme commun ; il apprécie qu’on lui laisse argumenter le retour.', appearance: 'Peau cuivre, torse large, dreads épaisses tenues haut, protections de pierre métallique polies.', accent: '#bb8c65', preferredStyle: 'question',
    stats: { tracking: 5, agility: 4, endurance: 10, resolve: 7, craft: 6 }, missionId: 'volcano-bad-blood', chapters: ['La chaleur sous la croûte', 'La halte avant la rupture', 'Régler l’allure du retour'], legacyCadet: null,
    reactions: { confidence: 'Orrak ralentit assez pour garder le partenaire à portée de signal.', caution: '« Le sol tient. Notre souffle moins. Une halte ici. »', setback: 'Il choisit une place dégagée où vous pouvez reprendre ensemble.' } }),
  define({ id: 'apprentice-syra', name: 'Syra-Vaal', sex: 'femelle', phenotype: 'classique', origin: 'Terrasses nocturnes', clan: 'Veilleurs de l’Orbite', specialty: 'Capteurs et repères',
    history: 'Elle entretenait des balises dont certaines réponses étaient retardées. Elle s’est portée volontaire pour vérifier sur le terrain ce que les instruments annoncent.',
    mentality: 'Analytique et ironique ; elle aime qu’un mentor accepte de débrancher le capteur pour regarder.', appearance: 'Peau charbon, lignes de gravure vert pâle sur des plaques fines, dreads regroupées par petits anneaux.', accent: '#90c6a0', preferredStyle: 'demonstrate',
    stats: { tracking: 7, agility: 5, endurance: 5, resolve: 6, craft: 9 }, missionId: 'fungal-hivemind', chapters: ['La balise en retard', 'Le relevé et la présence', 'Rendre un capteur honnête'], legacyCadet: null,
    reactions: { confidence: 'Syra confronte le signal au repère visible avant de l’enregistrer.', caution: '« Le capteur répond. Je cherche ce qu’il a vraiment reçu. »', setback: 'Elle isole le relevé douteux au lieu de corriger les valeurs pour réussir.' } }),
  define({ id: 'apprentice-korr', name: 'Korr-Nesh', sex: 'mâle', phenotype: 'classique', origin: 'Lisières du grand bassin', clan: 'Croissants de Brume', specialty: 'Déplacement coordonné',
    history: 'Il était toujours le premier à atteindre les repères, rarement le premier à attendre les autres. Une sortie perdue lui a donné envie de guider autrement.',
    mentality: 'Enthousiaste, compétitif, sensible à un défi qui mesure aussi le retour du groupe.', appearance: 'Peau olive tachée, biomask léger, dreads déliées et genouillères d’entraînement rayées.', accent: '#b2b970', preferredStyle: 'challenge',
    stats: { tracking: 6, agility: 9, endurance: 7, resolve: 5, craft: 5 }, missionId: 'jungle-vey', chapters: ['Le premier trop loin', 'Garder l’autre dans l’angle', 'Mener sans distancer'], legacyCadet: null,
    reactions: { confidence: 'Korr atteint le repère, se retourne et attend ton signal.', caution: '« Je peux aller plus vite. Jusqu’à quel point dois-je te garder ? »', setback: 'Il revient vers le dernier échange de regards plutôt que de repartir seul.' } }),
  define({ id: 'apprentice-azhra', name: 'Azhra-Sen', sex: 'femelle', phenotype: 'Super', origin: 'Arènes du désert haut', clan: 'Lames des Dunes', specialty: 'Retenue dans l’engagement',
    history: 'Elle gagne souvent la première prise d’entraînement et perd parfois l’issue. Elle souhaite rencontrer une proie dont la poursuite ne récompense pas seulement l’élan.',
    mentality: 'Fiè­re de ses gestes, attentive aux détails d’une démonstration ; elle distingue échec et humiliation.', appearance: 'Peau sable, épaules fortes, dreads avec anneaux rouges sobres, plaques d’arène sans trophée.', accent: '#cf8c78', preferredStyle: 'demonstrate',
    stats: { tracking: 4, agility: 6, endurance: 8, resolve: 8, craft: 6 }, missionId: 'desert-sandmaw', chapters: ['La prise qui ouvre un vide', 'Garder une issue au corps à corps', 'Laisser partir une fausse victoire'], legacyCadet: null,
    reactions: { confidence: 'Azhra relâche la prise d’exercice pour conserver le passage.', caution: '« Je peux tenir. Montre-moi ce que je laisserais derrière. »', setback: 'Elle reprend la garde sans réclamer qu’on efface la tentative.' } }),
  define({ id: 'apprentice-rhaak', name: 'Rhaak-Tul', sex: 'mâle', phenotype: 'Feral', origin: 'Îlots de calcaire', clan: 'Liens des Îlots', specialty: 'Adaptation du trajet',
    history: 'Sa communauté déplace ses haltes selon les marées. Il garde peu d’objets et apprend vite de nouveaux appuis, mais se fie trop aux passages qu’il vient de réussir.',
    mentality: 'Inventif, bavard au repos ; un obstacle changeant le motive davantage qu’une consigne répétée.', appearance: 'Peau ivoire mouchetée, front Feral large, brassard de corde, anneaux bruns et protections légères.', accent: '#c8c0a3', preferredStyle: 'challenge',
    stats: { tracking: 6, agility: 8, endurance: 5, resolve: 5, craft: 8 }, missionId: 'ocean-leviathan', chapters: ['Le gué déjà différent', 'Fabriquer le second appui', 'Changer son plan à temps'], legacyCadet: null,
    reactions: { confidence: 'Rhaak teste une autre prise et te montre pourquoi il change de route.', caution: '« J’y suis passé. Cela ne veut pas dire que ça tient encore. »', setback: 'Il garde les pièces utilisables et abandonne la fixation qui a cédé.' } }),
  define({ id: 'apprentice-velka', name: 'Velka-Shaar', sex: 'femelle', phenotype: 'classique', origin: 'Camps du vieux rempart', clan: 'Mémoire du Seuil', specialty: 'Mémoire des engagements',
    history: 'Elle a conservé le biomask cabossé d’un exercice interrompu, distinct des masques des morts. Elle veut que son récit puisse être contredit par ceux qui étaient présents.',
    mentality: 'Franche et exigeante avec les récits ; elle écoute les témoins avant de conclure.', appearance: 'Peau bronze, biomask d’entraînement cabossé au côté, dreads tressées et sangle portant ses repères personnels.', accent: '#c0a477', preferredStyle: 'question',
    stats: { tracking: 7, agility: 5, endurance: 6, resolve: 8, craft: 6 }, missionId: 'ice-cryostalker', chapters: ['Le masque de l’exercice', 'Ce que chacun a vu', 'Signer son propre retour'], legacyCadet: null,
    reactions: { confidence: 'Velka remet les deux relevés côte à côte sans choisir à votre place.', caution: '« Je ne l’ai pas vu depuis ici. Qu’as-tu vu depuis ton appui ? »', setback: 'Elle inscrit l’interruption, son lieu et le geste qu’elle reprend.' } }),
];

export const apprenticeProfileV2 = (id: unknown) => APPRENTICE_ROSTER_V2.find(profile => profile.id === id);
export const APPRENTICE_MISSION_IDS_V2 = ['jungle-vey', 'ice-cryostalker', 'volcano-bad-blood', 'swamp-hydra', 'desert-sandmaw', 'ocean-leviathan', 'fungal-hivemind', 'ruins-ancient-guardian'] as const satisfies readonly MissionId[];
export const apprenticeFieldReportLabelV2 = (profile: ApprenticeProfileV2) => {
  const mission = MISSION_BY_ID[profile.missionId];
  return `${mission.title} · ${mission.planetName}`;
};

type ApprenticeNativeLookV2 = Pick<HunterAppearance, 'bodyMorphId' | 'skinId' | 'biomaskId' | 'dreadStyleId' | 'dreadTintId' | 'armorStyleId' | 'armorTintId'>;
/** Explicit recipes using the eight registered skin grades, existing dread
 * arrangements and ORIGINAL preserved clan masks from biomaskCatalogueV62.
 * These interpreted modular appearances are not new certified sprite packs. */
export const APPRENTICE_NATIVE_LOOKS_V2 = {
  'apprentice-kaira': { bodyMorphId: 'feral', skinId: 'sand-mottle', biomaskId: 'clan-os-grave', dreadStyleId: 'feral', dreadTintId: 'umber', armorStyleId: 'feral', armorTintId: 'bronze' },
  'apprentice-drauk': { bodyMorphId: 'super', skinId: 'storm-mottle', biomaskId: 'clan-carapace-sombre', dreadStyleId: 'classic', dreadTintId: 'ashen', armorStyleId: 'super', armorTintId: 'gunmetal' },
  'apprentice-selka': { bodyMorphId: 'huntress', skinId: 'storm-mottle', biomaskId: 'clan-voile-argent', dreadStyleId: 'huntress', dreadTintId: 'obsidian', armorStyleId: 'classic', armorTintId: 'gunmetal' },
  'apprentice-torek': { bodyMorphId: 'feral', skinId: 'copper-mottle', biomaskId: 'clan-os-grave', dreadStyleId: 'feral', dreadTintId: 'umber', armorStyleId: 'feral', armorTintId: 'bronze' },
  'apprentice-yhara': { bodyMorphId: 'super', skinId: 'moss-mottle', biomaskId: 'clan-filigrane-cuivre', dreadStyleId: 'braided', dreadTintId: 'obsidian', armorStyleId: 'super', armorTintId: 'bronze' },
  'apprentice-keshri': { bodyMorphId: 'huntress', skinId: 'moss-mottle', biomaskId: 'clan-arete-acier', dreadStyleId: 'classic', dreadTintId: 'obsidian', armorStyleId: 'classic', armorTintId: 'obsidian' },
  'apprentice-vorr': { bodyMorphId: 'young', skinId: 'copper-mottle', biomaskId: 'clan-entrelacs-forge', dreadStyleId: 'ringed', dreadTintId: 'umber', armorStyleId: 'city', armorTintId: 'gunmetal' },
  'apprentice-mahka': { bodyMorphId: 'feral', skinId: 'ochre-mottle', biomaskId: 'clan-os-grave', dreadStyleId: 'ringed', dreadTintId: 'umber', armorStyleId: 'feral', armorTintId: 'bronze' },
  'apprentice-narek': { bodyMorphId: 'super', skinId: 'dark-mottle', biomaskId: 'clan-carapace-sombre', dreadStyleId: 'classic', dreadTintId: 'obsidian', armorStyleId: 'super', armorTintId: 'obsidian' },
  'apprentice-tseya': { bodyMorphId: 'huntress', skinId: 'ivory-mottle', biomaskId: 'clan-voile-argent', dreadStyleId: 'braided', dreadTintId: 'ashen', armorStyleId: 'classic', armorTintId: 'gunmetal' },
  'apprentice-rekhan': { bodyMorphId: 'young', skinId: 'ochre-mottle', biomaskId: 'clan-cendre-balafree', dreadStyleId: 'braided', dreadTintId: 'umber', armorStyleId: 'classic', armorTintId: 'bronze' },
  'apprentice-veyra': { bodyMorphId: 'feral', skinId: 'ashen-mottle', biomaskId: 'clan-os-grave', dreadStyleId: 'feral', dreadTintId: 'ashen', armorStyleId: 'feral', armorTintId: 'obsidian' },
  'apprentice-orrak': { bodyMorphId: 'super', skinId: 'copper-mottle', biomaskId: 'clan-cuivre-remparts', dreadStyleId: 'ringed', dreadTintId: 'umber', armorStyleId: 'super', armorTintId: 'bronze' },
  'apprentice-syra': { bodyMorphId: 'huntress', skinId: 'dark-mottle', biomaskId: 'clan-arete-acier', dreadStyleId: 'braided', dreadTintId: 'obsidian', armorStyleId: 'classic', armorTintId: 'obsidian' },
  'apprentice-korr': { bodyMorphId: 'young', skinId: 'moss-mottle', biomaskId: 'clan-voile-argent', dreadStyleId: 'classic', dreadTintId: 'umber', armorStyleId: 'classic', armorTintId: 'gunmetal' },
  'apprentice-azhra': { bodyMorphId: 'super', skinId: 'sand-mottle', biomaskId: 'clan-filigrane-cuivre', dreadStyleId: 'ringed', dreadTintId: 'obsidian', armorStyleId: 'super', armorTintId: 'bronze' },
  'apprentice-rhaak': { bodyMorphId: 'feral', skinId: 'ivory-mottle', biomaskId: 'clan-os-grave', dreadStyleId: 'feral', dreadTintId: 'umber', armorStyleId: 'feral', armorTintId: 'bronze' },
  'apprentice-velka': { bodyMorphId: 'huntress', skinId: 'copper-mottle', biomaskId: 'clan-cendre-balafree', dreadStyleId: 'braided', dreadTintId: 'obsidian', armorStyleId: 'city', armorTintId: 'bronze' },
} as const satisfies Record<string, ApprenticeNativeLookV2>;

/** No change to either older cadet. Skin colours, plate models and named masks
 * below already exist. Repair seams, special wraps and individual adornments
 * from the portrait concepts are not asserted to be new modular geometry. */
export function apprenticeAppearanceV2(id: string): HunterAppearance | null {
  const p = apprenticeProfileV2(id); if (!p) return null;
  if (p.legacyCadet) return acolyteAppearanceV1(p.legacyCadet);
  const look = APPRENTICE_NATIVE_LOOKS_V2[id as keyof typeof APPRENTICE_NATIVE_LOOKS_V2]; if (!look) return null;
  let appearance: HunterAppearance = { presetId: 'custom', headStyleId: 'legacy-clan', trophyAdornmentId: 'none', laserColorId: 'amber', ...look };
  if (id === 'apprentice-vorr') appearance = applyCompanionArmorDetailsV23(applyCompanionArmorDyesV22({ ...appearance,
    armorPlateStyles: { chest: 'chest-city', shoulder: 'shoulder-classic' } }, { chest: '#66574C', shoulder: '#8F6546', bracer: '#5E655F' }),
    { chest: { secondary: '#40382F', accent: '#A78463', finish: 'matte' }, shoulder: { secondary: '#4E392B', finish: 'matte' } });
  if (id === 'apprentice-torek') appearance = applyCompanionArmorDetailsV23(applyCompanionArmorDyesV22({ ...appearance,
    armorPlateStyles: { shoulder: 'shoulder-feral' } }, { shoulder: '#77634C', belt: '#5F4534', bracer: '#776F56' }),
    { shoulder: { secondary: '#4F3A2C', accent: '#B5A68C', finish: 'matte' } });
  return appearance;
}
/** Props of the drill preview only, not an inventory award or ship deployment. */
export function apprenticePreviewLoadoutV2(id: string): Loadout | null {
  const profile = apprenticeProfileV2(id); if (!profile) return null;
  return profile.legacyCadet ? acolyteLoadoutV1(profile.legacyCadet) : { armorId: 'hunter', weaponIds: ['wristblades', 'combistick'],
    gearIds: profile.stats.craft >= 7 ? ['motion-sensor', 'snare'] : ['motion-sensor', 'audio-decoy'] };
}
