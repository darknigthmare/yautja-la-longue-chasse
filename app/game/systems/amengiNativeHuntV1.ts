import { MISSION_BY_ID } from '../data';
import sourceSprites from '../../../public/game/amengi-v1/runtime/manifest.json';
import productionSprites from '../../../public/game/amengi-v1/production-v2/manifest.json';
import { amengiCampaignMissionV1, type AmengiCampaignMissionIdV1 } from './amengiCampaignV1';
import { validateHuntCustomLevelV1, type HuntCustomLevelV1, type HuntTerrainPrimitiveV1 } from './huntCustomLevelV1';
import type { MissionDefinition } from '../types';
import type { WorldBlueprint, WorldPlatform } from './worldBlueprints';
import type { HuntAuthoredActionV1, HuntAuthoredActorV1, HuntAuthoredObjectiveV1, HuntAuthoredPropV1,
  HuntAuthoredSiteV1, HuntAuthoredSpriteV1 } from './huntAuthoredObjectivesV1';

const FLOOR = 624;
type Point = readonly [number, number];
type Ledge = readonly [number, number, number];
type Role = `P${'01'|'02'|'03'|'04'|'05'|'06'|'07'|'08'|'09'|'10'}` | `I${'01'|'02'|'03'|'04'|'05'|'06'|'07'|'08'|'09'|'10'}`;
interface ActorPlan { role: Role; x: number; y: number; after?: number; boss?: boolean; patrol?: number }
interface StepPlan { action: HuntAuthoredActionV1; label: string; points: readonly Point[]; targets?: readonly number[];
  clear?: number; seconds?: number; any?: boolean; requires?: readonly number[]; response?: string; gateX?: number }
interface NativePlan { width: number; route: string; setting: 'coast'|'camp'|'cistern'|'cave'|'reliquary'|'forge'|'court'|'prison'|'quarry';
  ledges: readonly Ledge[]; covers: readonly number[]; actors: readonly ActorPlan[]; steps: readonly StepPlan[];
  waters?: readonly [number, number][]; primitives?: readonly HuntTerrainPrimitiveV1[];
  convoy?: { after: number; checkpoints: readonly number[]; label: string }; }
const p = (x: number, y = FLOOR): Point => [x, y];
const s = (action: HuntAuthoredActionV1, label: string, points: readonly Point[], extra: Partial<StepPlan> = {}): StepPlan =>
  ({ action, label, points, ...extra });
const a = (role: Role, x: number, extra: Partial<ActorPlan> = {}): ActorPlan => ({ role, x, y: FLOOR, ...extra });

/** Twenty authored routes, not twenty RNG seeds of one scene. Geometry, raised
 * sites, ordered/parallel mechanisms, escorts, encounters and extraction differ.
 * These are playable adaptations; the full cinematic bible remains separate. */
