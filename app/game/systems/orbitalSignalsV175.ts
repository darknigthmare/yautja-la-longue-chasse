import { galaxyFlightPointFromMapPosition, isGalaxyFlightNear, type GalaxyFlightPoint } from '../galaxyFlight';
import { isShipId, type ShipId } from '../shipCatalogue';
import { GALAXY_SYSTEM_REGISTRY } from '../galaxyRegistry';

/** Signaux locaux du chapitre Espace de la Bible, indépendants des incidents d'un trajet. */
type SignalOrder = 'analyser' | 'aligner' | 'recuperer' | 'rejoindre' | 'relayer';

interface SignalStep {
  order: SignalOrder;
  label: string;
  position: GalaxyFlightPoint;
}

export interface OrbitalSignalV175 {
  id: string;
  systemId: string;
  title: string;
  report: string;
  steps: readonly SignalStep[];
}

const probe = (start: GalaxyFlightPoint, middle: GalaxyFlightPoint, end: GalaxyFlightPoint): readonly SignalStep[] => [
  { order: 'analyser', label: 'Analyser la télémétrie', position: start },
  { order: 'aligner', label: 'Aligner le faisceau de récupération', position: middle },
  { order: 'recuperer', label: 'Ramener le module de mémoire', position: end },
];

const rescue = (start: GalaxyFlightPoint, middle: GalaxyFlightPoint, end: GalaxyFlightPoint): readonly SignalStep[] => [
  { order: 'analyser', label: 'Isoler la fréquence de détresse', position: start },
  { order: 'rejoindre', label: 'Guider la capsule vers le couloir sûr', position: middle },
  { order: 'relayer', label: 'Transmettre la position au relais', position: end },
];

const BASE_ORBITAL_SIGNALS_V175: readonly OrbitalSignalV175[] = [
  {
    id: 'oseris-sonde', systemId: 'system-oseris', title: 'Sonde de la ceinture',
    report: 'Module ramené à bord. La télémétrie de la ceinture est lisible.',
    steps: probe({ x: 24, y: 64 }, { x: 40, y: 46 }, { x: 22, y: 30 }),
  },
  {
    id: 'oseris-detresse', systemId: 'system-oseris', title: 'Détresse du relais',
    report: 'Le relais confirme la position de la capsule guidée.',
    steps: rescue({ x: 64, y: 70 }, { x: 72, y: 47 }, { x: 61, y: 27 }),
  },
  {
    id: 'nivalis-sonde', systemId: 'system-nivalis', title: 'Sonde de la couronne froide',
    report: 'La mémoire de la sonde conserve la dérive de la couronne.',
    steps: probe({ x: 21, y: 63 }, { x: 33, y: 37 }, { x: 17, y: 23 }),
  },
  {
    id: 'nivalis-detresse', systemId: 'system-nivalis', title: 'Signal dans l’ombre orbitale',
    report: 'Le relais reçoit la dernière position de la capsule hors occultation.',
    steps: rescue({ x: 63, y: 70 }, { x: 74, y: 55 }, { x: 62, y: 29 }),
  },
];

/**
 * SPACE-03: ten further local, three-gesture telemetric reports, each anchored
 * to a REAL authored body in the galactic registry. They are original gameplay
 * observations, not recovered film artifacts or invented planetary missions.
 * Previously completed V175 receipts retain their IDs and exact positions.
 */
const chartPoint = (x: number, y: number): GalaxyFlightPoint => ({
  x: Math.min(77, Math.max(12, Math.round(x * 100) / 100)),
  y: Math.min(75, Math.max(16, Math.round(y * 100) / 100)),
});
export const ORBITAL_SIGNALS_V175: readonly OrbitalSignalV175[] = [
  ...BASE_ORBITAL_SIGNALS_V175,
  ...GALAXY_SYSTEM_REGISTRY
    .filter(system => !['system-oseris', 'system-nivalis'].includes(system.id))
    .map(system => {
      const body = system.bodies.find(candidate =>
        candidate.type === 'station' || candidate.type === 'anomaly' ||
        candidate.type === 'asteroid-belt',
      ) ?? system.bodies[0];
      // The registry has at least one body per star system; this fallback is
      // deliberate for a future expansion that registers an empty system.
      const centre = body?.position ?? { x: 40, y: 50 };
      return {
        id: 'releve-' + system.id,
        systemId: system.id,
        title: 'Relevé orbital · ' + (body?.name ?? system.name),
        report: 'Trois mesures archivées : télémétrie locale consignée au carnet de chasse.',
        steps: [
          { order: 'analyser' as const, label: 'Localiser la signature orbitale',
            position: chartPoint(centre.x - 12, centre.y + 13) },
          { order: 'aligner' as const, label: 'Affiner le spectre au poste de veille',
            position: chartPoint(centre.x + 13, centre.y - 8) },
          { order: 'relayer' as const, label: 'Archiver le dossier de télémétrie',
            position: chartPoint(centre.x - 6, centre.y - 16) },
        ],
      };
    }),
];

