/** Règles du Tournoi des Bêtes adaptées de la fiche war_kha_rha du catalogue. */
export const WAR_KHA_RHA_ID_V156 = 'war_kha_rha';
export const WAR_KHA_RHA_PARENT_V156 = 'kha_rha';
export const MOUNT_TOURNAMENT_BOND_V156 = 80;
export const MOUNT_TOURNAMENT_MAX_SECONDS_V156 = 50;
export const MOUNT_TOURNAMENT_MAX_TICKS_V156 = MOUNT_TOURNAMENT_MAX_SECONDS_V156 * 60;
export const MOUNT_TOURNAMENT_MAX_IMPACTS_V156 = 1;
export const MOUNT_TOURNAMENT_CHARGE_GATE_V156 = 1;
export const KHA_RHA_PORTRAIT_V156 = '/game/mobility/mounts/35_kha_rha__3q_left.png';
export const WAR_KHA_RHA_PORTRAIT_V156 = '/game/mobility/mounts/36_war_kha_rha__3q_left.png';

export function mountTournamentScoreV156(ticks: number, impacts: number): boolean {
  return Number.isSafeInteger(ticks) && ticks >= 600 && ticks <= MOUNT_TOURNAMENT_MAX_TICKS_V156 &&
    Number.isSafeInteger(impacts) && impacts >= 0 && impacts <= MOUNT_TOURNAMENT_MAX_IMPACTS_V156;
}
