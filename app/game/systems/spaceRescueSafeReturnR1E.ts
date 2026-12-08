import type {
  RescueSortieOrderR1EB, RescueSortieReadoutR1EB,
} from './spaceRescueSortieR1EB';
import {rescuePlayerInPassageR1EE} from './spaceRescueTransferR1EE';
import {nextRescueInterventionReturnR1EF} from './spaceRescueInterventionR1EF';
import {nextRescueTransportStepR1EG} from './spaceRescueTransportR1EG';
import type {RescuePilotCommandR1EC} from './spaceRescuePilotR1EC';
import type {RescueDockingOrderR1ED} from './spaceRescueDockingR1ED';

export interface RescueSafeReturnStepR1E {
  command: Exclude<RescueSortieOrderR1EB,
    {kind:'reserve'} | {kind:'safe-return-step'}>;
  label: string;
}

/**
 * One real maneuver towards the launch bay. The sortie replays this plan from
 * its own journal; neither the UI nor an imported checkpoint supplies position,
 * pressure, fuel or success. No time, health or ownership is granted. Walking
 * remains an observed player action: this planner never fabricates a crossing.
 *
 * Each command strictly advances the return procedure. From the supported
 * eight-sector corridor even an open airlock needs at most 20 commands. This
 * fits the separately reserved 32 commands without trimming any old history.
 * Five real passage checkpoints and two real reception checkpoints still fit
 * that reserve. They are handled by the passage scene, never synthesized here.
 * R1E-F1 separately adds a bounded interior reserve: return the hunter to the
 * source hull, then walk Suture
 * Noire back aboard before closing the airlock. It grants no evacuation.
 */
export function nextRescueSafeReturnR1E(
  state: RescueSortieReadoutR1EB,
): RescueSafeReturnStepR1E | null {
  if (state.transport) {
    const planned = nextRescueTransportStepR1EG(state);
    return planned ? {command:{kind:'transport-step'},label:planned.label} : null;
  }
  if (state.phase === 'closed-no-extraction' || state.phase === 'closed-player-rescued' ||
    state.phase === 'closed-transport' ||
    state.phase === 'at-clan-with-player' || rescuePlayerInPassageR1EE(state.player)) return null;
  if (state.player?.stage === 'transfer' && state.player.checkpoint === 0) {
    return {command: {kind: 'player-transfer-cancel'}, label: 'Annuler le passage depuis la coque personnelle'};
  }
  if (state.phase === 'prepared') return nextRescueCutterReturnR1E(state);

  const intervention = state.intervention;
  if (intervention && (intervention.rescuer.kind !== 'cutter' ||
    intervention.player.kind !== 'source' || intervention.escorting)) {
    if (state.phase !== 'on-station' || state.docking?.phase !== 'open') return null;
    const planned = nextRescueInterventionReturnR1EF(intervention);
    if (!planned) return null;
    const labels: Partial<Record<typeof planned.kind, string>> = {
      'intervention-move': intervention.escorting
        ? 'Accompagner le chasseur vers le sas de sa coque' : 'Ramener Suture Noire vers le sas',
      'intervention-door': 'Franchir la porte de retour avec le groupe présent',
      'intervention-release': 'Terminer l’accompagnement dans la coque du chasseur',
      'intervention-leave-player': 'Ramener le chasseur du cotre dans sa coque',
      'intervention-return-rescuer': 'Faire regagner le cotre à Suture Noire',
    };
    return {command: planned, label: labels[planned.kind] ?? 'Poursuivre le repli intérieur'};
  }

  return nextRescueCutterReturnR1E(state);
}

/** Shared physical return primitives. F1 supplies an empty cleared cutter;
 * E or the exclusive F2 contract can supply its proven passenger. This helper plans
 * only the vessel maneuvers and never moves or creates a passenger itself. */