export const ORBITAL_SIGNAL_RANGE_V175 = 4.5;

export interface OrbitalSignalObservationV175 {
  order: SignalOrder;
  /** Position normalisée dans la carte de vol au moment du geste. */
  position: GalaxyFlightPoint;
  aspect: number;
}

export interface OrbitalSignalReceiptV175 {
  signalId: string;
  shipId: ShipId;
  observations: OrbitalSignalObservationV175[];
}

export const orbitalSignalsInV175 = (systemId: string) => ORBITAL_SIGNALS_V175.filter(signal => signal.systemId === systemId);
const signalById = (id: unknown) => ORBITAL_SIGNALS_V175.find(signal => signal.id === id);
const record = (value: unknown): value is Record<string, unknown> =>
  !!value && typeof value === 'object' && !Array.isArray(value);
const exact = (record: Record<string, unknown>, keys: readonly string[]) =>
  Object.keys(record).length === keys.length && keys.every(key => Object.hasOwn(record, key));
const bounded = (value: unknown, min: number, max: number): value is number =>
  typeof value === 'number' && Number.isFinite(value) && value >= min && value <= max;

export function orbitalSignalInRangeV175(from: GalaxyFlightPoint, to: GalaxyFlightPoint, aspect: number): boolean {
  return isGalaxyFlightNear(galaxyFlightPointFromMapPosition(from, aspect),
    galaxyFlightPointFromMapPosition(to, aspect), ORBITAL_SIGNAL_RANGE_V175);
}

function readObservation(raw: unknown, step: SignalStep): OrbitalSignalObservationV175 | null {
  if (!record(raw) || !exact(raw, ['order', 'position', 'aspect']) || raw.order !== step.order ||
      !bounded(raw.aspect, 0.25, 10) || !record(raw.position) || !exact(raw.position, ['x', 'y']) ||
      !bounded(raw.position.x, 0, 100) || !bounded(raw.position.y, 0, 100)) return null;
  const position = { x: raw.position.x, y: raw.position.y };
  if (!orbitalSignalInRangeV175(position, step.position, raw.aspect)) return null;
  return { order: step.order, position, aspect: raw.aspect };
}

/** Old route books have no journal. A present journal only accepts actual known encounters in order. */
export function readOrbitalSignalJournalV175(raw: unknown): OrbitalSignalReceiptV175[] | null {
  if (!Array.isArray(raw) || raw.length < 1 || raw.length > ORBITAL_SIGNALS_V175.length) return null;
  const journal: OrbitalSignalReceiptV175[] = [];
  for (const item of raw) {
    if (!record(item) || !exact(item, ['signalId', 'shipId', 'observations']) || !isShipId(item.shipId)) return null;
    const signal = signalById(item.signalId);
    if (!signal || journal.some(receipt => receipt.signalId === signal.id) || !Array.isArray(item.observations) ||
        item.observations.length < 1 || item.observations.length > signal.steps.length) return null;
    const observations: OrbitalSignalObservationV175[] = [];
    for (const entry of item.observations) {
      const observation = readObservation(entry, signal.steps[observations.length]);
      if (!observation) return null;
      observations.push(observation);
    }
    journal.push({ signalId: signal.id, shipId: item.shipId, observations });
  }
  return journal;
}

export function commitOrbitalSignalV175(journal: readonly OrbitalSignalReceiptV175[], systemId: string, shipId: ShipId,
  signalId: string, order: unknown): { journal: OrbitalSignalReceiptV175[]; message: string } | { message: string } {
  const signal = signalById(signalId);
  if (!signal || signal.systemId !== systemId) return { message: 'Ce signal est dans un autre système.' };
  const receipt = journal.find(entry => entry.signalId === signal.id);
  if (receipt && receipt.shipId !== shipId) return { message: 'Retrouve la coque qui a enregistré le premier relevé.' };
  const step = signal.steps[receipt?.observations.length ?? 0];
  if (!step) return { message: 'Le rapport de ce signal est déjà archivé.' };
  const observation = readObservation(order, step);
  if (!observation) return { message: 'Rejoins le repère du geste en vol avant de confirmer.' };
  const next = { signalId, shipId, observations: [...(receipt?.observations ?? []), observation] };
  return { journal: receipt ? journal.map(item => item.signalId === signalId ? next : item) : [...journal, next],
    message: next.observations.length === signal.steps.length ? signal.report : 'Relevé enregistré. Le prochain repère est visible sur la carte.' };
}
