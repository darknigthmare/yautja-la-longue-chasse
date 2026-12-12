import { birthClanV2, type BirthClanIdentityV2, type BirthClanIdV2 } from './birthClansV2';
import type { OriginIdV151 } from './originsV151';
import { childhoodSceneWithRoutesV5, type ChildhoodLaneV5 } from './childhoodRoutesV5';
import { initialChildhoodFieldV5, childhoodFieldCrossingBlockV5, childhoodFieldMoveCostV5,
  childhoodPrepareRouteV5, childhoodChangeRouteV5, childhoodFieldSignalV5, childhoodFieldCanObserveV5,
  childhoodFieldRestGainV5, childhoodFieldReportV5, type ChildhoodFieldStateV5 } from './childhoodFieldV5';

/** Original supervised childhood exercises of this campaign. The command
 * journal is authoritative; position, cargo, witnesses and outcomes are replayed. */
export const CHILDHOOD_COMMANDS_V3 = ['begin', 'left', 'right', 'observe', 'act', 'signal', 'wait', 'report', 'continue'] as const;
export const CHILDHOOD_COMMANDS_V5 = [...CHILDHOOD_COMMANDS_V3, 'prepare-route', 'change-route'] as const;
export type ChildhoodCommandV3 = typeof CHILDHOOD_COMMANDS_V5[number];
export interface ChildhoodChaptersV3 { version: 1 | 2; journal: ChildhoodCommandV3[] }
type TaskKind = 'inspect' | 'take' | 'secure' | 'deliver' | 'join' | 'escort' | 'relay';
export interface ChildhoodTaskV3 { x: number; kind: TaskKind; label: string; object: string; done: string; lane?: ChildhoodLaneV5 }
export interface ChildhoodSceneV3 {
  id: string; clanId: BirthClanIdV2; title: string; place: string; briefing: string; outcome: string;
  mode: 'trail' | 'cargo' | 'escort' | 'relay';
  tasks: readonly [ChildhoodTaskV3, ChildhoodTaskV3, ChildhoodTaskV3];
  heights: readonly number[]; shelterX: number; gateX: number | null; weather: readonly [string, string, string, string];
  obscured: boolean; ally: string | null; prop: 'track' | 'water' | 'frame' | 'beacon' | 'rubbing' | 'float';
}
const task = (x: number, kind: TaskKind, object: string, label: string, done: string): ChildhoodTaskV3 => ({ x, kind, object, label, done });
const scene = (value: ChildhoodSceneV3): ChildhoodSceneV3 => value;
export const CHILDHOOD_SCENES_V3: readonly ChildhoodSceneV3[] = [
  scene({ id: 'canopy-trail', clanId: 'canopy', title: 'Sous les traces de la ramure', place: 'Le sous-bois des racines creuses', mode: 'trail', prop: 'track',
    briefing: 'Le guide a vu une petite bête passer sous la ramure. Retrouve trois indices depuis les appuis bas, puis reviens lui montrer le trajet. Aucune mise à mort n’est demandée.',
    outcome: 'Tu rapportes trois indices reliés par un trajet parcouru. Le guide peut suivre ton relevé ; il ne t’attribue aucune prise.',
    tasks: [task(2, 'inspect', 'Écorce griffée', 'Comparer les griffures basses', 'Les griffures descendent vers la racine creuse.'), task(5, 'inspect', 'Feuille retournée', 'Lire le dessous de la feuille', 'La poussière humide se trouve sur la face retournée.'), task(7, 'inspect', 'Passage étroit', 'Relever le passage sous la racine', 'La largeur du passage concorde avec les deux indices précédents.')],
    heights: [433, 426, 420, 434, 429, 413, 420, 432, 438], shelterX: 4, gateX: null, weather: ['Lumière entre les feuilles', 'Lumière entre les feuilles', 'Ombres sur les indices', 'Ombres sur les indices'], obscured: true, ally: null }),
  scene({ id: 'canopy-partner', clanId: 'canopy', title: 'Le dernier sur la branche', place: 'Les refuges du tronc couché', mode: 'escort', prop: 'frame',
    briefing: 'Neri connaît le refuge mais hésite au changement d’appui. Rejoins-le, montre-lui chaque étape à portée de regard et revenez ensemble au point convenu.',
    outcome: 'Neri a fait le trajet sur ses propres appuis et revient avec toi. Le guide a vu vos deux retours.',
    tasks: [task(2, 'join', 'Neri', 'Convenir du signal avec Neri', 'Neri répond à ton geste et attend le prochain appui.'), task(7, 'escort', 'Refuge du tronc', 'Réunir les deux jeunes au refuge', 'Vous êtes tous les deux sur la plate-forme du refuge.'), task(0, 'escort', 'Halte du guide', 'Ramener les deux jeunes à la halte', 'Neri rejoint le guide sans que tu aies disparu devant lui.')],
    heights: [425, 412, 400, 390, 402, 412, 398, 385, 396], shelterX: 5, gateX: null, weather: ['Feuillage calme', 'Feuillage calme', 'Feuillage remuant', 'Feuillage remuant'], obscured: false, ally: 'Neri' }),
  scene({ id: 'arid-trail', clanId: 'arid', title: 'La piste après le souffle', place: 'Le lit sec des trois bornes', mode: 'trail', prop: 'track',
    briefing: 'Une piste d’exercice traverse le lit sec. Attends que la poussière retombe, compare ses bords et retrouve son dernier appui avant de revenir au guide.',
    outcome: 'Ton relevé sépare les marques récentes de celles émoussées par le sable. Le guide garde le trajet que tu as vérifié.',
    tasks: [task(1, 'inspect', 'Empreinte abritée', 'Observer le bord protégé', 'Un bord net reste sous la pierre.'), task(4, 'inspect', 'Marque effacée', 'Comparer la marque exposée', 'Le vent a aplani ce bord ; tu le distingues du premier.'), task(7, 'inspect', 'Sable déplacé', 'Relever le dernier appui', 'La trace rejoint le creux abrité au-delà de la borne.')],
    heights: [434, 429, 423, 435, 442, 438, 424, 416, 421], shelterX: 3, gateX: null, weather: ['La poussière retombe', 'La poussière retombe', 'Sable en suspension', 'Sable en suspension'], obscured: true, ally: null }),
  scene({ id: 'arid-water', clanId: 'arid', title: 'La jarre du retour', place: 'La halte des citernes basses', mode: 'cargo', prop: 'water',
    briefing: 'La halte a besoin de sa jarre d’exercice. Prends-la à la citerne, serre son lien avant le couloir exposé et ramène-la. Dépose la charge le temps de reprendre souffle si nécessaire.',
    outcome: 'La jarre et son lien sont revenus à la halte. Le guide vérifie l’objet rendu, puis te laisse défaire toi-même la sangle.',
    tasks: [task(7, 'take', 'Jarre de la citerne', 'Soulever la jarre confiée', 'Tu portes la jarre ; son lien reste à resserrer.'), task(6, 'secure', 'Support de sangle', 'Resserrer le lien de portage', 'La sangle tient la charge contre le corps.'), task(0, 'deliver', 'Râtelier de la halte', 'Reposer la jarre au râtelier', 'La jarre est rendue au râtelier.')],
    heights: [425, 420, 414, 406, 418, 427, 421, 410, 410], shelterX: 3, gateX: 4, weather: ['Couloir dégagé', 'Couloir dégagé', 'Rafale de sable', 'Rafale de sable'], obscured: false, ally: null }),
  scene({ id: 'basalt-frame', clanId: 'basalt', title: 'Le cadre qui doit tenir', place: 'L’atelier des outils froids', mode: 'cargo', prop: 'frame',
    briefing: 'L’artisan te confie un cadre d’exercice. Soulève-le, ajuste les deux points de portage au support de l’atelier et reviens sans le laisser traîner sur les marches.',
    outcome: 'Le cadre revient attaché et posé sur ses appuis. L’artisan vérifie les deux attaches avant de reprendre son travail.',
    tasks: [task(6, 'take', 'Cadre démonté', 'Prendre le cadre d’exercice', 'Le cadre est porté ; son poids tire sur la première attache.'), task(5, 'secure', 'Établi des attaches', 'Équilibrer les deux attaches', 'La charge est répartie entre les attaches.'), task(0, 'deliver', 'Appuis de l’atelier', 'Rendre le cadre sur ses appuis', 'Le cadre repose à l’endroit indiqué par l’artisan.')],
    heights: [439, 439, 421, 421, 402, 402, 384, 384, 384], shelterX: 3, gateX: null, weather: ['Atelier dégagé', 'Atelier dégagé', 'Ombre de la forge', 'Ombre de la forge'], obscured: false, ally: null }),
  scene({ id: 'basalt-relay', clanId: 'basalt', title: 'L’atelier attend le signal', place: 'Les terrasses de la relève', mode: 'relay', prop: 'beacon',
    briefing: 'L’équipe du haut attend une relève. Vérifie la marque au pied des terrasses, rejoins le relais et attends une réponse visible avant de prendre la plaquette de retour.',
    outcome: 'Tu rends la plaquette après la réponse reçue depuis la terrasse. Le guide distingue ton signal de l’accusé de réception.',
    tasks: [task(2, 'inspect', 'Marque de relève', 'Lire la marque avant l’appel', 'La marque indique la terrasse qui attend.'), task(4, 'relay', 'Relais de terrasse', 'Confirmer la réponse reçue', 'Le récepteur a répondu à ton signal.'), task(7, 'take', 'Plaquette de relève', 'Prendre la plaquette de réponse', 'La plaquette accompagne le retour à l’atelier.')],
    heights: [438, 420, 420, 402, 402, 384, 384, 366, 366], shelterX: 3, gateX: null, weather: ['Récepteur visible', 'Récepteur visible', 'Récepteur masqué par la vapeur', 'Récepteur masqué par la vapeur'], obscured: false, ally: null }),
  scene({ id: 'crags-relay', clanId: 'crags', title: 'La voix du versant', place: 'Le balcon des deux signaux', mode: 'relay', prop: 'beacon',
    briefing: 'Le vent emporte les appels du col. Lis la marque du relais, place-toi au balcon et transmets un geste lorsque l’autre versant est visible. Rapporte ensuite sa plaquette.',
    outcome: 'La réponse a été vue depuis le balcon avant ton départ. Le guide garde le nom du relais que tu as réellement joint.',
    tasks: [task(1, 'inspect', 'Marque du versant', 'Identifier le relais à joindre', 'Le trait incliné désigne le versant opposé.'), task(4, 'relay', 'Balcon du signal', 'Consigner la réponse du versant', 'Le fanion du versant répond au geste transmis.'), task(7, 'take', 'Plaquette de passage', 'Prendre la plaquette du relais', 'La plaquette reste avec toi jusqu’au retour.')],
    heights: [434, 418, 398, 386, 374, 382, 398, 413, 423], shelterX: 3, gateX: 5, weather: ['Versant visible', 'Versant visible', 'Brume au col', 'Brume au col'], obscured: false, ally: null }),
  scene({ id: 'crags-partner', clanId: 'crags', title: 'Attendre sous la pierre', place: 'L’abri de la seconde corniche', mode: 'escort', prop: 'frame',
    briefing: 'Khel rejoint la seconde corniche avec toi. Le guide reste à l’entrée. Garde Khel à portée du signal, attends que le vent tombe et ramenez tous les deux la connaissance du passage.',
    outcome: 'Khel et toi revenez au guide après la seconde corniche. Le guide reçoit le trajet que vous avez réellement parcouru.',
    tasks: [task(2, 'join', 'Khel', 'Échanger le signal de départ', 'Khel a reçu le geste et attend de voir le prochain appui.'), task(7, 'escort', 'Abri de corniche', 'Réunir les deux jeunes sous la pierre', 'Vous occupez ensemble le repli de la seconde corniche.'), task(0, 'escort', 'Retour du col', 'Rejoindre le guide à deux', 'Les deux jeunes sont revenus à portée du guide.')],
    heights: [436, 419, 405, 390, 384, 395, 404, 387, 393], shelterX: 4, gateX: 4, weather: ['Vent retombé', 'Vent retombé', 'Rafale sur la corniche', 'Rafale sur la corniche'], obscured: false, ally: 'Khel' }),
  scene({ id: 'cavern-trail', clanId: 'cavern', title: 'L’écho ne donne pas le passage', place: 'La galerie du coude sourd', mode: 'trail', prop: 'rubbing',
    briefing: 'Un son revient depuis le fond. Le guide te demande les indices de passage dans la galerie : examine les frottements et la poussière avant de conclure où la bête a pu aller.',
    outcome: 'Le guide reçoit trois marques de passage. Tu n’as pas transformé l’écho en position certaine derrière la paroi.',
    tasks: [task(2, 'inspect', 'Frottement bas', 'Comparer le frottement à la poussière', 'La poussière est interrompue sous le frottement.'), task(5, 'inspect', 'Rebord du coude', 'Examiner le rebord accessible', 'Le bord garde une marque dirigée vers le coude.'), task(7, 'inspect', 'Passage dans l’argile', 'Relever la trace dans l’argile', 'La marque visible confirme le passage jusqu’ici seulement.')],
    heights: [430, 430, 416, 410, 410, 422, 422, 414, 420], shelterX: 4, gateX: null, weather: ['Argile lisible', 'Argile lisible', 'Lueur faible', 'Lueur faible'], obscured: true, ally: null }),
  scene({ id: 'cavern-rubbing', clanId: 'cavern', title: 'La plaque et la pierre', place: 'La table des relevés creux', mode: 'cargo', prop: 'rubbing',
    briefing: 'Une plaque d’exercice porte le relief que le guide veut comparer. Prends-la à la table, protège sa surface au support et rapporte-la sans la confondre avec une relique de chasse.',
    outcome: 'La plaque revient protégée. Le guide compare le relief avec toi ; cette copie d’exercice n’entre pas parmi les trophées.',
    tasks: [task(7, 'take', 'Plaque d’argile', 'Prendre la plaque d’exercice', 'La plaque est dans tes mains ; sa face gravée reste exposée.'), task(6, 'secure', 'Gaine de transport', 'Protéger la face gravée', 'La gaine couvre le relief sans l’effacer.'), task(0, 'deliver', 'Table du guide', 'Rendre la plaque pour comparaison', 'La plaque est rendue sur la table du guide.')],
    heights: [426, 426, 418, 410, 416, 424, 415, 406, 406], shelterX: 3, gateX: null, weather: ['Galerie calme', 'Galerie calme', 'Écho lointain', 'Écho lointain'], obscured: false, ally: null }),
  scene({ id: 'marsh-float', clanId: 'marsh', title: 'Le flotteur hors du courant', place: 'La rive des appuis découverts', mode: 'cargo', prop: 'float',
    briefing: 'Le flotteur d’exercice attend sur la rive basse. Prends-le, serre son cordon au support et ramène-le pendant les eaux basses. La charge peut être posée pour reprendre souffle.',
    outcome: 'Le flotteur et son cordon reviennent au râtelier. Le guide peut les remettre au prochain groupe.',
    tasks: [task(7, 'take', 'Flotteur d’exercice', 'Prendre le flotteur de la rive', 'Tu portes le flotteur ; le cordon traîne encore.'), task(6, 'secure', 'Support du cordon', 'Lier le cordon au flotteur', 'Le cordon est maintenu contre le flotteur.'), task(0, 'deliver', 'Râtelier du rivage', 'Rendre le flotteur et son cordon', 'Le matériel est reposé au râtelier.')],
    heights: [418, 420, 427, 436, 436, 427, 419, 413, 413], shelterX: 3, gateX: 4, weather: ['Appuis découverts', 'Appuis découverts', 'Courant sur les appuis', 'Courant sur les appuis'], obscured: false, ally: null }),
  scene({ id: 'marsh-partner', clanId: 'marsh', title: 'Les deux retours du rivage', place: 'Le détour des racines hautes', mode: 'escort', prop: 'float',
    briefing: 'Seli connaît la rive mais pas le détour des racines hautes. Convenez d’un signal, gagnez l’abri ensemble et revenez au guide avant de raconter le passage.',
    outcome: 'Seli a rejoint l’abri puis le guide avec toi. La marée a changé le rythme du trajet, sans effacer l’un des deux retours.',
    tasks: [task(1, 'join', 'Seli', 'Convenir du geste de rive', 'Seli répond depuis son appui.'), task(6, 'escort', 'Abri des racines', 'Réunir les deux jeunes dans l’abri', 'Vous êtes tous les deux dans le repli des racines.'), task(0, 'escort', 'Halte du rivage', 'Ramener les deux jeunes au guide', 'Les deux retours sont visibles depuis la halte.')],
    heights: [420, 414, 420, 432, 432, 422, 408, 414, 420], shelterX: 5, gateX: 3, weather: ['Racines découvertes', 'Racines découvertes', 'Eau entre les racines', 'Eau entre les racines'], obscured: false, ally: 'Seli' }),
];
const FAMILY_REPLIES: Record<OriginIdV151, string> = {
  O1: 'Dhera nomme les appuis que tu as choisis. Les attentes de Varek n’ont pas accompli le trajet à ta place.',
  O2: 'Sael conserve ce relevé à côté des récits du foyer. Il appartient à cette sortie, sans reprendre la prise de l’ancêtre.',
  O3: 'Tava t’écoute nommer les appuis du chemin. Elle garde ton relevé dans le foyer et te demande quel passage tu voudrais mieux connaître.',
  O4: 'Evar inscrit ton geste sous ton propre nom. Le dossier de l’ancêtre reste distinct de l’enfant revenu devant lui.',
  O5: 'Saar te laisse raconter le trajet avant de reprendre les gestes avec toi. Les autres jeunes du foyer attendent leur tour près de lui.',
  O6: 'Saar retrouve ta place parmi les jeunes revenus au foyer. Il te demande ce que tu as appris et ce que tu veux encore essayer.',
};
export type ChildhoodPhaseV3 = 'briefing' | 'field' | 'return' | 'debrief' | 'complete';
export interface ChildhoodViewV3 {
  chapter: number; phase: ChildhoodPhaseV3; x: number; facing: -1 | 1; task: number;
  observed: boolean; carrying: boolean; secured: boolean; stamina: number; weather: number;
  allyX: number | null; allyJoined: boolean; signalReceived: boolean; message: string;
  fieldV5?: ChildhoodFieldStateV5;
}
export const createChildhoodChaptersV3 = (): ChildhoodChaptersV3 => ({ version: 1, journal: [] });
export const createChildhoodChaptersV5 = (): ChildhoodChaptersV3 => ({ version: 2, journal: [] });
export const childhoodBackdropSrcV3 = (clanId: BirthClanIdV2): string => `/game/childhood/v3/clan-${clanId}-grounds.webp`;
export const childhoodScenesForClanV3 = (clanId: BirthClanIdV2): readonly ChildhoodSceneV3[] => CHILDHOOD_SCENES_V3.filter(entry => entry.clanId === clanId);
export const childhoodSceneV3 = (identity: BirthClanIdentityV2, view: ChildhoodViewV3): ChildhoodSceneV3 => {
  const definition = childhoodScenesForClanV3(identity.clanId)[Math.min(1, view.chapter)];
  return view.fieldV5 ? childhoodSceneWithRoutesV5(definition) : definition;
};
const initial = (identity: BirthClanIdentityV2, chapter = 0, version: 1 | 2 = 1): ChildhoodViewV3 => {
  const source = childhoodScenesForClanV3(identity.clanId)[chapter], definition = version === 2 ? childhoodSceneWithRoutesV5(source) : source;
  return { chapter, phase: 'briefing', x: 0, facing: 1, task: 0, observed: false, carrying: false, secured: false, stamina: 5,
    weather: (Number(identity.originId.slice(1)) + chapter) % 4, allyX: definition.ally ? definition.tasks[0].x : null,
    allyJoined: false, signalReceived: false, message: definition.briefing,
    ...(version === 2 ? { fieldV5: initialChildhoodFieldV5(Boolean(definition.ally)) } : {}) };
};
export function normalizeChildhoodChaptersV3(raw: unknown): ChildhoodChaptersV3 | null {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return null;
  const value = raw as Record<string, unknown>;
  for (const key of ['version', 'journal']) { const descriptor = Object.getOwnPropertyDescriptor(value, key); if (!descriptor || !('value' in descriptor)) return null; }
  if ((value.version !== 1 && value.version !== 2) || !Array.isArray(value.journal) || value.journal.length > 512) return null;
  const commands = value.version === 2 ? CHILDHOOD_COMMANDS_V5 : CHILDHOOD_COMMANDS_V3;
  for (let i = 0; i < value.journal.length; i++) {
    const descriptor = Object.getOwnPropertyDescriptor(value.journal, String(i));
    if (!descriptor || !('value' in descriptor) || !(commands as readonly unknown[]).includes(descriptor.value)) return null;
  }
  return { version: value.version, journal: [...value.journal] as ChildhoodCommandV3[] };
}
function crossingBlocked(scene: ChildhoodSceneV3, from: number, to: number, weather: number): boolean {
  return scene.gateX !== null && Math.min(from, to) <= scene.gateX && Math.max(from, to) > scene.gateX && weather > 1;
}
export function childhoodMoveBlockV3(identity: BirthClanIdentityV2, view: ChildhoodViewV3, direction: 'left' | 'right'): string | null {
  if (!['field', 'return'].includes(view.phase)) return 'Le guide attend ton prochain choix.';
  const definition = childhoodSceneV3(identity, view), next = view.x + (direction === 'left' ? -1 : 1);
  if (next < 0 || next > 8) return 'Le parcours surveillé se termine ici.';
  if (view.fieldV5) {
    const crossing = childhoodFieldCrossingBlockV5(definition, view, view.x, next, view.fieldV5.lane);
    if (crossing) return crossing;
    if (view.stamina < childhoodFieldMoveCostV5(definition, view, next)) return 'Pose la charge sur cet appui et reprends le souffle nécessaire à ce passage.';
    if (view.carrying && definition.mode === 'cargo' && !view.secured && Math.min(view.x, next) < 6)
      return 'Ajuste l’attache au support avant de repartir avec la charge.';
    return null;
  }
  if (crossingBlocked(definition, view.x, next, view.weather)) return `${definition.weather[view.weather]} : attends sur le dernier appui.`;
  if (view.carrying && view.stamina <= 0) return 'Pose la charge sur cet appui et reprends souffle avant de repartir.';
  if (view.carrying && definition.mode === 'cargo' && !view.secured && definition.gateX !== null && Math.min(view.x, next) === definition.gateX) return 'Le lien doit être resserré au support avant ce passage avec la charge.';
  return null;
}
export function childhoodCanReportV3(view: ChildhoodViewV3): boolean {
  return view.phase === 'return' && view.x === 0 && (!view.fieldV5 || view.fieldV5.lane === 0) &&
    (view.allyX === null || view.allyJoined && view.allyX === 0 && (!view.fieldV5 || view.fieldV5.allyLane === 0));
}
export function childhoodActionBlockV3(identity: BirthClanIdentityV2, view: ChildhoodViewV3): string | null {
  const definition = childhoodSceneV3(identity, view), objective = definition.tasks[view.task];
  if (view.phase !== 'field' || !objective) return 'Les gestes sont accomplis ; reviens au guide.';
  if (view.fieldV5 && view.fieldV5.lane !== (objective.lane ?? 0)) return `Rejoins ${objective.lane ? 'le passage haut' : 'la voie basse'} par une bifurcation pour atteindre ${objective.object.toLocaleLowerCase('fr')}.`;
  if (view.x !== objective.x) return `Rejoins l’appui de ${objective.object.toLocaleLowerCase('fr')}.`;
  if (objective.kind === 'inspect' && !view.observed) return 'Observe cet indice depuis un appui proche avant de le relever.';
  if (objective.kind === 'secure' && !view.carrying || objective.kind === 'deliver' && (!view.carrying || !view.secured)) return 'La charge confiée et son attache doivent être présentes.';
  if (objective.kind === 'escort' && (!view.allyJoined || view.allyX !== objective.x || view.fieldV5 && view.fieldV5.allyLane !== view.fieldV5.lane)) return `${definition.ally} doit avoir rejoint cet appui après ton signal.`;
  if (objective.kind === 'relay' && !view.signalReceived) return 'Transmets le signal depuis ce relais et attends la réponse visible.';
  return null;
}
function step(identity: BirthClanIdentityV2, prior: ChildhoodViewV3, command: ChildhoodCommandV3): ChildhoodViewV3 | null {
  const definition = childhoodSceneV3(identity, prior);
  if (prior.phase === 'complete') return null;
  if (prior.phase === 'briefing') return command === 'begin' ? { ...prior, phase: 'field', message: 'Le guide reste à la halte. Rejoins le premier repère par les appuis du parcours.' } : null;
  if (prior.phase === 'debrief') return command === 'continue' ? prior.chapter === 0 ? initial(identity, 1, prior.fieldV5 ? 2 : 1) : { ...prior, phase: 'complete', message: `Les deux sorties de ${birthClanV2(identity.clanId).name} sont rapportées. Le guide t’accompagne maintenant vers la cohorte interclans.` } : null;
  if (command === 'prepare-route') return prior.fieldV5 ? childhoodPrepareRouteV5(definition, prior) : null;
  if (command === 'change-route') return prior.fieldV5 ? childhoodChangeRouteV5(definition, prior) : null;
  if (command === 'left' || command === 'right') return childhoodMoveBlockV3(identity, prior, command) ? null : {
    ...prior, x: prior.x + (command === 'left' ? -1 : 1), facing: command === 'left' ? -1 : 1,
    stamina: prior.stamina - (prior.fieldV5 ? childhoodFieldMoveCostV5(definition, prior, prior.x + (command === 'left' ? -1 : 1)) : prior.carrying ? 1 : 0),
    ...(prior.fieldV5 ? { fieldV5: { ...prior.fieldV5, usedRoutes: prior.fieldV5.usedRoutes |
      (Math.min(prior.x, prior.x + (command === 'left' ? -1 : 1)) >= 2 && Math.max(prior.x, prior.x + (command === 'left' ? -1 : 1)) <= 6 ? 1 << prior.fieldV5.lane : 0) } } : {}),
  };
  if (command === 'wait') return { ...prior, weather: (prior.weather + 1) % 4,
    stamina: Math.min(5, prior.stamina + (prior.fieldV5 ? childhoodFieldRestGainV5(definition, prior) : prior.x === definition.shelterX || prior.x === 0 ? 3 : 1)),
    ...(prior.fieldV5 && definition.clanId === 'marsh' ? { fieldV5: { ...prior.fieldV5, surveyedWeather: null } } : {}),
    message: prior.carrying ? 'La charge est posée un instant sur l’appui. Tu reprends souffle avant de la relever.' : definition.weather[(prior.weather + 1) % 4] + '. Le guide attend ton retour.' };
  if (command === 'report') return childhoodCanReportV3(prior) ? { ...prior, phase: 'debrief', carrying: false,
    message: `${definition.outcome} ${prior.fieldV5 ? `${childhoodFieldReportV5(definition, prior.fieldV5)} ` : ''}${FAMILY_REPLIES[identity.originId]}` } : null;
  if (command === 'signal') {
    const objective = definition.tasks[prior.task];
    if (prior.phase === 'field' && objective?.kind === 'relay' && prior.x === objective.x &&
      (!prior.fieldV5 || prior.fieldV5.lane === (objective.lane ?? 0)) && !prior.signalReceived && prior.weather <= 1)
      return { ...prior, signalReceived: true, message: 'Le geste est transmis ; le récepteur répond depuis l’autre appui. Tu peux consigner cette réponse.' };
    if (prior.fieldV5) return childhoodFieldSignalV5(definition, prior);
    if (!prior.allyJoined || prior.allyX === null || prior.allyX === prior.x || Math.abs(prior.allyX - prior.x) > 2 || crossingBlocked(definition, prior.allyX, prior.x, prior.weather)) return null;
    return { ...prior, allyX: prior.allyX + Math.sign(prior.x - prior.allyX), message: `${definition.ally} voit ton geste et avance d’un appui vers toi.` };
  }
  const objective = definition.tasks[prior.task];
  if (prior.phase !== 'field' || !objective) return null;
  if (command === 'observe') return !prior.observed && objective.kind === 'inspect' && Math.abs(prior.x - objective.x) <= 1 &&
    (!prior.fieldV5 || prior.fieldV5.lane === (objective.lane ?? 0)) &&
    (prior.fieldV5 ? childhoodFieldCanObserveV5(definition, prior) : !definition.obscured || prior.weather <= 1)
    ? { ...prior, observed: true, message: `${objective.object} : l’indice est visible depuis ton appui. Rejoins-le pour relever ce que tu as observé.` } : null;
  if (command !== 'act' || childhoodActionBlockV3(identity, prior)) return null;
  const next = { ...prior, task: prior.task + 1, observed: false, signalReceived: false, message: objective.done };
  if (objective.kind === 'take') { next.carrying = true; next.secured = definition.mode !== 'cargo'; }
  if (objective.kind === 'secure') { next.secured = true; next.stamina = 5; }
  if (objective.kind === 'deliver') next.carrying = false;
  if (objective.kind === 'join') next.allyJoined = true;
  if (next.task === 3) { next.phase = 'return'; next.message += ' Reviens au guide et rends compte de la sortie.'; }
  return next;
}
export function replayChildhoodChaptersV3(identity: BirthClanIdentityV2, raw: unknown): ChildhoodViewV3 | null {
  const state = normalizeChildhoodChaptersV3(raw); if (!state) return null;
  let view = initial(identity, 0, state.version);
  for (const command of state.journal) { const next = step(identity, view, command); if (!next) return null; view = next; }
  return view;
}
export const childhoodCommandAllowedV3 = (identity: BirthClanIdentityV2, view: ChildhoodViewV3, command: ChildhoodCommandV3): boolean => step(identity, view, command) !== null;
const pendingMovement = (version: 1 | 2, command: ChildhoodCommandV3): boolean =>
  command === 'left' || command === 'right' || command === 'wait' || version === 2 && command === 'change-route';
