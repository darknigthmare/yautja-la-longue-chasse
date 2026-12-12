import type { MissionId } from '../types';
import type { NativeApprenticeIdV3 } from './apprenticeNativeV3';
import { apprenticeProfileV2 } from './apprenticeRosterV2';

export type ApprenticeTrialIdV5 = NativeApprenticeIdV3 | 'cadet-sable' | 'cadet-cendre';
export type ApprenticeTrialFamilyV5 = 'approach' | 'hold' | 'observe' | 'regroup';
export type ApprenticeCeremonyKindV5 = 'shared' | 'quiet';
interface PersonalTrialV5 {
  id: ApprenticeTrialIdV5; family: ApprenticeTrialFamilyV5; title: string;
  invitation: string; recognition: string; mark: string;
}
/** These twenty purposes use four instrumented native exercises. A purpose
 * never claims a repair, scan or rescue the companion cannot actually perform.
 * Their marks are original campaign customs, not universal clan canon. */
const TRIALS: readonly PersonalTrialV5[] = [
  { id: 'cadet-sable', family: 'observe', title: 'Le regard avant la lame', mark: 'deux pistes laissées distinctes',
    invitation: 'Saar-Kesh veut regarder lui-même l’adversaire avant de s’engager. Le relevé du mentor ne remplacera pas ce moment.',
    recognition: '« Garde les deux pistes. La marque ne rendra pas toutes mes lectures certaines ; elle dit que celle-ci m’appartient. »' },
  { id: 'cadet-cendre', family: 'hold', title: 'Le seuil qu’il accepte', mark: 'un seuil ouvert vers le retour',
    invitation: 'Vrakh-Sen choisit une garde limitée, face à une menace qu’il peut voir. Le témoin doit revenir avec lui, pas devenir un nom absent.',
    recognition: '« Tu peux inscrire ce retour. Je garde aussi le nom de celui qui l’a vu. Ce signe ne remplace aucun disparu. »' },
  { id: 'apprentice-kaira', family: 'approach', title: 'Les appuis de la seconde route', mark: 'deux prises reliées',
    invitation: 'Kaïra veut parcourir elle-même l’approche d’une proie visible et éprouver ses lames. Elle refuse que tu lui arranges le dernier coup.',
    recognition: '« Je garderai encore une seconde route. Cette marque ne ferme pas la corde derrière moi ; elle me laisse choisir le prochain passage. »' },
  { id: 'apprentice-drauk', family: 'hold', title: 'La place avant la charge', mark: 'une sangle interrompue par un regard',
    invitation: 'Drauk propose une garde face à un adversaire identifié. Ce sera son engagement au contact, pas une récompense pour avoir porté le paquetage.',
    recognition: '« Tu as demandé où je voulais me tenir. Je garde cette question avec la marque. La charge viendra après mon choix. »' },
  { id: 'apprentice-selka', family: 'observe', title: 'Le temps qu’elle prend', mark: 'une attache séparée de son ombre',
    invitation: 'Selka demande un temps de regard avant son premier coup. Le silence parfait n’est pas promis ; elle veut décider quand elle est prête.',
    recognition: '« Je ne veux plus courir pour paraître prête. Ce moment m’a appartenu. Tu peux en garder la marque sans raconter que je n’ai jamais hésité. »' },
  { id: 'apprentice-torek', family: 'approach', title: 'La piste jusqu’au contact', mark: 'deux empreintes et une issue',
    invitation: 'Torek veut approcher un adversaire réel, puis porter une part décisive du combat. Il garde sa vieille plaque : l’épreuve n’en effacera aucune empreinte.',
    recognition: '« La mauvaise empreinte reste sur la plaque. J’ajoute ce que j’ai accompli ; je n’ai pas besoin de retrancher ce qui m’a appris. »' },
  { id: 'apprentice-yhara', family: 'hold', title: 'Tenir avec une issue', mark: 'une passerelle à deux rives',
    invitation: 'Yhara choisit de tenir près d’une menace visible. Le but comprend son propre retour et celui du partenaire qui pourra parler de l’épreuve.',
    recognition: '« La passerelle a deux rives. Garde-les dans mon signe : celle que je protège et celle où je peux revenir. »' },
  { id: 'apprentice-keshri', family: 'observe', title: 'La présence qu’elle regarde', mark: 'un regard entouré d’un espace libre',
    invitation: 'Keshri veut observer physiquement l’adversaire avant d’en éprouver la défense. Les scans de la triade ne compteront pas comme son regard.',
    recognition: '« Laisse de la place autour du signe. J’ai appris quelque chose de cette proie ; je garde encore des questions pour les autres. »' },
  { id: 'apprentice-vorr', family: 'approach', title: 'L’outil au bout du trajet', mark: 'une fixation reprise en deux traits',
    invitation: 'Vorr veut mener ses outils jusqu’au contact et les employer lui-même. Il vérifie encore sa vieille fixation avant de parler du départ : elle a une place dans ce qu’il veut devenir.',
    recognition: '« La vieille fixation reste à mon côté. Aujourd’hui, je sais ce que ces lames ont fait dans mes mains. Le travail de l’atelier peut continuer. »' },
  { id: 'apprentice-mahka', family: 'regroup', title: 'Répondre après la prise', mark: 'deux gestes qui se rejoignent',
    invitation: 'Mahka veut garder le signal du groupe après son propre engagement. Une prise ne terminera pas l’épreuve si elle ne rejoint pas réellement le mentor.',
    recognition: '« Tu as laissé une place à la réponse. Je garde le signe de ce retour, et le droit de te demander de répéter au prochain départ. »' },
  { id: 'apprentice-narek', family: 'hold', title: 'Une garde qu’il peut finir', mark: 'un seuil avec sa limite',
    invitation: 'Narek veut tenir une consigne compréhensible face à un adversaire précis, agir au contact puis rentrer. Aucun ordre sans fin ne lui est proposé.',
    recognition: '« La limite était dite. Je l’ai tenue sans y laisser mon retour. La marque pourra me rappeler que je peux encore poser une question. »' },
  { id: 'apprentice-tseya', family: 'observe', title: 'Voir ce qui est encore là', mark: 'une trace et son regard présent',
    invitation: 'Tseya distingue la vieille piste de l’adversaire qu’elle peut maintenant voir. Elle souhaite ce temps d’observation avant son propre combat.',
    recognition: '« Cette trace a son moment. Le signe ne la rendra pas récente pour toujours. Il me rappellera où j’étais quand je l’ai choisie. »' },
  { id: 'apprentice-rekhan', family: 'regroup', title: 'Le retour qu’il choisit', mark: 'un appui tourné vers le groupe',
    invitation: 'Rekhan choisit une épreuve qui comprend son engagement et son retour physique. Il peut recevoir des soins ; personne ne lui demandera une blessure pour prouver sa valeur.',
    recognition: '« Mon effort reste là, avec les aides que j’ai pu recevoir. Je n’ai pas à les effacer pour accepter cette marque. »' },
  { id: 'apprentice-veyra', family: 'observe', title: 'De l’écho au regard', mark: 'une paroi et un passage distincts',
    invitation: 'Veyra veut voir l’adversaire par une ligne réellement ouverte avant d’agir. Un son derrière une paroi ne peut pas satisfaire ce regard.',
    recognition: '« Je garderai l’écho qui m’a trompée. Le passage d’aujourd’hui n’a pas besoin de l’effacer pour être le mien. »' },
  { id: 'apprentice-orrak', family: 'regroup', title: 'Reprendre le rythme commun', mark: 'trois pas qui se retrouvent',
    invitation: 'Orrak veut revenir vers le mentor après son engagement au contact. Son endurance n’achèvera pas le chapitre à la place du trajet commun.',
    recognition: '« J’ai encore du souffle. Ce signe ne m’oblige pas à l’imposer aux autres. Je veux garder une place pour leur halte. »' },
  { id: 'apprentice-syra', family: 'observe', title: 'Le regard hors du cadran', mark: 'un cercle de capteur ouvert',
    invitation: 'Syra propose de regarder l’adversaire elle-même avant son premier coup. L’appareil peut aider le groupe ; il ne tiendra pas lieu de sa présence.',
    recognition: '« Le capteur n’a pas reçu la marque à ma place. Je peux continuer à l’écouter sans lui confier tous mes choix. »' },
  { id: 'apprentice-korr', family: 'regroup', title: 'La prise ne distance pas le groupe', mark: 'un premier pas revenu auprès des autres',
    invitation: 'Korr veut éprouver sa force puis revenir réellement au signal. Il ne gagnera pas cette reconnaissance en étant seulement le premier devant la proie.',
    recognition: '« J’aime encore prendre de l’avance. Aujourd’hui, je garde aussi le chemin qui me ramène auprès des autres. »' },
  { id: 'apprentice-azhra', family: 'regroup', title: 'L’issue après le dernier coup', mark: 'une prise ouverte vers son issue',
    invitation: 'Azhra veut que la fin compte autant que son premier geste. Son combat personnel devra être suivi d’un vrai regroupement et d’une extraction.',
    recognition: '« Tu peux reconnaître ma prise et le retour qui l’a suivie. Je n’ai pas besoin que le récit s’arrête à mon premier élan. »' },
  { id: 'apprentice-rhaak', family: 'approach', title: 'Le passage éprouvé une fois', mark: 'deux îlots liés sans fermeture',
    invitation: 'Rhaak veut mener lui-même une approche jusqu’au contact. Le passage de cette sortie ne devient pas une route garantie pour toujours.',
    recognition: '« Je garderai le lien, pas une promesse sur toutes les marées. La prochaine halte reste quelque chose à choisir. »' },
  { id: 'apprentice-velka', family: 'observe', title: 'Le regard que le témoin rejoint', mark: 'deux regards autour d’un nom',
    invitation: 'Velka veut observer avant d’agir et revenir avec un témoin de son engagement. Son masque d’exercice restera distinct de cette nouvelle reconnaissance.',
    recognition: '« Le masque cabossé garde son histoire. Cette marque en ajoute une autre, avec la voix de celui qui était là. »' },
];

