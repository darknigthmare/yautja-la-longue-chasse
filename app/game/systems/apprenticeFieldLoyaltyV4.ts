import type { MissionId } from '../types';
import type { NativeApprenticeIdV3 } from './apprenticeNativeV3';

/** Original personal conversations around six NEW, accepted native hunts.
 * This catalogue plugs into the existing residence/loyalty owner. It does not
 * invent maps, individual scan authors, a Blooded rite or a second XP ledger.
 * The two historical cadets keep their six V1 chapters and saved receipts. */
interface FieldStepV4 {
  missionId: MissionId; title: string; question: string;
  respect: string; decline: string; requiredScans: number;
}
const step = (missionId: MissionId, title: string, question: string, respect: string,
  decline: string, requiredScans = 2): FieldStepV4 =>
  ({ missionId, title, question, respect, decline, requiredScans });
type Six<T> = readonly [T, T, T, T, T, T];
interface ApprenticeFieldStoryV4 {
  id: NativeApprenticeIdV3; name: string; title: string; preface: string;
  boundary: string; pledge: string; independent: string; steps: Six<FieldStepV4>;
}
export interface ApprenticeLoyaltyChoiceV4 {
  id: 'respect' | 'rupture' | 'pledged' | 'independent';
  label: string; ending: 'pledged' | 'independent' | null; accepted: boolean; response: string;
}
export interface ApprenticeLoyaltyChapterV4 {
  questId: string; chapter: number; missionId: MissionId; title: string;
  requiredScore: number; requiredScans: number; requiredPresence: 'selected-triad-member';
  objective: string; fieldChallenge: string; choiceOptions: readonly ApprenticeLoyaltyChoiceV4[];
}
export interface ApprenticeLoyaltyContractV4 {
  id: NativeApprenticeIdV3; title: string; preface: string;
  chapters: readonly ApprenticeLoyaltyChapterV4[];
}

