/** A future coastal body for an already registered ordinary clan hoverbike.
 * This route neither gifts Njohrr's personal vehicle nor changes ownership.
 * The precise calendar threshold belongs to this game's proposed timeline.
 */
export const BADLANDS_COASTAL_SKIFF_V1 = Object.freeze({
  route: 'badlands-coast',
  modelId: 'clan_hoverbike',
  name: 'Littoral des Strates · patrouille en skiff',
  previewPath: '/game/badlands-screen-20261209/prime-skiff.png',
  backdropPath: '/game/badlands-expansion-20261209/prime-coast-layered.png',
  minimumYear: 2400,
  cargoKg: 25,
} as const);
