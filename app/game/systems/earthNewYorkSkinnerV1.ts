import type { EarthFieldContract } from './earthFieldContracts';

export const EARTH_NEW_YORK_SKINNER_CONTRACT_ID_V1 = 'T-NY-SKINNER';
export const EARTH_NEW_YORK_SKINNER_LEVEL_ID_V1 = 'earth-field-t-ny-skinner';

/** Original playable crossover route based on the user's comic references.
 * It does not claim that the campaign hunter replaces Kraven in the printed ending.
 */
export const EARTH_NEW_YORK_SKINNER_CONTRACT_V1: EarthFieldContract = {
  id: EARTH_NEW_YORK_SKINNER_CONTRACT_ID_V1, title: 'Tanière de Skinner', region: 'New York', rank: 'blooded',
  briefing: 'Un Bad Blood se cache sous la ville. Lis les indices sur les toits, rejoins sa tanière et retrouve une sortie. Les commandes du quartier permettent de couper puis de rétablir les appareils qui leur sont reliés. Les voies de secours restent utilisables. Parcours de chasse adapté des références de Predator vs. Spider-Man.',
  visorModes: ['normal', 'thermal', 'movement', 'analysis', 'em'],
  lanes: ['Toits et passerelles', 'Rue et commerces', 'Galerie sous la ville'],
  tiles: ['...+++....++', '...+..++..+.', '.++....++...'],
  start: { x: 0, lane: 1 }, exits: [{ x: 0, lane: 1 }],
  goals: [
    { id: 'city-supply', label: 'Commandes du quartier', at: { x: 2, lane: 1 }, mode: 'em',
      action: 'Lire les appareils reliés', report: 'Les commandes du quartier et leurs secteurs sont identifiés.' },
    { id: 'rooftop-trace', label: 'Trace sur les toits', at: { x: 6, lane: 0 }, mode: 'analysis',
      action: 'Consigner la trace du renégat', report: 'La piste descend vers une galerie sous la ville.' },
    { id: 'lair', label: 'Entrée de la tanière', at: { x: 10, lane: 2 }, mode: 'thermal',
      action: 'Vérifier la tanière', report: 'La tanière est localisée. Les peaux et trophées appartiennent à ce renégat.' },
  ],
  hazards: [
    { label: 'Surveillance du passage', cells: [{ x: 4, lane: 1 }], period: 6, active: [0, 1], alert: 1, discretionEvidence: true, cover: true },
    { label: 'Surveillance des toits', cells: [{ x: 8, lane: 0 }], period: 8, active: [1, 2], alert: 1, discretionEvidence: true, cover: true },
  ],
  hunt: { sourceId: EARTH_NEW_YORK_SKINNER_CONTRACT_ID_V1, target: 'Skinner', trophy: 'Biomask de Skinner', vitality: 5,
    rule: 'Le renégat est la cible. Les habitants sans arme restent hors de la chasse.',
    cues: [{ kind: 'charge', line: 'Skinner avance sa lame et se jette vers toi.' },
      { kind: 'guard', line: 'Il ramène sa lame près du torse et garde l’accès à sa tanière.' },
      { kind: 'danger', line: 'Il rompt sa garde pour une attaque plus longue.' }] },
  alertLimit: 12,
};
