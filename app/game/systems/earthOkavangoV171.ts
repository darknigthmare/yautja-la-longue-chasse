import { earthRealtimeOrdersV1, earthRealtimeReceiptLevelIdV1, type EarthRealtimeResultV1 } from "./earthRealtimeV1";
import { appendEarthRealtimeReceiptV1, readEarthRealtimeLedgerV1, type EarthRealtimeReceiptLedgerV1 } from "./earthRealtimeReceiptV1";
import { EARTH_CLOCK_STEP, earthExtractionClock } from "./earthExtractionWindows";
import { isEarthGiftSource } from "./earthWarriorGifts";
import { homeworldPackAdmissionM029 } from "./homeworldPackTrialM029";
import { earthPackAtHome, PACK_SITES } from "./earthPackOuting";
import type { ShipId } from "../shipCatalogue";
import type { SaveGame } from "../types";
import { CHRONICLE_RANK_IDS, getChronicleFunctions, getChronicleRank, normalizeClanChronicle } from "./clanChronicle";
import {
  advanceEarthFieldJournal, BLOODED_FIELD_ADMISSION, createEarthFieldJournal, earthFieldAdmissionBlocker,
  earthFieldContract, isEarthFieldOrder, readEarthFieldOrder, stampEarthFieldHuntRules, usesCurrentEarthHuntRules,
  type EarthFieldAdmission, type EarthFieldJournal, type EarthFieldOrder,
} from "./earthFieldJournal";
import { EARTH_ARGOS_CONTRACT_ID } from "./earthArgosEscape";
import { advanceLionSurveyV174, createLionSurveyV174, readLionSurveyOrderV174,
  type LionSurveyOrderV174, type LionSurveyViewV174 } from "./earthLionSurveyV174";
import { advanceSundarbansSurvey, sundarbansWitnessCost, createSundarbansSurvey, readSundarbansOrder,
  type SundarbansOrder, type SundarbansView } from "./earthSundarbans";
import { advancePantanalSurvey, createPantanalSurvey, readPantanalOrder,
  type PantanalOrder, type PantanalView } from "./earthPantanal";
import { firstInterstellarReceiptV173 } from "./firstInterstellarV173";
import { shipAcquisitionEligibleV89 } from "./shipAcquisitionV89";
import { shipReceiptV161 } from "./shipReceiptV161";
import { createShipFlightV87, stepShipFlightV87, type ShipFlightActionV87, type ShipFlightStateV87 } from "./shipFlightV87";

export const OKAVANGO_SECTORS_V171 = [
  { name: "Îlot de papyrus", end: 2 }, { name: "Chenaux", end: 6 }, { name: "Lisière du camp", end: 9 },
] as const;
export const OKAVANGO_ZONES_V171 = {
  papyrus: { name: "Îlot de papyrus", detail: "Dépôt abrité sur la berge basse.", x: 0, lane: 1 },
  bank: { name: "Banc du chenal", detail: "Dépôt extérieur près de la piste haute.", x: 0, lane: 0 },
} as const;
type Zone = keyof typeof OKAVANGO_ZONES_V171;
const directions = ["west", "east", "north", "south"] as const;
type Direction = typeof directions[number];
type Lane = 0 | 1;

export const OKAVANGO_TRACES_V171 = [
  { id: "tyres", name: "Traces de 4×4", x: 2, lane: 1, detail: "Les roues suivent le chenal qui rejoint le camp." },
  { id: "carcass", name: "Carcasse d’éléphant", x: 5, lane: 0, detail: "La piste de prélèvement remonte vers la rive haute." },
  { id: "cases", name: "Douilles", x: 8, lane: 1, detail: "Les derniers départs convergent vers l’île du Baobab mort." },
] as const;
type Trace = typeof OKAVANGO_TRACES_V171[number]["id"];
type TyreReading = "ford" | "levee";
type Water = "historical" | "low" | "rising" | "high";

const tyreDetours = {
  ford: { ...OKAVANGO_TRACES_V171[0], x: 4, detail: "Les roues suivent le gué en direction du camp." },
  levee: { ...OKAVANGO_TRACES_V171[0], name: "Ornières sur la levée", x: 3, lane: 0,
    detail: "Le gué recouvre la trace basse. Les ornières plus haut confirment la direction du camp." },
} as const;
const warningAfter = 5;
const highAfter = 8;

export const OKAVANGO_ORBIT_SITES_V171 = {
  papyrus: "Couvert de papyrus côté ouest. La berge s’interrompt au gué quand la crue atteint le chenal.",
  bank: "Banc en lisière de chenal. La voie haute rejoint le dépôt même quand le gué ferme.",
} as const;
const outboundRoute = { originId: "Pont personnel", relayId: "Balise de Sol", destinationId: "Fenêtre Okavango" };
const inboundRoute = { originId: "Fenêtre Okavango", relayId: "Balise de Sol", destinationId: "Pont personnel" };