const PLANS: Readonly<Record<AmengiCampaignMissionIdV1, NativePlan>> = {
  'AME-P-M01': { width: 5100, route: 'Corniche, borne brisée et abri des statues', setting: 'coast',
    ledges: [[1180, 470, 390], [2350, 420, 470], [3150, 485, 330]], covers: [630, 1780, 3240],
    actors: [a('P01', 790), a('P02', 1050), a('P01', 3330, { after: 3 }), a('P02', 3650, { after: 3 })],
    steps: [s('defeat', 'Dégager la route de la patrouille', [], { targets: [0, 1] }),
      s('interact', 'Couper le leurre de la borne', [p(1590)], { clear: 180 }),
      s('scan', 'Observer les trois traces de récupération', [p(2050), p(2580, 420), p(2970)]),
      s('interact', 'Désactiver le signal de corniche', [p(3830)], { clear: 230 }),
      s('interact', 'Inspecter les réparations de l’abri', [p(4500)], { response: 'Attaches neuves sous la poussière : l’abri vient d’être utilisé.' })] },
  'AME-P-M02': { width: 4900, route: 'Deux entrées, toits bas et cœur de l’atelier', setting: 'camp',
    ledges: [[530, 442, 400], [1190, 508, 420], [1790, 396, 440], [3460, 456, 460]], covers: [1650, 2480, 3650],
    actors: [a('P01', 1480), a('P03', 1980), a('P01', 2980, { after: 3 }), a('P03', 3220, { after: 3 })],
    steps: [s('scan', 'Repérer les deux accès du cirque', [p(740, 442), p(1150)]),
      s('reach', 'Atteindre le poste de récupération', [p(1930, 396)]),
      s('interact', 'Retirer le cœur de commande', [p(2370)], { clear: 160 }),
      s('defeat', 'Contenir la riposte de l’atelier', [], { targets: [2, 3] }),
      s('interact', 'Lire le jalon vers les citernes', [p(4250)], { response: 'Le trajet de ravitaillement mène aux citernes. Les réserves vitales restent sur place.' })] },
  'AME-P-M03': { width: 5800, route: 'Deux conduites, passerelles salées et salle de pompe', setting: 'cistern',
    ledges: [[760, 450, 480], [2070, 420, 410], [2900, 478, 480], [4240, 394, 430]], covers: [1700, 2540, 3800], waters: [[1340, 310], [3460, 380]],
    actors: [a('P04', 960), a('P04', 1490), a('P04', 3480, { after: 2 }), a('P02', 1920), a('P05', 2390), a('P06', 2860), a('P07', 4970)],
    steps: [s('interact', 'Désarmer les charges accessibles', [p(1060), p(1590)], { clear: 190 }),
      s('hold', 'Tenir les deux conduites', [p(2200), p(2750)], { seconds: 5, clear: 260 }),
      s('defeat', 'Arrêter les trois sapeurs identifiés', [], { targets: [0, 1, 2] }),
      s('interact', 'Relancer la pompe de secours', [p(4290)], { response: 'Le débit reprend. La vanne donne accès au passage intérieur.', gateX: 4550 }),
      s('interact', 'Recevoir le repère de la Soigne-mue', [p(4970)], { response: 'La Soigne-mue montre le joint réparé, puis la route des galeries.' })] },
  'AME-P-M04': { width: 6400, route: 'Verrou du dépôt, halage et interception à pied', setting: 'coast',
    ledges: [[860, 476, 350], [1810, 432, 400], [2990, 466, 390], [4320, 418, 420]], covers: [1560, 2690, 3490, 4590],
    actors: [a('P03', 4720, { after: 5 }), a('P06', 5050, { after: 5 }), a('P06', 2870), a('P03', 3530)],
    convoy: { after: 3, checkpoints: [1450, 2200, 2940, 3870], label: 'Chargement repris au dépôt' },
    steps: [s('interact', 'Inspecter le poste d’arrimage du skiff', [p(700)]),
      s('interact', 'Retirer le verrou ajouté', [p(1110)]), s('interact', 'Sécuriser le chargement de mission', [p(1450)]),
      s('escort', 'Accompagner le chargement par la voie de halage', []),
      s('interact', 'Désaccoupler l’attelage au débarquement', [p(4380)]),
      s('defeat', 'Dégager le débarquement', [], { targets: [0, 1] })] },
  'AME-P-M05': { width: 5400, route: 'Trois niveaux de galeries, treuils et retour bas', setting: 'cave',
    ledges: [[650, 410, 620], [1530, 196, 690], [2480, -18, 650], [3330, 196, 420], [3880, 410, 400]], covers: [980, 2320, 3690],
    actors: [a('P03', 1760, { y: 196, patrol: 100 }), a('P05', 3010, { y: -18, patrol: 70 }),
      a('P08', 4450, { after: 3, boss: true }), a('P07', 4740)],
    steps: [s('scan', 'Observer les accès superposés', [p(970, 410), p(1850, 196)]),
      s('interact', 'Actionner les deux postes de treuil', [p(2110, 196), p(2780, -18)]),
      s('reach', 'Franchir la galerie basse du duel', [p(3970, 410)]),
      s('defeat', 'Vaincre le Maître des tunnels', [], { targets: [2] }),
      s('interact', 'Ouvrir la commande du raccourci', [p(4890)], { gateX: 5050 })] },
  'AME-P-M06': { width: 6300, route: 'Plateau du convoyeur, archives et passage couvert', setting: 'camp',
    ledges: [[1060, 500, 380], [2450, 414, 510], [3550, 474, 420], [4770, 410, 420]], covers: [1420, 2670, 3910],
    actors: [a('P04', 3510, { after: 2 }), a('P05', 3870, { after: 2 }), a('P09', 4440)],
    convoy: { after: 1, checkpoints: [970, 1750, 2510, 3160], label: 'Convoi des archives' },
    steps: [s('scan', 'Identifier les traces du convoyeur', [p(720)]), s('escort', 'Protéger l’approche du convoi', []),
      s('defeat', 'Neutraliser les deux assaillants', [], { targets: [0, 1] }),
      s('interact', 'Rencontrer l’Archiviste au lecteur', [p(4440)], { response: 'L’Archiviste rapproche les marques de son lecteur de celles du rocher, puis indique le passage.' }),
      s('interact', 'Ouvrir le passage des archives', [p(5500)], { gateX: 5730 })] },
  'AME-P-M07': { width: 5700, route: 'Base creuse, capteurs, trois serrures et reliquaire', setting: 'reliquary',
    ledges: [[550, 422, 500], [1250, 284, 650], [2700, 440, 500], [3550, 340, 580]], covers: [2050, 3280],
    actors: [a('P01', 2170), a('P06', 3040, { y: 440, patrol: 85 }), a('P09', 4820)],
    steps: [s('scan', 'Observer la base de la statue', [p(810, 422)]),
      s('scan', 'Lire trois transformations du lieu', [p(1400, 284), p(1710, 284), p(2050)]),
      s('interact', 'Couper les capteurs de l’entrée', [p(2360), p(2910, 440)], { clear: 180 }),
      s('interact', 'Ouvrir les trois verrouillages', [p(3520), p(3770, 340), p(4140)]),
      s('interact', 'Sécuriser le reliquaire fermé', [p(4540)]),
      s('hold', 'Stabiliser la lecture du premier fragment', [p(4890)], { seconds: 5, response: 'Un premier fragment est stabilisé. L’accès à la mémoire sera consigné après le retour.' })] },
  'AME-P-M08': { width: 5700, route: 'Forge ruinée, relais et deux approches balisées', setting: 'forge',
    ledges: [[780, 470, 390], [1510, 364, 520], [3040, 416, 480], [4230, 476, 420]], covers: [1220, 2290, 3630],
    actors: [a('P01', 1200), a('P06', 2830, { after: 2 }), a('P01', 3390, { after: 2 }), a('P09', 4070)],
    steps: [s('scan', 'Reconnaître l’alimentation de la forge', [p(970, 470)]),
      s('interact', 'Isoler les deux relais de la forge', [p(1790, 364), p(2350)]),
      s('defeat', 'Arrêter la riposte du poste avancé', [], { targets: [1, 2] }),
      s('interact', 'Recevoir l’analyse de l’Archiviste', [p(4070)], { response: 'La lecture distingue le prétendant de ses relais. Cette analyse est une observation locale.' }),
      s('interact', 'Baliser les deux approches de l’assaut', [p(4720), p(5090)])] },
  'AME-P-M09': { width: 6500, route: 'Trois approches, porte alliée et commandes de cour', setting: 'court',
    ledges: [[560, 410, 540], [1130, 196, 620], [2210, 456, 430], [3810, 406, 480], [5110, 466, 500]], covers: [1900, 3030, 4590],
    actors: [a('P02', 2320), a('P04', 2690), a('P05', 4790, { after: 4 }), a('P05', 5080, { after: 4 })],
    steps: [s('reach', 'Choisir une des trois approches', [p(760), p(840, 410), p(1450, 196)], { any: true }),
      s('defeat', 'Neutraliser les gardes de jonction', [], { targets: [0, 1] }),
      s('interact', 'Ouvrir la porte d’appui', [p(3270)], { gateX: 3520 }),
      s('interact', 'Arrêter le moteur de verrouillage', [p(4170, 406)]),
      s('hold', 'Tenir les commandes de passage', [p(4870)], { seconds: 7, clear: 300 }),
      s('reach', 'Rejoindre le seuil de la cour', [p(5820)])] },
  'AME-P-M10': { width: 6300, route: 'Deux machines, commande du prétendant et tribunal local', setting: 'court',
    ledges: [[690, 470, 430], [1670, 382, 500], [2690, 462, 430], [4790, 436, 450]], covers: [1250, 2420, 3820],
    actors: [a('P10', 4410, { after: 2, boss: true }), a('P07', 5370), a('P09', 5600)],
    steps: [s('interact', 'Couper les deux machines de cour', [p(1120), p(1920, 382)]),
      s('interact', 'Déconnecter la commande externe du prétendant', [p(2980, 462)]),
      s('defeat', 'Vaincre le Prétendant de cendre', [], { targets: [0] }),
      s('scan', 'Relever la provenance des pièces de cour', [p(5020, 436)]),
      s('interact', 'Transmettre le constat aux témoins locaux', [p(5520)], { response: 'La Soigne-mue et l’Archiviste rapprochent les pièces du relevé. Le constat revient aux témoins de cette cour.' })] },
  'AME-A-M01': { width: 4500, route: 'Cages, couloir de service et outil dissimulé', setting: 'prison',
    ledges: [[560, 478, 460], [1660, 426, 420], [2820, 492, 440]], covers: [1150, 2410, 3320],
    actors: [a('I01', 1770), a('I02', 2380, { after: 3 }), a('I05', 3020, { after: 3 })],
    steps: [s('scan', 'Observer les marques d’entraînement ancien', [p(740, 478)]),
      s('scan', 'Identifier le relais d’entrave', [p(1280)]),
      s('interact', 'Interrompre le cycle du relais', [p(1810, 426)], { gateX: 2150 }),
      s('hold', 'Couvrir le point de sortie des cages', [p(2570)], { seconds: 5, clear: 260 }),
      s('interact', 'Dissimuler l’outil au repère de service', [p(3710)])] },
  'AME-A-M02': { width: 5200, route: 'Deux fosses, sortie captive et loge du champion', setting: 'court',
    ledges: [[600, 440, 480], [1770, 482, 420], [2820, 380, 510], [3830, 454, 450]], covers: [1260, 2470, 3540],
    actors: [a('I04', 920), a('I04', 1450), a('I09', 2310, { after: 1 }), a('I09', 3780, { after: 3 })],
    steps: [s('defeat', 'Terminer les deux affrontements de fosse', [], { targets: [0, 1] }),
      s('hold', 'Couvrir la sortie des combattants', [p(2060)], { seconds: 5, clear: 260 }),
      s('interact', 'Rompre la commande du filet', [p(2910, 380)]),
      s('scan', 'Observer la loge du champion', [p(3530)]),
      s('interact', 'Récupérer le sceau de passage', [p(4510)])] },
  'AME-A-M03': { width: 6200, route: 'Carrière en paliers, flux et lourd du chantier', setting: 'quarry',
    ledges: [[640, 450, 500], [1370, 280, 620], [2210, 450, 470], [3290, 372, 470], [4690, 450, 450]], covers: [2050, 3050, 3960],
    actors: [a('I03', 2510), a('I03', 2790), a('I07', 4230, { after: 3, boss: true })],
    steps: [s('reach', 'Franchir le palier du chantier', [p(920, 450)]),
      s('interact', 'Détourner le flux du chantier', [p(1700, 280)]),
      s('defeat', 'Neutraliser les vigiles du passage', [], { targets: [0, 1] }),
      s('defeat', 'Arrêter le lourd à la sortie de carrière', [], { targets: [2] }),
      s('interact', 'Récupérer la plaque de chantier', [p(4930, 450)]),
      s('reach', 'Rapporter la plaque au repère de la coalition', [p(5560)])] },
  'AME-A-M04': { width: 5900, route: 'Forge, poste de garde et trois préparations', setting: 'forge',
    ledges: [[590, 470, 430], [1390, 402, 490], [2630, 450, 480], [3640, 364, 510], [4610, 470, 390]], covers: [1140, 2260, 3380, 4290],
    actors: [a('I06', 1620), a('I01', 1940), a('I01', 2870, { after: 2 }), a('I06', 3410, { after: 2 })],
    steps: [s('interact', 'Inspecter l’établi de l’atelier', [p(790, 470)]),
      s('defeat', 'Neutraliser le poste de garde de la forge', [], { targets: [0, 1] }),
      s('hold', 'Couvrir trois préparations de l’atelier', [p(2490), p(2910, 450), p(3590)], { seconds: 4, clear: 230 }),
      s('interact', 'Sceller le coffre de pièces préparées', [p(4000, 364)]),
      s('interact', 'Ouvrir le passage de service', [p(5090)], { gateX: 5350 })] },
  'AME-A-M05': { width: 6800, route: 'Trois sorties de cages et poste de transfert', setting: 'prison',
    ledges: [[520, 460, 450], [1680, 344, 500], [2800, 444, 480], [4370, 424, 400]], covers: [1330, 2390, 3590, 5210],
    actors: [a('I02', 3760, { after: 2 }), a('I04', 4120, { after: 2 }), a('I05', 1790, { y: 344, patrol: 80 }), a('I09', 5080)],
    steps: [s('scan', 'Reconnaître les trois sorties de cages', [p(760, 460), p(1950, 344), p(3030, 444)]),
      s('interact', 'Couper les trois relais de cages', [p(940), p(2210), p(3310)]),
      s('defeat', 'Dégager le passage des combattants', [], { targets: [0, 1] }),
      s('interact', 'Arrêter la commande de transfert', [p(4940)], { clear: 220 }),
      s('hold', 'Tenir le lieu de rassemblement', [p(6030)], { seconds: 6, clear: 260 })] },
  'AME-A-M06': { width: 6500, route: 'Relais central, trois ancrages et dérivation', setting: 'reliquary',
    ledges: [[780, 468, 450], [1910, 378, 500], [2850, 454, 450], [3770, 288, 560], [5060, 452, 420]], covers: [1480, 2580, 3540, 4710],
    actors: [a('I05', 3090), a('I09', 3920, { y: 288, patrol: 100 }), a('I03', 5050, { after: 4 }), a('I06', 5440, { after: 4 })],
    steps: [s('interact', 'Disposer les deux balises de coordination', [p(690), p(1310)]),
      s('interact', 'Ouvrir la commande du relais', [p(2150, 378)]),
      s('interact', 'Couper les trois ancrages d’entrave', [p(2790), p(3350), p(4040, 288)], { clear: 190 }),
      s('interact', 'Poser la dérivation de commande', [p(4630)]),
      s('hold', 'Protéger la commande isolée', [p(5180)], { seconds: 7, clear: 300 }),
      s('interact', 'Interrompre le signal secondaire', [p(5870)])] },
  'AME-A-M07': { width: 7600, route: 'Cages ouvertes, grand axe et trois postes de défense', setting: 'court',
    ledges: [[740, 464, 460], [1680, 410, 440], [2730, 470, 530], [3860, 400, 440], [5350, 454, 510], [6480, 414, 440]], covers: [1250, 2310, 3450, 4650, 6010],
    actors: [a('I01', 2720, { after: 2 }), a('I02', 3030, { after: 2 }), a('I04', 3380, { after: 2 }),
      a('I07', 4880, { after: 4 }), a('I04', 5570, { after: 4 }), a('I01', 6130, { after: 4 })],
    steps: [s('interact', 'Ouvrir les commandes des premières cages', [p(920), p(1310)]),
      s('hold', 'Couvrir le premier passage de la coalition', [p(1930)], { seconds: 4, clear: 260 }),
      s('defeat', 'Traverser les gardes du grand axe', [], { targets: [0, 1, 2] }),
      s('interact', 'Déverrouiller la porte fragilisée', [p(4100)], { gateX: 4380 }),
      s('hold', 'Tenir trois postes du passage ouvert', [p(4970), p(5650), p(6210)], { seconds: 4, clear: 280 }),
      s('reach', 'Rejoindre les gradins de la cour', [p(6970)])] },
  'AME-A-M08': { width: 6500, route: 'Loges, duel sans renforts et clef de cour', setting: 'court',
    ledges: [[570, 430, 520], [1440, 466, 460], [2520, 356, 570], [5190, 442, 500]], covers: [1150, 2200, 3400],
    actors: [a('I03', 1750, { after: 1 }), a('I07', 2090, { after: 1 }), a('I08', 4520, { after: 3, boss: true }), a('I09', 960)],
    steps: [s('interact', 'Couper le relais d’ordres de la loge', [p(860, 430)], { clear: 200 }),
      s('defeat', 'Traverser les deux gardes de cour', [], { targets: [0, 1] }),
      s('scan', 'Observer le cercle du duel', [p(2840, 356)]),
      s('defeat', 'Vaincre le Champion de la cour', [], { targets: [2] }),
      s('interact', 'Récupérer la clef du passage régent', [p(5630, 442)])] },
  'AME-A-M09': { width: 7000, route: 'Trois secteurs des machines et dernier régent local', setting: 'court',
    ledges: [[650, 466, 450], [1550, 392, 510], [2690, 480, 430], [3480, 234, 660], [5900, 450, 450]], covers: [1230, 2350, 3210, 4630],
    actors: [a('I06', 4330, { after: 2 }), a('I03', 4670, { after: 2 }), a('I10', 5510, { after: 3, boss: true })],
    steps: [s('interact', 'Baliser les accès de la coalition', [p(780), p(1170)]),
      s('interact', 'Neutraliser les trois secteurs mécaniques', [p(1830, 392), p(2850, 480), p(3810, 234)]),
      s('defeat', 'Empêcher la reprise des machines', [], { targets: [0, 1] }),
      s('defeat', 'Renverser le régent local', [], { targets: [2] }),
      s('interact', 'Ouvrir les portes à la coalition', [p(6310)], { gateX: 6520 })] },
  'AME-A-M10': { width: 6600, route: 'Champ de bataille, atelier et dernier rappel armé', setting: 'quarry',
    ledges: [[550, 454, 430], [1290, 404, 530], [2360, 470, 470], [3710, 386, 520], [5050, 464, 490]], covers: [1050, 2070, 3180, 4550],
    actors: [a('I01', 3470, { after: 3 }), a('I02', 3890, { after: 3 }), a('I03', 4250, { after: 3 })],
    steps: [s('scan', 'Constater les traces du combat collectif', [p(780, 454)]),
      s('interact', 'Examiner les fragments de carapace à l’atelier', [p(1560, 404)], { response: 'Aucune marque conservée ne permet d’attribuer cette carapace à un individu.' }),
      s('interact', 'Contrôler les trois attaches de l’assemblage', [p(2100), p(2480, 470), p(2780, 470)]),
      s('defeat', 'Arrêter le détachement encore armé', [], { targets: [0, 1, 2] }),
      s('interact', 'Couper le dernier rappel', [p(4780)]),
      s('reach', 'Rejoindre le repère de la communauté', [p(5580)]),
      s('interact', 'Sceller ce fragment et rejoindre la sortie mémoire', [p(5930)], { response: 'La dernière image s’efface. La Gardienne : « Un commencement n’est pas une loi pour tous les jours qui suivent. »' })] },
};