export function actChildhoodChaptersV3(identity: BirthClanIdentityV2, raw: unknown, command: ChildhoodCommandV3): ChildhoodChaptersV3 | null {
  const state = normalizeChildhoodChaptersV3(raw), view = replayChildhoodChaptersV3(identity, raw);
  if (!state || !view) return null;
  const next = step(identity, view, command); if (!next) return null;
  // Only fully equivalent movement/weather loops can be discarded. Cargo,
  // companion reception, observations and every reported outcome stay intact.
  if (pendingMovement(state.version, command)) {
    const milestone = Math.max(-1, ...state.journal.map((entry, index) => !pendingMovement(state.version, entry) ? index : -1));
    for (let length = milestone + 1; length <= state.journal.length; length++) {
      const candidate = replayChildhoodChaptersV3(identity, { version: state.version, journal: state.journal.slice(0, length) });
      if (candidate && candidate.x === next.x && candidate.weather === next.weather && candidate.stamina === next.stamina && candidate.facing === next.facing && candidate.message === next.message &&
        JSON.stringify(candidate.fieldV5) === JSON.stringify(next.fieldV5))
        return { version: state.version, journal: state.journal.slice(0, length) };
    }
  }
  return state.journal.length < 512 ? { version: state.version, journal: [...state.journal, command] } : null;
}
export function keepsChildhoodChaptersV3(previous: ChildhoodChaptersV3 | undefined, next: ChildhoodChaptersV3 | undefined): boolean {
  if (!previous) return next === undefined;
  if (!next || next.version !== previous.version) return false;
  const milestone = Math.max(-1, ...previous.journal.map((entry, index) => !pendingMovement(previous.version, entry) ? index : -1));
  return next.journal.length > milestone && previous.journal.slice(0, milestone + 1).every((command, index) => next.journal[index] === command);
}