type EarthSurveyVersion = 1 | 2;
export type EarthOrbitManeuverV171 = Extract<ShipFlightActionV87,
  { type: "lateral" | "align" | "speed" | "advance" | "retreat" }>;
export type EarthOrbitViewV171 = {
  stage: "outbound" | "observed" | "return" | "complete";
  flight: ShipFlightStateV87;
  scannedZone: Zone | null;
};
export type EarthOkavangoOrderV171 =
  | { kind: "choose-zone"; zone: Zone }
  | { kind: "move"; direction: Direction }
  | { kind: "insert" | "analyse" | "scan" | "extract" | "begin-orbit" | "return-orbit" | "finish-orbit" }
  | { kind: "window-insert" | "window-tick" | "window-wait" | "window-emergency" }
  | { kind: "pilot-orbit"; action: EarthOrbitManeuverV171 }
  | { kind: "scan-orbit"; zone: Zone }
  | LionSurveyOrderV174
  | SundarbansOrder
  | PantanalOrder
  | EarthFieldOrder;
export type EarthOkavangoStateV171 = {
  owner: string; hullInstanceId: string; orders: EarthOkavangoOrderV171[];
  realtimeReceiptsV1?: EarthRealtimeReceiptLedgerV1;
} & ({ version: EarthSurveyVersion } | { version: 3 | 4 | 5 | 6 | 7 | 8 | 9; surveyVersion: EarthSurveyVersion });
export type EarthOkavangoViewV171 = {
  phase: "registry" | "orbit" | "ground" | "returned";
  zone: Zone | null;
  x: number;
  lane: Lane;
  visor: "normal" | "analyse";
  traces: Trace[];
  waterSteps: number | null;
  extractionSeconds?: number;
  emergencyReturns?: number;
  tyreReading: TyreReading | null;
  orbit: EarthOrbitViewV171 | null;
  lionSurvey: LionSurveyViewV174 | null;
  sundarbans: SundarbansView | null;
  pantanal: PantanalView | null;
  field: EarthFieldJournal;
};
const initialView = (version: EarthSurveyVersion = 2): EarthOkavangoViewV171 => ({
  phase: "registry", zone: null, x: 0, lane: 1, visor: "normal", traces: [],
  waterSteps: version === 2 ? 0 : null, tyreReading: null, orbit: null, lionSurvey: null, sundarbans: null, pantanal: null,
  field: createEarthFieldJournal(),
});

type EarthSave = Pick<SaveGame, "createdAt" | "profile" | "prologue" | "shipAcquisitionV89" |
  "firstInterstellarV173" | "clanShipDocking" | "spaceRoutesV159"> & Partial<Pick<SaveGame, "homeworld">>;
export type EarthOkavangoAccessV171 =
  | { allowed: true; owner: string; hullInstanceId: string; fieldAdmission?: EarthFieldAdmission }
  | { allowed: false; reason: string };

function fieldAdmissionFor(save: EarthSave): EarthFieldAdmission {
  const chronicle = save.prologue?.chronicle;
  const rank = chronicle ? getChronicleRank(chronicle) : save.profile.rankId;
  const functionRank = getChronicleFunctions(chronicle).includes("adjutant") ? "adjutant" : "blooded";
  const evidence = chronicle ? normalizeClanChronicle(chronicle).evidence : [];
  const elderPassage = evidence.some(item => item.id === "elder-time-passage");
  const ancientPassage = evidence.some(item => item.id === "ancient-time-passage");
  return {
    ...(functionRank === "blooded" && rank === "blooded" && save.homeworld &&
      homeworldPackAdmissionM029({ ...save, homeworld: save.homeworld }) === null ? {packCandidate: true as const} : {}),
    rank: rank === "elder" || rank === "ancient" ? "elder" : rank === "elite" ? "elite" : functionRank,
    era: ancientPassage ? "E4" : elderPassage ? "E3" : "E1",
  };
}

function completedHull(save: EarthSave) {
  return firstInterstellarReceiptV173(save, save.firstInterstellarV173) ? shipReceiptV161(save).receipt : null;
}
export function earthOkavangoAccessV171(save: EarthSave, selectedShip: ShipId): EarthOkavangoAccessV171 {
  if (!shipAcquisitionEligibleV89(save)) return { allowed: false, reason: "Le Registre terrestre s’ouvre au rang Blooded acquis." };
  const hull = completedHull(save);
  if (!hull || hull.shipId !== selectedShip) {
    return { allowed: false, reason: "Ramène au pont la coque personnelle après le premier trajet (R2-M023)." };
  }
  if (save.spaceRoutesV159?.trip || (save.clanShipDocking && save.clanShipDocking.status !== "free-flight")) {
    return { allowed: false, reason: "Termine l’autre route ou le désamarrage avant de partir vers Sol." };
  }
  return { allowed: true, owner: save.createdAt, hullInstanceId: hull.instanceId, fieldAdmission: fieldAdmissionFor(save) };
}

