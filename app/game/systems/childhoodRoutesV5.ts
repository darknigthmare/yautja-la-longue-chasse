import type { BirthClanIdV2 } from './birthClansV2';
import type { ChildhoodSceneV3 } from './childhoodChaptersV3';

export type ChildhoodLaneV5 = 0 | 1;
export const CHILDHOOD_FORKS_V5 = [2, 6] as const;
export interface ChildhoodRouteV5 {
  main: string; alternate: string; preparation: string; prepared: string;
  mainGate: number | null; alternateNeedsPreparation: boolean;
  rises: readonly [number, number, number, number, number];
  material: 'wood' | 'shade' | 'stone' | 'rope' | 'lamp' | 'roots';
  advice: string;
}
/** These supervised routes and small preparations belong to the six original
 * campaign foyers. They are not universal customs attached to a morphology. */
const ROUTES: Record<BirthClanIdV2, ChildhoodRouteV5> = {
  canopy: { main: 'Le tronc couché', alternate: 'La ramure haute', preparation: 'Éprouver les prises de la ramure',
    prepared: 'Tu éprouves les prises proches. La ramure peut être rejointe depuis cette bifurcation.',
    mainGate: 3, alternateNeedsPreparation: true, rises: [40, 76, 91, 73, 40], material: 'wood',
    advice: 'Le tronc devient impraticable quand le feuillage remue. Éprouve la ramure depuis une bifurcation ; la feuille retournée se trouve en hauteur.' },
  arid: { main: 'Le couloir exposé', alternate: 'La halte ombragée', preparation: 'Tendre la petite ombrière',
    prepared: 'L’ombrière est tendue depuis cet appui. Le détour protège la charge et permet de reprendre davantage de souffle.',
    mainGate: 4, alternateNeedsPreparation: true, rises: [38, 63, 67, 58, 38], material: 'shade',
    advice: 'La charge coûte deux points de souffle par appui dans le couloir exposé. L’ombrière ouvre un détour qui en coûte un ; une halte y rend trois points.' },
  basalt: { main: 'Les marches de l’atelier', alternate: 'La rampe de service', preparation: 'Vérifier et caler la petite rampe',
    prepared: 'La cale est en place et le départ de la rampe est vérifié. Le cadre peut emprunter cette voie depuis ton appui.',
    mainGate: null, alternateNeedsPreparation: true, rises: [36, 57, 68, 51, 36], material: 'stone',
    advice: 'Une marche montante ou descendante coûte deux points avec la charge. La rampe calée en coûte un. Le relais est sur sa terrasse haute.' },
  crags: { main: 'La corniche exposée', alternate: 'Le repli sous la pierre', preparation: 'Vérifier l’amarrage du repli',
    prepared: 'Tu vérifies l’amarrage à portée de main. Le passage sous la pierre est ouvert depuis cette bifurcation.',
    mainGate: 4, alternateNeedsPreparation: true, rises: [39, 68, 84, 61, 39], material: 'rope',
    advice: 'La rafale coupe la corniche. Le repli vérifié reste praticable ; attends ton partenaire à chaque changement de voie. Le relais est au balcon haut.' },
  cavern: { main: 'La galerie basse', alternate: 'Le rebord du coude', preparation: 'Orienter la lampe du repère',
    prepared: 'La lampe éclaire les marques à un appui de cette bifurcation. Son faisceau ne révèle rien derrière la paroi.',
    mainGate: null, alternateNeedsPreparation: false, rises: [37, 69, 76, 63, 37], material: 'lamp',
    advice: 'Le rebord porte la seconde trace. Une lampe orientée éclaire les marques proches même lorsque la lueur baisse ; le son seul ne révèle pas le passage.' },
  marsh: { main: 'La rive basse', alternate: 'Les racines hautes', preparation: 'Sonder la rive depuis le repère',
    prepared: 'La sonde confirme l’état actuel de la rive. Après un changement des eaux, il faudra sonder de nouveau avant le franchissement bas.',
    mainGate: 3, alternateNeedsPreparation: false, rises: [41, 79, 85, 67, 41], material: 'roots',
    advice: 'La rive se franchit après une sonde récente et pendant les eaux basses. Les racines hautes offrent un autre passage, y compris au retour avec le flotteur.' },
};
export const childhoodRouteV5 = (clan: BirthClanIdV2): ChildhoodRouteV5 => ROUTES[clan];
export const childhoodForkBitV5 = (x: number): number => x === 2 ? 1 : x === 6 ? 2 : 0;
export function childhoodSceneWithRoutesV5(source: ChildhoodSceneV3): ChildhoodSceneV3 {
  const tasks = source.tasks.map((task, index) => {
    const lane: ChildhoodLaneV5 = source.mode === 'relay' && index === 1 ||
      source.mode === 'trail' && index === 1 && (source.clanId === 'canopy' || source.clanId === 'cavern') ? 1 : 0;
    const x = source.id === 'basalt-frame' && index < 2 ? 7 - index : task.x;
    return { ...task, x, lane, label: lane ? `${task.label} sur le passage haut` : task.label };
  }) as unknown as ChildhoodSceneV3['tasks'];
  return { ...source, tasks, briefing: `${source.briefing} ${ROUTES[source.clanId].advice}` };
}
export function childhoodRouteX_V5(station: number, lane: number): number {
  const shift = station <= 3 ? Math.max(0, 3 - station) * 34 : station >= 5 ? -Math.max(0, station - 5) * 34 : 0;
  return 112 + station * 92 + lane * shift;
}
export function childhoodRouteHeightV5(scene: ChildhoodSceneV3, station: number, lane: number): number {
  const base = Math.max(0, Math.min(8, Math.floor(station))), fraction = station - base;
  const main = scene.heights[base] * (1 - fraction) + scene.heights[Math.min(8, base + 1)] * fraction;
  const rises = childhoodRouteV5(scene.clanId).rises;
  const rise = (x: number) => x >= 2 && x <= 6 ? rises[x - 2] : 0;
  return main - lane * (rise(base) * (1 - fraction) + rise(Math.min(8, base + 1)) * fraction);
}