export const APPRENTICE_TRIAL_FAMILIES_V5 = {
  approach: { label: 'Approche au contact', target: 280, unit: 'px', instruction: 'Laisse l’apprenti avancer de 280 px vers le même adversaire visible avant d’achever son engagement.' },
  hold: { label: 'Tenue face à la menace', target: 3, unit: 's', instruction: 'Donne Tenir ou Couvrir : l’apprenti doit garder 3 secondes continues près du même adversaire visible.' },
  observe: { label: 'Regard avant le premier coup', target: 2, unit: 's', instruction: 'Laisse 2 secondes continues de regard direct sur le même adversaire avant la première frappe de l’apprenti. Tenir à distance permet de préparer ce moment.' },
  regroup: { label: 'Retour après son engagement', target: 160, unit: 'px', instruction: 'Après sa prise, éloigne-toi puis donne Regrouper : l’apprenti doit parcourir 160 px vers toi. Rapprochez-vous ensuite à moins de 120 px pour clore son retour.' },
} as const;
export const apprenticeTrialProfileV5 = (id: unknown) => TRIALS.find(row => row.id === id);
export const isApprenticeTrialIdV5 = (id: unknown): id is ApprenticeTrialIdV5 => !!apprenticeTrialProfileV5(id);
export function apprenticeTrialMissionV5(id: ApprenticeTrialIdV5): MissionId { return apprenticeProfileV2(id)!.missionId; }
export function apprenticeCeremonyResponseV5(id: ApprenticeTrialIdV5, kind: ApprenticeCeremonyKindV5) {
  const personal = apprenticeTrialProfileV5(id)!;
  return `${apprenticeProfileV2(id)!.name} accepte la marque locale ${kind === 'shared' ? 'devant le mentor et le témoin revenu' : 'dans un échange sobre avec le mentor et le témoin revenu'}. ${personal.recognition}`;
}