export function earthOkavangoWaterV171(view: EarthOkavangoViewV171): Water {
  if (view.waterSteps === null) return "historical";
  if (view.waterSteps >= highAfter) return "high";
  return view.waterSteps >= warningAfter ? "rising" : "low";
}
export const earthOkavangoWalkableV171 = (x: number, lane: Lane, water: Water = "historical") =>
  Number.isInteger(x) && x >= 0 && x <= 9 &&
  (lane === 0 || x < 4 || x > 6 || water === "low" || water === "rising");
export function earthOkavangoMoveV171(view: EarthOkavangoViewV171, direction: Direction) {
  const water = earthOkavangoWaterV171(view);
  if (!earthOkavangoWalkableV171(view.x, view.lane, water) && direction !== "north") return null;
  const x = view.x + (direction === "east" ? 1 : direction === "west" ? -1 : 0);
  const lane = direction === "north" ? 0 : direction === "south" ? 1 : view.lane;
  return earthOkavangoWalkableV171(x, lane, water) && (x !== view.x || lane !== view.lane) ? { x, lane } as const : null;
}
export function earthOkavangoTraceLocationsV171(view: EarthOkavangoViewV171) {
  if (view.waterSteps === null) return OKAVANGO_TRACES_V171;
  const reading = view.tyreReading ?? (earthOkavangoWaterV171(view) === "high" ? "levee" : "ford");
  return [tyreDetours[reading], ...OKAVANGO_TRACES_V171.slice(1)];
}
export function earthOkavangoTraceAtV171(view: EarthOkavangoViewV171) {
  return earthOkavangoTraceLocationsV171(view).find(trace => trace.x === view.x && trace.lane === view.lane);
}
export function earthOkavangoAtPickup(view: EarthOkavangoViewV171) {
  if (view.phase !== "ground" || !view.zone || view.traces.length !== OKAVANGO_TRACES_V171.length) return false;
  const landing = OKAVANGO_ZONES_V171[view.zone];
  return view.x === landing.x && view.lane === landing.lane;
}
export function earthOkavangoCanExtractV171(view: EarthOkavangoViewV171) {
  return earthOkavangoAtPickup(view) && (view.extractionSeconds === undefined ||
    (!!view.zone && earthExtractionClock(view.zone, view.extractionSeconds).current >= 0));
}

function advanceOrbit(view: EarthOkavangoViewV171, orbit: EarthOrbitViewV171,
  order: EarthOkavangoOrderV171, owner: string): EarthOkavangoViewV171 | null {
  if (order.kind === "pilot-orbit") {
    if ((orbit.stage !== "outbound" && orbit.stage !== "return") || orbit.flight.phase === "locks") return null;
    const flight = stepShipFlightV87(orbit.flight, order.action, orbit.stage === "return" ? inboundRoute : outboundRoute);
    return flight.accepted && flight.changed ? { ...view, orbit: { ...orbit, flight: flight.state } } : null;
  }
  if (order.kind === "scan-orbit" && orbit.stage === "outbound" && orbit.flight.phase === "locks") {
    return { ...view, orbit: { ...orbit, stage: "observed", scannedZone: order.zone } };
  }
  if (order.kind === "return-orbit" && orbit.stage === "observed") {
    const flight = { ...createShipFlightV87(owner, "earth-okavango-orbit-return"), lateral: -3 };
    return { ...view, orbit: { ...orbit, stage: "return", flight } };
  }
  if (order.kind === "finish-orbit" && orbit.stage === "return" && orbit.flight.phase === "locks") {
    return { ...view, phase: "returned", orbit: { ...orbit, stage: "complete" } };
  }
  return null;
}

const isSurveyActive = (survey: SundarbansView | PantanalView | null) => !!survey && survey.stage !== "archived";
const atRegistryOrReturned = (view: EarthOkavangoViewV171) => view.phase === "registry" || view.phase === "returned";

export function earthPriorSurveyIds(view: EarthOkavangoViewV171): readonly string[] {
  return [
    ...(view.traces.length === OKAVANGO_TRACES_V171.length && atRegistryOrReturned(view) ? ["T-CT-01A"] : []),
    ...(view.lionSurvey?.stage === "complete" ? ["T-CT-01B"] : []),
    ...(view.sundarbans?.stage === "archived" ? ["T-CT-02A"] : []),
    ...(view.pantanal?.stage === "archived" ? ["T-CT-03A"] : []),
  ];
}
export const earthFieldAvailableAtRegistry = (view: EarthOkavangoViewV171) =>
  atRegistryOrReturned(view) && !view.field.argos.operation && !isSurveyActive(view.sundarbans) && !isSurveyActive(view.pantanal);

export function canPrepareSundarbans(view: EarthOkavangoViewV171) {
  return !view.sundarbans && !view.field.active && earthFieldAvailableAtRegistry(view);
}
export function canPreparePantanal(view: EarthOkavangoViewV171) {
  return !view.pantanal && !view.field.active && earthFieldAvailableAtRegistry(view);
}