const SPRITES = new Map(sourceSprites.assets.map(asset => [asset.id, asset]));
const PRODUCTION_SPRITES = new Map(productionSprites.assets.map(asset => [asset.id, asset.sprite]));
const MASTER_CALIBRATIONS = new Map(productionSprites.masters.map(asset => [asset.id, asset.sprite]));
type CalibratedSourceSpriteV1 = Omit<HuntAuthoredSpriteV1, 'facing'> & { facing: string };
function calibratedSprite(source: CalibratedSourceSpriteV1): HuntAuthoredSpriteV1 {
  return { ...source, facing: source.facing === 'left' ? -1 : 1 };
}
function productionSprite(id: string): HuntAuthoredSpriteV1 {
  const source = PRODUCTION_SPRITES.get(id);
  if (!source) throw new Error(`Missing produced Amengi art: ${id}`);
  return calibratedSprite(source);
}
function spriteForRole(role: Role): HuntAuthoredSpriteV1 {
  const calibrated = MASTER_CALIBRATIONS.get(`AME-${role}`);
  if (calibrated) return calibratedSprite(calibrated);
  const asset = SPRITES.get(`AME-${role}`);
  if (!asset) throw new Error(`Missing exact Amengi sprite: ${role}`);
  const [left, top, right, bottom] = asset.inspection.visibleBounds;
  const sx = asset.width / asset.inspection.width, sy = asset.height / asset.inspection.height;
  return { src: asset.src, width: asset.width, height: asset.height, facing: 1,
    bounds: { x: left * sx, y: top * sy, width: (right - left) * sx, height: (bottom - top) * sy } };
}
function attackSpritesForRole(role: Role): HuntAuthoredActorV1['attackSprites'] {
  if (!['P01', 'P03', 'P05', 'I02'].includes(role)) return undefined;
  return { telegraph: productionSprite(`AME-${role}-attack-telegraph`),
    impact: productionSprite(`AME-${role}-attack-impact`) };
}
type SitePropRole = 'relay' | 'reliquary' | 'cistern';
const SITE_PROPS: Partial<Record<AmengiCampaignMissionIdV1, readonly (readonly [number, SitePropRole])[]>> = {
  'AME-P-M01': [[2, 'relay'], [4, 'relay']], 'AME-P-M02': [[3, 'relay']],
  'AME-P-M03': [[1, 'relay'], [2, 'cistern'], [4, 'cistern']],
  'AME-P-M04': [[1, 'relay'], [2, 'relay']], 'AME-P-M05': [[2, 'relay'], [5, 'relay']],
  'AME-P-M06': [[5, 'relay']], 'AME-P-M07': [[3, 'relay'], [4, 'relay'], [5, 'reliquary']],
  'AME-P-M08': [[2, 'relay']], 'AME-P-M09': [[3, 'relay'], [4, 'relay'], [5, 'relay']],
  'AME-P-M10': [[1, 'relay'], [2, 'relay']],
  'AME-A-M01': [[2, 'relay'], [3, 'relay']], 'AME-A-M02': [[3, 'relay']],
  'AME-A-M03': [[2, 'relay']], 'AME-A-M04': [[5, 'relay']],
  'AME-A-M05': [[2, 'relay']], 'AME-A-M06': [[2, 'relay'], [4, 'relay'], [5, 'relay']],
  'AME-A-M07': [[1, 'relay'], [4, 'relay']], 'AME-A-M08': [[1, 'relay']],
  'AME-A-M09': [[2, 'relay'], [5, 'relay']], 'AME-A-M10': [[5, 'relay']],
};
const SITE_PROP_ART = {
  relay: { id: 'AME-PROP-RESTRAINT-RELAY', width: 92, label: 'Relais de contrainte Amengi' },
  reliquary: { id: 'AME-PROP-ANCESTRAL-RELIQUARY', width: 230, label: 'Reliquaire ancestral fermé' },
  cistern: { id: 'AME-PROP-PARIAH-CISTERN', width: 335, label: 'Citerne réparée des parias' },
} as const;
const PROP_SPRITES = {
  statue: { src: '/game/badlands-expansion-20261209/amengi-guard-right.png', width: 1024, height: 1536, facing: 1,
    bounds: { x: 0, y: 23, width: 996, height: 1513 } },
  amber: { src: '/game/badlands-expansion-20261209/amber-stalactite.png', width: 1024, height: 1536, facing: 1,
    bounds: { x: 0, y: 0, width: 1002, height: 1504 } },
} as const satisfies Record<string, HuntAuthoredSpriteV1>;