const STORIES: readonly ApprenticeFieldStoryV4[] = [
  {
    id: 'apprentice-kaira', name: 'Kaïra-Thal', title: 'Une seconde route pour rentrer',
    preface: 'Une chute de matériel a fermé la route favorite de Kaïra. Elle porte encore les cordes des Corniches Rouges et cherche quelqu’un qui accepte d’éprouver avec elle un second passage, sans lui arranger une victoire.',
    boundary: '« Je veux un passage que nous choisissons. Si tu décides toujours pour moi, je reste au pied de la paroi. »',
    pledge: 'Kaïra garde sa place dans la triade et propose de comparer les prochains passages avec toi. Elle reste libre de contester une approche.',
    independent: 'Kaïra choisit de poursuivre sa formation auprès des Corniches Rouges. Ses six retours restent au dossier ; elle quitte les départs de la triade.',
    steps: [
      step('desert-sandmaw', 'La corniche mise à l’épreuve', 'Kaïra touche la corde qu’elle porte à l’épaule : « Depuis la chute, tout le monde me propose des routes faciles. Toi aussi ? »', 'Chercher avec elle une difficulté réelle, avec une issue préparée', 'Lui promettre un parcours sans obstacle pour la rassurer'),
      step('ruins-ancient-guardian', 'Un appui dans un autre monde', '« Aux Corniches, je connaissais chaque prise. Dans ces ruines, je redeviens celle qui demande. Ça te gêne ? »', 'Lui laisser le temps de questionner sans lui retirer son initiative', 'Prendre toutes les décisions jusqu’à ce qu’elle connaisse les lieux'),
      step('jungle-vey', 'La route qui ne lui ressemble pas', 'Kaïra sourit : « Tu choisirais encore mon avis s’il nous faisait perdre du temps ? »', 'Accepter de discuter d’un détour même quand le départ est prêt', 'Faire passer la rapidité avant toute nouvelle proposition'),
      step('ice-cryostalker', 'Une corde partagée', 'Le retour de glace lui rappelle les cordes qu’elle transportait seule. « Au prochain départ, qui porte la seconde ? »', 'Proposer de répartir le matériel selon les besoins et les capacités', 'La laisser porter toutes les cordes parce que c’est son habitude', 3),
      step('volcano-bad-blood', 'Le droit de rappeler la limite', '« Si je te rappelle notre limite de retour devant l’autre chasseur, tu l’entendras ou tu défendras ton rang ? »', 'L’autoriser à rappeler la limite convenue devant tout le groupe', 'Exiger que toute objection attende un entretien privé'),
      step('ocean-leviathan', 'La corde qu’elle garde', '« J’ai encore des passages à apprendre aux Corniches. J’en ai aussi à chercher avec toi. Quelle suite nous ressemble ? »', 'Continuer les passages ensemble, avec une place pour son choix', 'Reconnaître son départ vers les Corniches Rouges', 3),
    ],
  },
  {
    id: 'apprentice-drauk', name: 'Drauk-Ven', title: 'Celui qui voit avant de porter',
    preface: 'Drauk a longtemps reçu le paquetage le plus lourd avant même qu’on lui explique la route. Le jeune chasseur des Porteurs du Basalte veut devenir un partenaire dont on attend un avis, puis construire un rôle qu’il accepte.',
    boundary: '« Ma force peut aider. Elle ne te dispense pas de me demander ce que je veux apprendre. »',
    pledge: 'Drauk accepte de poursuivre les chasses avec toi à condition de prendre part à leur préparation, pas seulement au transport.',
    independent: 'Drauk retourne auprès des Porteurs du Basalte pour y poursuivre ses choix de route. Son accord de triade se clôt sans effacer ses retours.',
    steps: [
      step('ruins-ancient-guardian', 'Avant de soulever', '« Aux terrasses, on me désignait le chargement. Je voudrais qu’au prochain départ tu me demandes d’abord où nous allons. »', 'Préparer la route avec lui avant de répartir le paquetage', 'Lui réserver le portage pour exploiter au mieux sa force'),
      step('swamp-hydra', 'Le poids qu’il choisit', 'Drauk hésite, puis reprend : « Je peux prendre davantage. Est-ce encore mon choix si tu le tiens pour acquis ? »', 'Discuter de la charge à chaque départ et accepter son refus', 'Faire de son aide précédente une obligation permanente'),
      step('volcano-bad-blood', 'La parole avant le seuil', '« Je parle moins vite que toi. Quand je cherche mes mots, peux-tu attendre ? »', 'Lui réserver le temps de formuler son objection', 'Décider immédiatement pour ne pas affaiblir l’élan du groupe'),
      step('jungle-vey', 'Un autre nom que porteur', 'Drauk souhaite présenter un jour une route aux siens. « Que leur dirais-tu que j’ai appris avec toi ? »', 'Parler des questions qu’il apprend à poser avant de s’engager', 'Le présenter surtout comme le plus solide de tes porteurs', 3),
      step('ice-cryostalker', 'Apprendre à demander', '« J’accepte facilement une charge. Demander à quelqu’un de m’aider, c’est moins simple. Comment le prendrais-tu ? »', 'Accueillir sa demande comme une répartition entre partenaires', 'Lui rappeler qu’il est censé soulager les autres'),
      step('desert-sandmaw', 'Une place qui ne se mesure pas au poids', '« Je peux continuer avec toi ou rapporter ces questions au Basalte. Je veux choisir ma place avant ma charge. »', 'Garder une place où son avis compte avant sa charge', 'Respecter son retour au Basalte pour poursuivre ailleurs', 3),
    ],
  },
  {
    id: 'apprentice-selka', name: 'Selka-Rin', title: 'Le bruit de notre passage',
    preface: 'Selka connaît le bruit des attaches des Branches Profondes. Depuis qu’un retour trop pressé l’a fait repérer, elle cherche un mentor qui montre un geste, puis la laisse essayer. Elle veut retrouver de l’initiative sans apprendre à cacher ses hésitations.',
    boundary: '« Si tu fais le geste à ma place ou si tu me presses pour me rassurer, je n’apprends toujours pas à choisir. »',
    pledge: 'Selka poursuit les sorties de la triade en gardant la liberté de demander un temps d’observation avant une nouvelle approche.',
    independent: 'Selka préfère retrouver les passages des Branches Profondes. Son choix rend sa place de départ indisponible, sans rayer son apprentissage.',
    steps: [
      step('jungle-vey', 'Le bruit du souvenir', 'Selka évoque son retour trop pressé entre les plateformes : « On me répète de ralentir. Personne ne me demande pourquoi je voulais rentrer. »', 'Lui laisser raconter ce qui la pressait, sans exiger une confidence', 'Lui rappeler seulement qu’une approche exige de la discipline'),
      step('fungal-hivemind', 'Regarder une fois', '« Montre-moi ce que tu regardes avant d’avancer. Une fois. Après, laisse-moi chercher. »', 'Accepter une démonstration suivie d’un essai discuté', 'Répéter chaque instruction jusqu’à ce qu’elle imite exactement', 3),
      step('swamp-hydra', 'Son propre silence', 'Selka demande une place pour préparer une approche à sa manière. « Si je ne parle pas, viens me demander. Ne réponds pas pour moi. »', 'Lui demander son choix avant de fixer le prochain rôle', 'Prendre sa réserve pour une préférence déjà connue'),
      step('ruins-ancient-guardian', 'Garder une erreur à portée', '« J’ai envie de parler de cet ancien retour sans entendre encore que je manque de patience. Tu peux écouter jusque-là ? »', 'Écouter le souvenir avant de proposer un autre exercice', 'Interrompre son récit pour rappeler la faute'),
      step('ice-cryostalker', 'Le temps de retrouver les autres', '« Je ne veux plus courir pour rejoindre les plateformes. Je ne veux pas non plus qu’on m’y attende comme une enfant. »', 'Préparer un rendez-vous dont elle discute l’heure et l’issue', 'Décider seul de son heure de retour pour la protéger'),
      step('jungle-vey', 'Reprendre place dans les branches', '« Je peux chercher un autre rythme avec toi. Je peux aussi retourner aux Branches pour éprouver ce que j’ai compris. »', 'Poursuivre les approches avec elle en respectant son temps d’observation', 'La laisser reprendre sa formation dans les Branches Profondes', 3),
    ],
  },
  {
    id: 'apprentice-torek', name: 'Torek-Sa', title: 'Les deux empreintes restent',
    preface: 'Torek garde deux empreintes sur la même plaque : la piste suivie et celle qui l’avait trompé. Il aime le défi, mais veut apprendre à perdre une interprétation sans perdre sa place auprès du mentor.',
    boundary: '« Me battre sur une lecture peut m’apprendre quelque chose. M’obliger à céder avant de regarder, non. »',
    pledge: 'Torek garde son accord de chasse et la possibilité de reprendre une piste avant d’approuver la conclusion du mentor.',
    independent: 'Torek reprend les routes des Crocs de la Ravine. Les preuves partagées restent aux archives et sa place de triade se ferme.',
    steps: [
      step('desert-sandmaw', 'Les deux marques sur la plaque', 'Torek montre sa plaque : « On m’a proposé d’effacer celle qui m’a trompé. Toi, laquelle veux-tu voir ? »', 'Lui demander de raconter comment les deux pistes l’ont convaincu', 'L’encourager à ne montrer que la bonne lecture'),
      step('jungle-vey', 'Le défi hors de la ravine', '« Sur un terrain nouveau, tu veux que je te suive ou que j’essaie de trouver un meilleur angle ? »', 'Lui proposer un désaccord argumenté avant le prochain départ', 'Lui demander de renoncer à te contredire hors de sa région', 3),
      step('ice-cryostalker', 'Revenir sur sa première parole', '« Si je change d’avis après avoir parlé fort, vas-tu me le rappeler à chaque halte ? »', 'Reconnaître la correction sans en faire une plaisanterie durable', 'Utiliser son ancienne assurance pour le remettre à sa place'),
      step('swamp-hydra', 'Une poursuite peut attendre', 'Torek reconnaît qu’interrompre une poursuite lui coûte. « Comment me ferais-tu arrêter sans décider que j’ai perdu ? »', 'Convenir d’un signal de vérification avant la prochaine poursuite', 'Le provoquer pour qu’il n’abandonne jamais une piste'),
      step('ruins-ancient-guardian', 'Le rang ne trouve pas la trace', '« Tu restes mon mentor si mon explication est meilleure que la tienne ? »', 'Accepter de reprendre ton interprétation devant lui', 'Lui demander de céder pour préserver ton autorité'),
      step('desert-sandmaw', 'La piste qu’il ne doit à personne', 'Torek repose la plaque. « Je veux encore te défier. Je veux aussi savoir que je peux repartir chez les Crocs. »', 'Continuer à confronter les pistes comme partenaires', 'Respecter son apprentissage auprès des Crocs de la Ravine', 3),
    ],
  },
  {
    id: 'apprentice-yhara', name: 'Yhara-Kel', title: 'Le dernier passage reste ouvert',
    preface: 'Yhara a aidé à maintenir une passerelle pendant une évacuation de matériel. Depuis, elle demande à qui sert le poste qu’on lui propose. Elle veut protéger un passage sans devenir celle qu’on y laisse toujours.',
    boundary: '« Je peux tenir un seuil. Je veux savoir pour qui, jusqu’à quand et qui m’aidera à en sortir. »',
    pledge: 'Yhara poursuit la coopération. Chaque prochain poste devra garder un objectif et une limite dont vous puissiez discuter.',
    independent: 'Yhara retrouve les Seuils de l’Écume. Elle conserve le souvenir des six retours et ne s’inscrit plus à vos départs de triade.',
    steps: [
      step('ocean-leviathan', 'Savoir pour qui on reste', '« Sur la passerelle, je savais ce que les autres emportaient. Quand tu me confieras un seuil, me diras-tu qui en a besoin ? »', 'Nommer le besoin et les personnes avant de lui proposer le poste', 'Lui demander de tenir pour affirmer la force du groupe'),
      step('swamp-hydra', 'Le signal de la relève', 'Yhara demande comment vous déciderez d’une relève. « Je ne veux pas devoir tomber pour qu’on vienne. »', 'Prévoir avec elle un signal et une possibilité de relève', 'Attendre qu’elle ne puisse vraiment plus tenir'),
      step('ruins-ancient-guardian', 'Celle qui traverse aussi', '« Je sais protéger un passage. Je voudrais aussi apprendre à le choisir et à le traverser en tête. »', 'Prévoir une préparation où elle peut proposer l’approche', 'La garder toujours à l’arrière parce qu’elle y rassure le groupe'),
      step('volcano-bad-blood', 'Un défi avec une fin', '« Les défis sans limite durent jusqu’à ce que quelqu’un cède. Est-ce ce que tu veux de moi ? »', 'Définir ensemble le but et la limite du prochain défi', 'Laisser la limite ouverte pour éprouver sa détermination'),
      step('ice-cryostalker', 'La dette de celui qui rentre', 'Yhara revient sur la vieille passerelle. « Je ne veux pas que les autres se sentent redevables à chaque traversée. »', 'Reconnaître l’aide sans en faire une dette de service', 'Exiger une faveur future de ceux qu’elle protège', 3),
      step('ocean-leviathan', 'La garde qu’elle accepte', '« Je connais mieux ce que je veux garder. Il me reste à choisir auprès de qui. »', 'Continuer avec des engagements dont elle peut discuter', 'Respecter son retour vers les Seuils de l’Écume', 3),
    ],
  },
  {
    id: 'apprentice-keshri', name: 'Keshri-Na', title: 'Le blanc dans le relevé',
    preface: 'Keshri observe les petites traces autour des grands territoires. Aux Veines Vertes, elle a appris qu’un nom ne suffit pas à retrouver une bête. Elle cherche une place pour une curiosité qui ne promet ni prise prestigieuse ni réponse immédiate.',
    boundary: '« Si seule la grande proie mérite qu’on s’arrête, je n’ai plus grand-chose à t’apprendre de ce que je regarde. »',
    pledge: 'Keshri reste volontaire pour de nouvelles chasses partagées, avec la liberté de laisser une conclusion ouverte.',
    independent: 'Keshri reprend son étude auprès des Veines Vertes. Les six sorties communes demeurent dans les archives, sans départ de triade imposé.',
    steps: [
      step('fungal-hivemind', 'La petite trace parmi les grandes', '« Tu me demanderais de passer devant une minuscule trace pour gagner du temps vers une grande proie ? »', 'Lui demander pourquoi elle souhaite s’y arrêter avant de choisir', 'Décider que la taille de la proie suffit à fixer l’intérêt', 3),
      step('swamp-hydra', 'Apprendre ailleurs', 'Keshri veut comparer ses habitudes au marais. « Et si les questions des Veines Vertes ne suffisent pas ici ? »', 'L’encourager à chercher d’autres questions avec les partenaires', 'Lui demander de défendre les habitudes de son clan coûte que coûte', 3),
      step('jungle-vey', 'Un titre ne répond pas', '« Quand je demande pourquoi, certains me récitent leur rang. Qu’est-ce que tu me répondras ? »', 'Expliquer ton choix et accepter une question supplémentaire', 'Attendre d’elle qu’elle cesse de questionner un mentor reconnu'),
      step('ocean-leviathan', 'Une recherche sans prise', '« Accepterais-tu qu’un prochain projet serve d’abord à comprendre un milieu, même sans trophée promis ? »', 'Discuter d’un projet d’observation et de ses limites', 'Exiger une promesse de trophée avant d’écouter le projet', 3),
      step('ice-cryostalker', 'La question qu’elle emportera', 'Keshri cherche ce qu’elle dira aux siens. « Dois-je rapporter des certitudes pour que cette formation ait compté ? »', 'Reconnaître les nouvelles questions comme une part de son apprentissage', 'Lui demander une réponse définitive pour chaque monde visité'),
      step('fungal-hivemind', 'Un relevé encore ouvert', '« Je peux continuer à poser mes questions ici. Je peux aussi les reprendre aux Veines Vertes. »', 'Poursuivre ensemble en acceptant les conclusions incomplètes', 'La laisser poursuivre son étude avec les Veines Vertes', 3),
    ],
  },
  {
    id: 'apprentice-vorr', name: 'Vorr-Tek', title: 'Une pièce doit revenir',
    preface: 'Vorr conserve une fixation mal fermée, souvenir d’un travail qu’il veut savoir reprendre. Il cherche des sorties qui donnent du sens à l’atelier et une relation où demander un contrôle ne lui coûte pas sa dignité.',
    boundary: '« Tu peux me demander un meilleur travail. Ne me demande pas de faire semblant d’être prêt pour mériter ta confiance. »',
    pledge: 'Vorr accepte de poursuivre les chasses de la triade et les préparatifs où l’état réel du matériel peut être discuté.',
    independent: 'Vorr rejoint les Marques du Fer pour poursuivre son travail. Son histoire demeure consultable et son embarquement de triade cesse.',
    steps: [
      step('ruins-ancient-guardian', 'La fixation conservée', 'Vorr montre sa vieille fixation. « Le forgeron la connaît. Pourquoi crois-tu que je la porte encore ? »', 'Lui demander ce qu’il veut comprendre avant de s’en séparer', 'Lui conseiller de la cacher pour paraître plus compétent'),
      step('desert-sandmaw', 'Le temps après la poussière', '« Quand nous rentrerons d’une prochaine sortie, voudras-tu repartir tout de suite ou me laisser examiner les outils ? »', 'Prévoir un temps de vérification avant de promettre le départ suivant', 'Faire du prochain départ la priorité sur tout examen'),
      step('ice-cryostalker', 'Demander un autre regard', 'Vorr préfère essayer à nouveau plutôt que recevoir des éloges. « Si je demande un contrôle, me laisseras-tu encore toucher la pièce ? »', 'Associer le contrôle à un nouvel essai de sa main', 'Reprendre définitivement le travail dès qu’il demande de l’aide'),
      step('volcano-bad-blood', 'Prêter sans perdre sa place', '« J’aimerais un jour confier un outil à quelqu’un. Comment lui demander de me signaler un défaut sans le froisser ? »', 'Préparer une demande claire et réciproque sur l’usage de l’outil', 'Exiger qu’il accepte l’outil sans discuter pour montrer sa confiance'),
      step('swamp-hydra', 'Un travail qu’on reconnaît', 'Vorr souhaite que l’entretien compte même lorsqu’il ne se voit pas. « Dois-je toujours apporter une belle pièce pour qu’on m’écoute ? »', 'Faire une place à l’entretien et aux difficultés dans le débrief', 'Réserver la reconnaissance aux objets qu’on peut exposer', 3),
      step('ruins-ancient-guardian', 'Le travail qu’il veut continuer', '« Je ne suis pas devenu forgeron entre six retours. Je sais mieux le travail que je veux poursuivre. »', 'Garder avec lui une pratique où demander un contrôle reste possible', 'Respecter son retour vers les ateliers des Marques du Fer', 3),
    ],
  },
  {
    id: 'apprentice-mahka', name: 'Mahka-Ruun', title: 'La réponse du dernier',
    preface: 'Mahka a préparé des gestes de relais après avoir reçu un ordre incomplet entre deux falaises. Vive avec les siens, elle veut rester une voix dans le groupe : demander une répétition, contredire et parfois ne pas être d’accord.',
    boundary: '« Je peux répéter un signal. Je ne vais pas répéter un accord que personne n’a donné. »',
    pledge: 'Mahka continue avec la triade et garde le droit de demander une répétition ou une réponse avant un nouvel engagement.',
    independent: 'Mahka reprend les routes des Voix du Ressac. Les accords déjà consignés demeurent, sans présence automatique aux futurs départs.',
    steps: [
      step('ocean-leviathan', 'Finir la phrase reçue', 'Mahka rit de son ancien ordre tronqué, puis s’arrête : « Sur le moment, je n’avais pas envie qu’on se moque de ma question. »', 'Lui laisser demander une répétition sans en faire un défaut', 'Lui demander de deviner l’intention pour rester rapide'),
      step('jungle-vey', 'La voix qui répond', '« Tu veux que je transmette tes ordres ou que je te rapporte aussi les objections ? »', 'Recevoir les objections avec le même soin que les réponses favorables', 'Ne lui demander de transmettre que les confirmations'),
      step('ruins-ancient-guardian', 'Le signe des siens', 'Mahka évoque les gestes préparés aux Voix du Ressac. « Si l’un des nôtres ne les connaît pas, qui fera l’effort ? »', 'Préparer des signes compris par chaque membre du groupe', 'Imposer ceux qu’elle connaît et laisser l’autre s’adapter seul'),
      step('ice-cryostalker', 'Parler à voix basse', '« Je suis à l’aise avec les miens. Je peux être moins rapide devant des inconnus. Tu me laisseras le temps ? »', 'Laisser sa place au silence sans répondre à sa place', 'Lui attribuer le rôle de porte-parole dans chaque rencontre'),
      step('swamp-hydra', 'Dire non en présence des autres', '« Si je refuse ton idée devant un partenaire, entendras-tu le refus ou seulement le témoin ? »', 'Discuter du désaccord sans l’obliger à le retirer en public', 'Lui demander d’approuver d’abord pour préserver la cohésion', 3),
      step('ocean-leviathan', 'La voix qu’elle garde', '« Nos gestes peuvent encore changer. Je veux savoir si ma voix peut rester avec eux. »', 'Continuer avec elle en laissant chaque partenaire répondre', 'Respecter son retour vers les Voix du Ressac', 3),
    ],
  },
  {
    id: 'apprentice-narek', name: 'Narek-Voss', title: 'Un ordre qui a une fin',
    preface: 'Pendant un exercice, des signaux contradictoires ont poussé Narek à se précipiter. Il veut retrouver la capacité de tenir une décision claire, puis de la questionner quand les circonstances changent, sans devoir choisir entre obéissance et rupture.',
    boundary: '« Je peux tenir une consigne. Si deux consignes se contredisent, m’ordonner de me taire ne m’aide pas à choisir. »',
    pledge: 'Narek maintient sa coopération avec toi. Il continuera à questionner une consigne contradictoire avant de s’y engager.',
    independent: 'Narek choisit de poursuivre auprès des Pierres de Veille. Sa progression reste consignée, sans renouvellement de sa place dans la triade.',
    steps: [
      step('volcano-bad-blood', 'Répéter avant de tenir', 'Narek évoque l’exercice qui l’a fait partir trop vite. « Si je répète ta consigne, y verras-tu une hésitation ? »', 'Accepter qu’il reformule avant de s’engager', 'Exiger une exécution immédiate pour lui donner de l’assurance'),
      step('ruins-ancient-guardian', 'Deux voix au même seuil', '« Au prochain départ, si le partenaire et toi demandez deux choses différentes, à qui dois-je poser la question ? »', 'Préparer une façon claire de suspendre et préciser l’ordre', 'Lui demander de reconnaître la voix dominante sans interrompre'),
      step('ice-cryostalker', 'Le calme n’est pas l’absence', 'Narek parle peu. « Quand je reste silencieux, viens me demander si je tiens le plan ou si je cherche encore. »', 'Vérifier son accord avant de lui confier le prochain poste', 'Considérer son calme comme une acceptation acquise'),
      step('desert-sandmaw', 'Tenir son propre choix', '« Je voudrais proposer une limite moi-même. Me laisseras-tu l’expliquer jusqu’au bout ? »', 'L’aider à formuler une limite qu’il puisse défendre', 'Lui donner une limite à répéter mot pour mot'),
      step('jungle-vey', 'Une autorité qui peut revenir', 'Narek demande ce qu’il doit faire si tu reviens sur un ordre. « Dois-je le vivre comme une faute de ma part ? »', 'Assumer la modification et reprendre le plan avec lui', 'Le laisser porter seul la responsabilité de l’ancienne consigne', 3),
      step('volcano-bad-blood', 'Un ordre qui a une fin', '« Je sais mieux demander ce qui manque. Je veux maintenant choisir à qui je confie la prochaine question. »', 'Poursuivre ensemble avec des consignes qu’il peut questionner', 'Respecter son retour vers les Pierres de Veille', 3),
    ],
  },
  {
    id: 'apprentice-tseya', name: 'Tseya-Ka', title: 'Le temps dans la trace',
    preface: 'Tseya sait que les traces de ses vallées survivent longtemps à ceux qui les ont laissées. Elle part éprouver sa lecture ailleurs, avec peu de mots et le désir de rencontrer des contradictions qu’on prend le temps de lui montrer.',
    boundary: '« Montre-moi ce qui te fait changer de route. Me demander de parler plus vite ne me le montrera pas. »',
    pledge: 'Tseya continue à comparer les relevés avec la triade sans devoir transformer une hypothèse en certitude.',
    independent: 'Tseya préfère poursuivre auprès des Échos du Givre. Ses six retours restent reconnus et sa place de départ devient indépendante.',
    steps: [
      step('ice-cryostalker', 'La trace qui attend', '« Dans mes vallées, la piste reste quand le chasseur est parti. Pourquoi t’attires-tu toujours vers ce qui vient juste de bouger ? »', 'Écouter ce qu’elle cherche dans une trace ancienne', 'Ramener toute discussion à la poursuite la plus urgente', 3),
      step('desert-sandmaw', 'Quitter la vallée', 'Tseya reconnaît qu’elle connaît mal les routes chaudes. « Vas-tu m’apprendre ou seulement me rappeler que je ne suis plus sur la glace ? »', 'Comparer avec elle ce qu’elle sait déjà et ce qu’elle doit réapprendre', 'Écarter ses habitudes de vallée dès le prochain départ'),
      step('swamp-hydra', 'La contradiction montrée', '« Je peux changer d’avis. J’ai besoin que tu me montres ce qui t’a convaincu. »', 'Prendre le temps de lui montrer le détail qui motive ton choix', 'Lui demander de se fier à ton expérience sans explication'),
      step('ruins-ancient-guardian', 'La place des mots rares', 'Tseya tarde à répondre, puis demande : « Si je ne parle qu’une fois au débrief, me laisseras-tu finir ? »', 'Garder un temps pour sa réponse complète', 'Remplir son silence pour accélérer la décision du groupe'),
      step('jungle-vey', 'Ce qu’elle rapportera au Givre', '« Je ne voudrais pas revenir chez moi en prétendant que nos anciennes façons ne valent plus rien. »', 'L’aider à choisir ce qu’elle garde et ce qu’elle souhaite faire évoluer', 'Lui demander de remplacer ses habitudes par les tiennes', 3),
      step('ice-cryostalker', 'La prochaine trace', '« Je peux chercher une autre trace avec toi. Les Échos du Givre ont aussi des questions à me poser. »', 'Poursuivre ses recherches avec le temps de discuter les indices', 'Reconnaître son choix de retrouver les Échos du Givre', 3),
    ],
  },
  {
    id: 'apprentice-rekhan', name: 'Rekhan-Sol', title: 'L’aide qu’il peut demander',
    preface: 'Une blessure d’exercice a ralenti Rekhan. Il sait ménager un bras sans renoncer à apprendre. Il veut une aide précise, qu’il puisse demander, refuser ou modifier, et un avenir qui ne le ramène pas toujours à sa convalescence.',
    boundary: '« Demande-moi ce qui m’aiderait. Tout choisir pour moi ne me rend pas les gestes que je veux apprendre. »',
    pledge: 'Rekhan reste dans la coopération, avec le droit de décrire ce qu’il peut faire et l’aide qu’il souhaite demander.',
    independent: 'Rekhan retourne chez les Gardiens des Sources pour poursuivre sa formation. Ses soins et son histoire restent séparés de son choix de triade.',
    steps: [
      step('swamp-hydra', 'Une limite qu’il nomme', 'Rekhan revient sur son ancien exercice blessé. « On m’a beaucoup dit ce que je ne pouvais plus faire. Me demanderas-tu ce que je veux essayer ? »', 'Partir de son projet et discuter des limites nécessaires', 'Choisir à sa place une tâche qui évite tout effort'),
      step('jungle-vey', 'Demander sans devoir', '« Si je te demande de l’aide au prochain départ, faudra-t-il ensuite que j’accepte chacun de tes choix ? »', 'Dissocier l’aide apportée d’une dette d’obéissance', 'Lier la protection à une obéissance durable'),
      step('ice-cryostalker', 'L’effort qu’on laisse visible', 'Rekhan veut parler du temps perdu pendant sa convalescence. « J’ai travaillé. Plus lentement. Est-ce que cela compte pour toi ? »', 'Reconnaître l’effort et lui demander ce qu’il souhaite reprendre', 'Comparer son avance à celle des apprentis jamais blessés'),
      step('ruins-ancient-guardian', 'Préparer sans figer', '« Je ne sais pas comment mon bras se sentira au prochain départ. Peut-on choisir un rôle qu’on pourra encore changer ? »', 'Préparer un rôle révisable en fonction de son état', 'Exiger une capacité définitive avant de lui garder une place'),
      step('desert-sandmaw', 'Un avenir après la sangle', '« Je veux apprendre à aider quelqu’un d’autre sans qu’on dise que je rembourse mes soins. »', 'Reconnaître ce projet comme un choix nouveau', 'Présenter son aide future comme le paiement de ce qu’il a reçu', 3),
      step('swamp-hydra', 'Continuer avec son accord', '« Je peux apprendre encore avec toi ou retourner auprès des Sources. L’aide passée ne décidera pas à ma place. »', 'Poursuivre ensemble avec une aide demandée et discutée', 'Respecter son choix de retrouver les Gardiens des Sources', 3),
    ],
  },
  {
    id: 'apprentice-veyra', name: 'Veyra-Neth', title: 'Le son et le passage',
    preface: 'Veyra a suivi un écho jusqu’à une paroi close. Elle ne veut ni nier son erreur ni laisser ce souvenir décider de chacune de ses initiatives. Elle cherche un mentor qui accepte un détour expliqué et la preuve d’un exemple concret.',
    boundary: '« Laisse-moi chercher un passage. Me demander de te croire n’ouvre pas la paroi. »',
    pledge: 'Veyra accepte de poursuivre les chasses avec toi en gardant le droit de distinguer les perceptions et l’accès réel.',
    independent: 'Veyra reprend sa formation auprès des Parois de l’Aube. La mémoire des sorties reste commune, sans embarquement imposé.',
    steps: [
      step('ruins-ancient-guardian', 'Derrière la pierre', 'Veyra évoque la paroi qu’elle avait atteinte : « Ils avaient beaucoup ri. Je voudrais en parler sans recommencer cet exercice-là. »', 'Écouter ce qu’elle a compris sans rejouer l’humiliation', 'Utiliser le souvenir pour lui apprendre à rester modeste'),
      step('fungal-hivemind', 'Écouter sans se précipiter', '« Si une idée me vient au prochain départ, combien de temps me donneras-tu pour expliquer où elle mène ? »', 'Lui laisser présenter l’idée et une possibilité de retour', 'Lui demander de suivre tant qu’elle reste apprentie', 3),
      step('jungle-vey', 'L’exemple qui convainc', 'Veyra demande comment tu lui enseignerais une approche inconnue. « Je retiens mieux ce que je peux comparer. »', 'Préparer une démonstration qu’elle puisse questionner', 'Lui demander de mémoriser la consigne avant de voir le terrain'),
      step('ice-cryostalker', 'Revenir au dernier repère', '« Rebrousser chemin m’agace encore. Je voudrais pouvoir le proposer sans entendre que j’ai enfin compris ma place. »', 'Reconnaître le détour comme une décision à discuter', 'Faire de son retour en arrière une leçon d’obéissance'),
      step('swamp-hydra', 'L’avis qu’elle garde', '« Je peux t’écouter et rester en désaccord. Sommes-nous encore un groupe à ce moment-là ? »', 'Laisser le désaccord ouvert et définir un choix praticable ensemble', 'Exiger qu’elle retire son avis avant le prochain départ'),
      step('ruins-ancient-guardian', 'Son détour reste possible', '« Les Parois de l’Aube ne sont pas fermées derrière moi. Ta route ne doit pas l’être non plus. »', 'Poursuivre avec elle en laissant une place au détour discuté', 'Reconnaître son retour vers les Parois de l’Aube', 3),
    ],
  },
  {
    id: 'apprentice-orrak', name: 'Orrak-Tesh', title: 'La halte avant la rupture',
    preface: 'Orrak connaît les longues pentes chaudes et veut apprendre à proposer une halte avant la rupture du rythme commun. Il cherche une manière de guider qui n’impose ni son endurance ni sa patience aux autres.',
    boundary: '« Je peux tenir davantage. Cela ne me donne pas le droit de décider du souffle d’un autre. »',
    pledge: 'Orrak poursuit les sorties et les préparatifs où chacun peut proposer de modifier l’allure.',
    independent: 'Orrak reprend les routes des Dos de Cuivre. Ses six retours restent dans la mémoire commune et son prochain départ lui appartient.',
    steps: [
      step('volcano-bad-blood', 'L’allure qu’on prépare', '« Au prochain départ, qui aura le droit de demander une halte avant qu’elle devienne inévitable ? »', 'Permettre à chaque partenaire d’exprimer ce besoin', 'Réserver les haltes à celui qui dirige la chasse'),
      step('desert-sandmaw', 'Deux souffles différents', 'Orrak parle des pentes qu’il connaît : « Là-bas, je garde mon rythme longtemps. Comment ferons-nous si l’autre ne le peut pas ? »', 'Préparer une allure dont chacun peut discuter', 'Prendre son endurance comme cadence obligatoire du groupe'),
      step('ice-cryostalker', 'Apprendre un autre effort', '« Sur la glace, mes habitudes ne m’expliquent pas tout. Je veux qu’on me montre sans me traiter comme un poids. »', 'Lui proposer un apprentissage qui reconnaît ce qu’il sait déjà', 'Le réduire au soutien matériel dans les milieux nouveaux'),
      step('swamp-hydra', 'Garder le goût du défi', 'Orrak veut encore éprouver son endurance. « Peut-on choisir un défi qui n’oblige pas le partenaire à me suivre ? »', 'Préparer des limites communes avant un défi individuel', 'Faire de son défi une épreuve obligatoire pour les deux autres'),
      step('jungle-vey', 'Celui qui propose la halte', '« J’aimerais un jour mener une route. Me laisseras-tu commencer par en discuter le retour ? »', 'L’aider à présenter un trajet avec des haltes choisies', 'Réserver les décisions de trajet au mentor', 3),
      step('volcano-bad-blood', 'L’allure qu’il choisit', '« Je peux chercher ce rythme avec toi. Je peux aussi rapporter ces questions aux Dos de Cuivre. »', 'Continuer avec un rythme qui peut se discuter', 'Respecter son choix de retrouver les Dos de Cuivre', 3),
    ],
  },
  {
    id: 'apprentice-syra', name: 'Syra-Vaal', title: 'Le capteur ne sait pas tout',
    preface: 'Syra entretenait des balises dont la réponse arrivait parfois trop tard. Elle a quitté les terrasses nocturnes pour confronter la technique au terrain. Son ironie protège une ambition : comprendre les instruments et garder la responsabilité de ses choix.',
    boundary: '« Je peux écouter un capteur. Je ne vais pas lui prêter une volonté pour éviter de discuter la nôtre. »',
    pledge: 'Syra accepte les prochains départs avec toi, en gardant la possibilité de questionner le capteur et son interprétation.',
    independent: 'Syra rejoint les Veilleurs de l’Orbite pour poursuivre son apprentissage. Leurs futurs travaux ne sont pas déclarés accomplis par vos six retours.',
    steps: [
      step('fungal-hivemind', 'Le temps de regarder', 'Syra sourit : « Si j’éteins un instant le capteur pour regarder, me croiras-tu encore utile ? »', 'Lui laisser comparer l’observation et l’instrument', 'Lui demander de rester sur l’appareil parce que c’est sa spécialité', 3),
      step('ruins-ancient-guardian', 'Le défaut qu’on peut montrer', '« Aux balises, la réponse tardive semblait toujours être la faute de celui qui attendait. Puis-je te montrer un doute avant d’avoir la solution ? »', 'Accueillir son doute et préparer une vérification ensemble', 'Exiger une solution avant de l’écouter questionner le matériel'),
      step('ice-cryostalker', 'La mesure ne choisit pas', '« Quand nous hésiterons au prochain départ, ne me demande pas de faire dire à l’appareil ce que tu préfères. »', 'Assumer un choix discuté avec les informations disponibles', 'Demander à la technique de trancher le désaccord à votre place'),
      step('ocean-leviathan', 'Une apprentie avec des idées', 'Syra souhaite proposer une amélioration aux siens. « Dois-je attendre un titre pour commencer à en parler ? »', 'L’aider à préparer une proposition avec ses limites', 'Lui demander d’attendre sa reconnaissance avant toute initiative'),
      step('jungle-vey', 'Ce qu’elle veut apprendre dehors', '« J’ai quitté les terrasses pour voir autre chose qu’un cadran. Au prochain départ, me laisseras-tu aussi questionner la route ? »', 'L’intégrer à la préparation du trajet et du retour', 'Limiter son rôle à lire les instruments', 3),
      step('fungal-hivemind', 'L’instrument qu’elle veut comprendre', '« Je peux poursuivre ces questions ici. Je peux aussi revenir aux Veilleurs avec un regard différent. »', 'Continuer à confronter ensemble les mesures et les choix', 'Respecter son retour vers les Veilleurs de l’Orbite', 3),
    ],
  },
  {
    id: 'apprentice-korr', name: 'Korr-Nesh', title: 'Mener sans distancer',
    preface: 'Korr atteignait les repères avant les autres et attendait rarement. Une sortie perdue lui a donné envie de guider autrement. Il veut conserver son enthousiasme et le goût du défi, tout en apprenant à laisser de la place à ceux qui suivent.',
    boundary: '« Si tu me demandes seulement d’être moins rapide, je n’apprends pas encore à mener quelqu’un. »',
    pledge: 'Korr reste partenaire de la triade et propose des départs où l’initiative garde une réponse des autres.',
    independent: 'Korr reprend les routes des Croissants de Brume. Son retour commun reste reconnu, sans obligation de continuer dans la même escouade.',
    steps: [
      step('jungle-vey', 'Le repère n’est pas le groupe', '« Je sais arriver le premier. C’est attendre que je fais mal. Qu’est-ce que tu me proposerais d’apprendre ? »', 'Préparer un rendez-vous où il doit aussi écouter les autres', 'Lui demander seulement de ralentir derrière le mentor'),
      step('desert-sandmaw', 'La distance qu’on peut répondre', 'Korr souhaite encore prendre de l’avance. « Où placerais-tu la limite sans m’interdire d’essayer ? »', 'Discuter d’une distance de contact et d’un retour possible', 'Lui interdire toute initiative pour éviter de perdre le groupe'),
      step('ruins-ancient-guardian', 'L’initiative garde un retour', '« Si je propose un détour, vas-tu l’entendre comme une idée ou comme une nouvelle envie de courir ? »', 'Lui demander le but du détour et son issue', 'Rejeter le détour à cause de son ancienne sortie perdue'),
      step('ocean-leviathan', 'Le regard du partenaire', 'Korr envisage de guider quelqu’un d’aussi impatient que lui. « Comment saurais-je qu’il veut le même défi ? »', 'L’encourager à demander une réponse explicite avant de partir', 'Prendre l’enthousiasme apparent pour un accord suffisant'),
      step('ice-cryostalker', 'Un trophée et plusieurs noms', '« Si nous choisissons un jour un trophée pour la salle commune, veux-tu qu’il raconte qui est arrivé le premier ? »', 'Discuter de ce que chaque partenaire veut y reconnaître', 'Faire du trophée la seule récompense du plus rapide', 3),
      step('jungle-vey', 'Celui qui revient peut choisir', '« Je voudrais continuer à apprendre à mener. Ici ou chez les Croissants, je ne veux plus repartir sans poser la question. »', 'Poursuivre ensemble sans faire de la vitesse une obligation', 'Le laisser reprendre sa route avec les Croissants de Brume', 3),
    ],
  },
  {
    id: 'apprentice-azhra', name: 'Azhra-Sen', title: 'Garder l’issue de la prise',
    preface: 'Azhra gagne souvent la première prise d’entraînement et perd parfois l’issue. Elle vient chercher une poursuite qui résiste à son élan. Sa fierté accepte une démonstration exigeante, mais pas qu’on transforme chaque erreur en humiliation.',
    boundary: '« Tu peux me montrer un geste meilleur. Me rabaisser ne m’apprend pas à finir le mien. »',
    pledge: 'Azhra garde son accord avec la triade, en conservant la possibilité de réviser une approche sans la traiter comme une humiliation.',
    independent: 'Azhra retrouve les Lames des Dunes. La séparation de la triade respecte son choix et conserve les six retours.',
    steps: [
      step('desert-sandmaw', 'Le début ne suffit pas', 'Azhra évoque ses prises d’arène : « Quand je gagne le début et perds la suite, lequel regardes-tu d’abord ? »', 'Reconnaître son premier geste puis travailler avec elle sur l’issue', 'Réduire toute la tentative à ce qu’elle a mal terminé'),
      step('volcano-bad-blood', 'La démonstration qu’elle accepte', '« Si tu veux me montrer une erreur, fais-le. Mais veux-tu que j’apprenne ou que les autres me voient céder ? »', 'Préparer une démonstration exigeante sans spectacle d’humiliation', 'Choisir un affrontement public pour lui apprendre la modestie'),
      step('ruins-ancient-guardian', 'Une issue à préparer', 'Azhra souhaite parler du retour avant l’engagement. « Est-ce déjà reculer dans ton regard ? »', 'L’aider à choisir une issue comme une partie de l’approche', 'Opposer la préparation du retour à son courage'),
      step('swamp-hydra', 'Changer d’idée sans se renier', '« Je veux pouvoir abandonner une mauvaise approche sans entendre que toute ma force était du bruit. »', 'Accepter qu’elle révise un plan et expliquer la suite avec elle', 'Utiliser chaque révision pour remettre en cause son assurance'),
      step('ice-cryostalker', 'Partager la place', 'Azhra pense à une future présentation devant les siens. « Si nous y allons ensemble, me laisseras-tu parler après toi ? »', 'Prévoir une place pour sa parole et celle du partenaire', 'Parler pour elle afin de donner un récit plus cohérent', 3),
      step('desert-sandmaw', 'La suite qu’elle relève', '« J’ai encore des prises à reprendre. Je choisirai si je les travaille auprès de toi ou des Lames. »', 'Continuer avec une place pour ses choix et ses révisions', 'Reconnaître son départ vers les Lames des Dunes', 3),
    ],
  },
  {
    id: 'apprentice-rhaak', name: 'Rhaak-Tul', title: 'Le passage a pu changer',
    preface: 'Les haltes des Liens des Îlots changent avec les marées. Rhaak emporte peu d’objets et invente vite un passage, mais se fie trop à celui qu’il vient de réussir. Il cherche à garder cette liberté sans imposer ses détours aux autres.',
    boundary: '« Une route peut changer. Le partenaire qui la suit doit pouvoir choisir aussi. »',
    pledge: 'Rhaak poursuit les chasses avec la triade en gardant le droit de proposer un autre trajet quand les conditions l’exigent.',
    independent: 'Rhaak reprend ses liens avec les îlots. Les six sorties restent dans leur histoire commune ; il choisit désormais ses départs hors de la triade.',
    steps: [
      step('ocean-leviathan', 'Une halte qu’on peut quitter', '« Chez moi, rester au même endroit n’est pas toujours tenir parole. Une halte peut devoir bouger. Qu’est-ce que tu attends de mon accord ? »', 'Distinguer l’engagement envers le groupe d’un trajet immuable', 'Lui demander de ne jamais modifier un plan accepté'),
      step('swamp-hydra', 'L’autre rive n’est pas la même', 'Rhaak reconnaît son envie de reprendre un passage réussi. « Comment me rappelleras-tu de regarder encore sans briser l’envie d’essayer ? »', 'Préparer une nouvelle vérification avant de reprendre le passage', 'Interdire le passage parce qu’il s’y montre trop confiant'),
      step('ruins-ancient-guardian', 'Ce qui manque encore à l’idée', '« J’ai toujours une autre route en tête. Veux-tu l’entendre avant que je sache tout expliquer ? »', 'Écouter l’idée puis l’aider à chercher ses limites', 'Refuser les propositions qui ne sont pas déjà entièrement prêtes'),
      step('desert-sandmaw', 'Peu d’objets, plusieurs liens', 'Rhaak parle de son paquetage léger. « Certains pensent que je pars facilement parce que rien ne m’attache. Toi ? »', 'Lui demander quels liens il garde quand il change de halte', 'Assimiler son peu d’objets à un manque d’engagement'),
      step('jungle-vey', 'Changer avec le partenaire', '« Si je propose un détour au prochain départ et que l’autre refuse, puis-je encore le convaincre sans l’entraîner ? »', 'Prévoir une discussion avec une vraie possibilité de refus', 'Lui demander de prendre l’initiative et d’attendre que l’autre suive', 3),
      step('ocean-leviathan', 'Sa prochaine halte', '« Les îlots m’attendent encore. La route avec toi existe aussi. Je veux pouvoir choisir la prochaine halte. »', 'Poursuivre les trajets avec lui en gardant le droit de changer le plan', 'Reconnaître son retour vers les Liens des Îlots', 3),
    ],
  },
  {
    id: 'apprentice-velka', name: 'Velka-Shaar', title: 'Le retour porte leurs noms',
    preface: 'Velka conserve le biomask cabossé d’un exercice interrompu, distinct des masques des morts. Elle veut pouvoir raconter ce qu’elle a vécu en laissant les autres la contredire. Ses engagements regardent autant la parole donnée que la liberté de la reprendre.',
    boundary: '« Ma mémoire peut rencontrer celle des autres. Si tu n’acceptes qu’une voix, ne me demande pas de l’appeler la nôtre. »',
    pledge: 'Velka conserve son accord de chasse et sa place pour demander d’où vient chaque affirmation du rapport.',
    independent: 'Velka retrouve la Mémoire du Seuil. Ses retours restent attribués, tandis que son choix indépendant ferme sa place dans la triade.',
    steps: [
      step('ice-cryostalker', 'Le masque d’exercice', 'Velka montre le masque à sa ceinture : « Je ne porte pas la mémoire d’un mort. Je garde un exercice que je veux pouvoir reprendre. »', 'Lui demander quelle place elle veut donner à ce souvenir', 'Traiter le masque comme une relique qu’elle ne devrait plus porter'),
      step('volcano-bad-blood', 'Celui qui manque à la conversation', '« Quand quelqu’un n’est pas là pour répondre, es-tu pressé de lui donner le mauvais rôle ? »', 'Laisser une place à sa réponse avant de conclure sur ses intentions', 'Choisir une faute commode pour réunir les présents'),
      step('ruins-ancient-guardian', 'Deux témoins, deux angles', '« Si nous racontons un jour ces sorties différemment, voudras-tu que je reprenne tes mots ? »', 'Accepter de discuter les souvenirs sans exiger la même voix', 'Lui demander un récit unique pour préserver l’image du groupe'),
      step('jungle-vey', 'Le droit de reprendre une promesse', 'Velka revient sur les engagements du mentorat. « Une promesse trop grande doit-elle être tenue jusqu’à nous casser ? »', 'La revoir ensemble en disant clairement ce qui change', 'Exiger qu’elle soit tenue même si personne ne peut plus l’assumer', 3),
      step('swamp-hydra', 'La voix de la plus jeune', '« Devant les anciens, me laisseras-tu contredire un détail ou attendras-tu que je confirme tout ? »', 'Lui garder le droit de préciser son propre souvenir', 'Lui demander de ne pas troubler le récit public du mentor'),
      step('ice-cryostalker', 'Signer la suite', 'Velka ajuste la sangle du vieux masque. « Je garde ce que nous avons partagé. Je dois encore choisir où porter la suite. »', 'Poursuivre ensemble avec des engagements qui restent discutables', 'Respecter son choix de rejoindre la Mémoire du Seuil', 3),
    ],
  },
];