function advance(view: EarthOkavangoViewV171, order: EarthOkavangoOrderV171, owner: string, replay = false): EarthOkavangoViewV171 | null {
  if (isEarthFieldOrder(order)) {
    if ((order.kind === "field-prepare" || (order.kind === "field-argos" && order.action.kind === "recover")) &&
        !earthFieldAvailableAtRegistry(view)) return null;
    const field = advanceEarthFieldJournal(view.field, order, earthPriorSurveyIds(view), replay);
    return field ? { ...view, field } : null;
  }
  if (view.field.active || view.field.argos.operation) return null;
  if (sundarbansOrder(order)) {
    if (order.kind === "sundarbans-prepare") {
      return canPrepareSundarbans(view) ? { ...view, sundarbans: createSundarbansSurvey() } : null;
    }
    const sundarbans = view.sundarbans && advanceSundarbansSurvey(view.sundarbans, order);
    if (!sundarbans || !view.sundarbans) return null;
    const cost = sundarbansWitnessCost(view.sundarbans, sundarbans);
    if (!cost) return { ...view, sundarbans };
    const before = view.field.indice;
    const indice = Math.max(0, Math.min(100, before + cost));
    const field = { ...view.field, indice, ...(cost < 0 ? { peakIndice: Math.max(view.field.peakIndice ?? 0, before) } : {}) };
    return { ...view, sundarbans, field };
  }
  if (pantanalOrder(order)) {
    if (order.kind === "pantanal-prepare") {
      return canPreparePantanal(view) ? { ...view, pantanal: createPantanalSurvey() } : null;
    }
    const pantanal = view.pantanal && advancePantanalSurvey(view.pantanal, order);
    return pantanal ? { ...view, pantanal } : null;
  }
  if (isSurveyActive(view.sundarbans) || isSurveyActive(view.pantanal)) return null;
  if (lionSurveyOrder(order)) {
    if (view.lionSurvey) {
      const lionSurvey = advanceLionSurveyV174(view.lionSurvey, order);
      if (!lionSurvey) return null;
      const phase = lionSurvey.stage === "complete" ? "returned" : lionSurvey.stage === "survey" ? "ground" : "orbit";
      return { ...view, phase, lionSurvey };
    }
    return order.kind === "lion-prepare" && view.phase === "returned" && view.orbit?.stage === "complete"
      ? { ...view, phase: "orbit", lionSurvey: createLionSurveyV174() } : null;
  }
  if (view.lionSurvey) return null;
  if (view.orbit) return advanceOrbit(view, view.orbit, order, owner);
  if (order.kind === "begin-orbit" && view.phase === "returned") {
    const flight = createShipFlightV87(owner, "earth-okavango-orbit-outbound");
    return { ...view, phase: "orbit", orbit: { stage: "outbound", flight, scannedZone: null } };
  }
  if (order.kind === "choose-zone") {
    if ((view.phase !== "registry" && view.phase !== "orbit") || view.zone === order.zone) return null;
    return { ...view, phase: "orbit", zone: order.zone };
  }
  if (order.kind === "insert" || order.kind === "window-insert") {
    if (view.phase !== "orbit" || !view.zone) return null;
    const { x, lane } = OKAVANGO_ZONES_V171[view.zone];
    return { ...view, phase: "ground", x, lane, ...(order.kind === "window-insert" ? { extractionSeconds: 0 } : {}) };
  }
  if (view.phase !== "ground") return null;
  if (view.zone && view.extractionSeconds !== undefined) {
    if (order.kind === "window-emergency") {
      return { ...view, phase: "registry", zone: null, x: 0, lane: 1, visor: "normal", traces: [],
        extractionSeconds: undefined, tyreReading: null, waterSteps: view.waterSteps === null ? null : 0,
        emergencyReturns: (view.emergencyReturns ?? 0) + 1 };
    }
    if (order.kind === "window-tick" || order.kind === "window-wait") {
      const current = earthExtractionClock(view.zone, view.extractionSeconds);
      if (view.extractionSeconds >= current.limit) return null;
      if (order.kind === "window-wait" && (!earthOkavangoAtPickup(view) || current.next < 0)) return null;
      const seconds = order.kind === "window-tick" ? Math.min(current.limit, view.extractionSeconds + EARTH_CLOCK_STEP) : current.starts[current.next];
      const cost = earthExtractionClock(view.zone, seconds).indexCost - current.indexCost;
      const field = cost ? { ...view.field, indice: Math.min(100, view.field.indice + cost) } : view.field;
      return { ...view, field, extractionSeconds: seconds };
    }
  }
  if (order.kind === "move") {
    const point = earthOkavangoMoveV171(view, order.direction);
    return point ? { ...view, ...point,
      waterSteps: view.waterSteps === null ? null : Math.min(highAfter, view.waterSteps + 1),
    } : null;
  }
  if (order.kind === "analyse") return { ...view, visor: view.visor === "analyse" ? "normal" : "analyse" };
  if (order.kind === "scan") {
    const trace = earthOkavangoTraceAtV171(view);
    if (view.visor !== "analyse" || !trace || view.traces.includes(trace.id)) return null;
    const tyreReading = trace.id === "tyres" && view.waterSteps !== null
      ? earthOkavangoWaterV171(view) === "high" ? "levee" : "ford" : view.tyreReading;
    return { ...view, traces: [...view.traces, trace.id], tyreReading };
  }
  if (order.kind === "extract" && earthOkavangoCanExtractV171(view)) {
    return { ...view, phase: "returned" };
  }
  return null;
}
const record = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null && !Array.isArray(value);
function orbitManeuverFrom(value: unknown): EarthOrbitManeuverV171 | null {
  if (!record(value)) return null;
  if ((value.type === "lateral" || value.type === "speed") && (value.direction === -1 || value.direction === 1)) {
    return { type: value.type, direction: value.direction };
  }
  if (value.type === "align" || value.type === "advance" || value.type === "retreat") return { type: value.type };
  return null;
}
const orbitalOrder = (order: EarthOkavangoOrderV171) => order.kind === "begin-orbit" || order.kind === "pilot-orbit" ||
  order.kind === "scan-orbit" || order.kind === "return-orbit" || order.kind === "finish-orbit";