const ROLE_COMBAT: Readonly<Record<Role, readonly [number, number, number, 'bad-blood-initiate'|'rifle-soldier'|'heavy']>> = {
  P01: [68, 8, 118, 'bad-blood-initiate'], P02: [102, 12, 87, 'bad-blood-initiate'], P03: [86, 10, 98, 'bad-blood-initiate'],
  P04: [95, 10, 76, 'rifle-soldier'], P05: [172, 16, 62, 'bad-blood-initiate'], P06: [90, 11, 76, 'rifle-soldier'],
  P07: [1, 0, 0, 'bad-blood-initiate'], P08: [460, 19, 96, 'bad-blood-initiate'], P09: [1, 0, 0, 'bad-blood-initiate'], P10: [580, 23, 100, 'bad-blood-initiate'],
  I01: [90, 10, 93, 'bad-blood-initiate'], I02: [113, 13, 99, 'bad-blood-initiate'], I03: [104, 13, 75, 'rifle-soldier'],
  I04: [109, 12, 116, 'bad-blood-initiate'], I05: [137, 12, 75, 'rifle-soldier'], I06: [93, 10, 82, 'rifle-soldier'],
  I07: [360, 20, 85, 'bad-blood-initiate'], I08: [620, 23, 117, 'bad-blood-initiate'], I09: [119, 12, 70, 'rifle-soldier'], I10: [690, 25, 82, 'bad-blood-initiate'],
};
const actionInstruction = (action: HuntAuthoredActionV1) => action === 'interact' ? 'Approche le repère, pose les pieds sur son appui puis utilise la commande Interagir.'
  : action === 'scan' ? 'Rejoins chaque repère puis utilise la commande Scanner / observer de près.'
  : action === 'hold' ? 'Reste au sol dans le cercle, après avoir écarté les ennemis à proximité.'
  : action === 'defeat' ? 'Affronte les adversaires identifiés ; observe leur préparation, esquive et riposte.'
  : action === 'escort' ? 'Ouvre le trajet à pied, atteins les balises et protège l’intégrité du chargement.'
  : 'Rejoins le repère sur son appui ; les accès hauts se rejoignent par les prises d’escalade.';

