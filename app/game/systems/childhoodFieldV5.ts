import type { ChildhoodSceneV3, ChildhoodViewV3 } from './childhoodChaptersV3';
import { childhoodForkBitV5, childhoodRouteV5, type ChildhoodLaneV5 } from './childhoodRoutesV5';

export interface ChildhoodFieldStateV5 {
  lane: ChildhoodLaneV5;
  allyLane: ChildhoodLaneV5 | null;
  prepared: number;
  surveyedWeather: number | null;
  usedRoutes: number;
}
export const initialChildhoodFieldV5 = (hasAlly: boolean): ChildhoodFieldStateV5 => ({
  lane: 0, allyLane: hasAlly ? 0 : null, prepared: 0, surveyedWeather: null, usedRoutes: 0,
});
const crosses = (from: number, to: number, gate: number) => Math.min(from, to) <= gate && Math.max(from, to) > gate;
export function childhoodFieldCrossingBlockV5(scene: ChildhoodSceneV3, view: ChildhoodViewV3,
  from: number, to: number, lane: ChildhoodLaneV5): string | null {
  const field = view.fieldV5!;
  if (lane === 1) return to < 2 || to > 6 ? 'Rejoins la voie basse à la bifurcation avant de poursuivre.' : null;
  const route = childhoodRouteV5(scene.clanId);
  if (route.mainGate !== null && crosses(from, to, route.mainGate)) {
    if (view.weather > 1) return `${scene.weather[view.weather]} : le passage bas attend une accalmie. Tu peux aussi rejoindre l’autre voie à une bifurcation.`;
    if (scene.clanId === 'marsh' && field.surveyedWeather !== view.weather)
      return 'Sonde la rive depuis la bifurcation après le dernier changement des eaux, ou prends les racines hautes.';
  }
  return null;
}
export function childhoodFieldMoveCostV5(scene: ChildhoodSceneV3, view: ChildhoodViewV3, to: number): number {
  if (!view.carrying) return 0;
  if (view.fieldV5?.lane === 1) return 1;
  if (scene.clanId === 'arid' && Math.min(view.x, to) >= 2 && Math.max(view.x, to) <= 6) return 2;
  if (scene.clanId === 'basalt' && Math.abs(scene.heights[view.x] - scene.heights[to]) > 4) return 2;
  return 1;
}
export function childhoodPrepareBlockV5(scene: ChildhoodSceneV3, view: ChildhoodViewV3): string | null {
  const field = view.fieldV5, bit = childhoodForkBitV5(view.x);
  if (!field || !['field', 'return'].includes(view.phase)) return 'La préparation appartient à la sortie en cours.';
  if (field.lane !== 0 || !bit) return 'Rejoins un repère de bifurcation sur la voie basse pour préparer le passage.';
  if (field.prepared & bit && (scene.clanId !== 'marsh' || field.surveyedWeather === view.weather)) return 'Ce repère est déjà vérifié pour ce passage.';
  return null;
}
export function childhoodChangeRouteBlockV5(scene: ChildhoodSceneV3, view: ChildhoodViewV3): string | null {
  const field = view.fieldV5, bit = childhoodForkBitV5(view.x);
  if (!field || !['field', 'return'].includes(view.phase) || !bit) return 'Le changement de voie se fait aux deux bifurcations.';
  if (view.allyJoined && (view.allyX !== view.x || field.allyLane !== field.lane))
    return `Attends ${scene.ally} sur ton appui avant de changer de voie.`;
  if (field.lane === 0 && childhoodRouteV5(scene.clanId).alternateNeedsPreparation && !(field.prepared & bit))
    return 'Prépare le départ de cette voie depuis ton repère avant de l’emprunter.';
  if (view.carrying && view.stamina < 1) return 'Fais halte avec la charge avant le changement de voie.';
  return null;
}
export function childhoodPrepareRouteV5(scene: ChildhoodSceneV3, view: ChildhoodViewV3): ChildhoodViewV3 | null {
  if (childhoodPrepareBlockV5(scene, view)) return null;
  return { ...view, fieldV5: { ...view.fieldV5!, prepared: view.fieldV5!.prepared | childhoodForkBitV5(view.x),
    surveyedWeather: scene.clanId === 'marsh' ? view.weather : view.fieldV5!.surveyedWeather },
  message: childhoodRouteV5(scene.clanId).prepared };
}
export function childhoodChangeRouteV5(scene: ChildhoodSceneV3, view: ChildhoodViewV3): ChildhoodViewV3 | null {
  if (childhoodChangeRouteBlockV5(scene, view)) return null;
  const lane: ChildhoodLaneV5 = view.fieldV5!.lane === 0 ? 1 : 0;
  return { ...view, stamina: view.stamina - (view.carrying ? 1 : 0), fieldV5: { ...view.fieldV5!, lane },
    message: `Tu rejoins ${lane ? childhoodRouteV5(scene.clanId).alternate.toLocaleLowerCase('fr') : childhoodRouteV5(scene.clanId).main.toLocaleLowerCase('fr')}.${view.allyJoined ? ` ${scene.ally} attend ton signal avant de te suivre.` : ''}` };
}
export function childhoodFieldSignalV5(scene: ChildhoodSceneV3, view: ChildhoodViewV3): ChildhoodViewV3 | null {
  const field = view.fieldV5!;
  if (!view.allyJoined || view.allyX === null || field.allyLane === null) return null;
  if (field.allyLane !== field.lane) {
    if (view.allyX !== view.x || !childhoodForkBitV5(view.x)) return null;
    return { ...view, fieldV5: { ...field, allyLane: field.lane },
      message: `${scene.ally} répond et parcourt le raccord de bifurcation vers ton appui.` };
  }
  if (view.allyX === view.x || Math.abs(view.allyX - view.x) > 2) return null;
  const next = view.allyX + Math.sign(view.x - view.allyX);
  if (childhoodFieldCrossingBlockV5(scene, view, view.allyX, next, field.allyLane)) return null;
  return { ...view, allyX: next, message: `${scene.ally} voit ton geste et avance d’un appui sur la même voie.` };
}
export function childhoodFieldCanObserveV5(scene: ChildhoodSceneV3, view: ChildhoodViewV3): boolean {
  if (!scene.obscured || view.weather <= 1) return true;
  if (scene.clanId !== 'cavern' || !view.fieldV5) return false;
  const objective = scene.tasks[view.task];
  return Boolean(objective && [2, 6].some(x => Math.abs(objective.x - x) <= 1 && view.fieldV5!.prepared & childhoodForkBitV5(x)));
}
export function childhoodFieldRestGainV5(scene: ChildhoodSceneV3, view: ChildhoodViewV3): number {
  if (view.x === 0 || view.fieldV5?.lane === 0 && view.x === scene.shelterX) return 3;
  return view.fieldV5?.lane === 1 ? scene.clanId === 'arid' ? 3 : scene.clanId === 'basalt' ? 2 : 1 : 1;
}
export function childhoodFieldReportV5(scene: ChildhoodSceneV3, field: ChildhoodFieldStateV5): string {
  const route = childhoodRouteV5(scene.clanId), paths = [field.usedRoutes & 1 ? route.main.toLocaleLowerCase('fr') : '',
    field.usedRoutes & 2 ? route.alternate.toLocaleLowerCase('fr') : ''].filter(Boolean);
  const checks = Number(Boolean(field.prepared & 1)) + Number(Boolean(field.prepared & 2));
  return `Trajet parcouru : ${paths.join(' et ') || 'les abords de la halte'}. ${checks ? `${checks === 2 ? 'Les deux bifurcations ont été vérifiées' : 'Une bifurcation a été vérifiée'} pendant cette sortie.` : 'Tu rapportes les passages vus sans prétendre avoir vérifié un repère resté intact.'}`;
}