const lionSurveyOrder = (order: EarthOkavangoOrderV171): order is LionSurveyOrderV174 => order.kind.startsWith("lion-");
const sundarbansOrder = (order: EarthOkavangoOrderV171): order is SundarbansOrder => order.kind.startsWith("sundarbans-");
const pantanalOrder = (order: EarthOkavangoOrderV171): order is PantanalOrder => order.kind.startsWith("pantanal-");
function orderFrom(value: unknown): EarthOkavangoOrderV171 | null {
  if (!record(value)) return null;
  if ((value.kind === "choose-zone" || value.kind === "scan-orbit") && (value.zone === "papyrus" || value.zone === "bank")) {
    return { kind: value.kind, zone: value.zone };
  }
  if (value.kind === "pilot-orbit") {
    const action = orbitManeuverFrom(value.action);
    return action ? { kind: "pilot-orbit", action } : null;
  }
  if (value.kind === "move" && directions.some(direction => direction === value.direction)) {
    return { kind: value.kind, direction: value.direction as Direction };
  }
  if (value.kind === "window-insert" || value.kind === "window-tick" || value.kind === "window-wait" || value.kind === "window-emergency") return { kind: value.kind };
  if (value.kind === "insert" || value.kind === "analyse" || value.kind === "scan" || value.kind === "extract" ||
      value.kind === "begin-orbit" || value.kind === "return-orbit" || value.kind === "finish-orbit") {
    return { kind: value.kind };
  }
  return readLionSurveyOrderV174(value) ?? readSundarbansOrder(value) ?? readPantanalOrder(value) ?? readEarthFieldOrder(value);
}
const startsArgosVisit = (order: EarthOkavangoOrderV171 | undefined) =>
  order?.kind === "field-prepare" && order.argosCapture === true;
const startsArgosDuel = (order: EarthOkavangoOrderV171 | undefined) =>
  order?.kind === "field-prepare" && order.argosDuel === true;