export const AMENGI_NATIVE_SCOPE_V1 = {
  format: '20 authored native hunt adaptations',
  restart: 'Reload and retry restart this same mission at its insertion; no mid-level physical checkpoint is claimed.',
  visual: 'Original Amengi source sprites, exact selected WebP pixels; static bodies and a limited set of separately produced attack poses.',
  limits: 'No crowd simulation, cinematic reconstruction, actor-specific full rig or universal 1:1 claim. P04 uses a real escorted cargo route on foot, not mounted skiff driving. A10 inspects an assembly already represented by the isolated historical kit.',
} as const;

export function createAmengiNativeHuntV1(missionKey: AmengiCampaignMissionIdV1, encounterRun = 1): {
  missionKey: AmengiCampaignMissionIdV1; mission: MissionDefinition; level: HuntCustomLevelV1; encounterRun: number; errors: string[];
} {
  const entry = amengiCampaignMissionV1(missionKey), plan = PLANS[missionKey];
  if (!entry || !plan) throw new Error('Unknown Amengi mission');
  const slug = missionKey.toLowerCase(), objectiveId = (step: number) => `${missionKey}-step-${String(step).padStart(2, '0')}`;
  const actorId = (index: number) => `${slug}-actor-${index + 1}`;
  const platforms: WorldPlatform[] = plan.ledges.map(([x, y, width], i) => ({ id: `${slug}-ledge-${i}`, x, y, width,
    height: 22, material: plan.setting === 'forge' || plan.setting === 'prison' ? 'metal' : 'stone',
    routeId: 'ground', collision: 'one-way', noiseMultiplier: 1, trackPersistence: .6 }));
  const minY = Math.min(0, ...plan.ledges.map(([, y]) => y - 220));
  const actors: HuntAuthoredActorV1[] = plan.actors.map((actor, index) => {
    const source = SPRITES.get(`AME-${actor.role}`)!;
    const neutral = actor.role === 'P07' || actor.role === 'P09';
    const [health, damage, moveSpeed, combatArchetype] = ROLE_COMBAT[actor.role];
    const height = actor.boss ? 178 : actor.role === 'P05' || actor.role === 'I07' ? 158 : 142;
    const sprite = spriteForRole(actor.role), width = Math.min(130, Math.max(66, height * sprite.bounds!.width / sprite.bounds!.height));
    const attackSprites = attackSpritesForRole(actor.role);
    return { id: actorId(index), rosterId: source.id, label: source.name, disposition: neutral ? 'neutral' : 'hostile',
      x: actor.x, y: actor.y, width, height, facing: -1, sprite,
      ...(attackSprites ? { attackSprites } : {}),
      ...(actor.after ? { enabledAfter: objectiveId(actor.after) } : {}),
      ...(neutral ? { dialogue: actor.role === 'P07' ? 'La Soigne-mue montre la réparation et protège ses blessés.'
        : 'L’Archiviste compare les marques du lecteur avec celles de la pierre.' }
        : { combatArchetype, health: actor.boss ? health : Math.min(230, health), damage, moveSpeed,
          patrol: { minX: actor.x - (actor.patrol ?? (actor.boss ? 500 : 115)), maxX: actor.x + (actor.patrol ?? (actor.boss ? 500 : 115)) },
          ...(actor.boss ? { boss: true } : {}) }) };
  });
  const primitives: HuntTerrainPrimitiveV1[] = [...(plan.primitives ?? [])];
  const objectives: HuntAuthoredObjectiveV1[] = plan.steps.map((step, index) => {
    const id = objectiveId(index + 1);
    const sites: HuntAuthoredSiteV1[] = step.points.map(([x, y], j) => ({ id: `${id}-site-${j + 1}`, x, y, radius: 100,
      label: step.points.length > 1 ? `${step.label} · ${j + 1}/${step.points.length}` : step.label,
      ...(step.seconds ? { holdSeconds: step.seconds } : {}), ...(step.response ? { response: step.response } : {}),
      ...(step.gateX ? { opensGateIds: [`${slug}-gate-${index}`] } : {}) }));
    if (step.gateX) {
      const plateId = `${slug}-plate-${index}`;
      primitives.push({ id: plateId, kind: 'pressure-plate', x: step.gateX - 115, width: 60 },
        { id: `${slug}-gate-${index}`, kind: 'sealed-door', x: step.gateX, width: 36, height: 320, plateId });
    }
    return { id, action: step.action, label: step.label, instruction: actionInstruction(step.action),
      requires: (step.requires ?? (index ? [index] : [])).map(objectiveId), sites,
      targetActorIds: (step.targets ?? []).map(actorId), ...(step.any ? { sitePolicy: 'any' as const } : {}),
      ...(step.clear ? { clearRadius: step.clear } : {}) };
  });
  const props: HuntAuthoredPropV1[] = [];
  if (['coast', 'reliquary', 'court'].includes(plan.setting)) {
    for (const [i, x] of [Math.min(1450, plan.width * .25), plan.width - 900].entries())
      props.push({ id: `${slug}-statue-${i}`, label: 'Statue Amengi · adaptation du décor', x, y: FLOOR,
        width: 290, height: 440, sprite: PROP_SPRITES.statue, behindActors: true });
  }
  if (plan.setting === 'cave') for (const [i, x] of [1260, 2430, 3620].entries())
    props.push({ id: `${slug}-amber-${i}`, label: 'Formation d’ocre', x, y: FLOOR, width: 170, height: 260,
      sprite: PROP_SPRITES.amber, behindActors: true });
  for (const [stepNumber, role] of SITE_PROPS[missionKey] ?? []) {
    const art = SITE_PROP_ART[role], sprite = productionSprite(art.id);
    for (const site of objectives[stepNumber - 1].sites) props.push({
      id: `${site.id}-prop`, siteId: site.id, label: art.label, x: site.x, y: site.y,
      width: art.width, height: art.width * sprite.bounds!.height / sprite.bounds!.width,
      sprite, behindActors: true,
    });
  }
  const world: WorldBlueprint = { missionId: entry.hostMissionId, biome: 'desert', width: plan.width, height: 720,
    floorY: FLOOR, ...(minY < 0 ? { minY } : {}), spawn: { x: 180, y: FLOOR }, extraction: { x: plan.width - 230, y: FLOOR },
    bossArena: { x: plan.width - 1900, y: 220, width: 1450, height: FLOOR - 220 },
    wind: { seed: 20261210 + entry.order * (entry.era === 'present' ? 1 : 31), baseX: plan.setting === 'coast' ? 7 : 2,
      baseY: 0, gustStrength: plan.setting === 'coast' ? 7 : 2, gustPeriodSeconds: 11, verticalTurbulence: .1 },
    platforms,
    climbables: platforms.map((platform, i) => ({ id: `${slug}-climb-${i}`, x: platform.x + 34, y: platform.y, width: 42,
      height: FLOOR - platform.y, kind: plan.setting === 'forge' || plan.setting === 'prison' ? 'ladder' : 'rock-face',
      routeId: 'ground', climbSpeedMultiplier: 1.15, staminaPerSecond: 2,
      dismounts: [{ x: platform.x + 110, y: platform.y }] })),
    covers: plan.covers.map((x, i) => ({ id: `${slug}-cover-${i}`, x, y: FLOOR - 86, width: 118, height: 86,
      routeId: 'ground', protection: .7, approach: 'either', destructible: true })),
    hazards: [],
    surfaces: [{ id: `${slug}-floor`, x: 0, y: FLOOR - 24, width: plan.width, height: 120,
      material: plan.setting === 'forge' || plan.setting === 'prison' ? 'metal' : 'stone', footprintPersistenceSeconds: 18,
      scentRetention: .45, movementMultiplier: 1, baseNoise: .16, mudDepth: 0 }],
    routes: [{ id: 'ground', label: plan.route, startX: 0, endX: plan.width,
      waypointIds: platforms.map(platform => platform.id), requirements: ['none'], advantages: ['high-ground', 'tracking'], risk: 2 }],
    trapSockets: plan.covers.slice(0, 4).map((x, i) => ({ id: `${slug}-trap-${i}`, x: x + 170, y: FLOOR,
      routeId: 'ground', allowed: ['snare', 'audio-decoy', 'netgun'], facing: 1, concealment: .65 })),
  };
  const bossActor = actors.find(actor => actor.boss);
  if (bossActor) world.bossArena = { x: Math.max(1500, bossActor.x - 620), y: 220, width: 1240, height: 404 };
  const { presentation: ignoredPresentation, ...template } = MISSION_BY_ID[entry.hostMissionId];
  void ignoredPresentation;
  const mission: MissionDefinition = { ...template, title: entry.title, subtitle: `${entry.era === 'present' ? 'Sous les idoles' : 'La Première Chasse'} · parcours natif`,
    planetName: entry.era === 'present' ? 'Yautja Prime · Littoral des Strates' : 'Mémoire du reliquaire · reconstitution originale',
    prerequisiteMissionId: null, targetName: bossActor?.label ?? 'Objectifs de terrain', targetKind: 'yautja',
    briefing: `${entry.story} ${plan.route}. ${entry.era === 'ancestral' ? 'Observe les repères sans vision équipée ni camouflage moderne. ' : ''}Le retour exige les opérations observées sur ce parcours.`,
    debrief: { success: 'Le rapport consigne les opérations réellement accomplies et le retour.',
      failureHint: 'Observe le prochain repère, utilise les prises et couverts. Une reprise recommence ce parcours au point d’entrée.', nextLead: null },
    baseRewards: { honor: 0, clanMarks: 0 }, codexUnlockIds: [], honorRules: [], enemyWaves: [],
    parTimeSeconds: 600, threatLevel: bossActor ? 4 : 2,
    objectives: entry.runtimeObjectives.map((objective, i) => ({ ...objective,
      ...(objectives[i] ? { label: objectives[i].label, description: objectives[i].instruction } : {}) })),
    boss: { ...template.boss, name: bossActor?.label ?? 'Aucune cible Apex', title: 'Adversaire Amengi original', silhouette: 'yautja',
      maxHealth: bossActor?.health ?? 1, moveSpeed: bossActor?.moveSpeed ?? 0,
      attacks: [
        { id: `${slug}-boss-sweep`, label: 'Frappe annoncée', behavior: 'melee', damage: bossActor?.damage ?? 12, cooldownSeconds: 2.7, rangePx: 155, telegraphMs: 950 },
        { id: `${slug}-boss-charge`, label: 'Charge courte', behavior: 'charge', damage: (bossActor?.damage ?? 12) + 3, cooldownSeconds: 4.3, rangePx: 360, telegraphMs: 1250 },
      ], phases: [
        { id: `${slug}-phase-1`, label: 'Garde', startsAtHealthRatio: 1, behavior: 'Frappe puis récupération visible.', hazard: 'Quitter l’axe après la préparation.', speedMultiplier: 1, damageMultiplier: 1 },
        { id: `${slug}-phase-2`, label: 'Garde rompue', startsAtHealthRatio: .45, behavior: 'Charges plus rapprochées, sans renfort infini.', hazard: 'Conserver un dégagement latéral.', speedMultiplier: 1.12, damageMultiplier: 1.08 },
      ] },
    trophy: { ...template.trophy, id: `${slug}-no-material-claim`, name: 'Compte rendu de la mission',
      targetName: bossActor?.label ?? entry.title, description: 'Aucun trophée matériel ni possession du présent accordé par ce parcours.' },
    palette: entry.era === 'present' ? { sky: '#303830', haze: '#9b916d', ground: '#39382e', platform: '#6c6550', accent: '#e8c48a', danger: '#f67a61' }
      : { sky: '#232d32', haze: '#777867', ground: '#303437', platform: '#72746a', accent: '#d3c98c', danger: '#fa8769' },
  };
  const level: HuntCustomLevelV1 = { id: `amengi-${missionKey.toLowerCase().replace(/^ame-/, '')}-native-v1`, world,
    backdrop: { variant: plan.setting === 'cave' ? 'high-massif' : plan.setting === 'forge' || plan.setting === 'prison' ? 'ship-hull' : 'shore-cliffs',
      image: plan.setting === 'cave' ? '/game/badlands-codex-20261209/amber-cave.png' : '/game/badlands-expansion-20261209/prime-coast-layered.png', imageParallax: .08 },
    materials: { ledge: plan.setting === 'forge' || plan.setting === 'prison' ? 'reserve-metal' : plan.setting === 'cave' ? 'cave-basalt' : 'carved-stone',
      cover: 'wet-rock', ground: 'wet-rock' },
    terrain: { ...(plan.waters ? { waters: plan.waters.map(([x, width], i) => ({ id: `${slug}-water-${i}`, x, width, depth: 38, movementMultiplier: .66 })) } : {}),
      ...(primitives.length ? { primitives } : {}) },
    ...(plan.convoy ? { escort: { convoy: { label: plan.convoy.label, checkpoints: plan.convoy.checkpoints, speed: 115,
      integrity: 100, damagePerSecond: 1.6, exposureRange: 175 } } } : {}),
    authoredScene: { missionKey, actors, props, objectives, extractionObjectiveId: `${missionKey}-extract`,
      extractionMode: entry.era === 'ancestral' ? 'memory' : 'ship',
      ...(plan.convoy ? { escortStartsAfter: objectiveId(plan.convoy.after) } : {}) },
    ...(entry.era === 'ancestral' ? { restrictions: { cloak: false, equippedVision: false, grapplingHook: false,
      medicomp: false, observationOnly: true } as const } : {}),
  };
  const errors = [...validateHuntCustomLevelV1(level, { missionId: mission.id, recoverCount: 0, checkpointCount: 3, waveIds: [] })];
  if (mission.objectives.length !== objectives.length + 1) errors.push('Amengi catalogue and authored steps disagree');
  if (!Number.isSafeInteger(encounterRun) || encounterRun < 0) errors.push('Amengi encounter run must be a non-negative safe integer');
  return { missionKey, mission, level, encounterRun, errors };
}