const SCORE = [58, 60, 62, 64, 66, 68] as const;
export const APPRENTICE_LOYALTY_CONTRACTS_V4: readonly ApprenticeLoyaltyContractV4[] = STORIES.map(story => ({
  id: story.id, title: story.title, preface: story.preface,
  chapters: story.steps.map((entry, index) => ({
    questId: `LOYPLAY-${story.id.toUpperCase()}-${index + 1}`,
    chapter: index + 1, missionId: entry.missionId, title: entry.title,
    requiredScore: SCORE[index], requiredScans: entry.requiredScans,
    requiredPresence: 'selected-triad-member' as const,
    objective: entry.question,
    fieldChallenge: `Nouvelle chasse avec ${story.name} dans la triade et retour de cet individu en vie. Les ${entry.requiredScans} relevés demandés sont ceux du groupe ; leur auteur individuel n’est pas établi par ce rapport. La conversation suivante a lieu aux archives.`,
    choiceOptions: index < 5 ? [
      { id: 'respect' as const, label: entry.respect, ending: null, accepted: true,
        response: `${story.name} retient votre conclusion : « ${entry.respect}. » Cet engagement ouvre votre prochaine sortie partagée.` },
      { id: 'rupture' as const, label: entry.decline, ending: null, accepted: false,
        response: `${story.name} refuse cette conclusion. ${story.boundary} La conversation reste ouverte ; cet engagement ne lui convient pas.` },
    ] : [
      { id: 'pledged' as const, label: entry.respect, ending: 'pledged' as const, accepted: true, response: story.pledge },
      { id: 'independent' as const, label: entry.decline, ending: 'independent' as const, accepted: true, response: story.independent },
    ],
  })),
}));

/** Pure catalogue lookup: use the residence's inspected state for all rewards,
 * conditions and mutations. These words never manufacture a field result. */
export const apprenticeLoyaltyContractV4 = (id: unknown) =>
  APPRENTICE_LOYALTY_CONTRACTS_V4.find(story => story.id === id);
export function apprenticeLoyaltyResponseV4(id: unknown, chapterIndex: number, choiceId: string): string | null {
  return apprenticeLoyaltyContractV4(id)?.chapters[chapterIndex]?.choiceOptions.find(choice => choice.id === choiceId)?.response ?? null;
}