export function nextRescueCutterReturnR1E(state:RescueSortieReadoutR1EB):{
  command:RescuePilotCommandR1EC|RescueDockingOrderR1ED|{kind:'recall'|'home-leg'};
  label:string;
}|null {
  if (state.phase === 'closed-no-extraction' || state.phase === 'closed-player-rescued' ||
    state.phase === 'closed-transport' || state.phase === 'clan-hangar' ||
    state.phase === 'at-clan-with-player' ||
    state.player?.stage === 'transfer' && state.player.checkpoint < 6) return null;
  const command = <Kind extends 'recall'|'home-leg'|'pilot-burn'|'pilot-dock'>(kind:Kind):{kind:Kind} => ({kind});
  if (state.phase === 'prepared') return {command:command('recall'),label:'Annuler le départ au hangar'};

  const docking = state.docking;
  if (docking && docking.phase !== 'clear') {
    if (state.phase !== 'on-station') return null;
    switch (docking.phase) {
      case 'open':
        return {command: {kind:'dock-close'}, label: 'Fermer le sas'};
      case 'equalized':
        return {command: {kind:'dock-depressurize'}, label: 'Dépressuriser le sas fermé'};
      case 'sealed':
        return {command: {kind:'dock-unseal'}, label: 'Libérer le joint du sas'};
      case 'clamped':
        return {command: {kind:'dock-release-starboard'}, label: 'Libérer la pince tribord'};
      case 'contact':
        if (docking.portClamp) {
          return {command: {kind:'dock-release-port'}, label: 'Libérer la pince bâbord'};
        }
        break;
      case 'survey':
        return {command: {kind:'dock-scan'}, label: 'Vérifier le dégagement autour du sas'};
      case 'approach':
        break;
    }
    if (state.fuelRemaining < 1) return null;
    return {command: {kind:'dock-withdraw'}, label: 'Éloigner le cotre du sas (−1 carburant)'};
  }

  const pilot = state.pilot;
  if (state.phase === 'outbound' || state.phase === 'on-station') {
    if (pilot && pilot.throttle > 0) {
      return {command: {kind:'pilot-throttle', direction:-1}, label: 'Réduire la poussée avant le demi-tour'};
    }
    if (pilot && state.legsFromBase === 0 && pilot.lateral !== 0) {
      return {command: {kind:'pilot-steer', direction:pilot.lateral > 0 ? -1 : 1},
        label: 'Recentrer le cotre au point de départ'};
    }
    return {command: command('recall'), label: state.legsFromBase === 0
      ? 'Confirmer l’annulation du départ' : 'Orienter le cotre vers le hangar'};
  }

  if (state.phase !== 'inbound') return null;
  if (!pilot) {
    return state.legsFromBase > 0 && state.fuelRemaining > 0
      ? {command: command('home-leg'), label: 'Revenir d’un secteur (−1 carburant)'} : null;
  }
  if (state.legsFromBase === 0) {
    if (pilot.throttle > 0) {
      return {command: {kind:'pilot-throttle', direction:-1}, label: 'Freiner à l’entrée du hangar'};
    }
    if (pilot.lateral !== 0) {
      return {command: {kind:'pilot-steer', direction:pilot.lateral > 0 ? -1 : 1},
        label: 'Aligner le cotre sur le hangar'};
    }
    return {command: command('pilot-dock'), label: 'Confirmer le retour au hangar'};
  }
  if (pilot.throttle > 1) {
    return {command: {kind:'pilot-throttle', direction:-1}, label: 'Limiter la poussée à un secteur'};
  }
  if (pilot.lateral === 0) {
    return {command: {kind:'pilot-steer', direction:1}, label: 'Prendre la voie de dégagement'};
  }
  if (pilot.throttle === 0) {
    return {command: {kind:'pilot-throttle', direction:1}, label: 'Régler la poussée de retour'};
  }
  return state.fuelRemaining >= 1
    ? {command: command('pilot-burn'), label: 'Revenir d’un secteur (−1 carburant)'} : null;
}