function fieldJournalVersion(previous: number | undefined, order: EarthOkavangoOrderV171 | undefined) {
  if (previous === 9 || startsArgosDuel(order)) return 9;
  return previous === 8 || startsArgosVisit(order) ? 8 : 7;
}
const maxOrders = 2048;
const maxFieldOrders = 8192;
type EarthInspectionV171 = {
  status: "valid" | "absent" | "invalid" | "future-version";
  state: EarthOkavangoStateV171 | null;
  view: EarthOkavangoViewV171;
};
export function inspectEarthOkavangoV171(value: unknown, owner: string): EarthInspectionV171 {
  const invalid = { state: null, view: initialView() };
  if (value === undefined || value === null) return { status: "absent", ...invalid };
  if (!record(value)) return { status: "invalid", ...invalid };
  if ((typeof value.version === "number" && value.version > 9) ||
      (record(value.realtimeReceiptsV1) && typeof value.realtimeReceiptsV1.version === "number" && value.realtimeReceiptsV1.version > 1)) return { status: "future-version", ...invalid };
  if ((value.version !== 1 && value.version !== 2 && value.version !== 3 && value.version !== 4 && value.version !== 5 && value.version !== 6 && value.version !== 7 && value.version !== 8 && value.version !== 9) || value.owner !== owner || !Number.isFinite(Date.parse(owner)) ||
      typeof value.hullInstanceId !== "string" || value.hullInstanceId.length < 1 || value.hullInstanceId.length > 160 ||
      !Array.isArray(value.orders) || (value.orders.length < 1 && value.realtimeReceiptsV1 === undefined) || value.orders.length > (value.version >= 7 ? maxFieldOrders : maxOrders)) {
    return { status: "invalid", ...invalid };
  }
  const receipts = value.realtimeReceiptsV1 === undefined ? undefined : readEarthRealtimeLedgerV1(value.realtimeReceiptsV1, value.orders.length);
  if (receipts === null) return { status: "invalid", ...invalid };
  const orders: EarthOkavangoOrderV171[] = [];
  // The orbital addendum replays the earlier ground survey in its recorded regime.
  const journalVersion = value.version;
  const surveyVersion = journalVersion <= 2 ? journalVersion : value.surveyVersion;
  if (surveyVersion !== 1 && surveyVersion !== 2) return { status: "invalid", ...invalid };
  let view = initialView(surveyVersion);
  let argosStarted = false;
  let argosDuelStarted = false;
  for (const raw of value.orders) {
    const order = orderFrom(raw);
    const next = order && (!orbitalOrder(order) || journalVersion >= 3)
      && (!lionSurveyOrder(order) || journalVersion >= 4)
      && (!sundarbansOrder(order) || journalVersion >= 5)
      && (!pantanalOrder(order) || journalVersion >= 6)
      && (!isEarthFieldOrder(order) || journalVersion >= 7)
      && (!startsArgosVisit(order) || journalVersion >= 8)
      && (!startsArgosDuel(order) || journalVersion === 9)
      && (!argosDuelStarted || order.kind !== "field-prepare" || order.contractId !== EARTH_ARGOS_CONTRACT_ID || startsArgosDuel(order))
      && (order.kind !== "field-argos" || argosStarted)
      && advance(view, order, owner, true);
    if (!order || !next) return { status: "invalid", ...invalid };
    orders.push(order);
    argosStarted ||= startsArgosVisit(order);
    argosDuelStarted ||= startsArgosDuel(order);
    view = next;
  }
  if (((journalVersion === 3 || journalVersion === 4) && !view.orbit) ||
      (journalVersion === 4 && !view.lionSurvey) ||
      (journalVersion === 5 && !view.sundarbans) ||
      (journalVersion === 6 && !view.pantanal) ||
      (journalVersion >= 7 && !view.field.active && !view.field.last) ||
      (journalVersion === 8 && !argosStarted) || (journalVersion === 9 && !argosDuelStarted)) return { status: "invalid", ...invalid };
  const binding = { owner, hullInstanceId: value.hullInstanceId, orders, ...(receipts ? { realtimeReceiptsV1: receipts } : {}) };
  const state: EarthOkavangoStateV171 = journalVersion >= 3
    ? { version: journalVersion as 3 | 4 | 5 | 6 | 7 | 8 | 9, surveyVersion, ...binding } : { version: surveyVersion, ...binding };
  return { status: "valid", state, view };
}
export function commitEarthOkavangoV171(value: unknown, order: EarthOkavangoOrderV171, access: EarthOkavangoAccessV171) {
  if (!access.allowed) return { accepted: false as const, reason: access.reason };
  const parsed = inspectEarthOkavangoV171(value, access.owner);
  const current = parsed.state;
  if ((parsed.status !== "valid" && parsed.status !== "absent") || (current && current.hullInstanceId !== access.hullInstanceId)) {
    return { accepted: false as const, reason: "Le relevé ne correspond pas au journal de cette coque." };
  }
  const parsedOrder = orderFrom(order);
  const tracksFisherman = parsedOrder?.kind === "sundarbans-land" || parsedOrder?.kind === "sundarbans-move" || parsedOrder?.kind === "sundarbans-wait";
  // Base cases (Sundarbans witness link, gift departure era, ARGOS duel) first;
  // every other field departure is stamped with the current hunt rules as a last resort.
  let clean = tracksFisherman && !parsed.view.sundarbans?.camera
    ? { ...parsedOrder, witnessLink: access.fieldAdmission?.era === "E4" ? "instant" as const : "local" as const }
    : parsedOrder?.kind === "field-prepare" && isEarthGiftSource(parsedOrder.contractId)
    ? stampEarthFieldHuntRules({ ...parsedOrder, departureEra: (access.fieldAdmission ?? BLOODED_FIELD_ADMISSION).era })
    : parsedOrder?.kind === "field-prepare" && parsedOrder.contractId === EARTH_ARGOS_CONTRACT_ID
    ? { ...parsedOrder, argosCapture: true as const, argosDuel: true as const } : stampEarthFieldHuntRules(parsedOrder);
  if (clean?.kind === "field-prepare") {
    const contract = earthFieldContract(clean.contractId, clean.argosDuel);
    const reason = contract && earthFieldAdmissionBlocker(contract, access.fieldAdmission ?? BLOODED_FIELD_ADMISSION);
    if (reason) return { accepted: false as const, reason };
    if (contract?.pack) {
      const trial = access.fieldAdmission?.rank === "blooded" && access.fieldAdmission.packCandidate;
      clean = {kind: "field-prepare", contractId: contract.id, ...(trial ? {packTrial: true as const} : {})};
    }
  }
  const view = clean && advance(parsed.view, clean, access.owner);
  if (!view || !clean || (current?.orders.length ?? 0) >= ((current?.version ?? 0) >= 7 || clean.kind === "field-prepare" ? maxFieldOrders : maxOrders)) {
    return { accepted: false as const, reason: "Geste indisponible à ce repère." };
  }
  const binding = { owner: access.owner, hullInstanceId: access.hullInstanceId, orders: [...(current?.orders ?? []), clean],
    ...(current?.realtimeReceiptsV1 ? { realtimeReceiptsV1: current.realtimeReceiptsV1 } : {}) };
  let state: EarthOkavangoStateV171;
  if (clean.kind === "field-prepare" || (current && current.version >= 7)) {
    const surveyVersion = current && "surveyVersion" in current ? current.surveyVersion : current?.version ?? 2;
    state = { version: fieldJournalVersion(current?.version, clean), surveyVersion, ...binding };
  } else if (clean.kind === "sundarbans-prepare" || clean.kind === "pantanal-prepare") {
    const surveyVersion = current && "surveyVersion" in current ? current.surveyVersion : current?.version ?? 2;
    const version = clean.kind === "pantanal-prepare" || current?.version === 6 ? 6 : 5;
    state = { version, surveyVersion, ...binding };
  } else if (current && "surveyVersion" in current) {
    const version = clean.kind === "lion-prepare" && current.version < 4 ? 4 : current.version;
    state = { version, surveyVersion: current.surveyVersion, ...binding };
  } else if (clean.kind === "begin-orbit" && current) {
    state = { version: 3, surveyVersion: current.version, ...binding };
  } else {
    state = { version: current?.version ?? 2, ...binding };
  }
  return { accepted: true as const, state, view };
}
export function earthOkavangoHistoryMatchesV171(save: EarthSave, state: EarthOkavangoStateV171) {
  if (state.owner !== save.createdAt || completedHull(save)?.instanceId !== state.hullInstanceId) return false;
  const admission = fieldAdmissionFor(save);
  if (admission.era !== "E4" && state.orders.some(order => sundarbansOrder(order) && order.witnessLink === "instant")) return false;
  if (state.version < 7) return true;
  return state.orders.every(order => {
    if (order.kind !== "field-prepare") return true;
    const contract = earthFieldContract(order.contractId, order.argosDuel);
    if (order.packTrial) {
      // Honor can subsequently fall. The live departure stamped the threshold;
      // the owner's completed coordination and narrative Blooded rite are durable.
      const coordination = save.homeworld?.coordinationM028;
      const rank = getChronicleRank(save.prologue?.chronicle);
      return !!contract?.pack && !!rank && CHRONICLE_RANK_IDS.indexOf(rank) >= CHRONICLE_RANK_IDS.indexOf("blooded")
        && coordination?.ownerCreatedAt === save.createdAt && coordination.phase === "returned";
    }
    return !!contract && (!order.departureEra || order.departureEra <= admission.era) &&
      !(contract.pack && admission.rank === "blooded") && earthFieldAdmissionBlocker(contract, admission) === null;
  });
}
export function earthReturnedPackProof(save: EarthSave & Pick<SaveGame, "earthV171">) {
  if (!save.earthV171) return false;
  const visit = inspectEarthOkavangoV171(save.earthV171, save.createdAt);
  if (!visit.state || !earthOkavangoHistoryMatchesV171(save, visit.state)) return false;
  return PACK_SITES.some(site => {
    const report = visit.view.field.archives[site.id];
    return report?.stage === "archived" && report.pack?.members.length === site.size && earthPackAtHome(report);
  });
}
export function earthOkavangoSuccessorV171(before: EarthOkavangoStateV171 | null | undefined, after: EarthOkavangoStateV171,
  admission: EarthFieldAdmission = BLOODED_FIELD_ADMISSION) {
  const previousReceipts = before?.realtimeReceiptsV1;
  const nextReceipts = after.realtimeReceiptsV1;
  if (JSON.stringify(previousReceipts ?? null) !== JSON.stringify(nextReceipts ?? null)) {
    const parsed = inspectEarthOkavangoV171(after, after.owner);
    const previous = inspectEarthOkavangoV171(before, after.owner);
    const receipt = nextReceipts?.recent.at(-1);
    if (parsed.status !== "valid" || (previous.status !== "valid" && previous.status !== "absent")
        || !nextReceipts || !receipt || receipt.sequence !== (previousReceipts?.nextSequence ?? 1)
        || nextReceipts.nextSequence !== receipt.sequence + 1
        || previousReceipts?.recent.some(row => row.runId === receipt.runId)
        || JSON.stringify(nextReceipts) !== JSON.stringify(appendEarthRealtimeReceiptV1(previousReceipts, receipt))
        || receipt.beforeOrders !== (before?.orders.length ?? 0) || receipt.afterOrders !== after.orders.length
        || (before && (before.owner !== after.owner || before.hullInstanceId !== after.hullInstanceId))
        || !(before?.orders ?? []).every((order, index) => JSON.stringify(order) === JSON.stringify(after.orders[index]))) return false;
    // Resolve the original terminal through the same planner as settlement,
    // then validate each ordinary step. A ledger cannot authorize extra orders.
    const terminal = JSON.parse(receipt.fingerprint) as EarthRealtimeResultV1;
    if (earthRealtimeReceiptLevelIdV1(terminal) !== receipt.levelId) return false;
    const plannedOrders = earthRealtimeOrdersV1(previous.view, terminal);
    if (!plannedOrders) return false;
    let replay: EarthOkavangoStateV171 | null | undefined = before;
    for (const order of plannedOrders) {
      const step = commitEarthOkavangoV171(replay, order, { allowed: true, owner: after.owner,
        hullInstanceId: after.hullInstanceId, fieldAdmission: admission });
      if (!step.accepted || !earthOkavangoSuccessorV171(replay, step.state, admission)) return false;
      replay = step.state;
    }
    const expected = replay ?? { version: 2, owner: after.owner, hullInstanceId: after.hullInstanceId, orders: [] };
    return JSON.stringify({ ...expected, realtimeReceiptsV1: nextReceipts }) === JSON.stringify(parsed.state);
  }
  const prior = before?.orders ?? [];
  if (after.orders.length !== prior.length + 1 || !prior.every((order, index) =>
    JSON.stringify(order) === JSON.stringify(after.orders[index]))) return false;
  const activeOrder = after.orders.at(-1);
  if (activeOrder && sundarbansOrder(activeOrder) && activeOrder.witnessLink &&
      activeOrder.witnessLink !== (admission.era === "E4" ? "instant" : "local")) return false;
  if (after.version === 7 || after.version === 8 || after.version === 9) {
    if (activeOrder?.kind === "field-prepare" && usesCurrentEarthHuntRules(activeOrder.contractId) && !activeOrder.currentHuntRules) return false;
    // A pre-correction journal can be read, but a newly appended order must obey today's surrender rule.
    if (activeOrder?.kind === "field-act" && activeOrder.command.kind === "hunt-act" && activeOrder.command.action === "finish") {
      const priorView = inspectEarthOkavangoV171(before, after.owner).view;
      if (!advance(priorView, activeOrder, after.owner)) return false;
    }
    const contract = activeOrder?.kind === "field-prepare" ? earthFieldContract(activeOrder.contractId, activeOrder.argosDuel) : null;
    if (activeOrder?.kind === "field-prepare" && contract?.pack &&
        !!activeOrder.packTrial !== (admission.rank === "blooded" && admission.packCandidate === true)) return false;
    if (activeOrder?.kind === "field-prepare" && isEarthGiftSource(activeOrder.contractId) && activeOrder.departureEra !== admission.era) return false;
    if (activeOrder?.kind === "field-prepare" && (!contract || earthFieldAdmissionBlocker(contract, admission))) return false;
    const surveyVersion = before && "surveyVersion" in before ? before.surveyVersion : before?.version ?? 2;
    const expectedVersion = fieldJournalVersion(before?.version, activeOrder);
    return after.version === expectedVersion && (!before || (before.owner === after.owner && before.hullInstanceId === after.hullInstanceId)) &&
      after.surveyVersion === surveyVersion && ((before && before.version >= 7) || activeOrder?.kind === "field-prepare");
  }
  if (before && before.version >= 7) return false;
  const startsSundarbans = activeOrder?.kind === "sundarbans-prepare";
  const startsPantanal = after.orders.at(-1)?.kind === "pantanal-prepare";
  if (!before) return after.version === 1 || after.version === 2 ||
    (after.version === 5 && after.surveyVersion === 2 && startsSundarbans) ||
    (after.version === 6 && after.surveyVersion === 2 && startsPantanal);
  if (before.owner !== after.owner || before.hullInstanceId !== after.hullInstanceId) return false;
  if (after.version === 6) {
    const surveyVersion = "surveyVersion" in before ? before.surveyVersion : before.version;
    return after.surveyVersion === surveyVersion && (before.version === 6 || startsPantanal);
  }
  if (before.version === 6) return false;
  if (after.version === 5) {
    const surveyVersion = "surveyVersion" in before ? before.surveyVersion : before.version;
    return after.surveyVersion === surveyVersion && (before.version === 5 || startsSundarbans);
  }
  if (before.version === 5) return false;
  if (before.version === 4) return after.version === 4 && after.surveyVersion === before.surveyVersion;
  if (before.version === 3) {
    if ((after.version !== 3 && after.version !== 4) || after.surveyVersion !== before.surveyVersion) return false;
    return after.version === 3 || after.orders.at(-1)?.kind === "lion-prepare";
  }
  if (after.version !== 3) return after.version === before.version;
  return after.surveyVersion === before.version && after.orders.at(-1)?.kind === "begin-orbit";
}
