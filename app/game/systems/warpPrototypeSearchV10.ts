import {
  cancelGalaxyAutopilot, createGalaxyFlightState, engageGalaxyAutopilot, stepGalaxyFlight,
  type GalaxyFlightPoint, type GalaxyFlightState,
} from "../galaxyFlight";
import { inspectWarpPrototypeLeadV9 } from "./warpPrototypeLeadV9";

/** Original campaign sortie. This local sensor theatre is anchored to Saal;
 * its units and ticks are neither astronomical distances nor campaign years. */
export const WARP_PROTOTYPE_SEARCH_VERSION_V10 = 10 as const;
export const WARP_PROTOTYPE_SEARCH_TICK_MS_V10 = 250;
export const WARP_PROTOTYPE_SEARCH_SITE_V10 = Object.freeze({
  systemId: "system-oseris", bodyId: "belt-saal", title: "La signature dans Saal",
  background: "/game/backgrounds/v11/systems/system-oseris.webp",
  bodyImage: "/game/celestial/v10/belt-saal.webp",
});
export const WARP_PROTOTYPE_SEARCH_HISTORY_LIMIT_V10 = 8192;
const RETURN_RESERVE = 128;
const BASE = Object.freeze({ x: 12, y: 80 });
const ECHO = Object.freeze({ x: 34, y: 30 });
const BEACON = Object.freeze({ x: 62, y: 62 });
const FLIGHT_CONFIG = Object.freeze({ bounds: { minX: 4, maxX: 96, minY: 4, maxY: 96 },
  maxSpeed: 16, acceleration: 56, drag: 4, autopilotAcceleration: 40, autopilotBrake: 30,
  arrivalRadius: .25, interactionRadius: 4, stopSpeed: .04, maxDeltaMs: WARP_PROTOTYPE_SEARCH_TICK_MS_V10 });

export type WarpPrototypeSearchIntentV10 = "council" | "independent";
export type WarpPrototypeSearchTargetIdV10 = "echo" | "beacon" | "source" | "return";
export type WarpPrototypeSearchAxisV10 = -1 | 0 | 1;
export type WarpPrototypeSearchCommandV10 =
  | { type: "start"; intent: WarpPrototypeSearchIntentV10; expectedRevision: number }
  | { type: "fly"; x: WarpPrototypeSearchAxisV10; y: WarpPrototypeSearchAxisV10; ticks: 1 | 2 | 3 | 4; expectedRevision: number }
  | { type: "plot"; target: WarpPrototypeSearchTargetIdV10; expectedRevision: number }
  | { type: "brake" | "inspect-echo" | "recover-beacon" | "sample-source" | "hold-approach" | "return" | "report"; expectedRevision: number };
type WithoutRevision<T> = T extends WarpPrototypeSearchCommandV10 ? Omit<T, "expectedRevision"> : never;
export type WarpPrototypeSearchEventV10 = WithoutRevision<WarpPrototypeSearchCommandV10>;
export interface WarpPrototypeSearchContextV10 {
  ownerCreatedAt: string; hullInstanceId: string | null; leadRecord: unknown;
  currentSystemId: string | null; shipAvailable: boolean; councilAllowed: boolean; blockedReason?: string;
}
export interface WarpPrototypeSearchSampleV10 {
  tick: number; playerPosition: GalaxyFlightPoint; sourcePosition: GalaxyFlightPoint;
}
interface SearchRuntimeV10 {
  intent: WarpPrototypeSearchIntentV10; attempt: number; phase: "searching" | "returning" | "reported";
  flight: GalaxyFlightState; tick: number; echoCleared: boolean; beaconRecovered: boolean;
  sourceSamples: WarpPrototypeSearchSampleV10[]; holdRequested: boolean; holdTicks: number;
  approachHeld: boolean; approachReceipt: WarpPrototypeSearchSampleV10 | null; outcome: "complete" | "withdrawn" | null;
}
export interface WarpPrototypeSearchRecordV10 extends SearchRuntimeV10 {
  version: 10; ownerCreatedAt: string; hullInstanceId: string; sourceLeadRevision: number; sourceLeadFingerprint: string;
  revision: number; history: WarpPrototypeSearchEventV10[]; lastCommand: WarpPrototypeSearchCommandV10;
}
export type WarpPrototypeSearchInspectionV10 = {
  status: "absent" | "valid" | "future-version" | "invalid-save"; state: WarpPrototypeSearchRecordV10 | null;
};
export type WarpPrototypeSearchResultV10 =
  | { accepted: true; changed: boolean; state: WarpPrototypeSearchRecordV10; message: string }
  | { accepted: false; changed: false; state: null; message: string };

const object = (v: unknown): v is Record<string, unknown> => !!v && typeof v === "object" && !Array.isArray(v);
const exact = (v: Record<string, unknown>, fields: readonly string[]) => Object.keys(v).length === fields.length && fields.every(k => Object.hasOwn(v, k));
const integer = (v: unknown, max = WARP_PROTOTYPE_SEARCH_HISTORY_LIMIT_V10) => typeof v === "number" && Number.isSafeInteger(v) && v >= 0 && v <= max;
/** Structural equality accepts JSON object key order without sorting or
 * normalizing an absent nested field into a fabricated value. */
function same(a: unknown, b: unknown): boolean {
  if (a === b) return true;
  if (Array.isArray(a) || Array.isArray(b)) return Array.isArray(a) && Array.isArray(b) &&
    a.length === b.length && a.every((entry, index) => same(entry, b[index]));
  if (!object(a) || !object(b)) return false;
  const fields = Object.keys(a);
  return fields.length === Object.keys(b).length && fields.every(key => Object.hasOwn(b, key) && same(a[key], b[key]));
}
const clone = <T,>(v: T): T => JSON.parse(JSON.stringify(v)) as T;
// A two-entry content cache avoids replaying the same long, unchanged journal
// at every campaign guard. A cache hit still compares every field; neither an
// object identity nor its mutable nested members are trusted. Callers receive
// copies, so editing an inspected record cannot poison another inspection.
const inspectionCache = new Map<string, WarpPrototypeSearchRecordV10>();
function cachedRecord(raw: unknown): WarpPrototypeSearchRecordV10 | null {
  try {
    const key = JSON.stringify(raw), cached = inspectionCache.get(key);
    return cached && same(raw, cached) ? clone(cached) : null;
  } catch { return null; }
}
function remember(record: WarpPrototypeSearchRecordV10) {
  const key = JSON.stringify(record);
  if (key.length > 400_000) return;
  inspectionCache.delete(key); inspectionCache.set(key, clone(record));
  while (inspectionCache.size > 2) inspectionCache.delete(inspectionCache.keys().next().value!);
}
const distance = (a: GalaxyFlightPoint, b: GalaxyFlightPoint) => Math.hypot(a.x - b.x, a.y - b.y);
const speed = (s: SearchRuntimeV10) => Math.hypot(s.flight.velocity.x, s.flight.velocity.y);
const near = (s: SearchRuntimeV10, p: GalaxyFlightPoint, radius: number, limit: number) => distance(s.flight.position, p) <= radius && speed(s) <= limit;
const round = (n: number) => Math.round(n * 1_000_000) / 1_000_000;
const point = (p: GalaxyFlightPoint): GalaxyFlightPoint => ({ x: round(p.x), y: round(p.y) });
const samplesRequired = (s: SearchRuntimeV10) => s.intent === "council" ? 2 : 3;
const identified = (s: SearchRuntimeV10) => s.sourceSamples.length === samplesRequired(s);
const reject = (message: string): WarpPrototypeSearchResultV10 => ({ accepted: false, changed: false, state: null, message });

/** The source moves only when the sortie simulates a confirmed native tick. */
function sourcePosition(tick: number): GalaxyFlightPoint {
  return point({ x: 79 + 7 * Math.sin(tick * .028), y: 27 + 5 * Math.cos(tick * .021) });
}
function sourceVelocity(tick: number): GalaxyFlightPoint {
  const a = sourcePosition(Math.max(0, tick - 1)), b = sourcePosition(tick);
  return { x: (b.x - a.x) * 4, y: (b.y - a.y) * 4 };
}
function sample(s: SearchRuntimeV10): WarpPrototypeSearchSampleV10 {
  return { tick: s.tick, playerPosition: { ...s.flight.position }, sourcePosition: sourcePosition(s.tick) };
}
function canSample(s: SearchRuntimeV10) {
  const last = s.sourceSamples.at(-1);
  return s.phase === "searching" && s.beaconRecovered && !identified(s) && near(s, sourcePosition(s.tick), 7, 3) &&
    (!last || s.tick - last.tick >= 8 && distance(last.playerPosition, s.flight.position) >= 2);
}
function canHold(s: SearchRuntimeV10) {
  const velocity = sourceVelocity(s.tick);
  return s.phase === "searching" && identified(s) && distance(s.flight.position, sourcePosition(s.tick)) <= 4 &&
    Math.hypot(s.flight.velocity.x - velocity.x, s.flight.velocity.y - velocity.y) <= 2;
}
function targetPosition(s: SearchRuntimeV10, id: string | null): GalaxyFlightPoint | null {
  return id === "return" ? BASE : id === "echo" ? ECHO : id === "beacon" && s.echoCleared ? BEACON
    : id === "source" && s.beaconRecovered ? sourcePosition(s.tick) : null;
}
function initial(intent: WarpPrototypeSearchIntentV10): SearchRuntimeV10 {
  return { intent, attempt: 1, phase: "searching", flight: createGalaxyFlightState({ position: BASE, heading: 270 }), tick: 0,
    echoCleared: false, beaconRecovered: false, sourceSamples: [], holdRequested: false, holdTicks: 0,
    approachHeld: false, approachReceipt: null, outcome: null };
}
function oneTick(s: SearchRuntimeV10, x: number, y: number): SearchRuntimeV10 {
  const target = targetPosition(s, s.flight.targetId);
  let flight = stepGalaxyFlight(s.flight, { x, y }, WARP_PROTOTYPE_SEARCH_TICK_MS_V10,
    target && s.flight.targetId ? { id: s.flight.targetId, position: target } : null, FLIGHT_CONFIG);
  // Plotting a mobile contact requests continuous native course corrections.
  // The engine may stop at one sampled point; the next tick follows the source
  // again until manual input or braking explicitly cancels that course.
  if (x === 0 && y === 0 && s.flight.mode === "autopilot" && s.flight.targetId === "source")
    flight = engageGalaxyAutopilot(flight, "source");
  const next = { ...s, tick: s.tick + 1,
    flight: { ...flight, position: point(flight.position), velocity: point(flight.velocity), heading: round(flight.heading) } };
  if (next.holdRequested && !next.approachHeld) {
    next.holdTicks = canHold(next) ? next.holdTicks + 1 : 0;
    if (next.holdTicks >= 8) { next.holdTicks = 8; next.approachHeld = true; next.approachReceipt = sample(next); }
  }
  return next;
}

function readCommand(raw: unknown): WarpPrototypeSearchCommandV10 | null {
  if (!object(raw) || !integer(raw.expectedRevision)) return null;
  const expectedRevision = raw.expectedRevision as number;
  if (raw.type === "start" && exact(raw, ["type", "intent", "expectedRevision"]) && (raw.intent === "council" || raw.intent === "independent"))
    return { type: "start", intent: raw.intent, expectedRevision };
  if (raw.type === "fly" && exact(raw, ["type", "x", "y", "ticks", "expectedRevision"]) &&
      [-1, 0, 1].includes(raw.x as number) && [-1, 0, 1].includes(raw.y as number) && [1, 2, 3, 4].includes(raw.ticks as number))
    return { type: "fly", x: raw.x as WarpPrototypeSearchAxisV10, y: raw.y as WarpPrototypeSearchAxisV10, ticks: raw.ticks as 1 | 2 | 3 | 4, expectedRevision };
  if (raw.type === "plot" && exact(raw, ["type", "target", "expectedRevision"]) && ["echo", "beacon", "source", "return"].includes(raw.target as string))
    return { type: "plot", target: raw.target as WarpPrototypeSearchTargetIdV10, expectedRevision };
  if (["brake", "inspect-echo", "recover-beacon", "sample-source", "hold-approach", "return", "report"].includes(raw.type as string) && exact(raw, ["type", "expectedRevision"]))
    return { type: raw.type as "brake" | "inspect-echo" | "recover-beacon" | "sample-source" | "hold-approach" | "return" | "report", expectedRevision };
  return null;
}
function eventOf(command: WarpPrototypeSearchCommandV10): WarpPrototypeSearchEventV10 {
  const { expectedRevision: _revision, ...event } = command; void _revision; return event;
}
type Applied = { state: SearchRuntimeV10; message: string } | { message: string };
function apply(s: SearchRuntimeV10 | null, event: WarpPrototypeSearchEventV10, used: number): Applied {
  if (used >= WARP_PROTOTYPE_SEARCH_HISTORY_LIMIT_V10) return { message: "Le journal est protégé à sa limite. Aucun déplacement supplémentaire n’est inscrit." };
  const returningReserve = used >= WARP_PROTOTYPE_SEARCH_HISTORY_LIMIT_V10 - RETURN_RESERVE;
  if (returningReserve && event.type !== "return" && event.type !== "report" &&
      !(event.type === "fly" && event.x === 0 && event.y === 0 && s?.phase === "returning"))
    return { message: "Le journal réserve ses dernières manœuvres au retour. Engage le retour physique avant de rapporter le dossier." };
  if (event.type === "start") {
    if (s && (s.phase !== "reported" || s.outcome !== "withdrawn")) return { message: "Une sortie est déjà engagée ou son rapport est complet." };
    return { state: s ? { ...initial(event.intent), attempt: s.attempt + 1, tick: s.tick,
      echoCleared: s.echoCleared, beaconRecovered: s.beaconRecovered } : initial(event.intent),
    message: event.intent === "council" ? "Piste partagée avec le conseil. Son appui de comparaison ne confère aucun nouveau mandat. Rejoins le premier écho."
      : "Piste gardée pour une recherche indépendante. Trois mesures propres seront nécessaires ; aucune affiliation n’est acquise." };
  }
  if (!s || s.phase === "reported") return { message: "Ouvre ou reprends une sortie avant de piloter." };
  if (event.type === "fly" || event.type === "brake") {
    if (s.phase === "returning" && near(s, BASE, 3, 1)) return { message: "Le retour est stabilisé. Dépose le rapport de cette sortie." };
    let next: SearchRuntimeV10 = event.type === "brake" ? { ...s, flight: cancelGalaxyAutopilot(s.flight) } : s;
    if (returningReserve) next = { ...next, flight: engageGalaxyAutopilot(next.flight, "return") };
    for (let i = 0; i < (event.type === "fly" ? event.ticks : 1); i++)
      next = oneTick(next, event.type === "fly" ? event.x : 0, event.type === "fly" ? event.y : 0);
    return { state: next, message: event.type === "brake" ? "Pilotage automatique interrompu ; l’inertie diminue." : "Manœuvre de vol confirmée." };
  }
  if (event.type === "return") {
    if (s.phase === "returning" && s.flight.mode === "autopilot" && s.flight.targetId === "return") return { message: "Le retour est déjà tracé ; poursuis le vol jusqu’à l’entrée." };
    return { state: { ...s, phase: "returning", holdRequested: false, flight: engageGalaxyAutopilot(s.flight, "return") },
      message: "Cap sur le point d’entrée. La coque doit parcourir le retour avant le rapport." };
  }
  if (event.type === "report") {
    if (s.phase !== "returning" || !near(s, BASE, 3, 1)) return { message: "Rejoins le point d’entrée et ralentis avant de déposer le rapport." };
    return { state: { ...s, phase: "reported", flight: cancelGalaxyAutopilot(s.flight), outcome: s.approachHeld ? "complete" : "withdrawn" },
      message: s.approachHeld ? "Dernier contact du prototype consigné après le retour. Une prochaine approche devra réacquérir sa position ; aucun pilote ni droit d’embarquement n’est établi."
        : "Retrait rapporté. Les indices déjà relevés sont conservés ; une nouvelle sortie pourra reprendre leur recherche." };
  }
  if (event.type === "plot") {
    if (s.phase === "returning" && event.target !== "return") return { message: "Achève le retour engagé avant une autre approche." };
    if (!targetPosition(s, event.target)) return { message: "Cette cible n’a pas encore été révélée par les indices de la sortie." };
    if (s.flight.mode === "autopilot" && s.flight.targetId === event.target) return { message: "Cette approche est déjà tracée." };
    return { state: { ...s, flight: engageGalaxyAutopilot(s.flight, event.target) }, message: "Trajectoire tracée. Le pilotage reste soumis à la distance et au freinage." };
  }
  if (s.phase !== "searching") return { message: "Les capteurs de recherche sont rangés pour le retour." };
  if (event.type === "inspect-echo") {
    if (s.echoCleared || !near(s, ECHO, 5, 2)) return { message: "Approche lentement du premier écho pour en lire la réflexion." };
    return { state: { ...s, echoCleared: true }, message: "La réflexion reste fixe sur un fragment minéral. Elle ne porte pas OR-7. Le balayage distingue une balise de mémoire plus loin dans la ceinture." };
  }
  if (event.type === "recover-beacon") {
    if (!s.echoCleared || s.beaconRecovered || !near(s, BEACON, 4, 1.5)) return { message: "Repère la balise, puis stabilise la coque à portée de récupération." };
    return { state: { ...s, beaconRecovered: true }, message: "La balise rejoint le réceptacle. Sa mémoire associe OR-7 à l’empreinte de l’émetteur expérimental ; un contact mobile reste à comparer. Ce témoin n’est pas le module Warp." };
  }
  if (event.type === "sample-source") {
    if (!canSample(s)) return { message: "Rapproche-toi lentement du contact. Chaque nouveau relevé exige deux secondes de vol et un point d’observation distant de deux unités du précédent." };
    const next = { ...s, sourceSamples: [...s.sourceSamples, sample(s)] };
    return { state: next, message: identified(next)
      ? "L’émission mobile correspond à la mémoire récupérée et à OR-7 : le prototype est identifié au capteur. Aucun pilote n’a été vu."
      : "Une émission concordante est consignée. Suis la source pour la recouper depuis un autre point." };
  }
  if (event.type === "hold-approach") {
    if (s.holdRequested || s.approachHeld || !canHold(s)) return { message: "Identifie la source, rapproche-toi et égalise ta vitesse avant de maintenir l’approche." };
    return { state: { ...s, holdRequested: true, holdTicks: 0 }, message: "Maintiens la portée et la vitesse relative pendant deux secondes de vol. Une rupture de suivi recommence ce maintien." };
  }
  return { message: "Cet ordre ne correspond pas au geste attendu." };
}

function fingerprint(value: unknown): string {
  let hash = 0x811c9dc5;
  for (const c of JSON.stringify(value)) { hash ^= c.charCodeAt(0); hash = Math.imul(hash, 0x01000193) >>> 0; }
  return "or7-v9:" + hash.toString(16).padStart(8, "0");
}
function leadSource(context: Pick<WarpPrototypeSearchContextV10, "ownerCreatedAt" | "hullInstanceId" | "leadRecord">) {
  const lead = inspectWarpPrototypeLeadV9(context.leadRecord, context.ownerCreatedAt).state;
  return lead?.status === "reported" && lead.hullInstanceId === context.hullInstanceId
    ? { sourceLeadRevision: lead.revision, sourceLeadFingerprint: fingerprint(lead) } : null;
}
const RECORD_FIELDS = ["version", "ownerCreatedAt", "hullInstanceId", "sourceLeadRevision", "sourceLeadFingerprint", "revision", "history", "lastCommand",
  "intent", "attempt", "phase", "flight", "tick", "echoCleared", "beaconRecovered", "sourceSamples", "holdRequested", "holdTicks", "approachHeld", "approachReceipt", "outcome"];
function recordFor(owner: string, hull: string, source: { sourceLeadRevision: number; sourceLeadFingerprint: string },
  runtime: SearchRuntimeV10, history: WarpPrototypeSearchEventV10[], lastCommand: WarpPrototypeSearchCommandV10): WarpPrototypeSearchRecordV10 {
  return { version: 10, ownerCreatedAt: owner, hullInstanceId: hull, ...source, ...runtime,
    revision: history.length, history, lastCommand };
}
export function inspectWarpPrototypeSearchV10(raw: unknown, ownerCreatedAt: string): WarpPrototypeSearchInspectionV10 {
  if (raw === undefined || raw === null) return { status: "absent", state: null };
  const invalid: WarpPrototypeSearchInspectionV10 = { status: "invalid-save", state: null };
  if (!object(raw)) return invalid;
  if (typeof raw.version === "number" && raw.version > 10) return { status: "future-version", state: null };
  if (!exact(raw, RECORD_FIELDS) || raw.version !== 10 || raw.ownerCreatedAt !== ownerCreatedAt ||
      !/^\d{4}-\d{2}-\d{2}T/.test(ownerCreatedAt) || !Number.isFinite(Date.parse(ownerCreatedAt)) ||
      typeof raw.hullInstanceId !== "string" || !raw.hullInstanceId.length || raw.hullInstanceId.length > 160 || /[\u0000-\u001f]/.test(raw.hullInstanceId) ||
      !integer(raw.sourceLeadRevision, 1_000_000) || (raw.sourceLeadRevision as number) < 1 ||
      typeof raw.sourceLeadFingerprint !== "string" || !/^or7-v9:[0-9a-f]{8}$/.test(raw.sourceLeadFingerprint) ||
      !Array.isArray(raw.history) || !raw.history.length || raw.history.length > WARP_PROTOTYPE_SEARCH_HISTORY_LIMIT_V10 ||
      raw.revision !== raw.history.length) return invalid;
  const cached = cachedRecord(raw);
  if (cached) return { status: "valid", state: cached };
  const history: WarpPrototypeSearchEventV10[] = [];
  let runtime: SearchRuntimeV10 | null = null, last: WarpPrototypeSearchCommandV10 | null = null;
  for (const candidate of raw.history) {
    if (!object(candidate) || Object.hasOwn(candidate, "expectedRevision")) return invalid;
    const command = readCommand({ ...candidate, expectedRevision: history.length });
    if (!command) return invalid;
    const event = eventOf(command), applied = apply(runtime, event, history.length);
    if (!("state" in applied)) return invalid;
    runtime = applied.state; last = command; history.push(event);
  }
  if (!runtime || !last) return invalid;
  const result = recordFor(ownerCreatedAt, raw.hullInstanceId, {
    sourceLeadRevision: raw.sourceLeadRevision as number, sourceLeadFingerprint: raw.sourceLeadFingerprint,
  }, runtime, history, last);
  if (RECORD_FIELDS.some(field => !same(raw[field], result[field as keyof WarpPrototypeSearchRecordV10]))) return invalid;
  remember(result);
  return { status: "valid", state: result };
}

export function warpPrototypeSearchActiveV10(raw: unknown, ownerCreatedAt: string): boolean {
  const state = inspectWarpPrototypeSearchV10(raw, ownerCreatedAt).state;
  return !!state && state.phase !== "reported";
}

/** Historical reports bind to the original OR-7 dossier even after departure. */
export function warpPrototypeSearchSourceMatchesV10(raw: unknown,
  context: Pick<WarpPrototypeSearchContextV10, "ownerCreatedAt" | "hullInstanceId" | "leadRecord">): boolean {
  const inspected = inspectWarpPrototypeSearchV10(raw, context.ownerCreatedAt);
  if (inspected.status === "absent") return true;
  return !!inspected.state && sourceMatches(inspected.state, context);
}
function sourceMatches(record: WarpPrototypeSearchRecordV10,
  context: Pick<WarpPrototypeSearchContextV10, "ownerCreatedAt" | "hullInstanceId" | "leadRecord">): boolean {
  const source = leadSource(context);
  return !!source && record.ownerCreatedAt === context.ownerCreatedAt && record.hullInstanceId === context.hullInstanceId &&
    record.sourceLeadRevision === source.sourceLeadRevision && record.sourceLeadFingerprint === source.sourceLeadFingerprint;
}
export function warpPrototypeSearchAccessV10(context: WarpPrototypeSearchContextV10, record: WarpPrototypeSearchRecordV10 | null): string | null {
  if (!leadSource(context)) return "Le rapport OR-7 complet doit appartenir à ce chasseur et à cette coque.";
  if (record && !sourceMatches(record, context)) return "Cette sortie reste liée à son rapport OR-7 et à sa coque d’origine.";
  if (context.blockedReason) return context.blockedReason;
  if (record && record.phase !== "reported" && record.intent === "council" && !context.councilAllowed)
    return "L’appui du conseil ne peut pas être exercé dans la situation actuelle du chasseur. Ce relevé actif attend un contexte de service recevable.";
  if (!context.shipAvailable) return "La coque personnelle doit être disponible et désamarrée pour cette sortie.";
  if (context.currentSystemId !== WARP_PROTOTYPE_SEARCH_SITE_V10.systemId) return "Rejoins réellement le système Oseris par le registre des routes avant cette recherche.";
  return null;
}
export function actWarpPrototypeSearchV10(raw: unknown, context: WarpPrototypeSearchContextV10,
  requested: WarpPrototypeSearchCommandV10): WarpPrototypeSearchResultV10 {
  const inspection = inspectWarpPrototypeSearchV10(raw, context.ownerCreatedAt), command = readCommand(requested);
  if (inspection.status !== "absent" && inspection.status !== "valid") return reject("Le journal de cette sortie est protégé. Reprends une archive compatible sans remplacer son histoire.");
  if (!command) return reject("Cet ordre de pilotage est illisible.");
  const current = inspection.state;
  if (current && current.revision === command.expectedRevision + 1 && same(current.lastCommand, command) && sourceMatches(current, context))
    return { accepted: true, changed: false, state: current, message: "Cette manœuvre figure déjà dans le journal confirmé." };
  if ((current?.revision ?? 0) !== command.expectedRevision) return reject("La sortie a changé. Reprends le dernier journal confirmé avant de piloter.");
  const blocked = warpPrototypeSearchAccessV10(context, current);
  if (blocked) return reject(blocked);
  if (command.type === "start" && command.intent === "council" && !context.councilAllowed)
    return reject("Le conseil ne reçoit pas cette demande par son canal de service. La recherche indépendante reste un choix distinct.");
  const event = eventOf(command), applied = apply(current, event, current?.history.length ?? 0);
  if (!("state" in applied)) return reject(applied.message);
  const next = recordFor(context.ownerCreatedAt, context.hullInstanceId!, leadSource(context)!,
    applied.state, [...(current?.history ?? []), event], command);
  remember(next);
  return { accepted: true, changed: true, state: next, message: applied.message };
}
export function isWarpPrototypeSearchSuccessorV10(previous: unknown, next: unknown, context: WarpPrototypeSearchContextV10): boolean {
  if (same(previous ?? null, next ?? null)) return true;
  const before = inspectWarpPrototypeSearchV10(previous, context.ownerCreatedAt), after = inspectWarpPrototypeSearchV10(next, context.ownerCreatedAt);
  if ((before.status !== "valid" && before.status !== "absent") || after.status !== "valid" || !after.state) return false;
  const result = actWarpPrototypeSearchV10(before.state, context, after.state.lastCommand);
  return result.accepted && result.changed && same(result.state, after.state);
}

export function warpPrototypeSearchViewV10(record: WarpPrototypeSearchRecordV10 | null) {
  const s = record ?? initial("independent");
  const sourceIdentified = identified(s), atBase = near(s, BASE, 3, 1);
  const targets: { id: WarpPrototypeSearchTargetIdV10; title: string; position: GalaxyFlightPoint; kind: string; observed: boolean }[] = [
    { id: "return", title: "Point de retour", position: { ...BASE }, kind: "entry", observed: true },
    { id: "echo", title: s.echoCleared ? "Réflexion minérale écartée" : "Écho à examiner", position: { ...ECHO }, kind: "echo", observed: s.echoCleared },
  ];
  if (s.echoCleared) targets.push({ id: "beacon", title: s.beaconRecovered ? "Balise récupérée" : "Balise de mémoire", position: { ...BEACON }, kind: "beacon", observed: s.beaconRecovered });
  if (s.beaconRecovered && s.phase !== "reported") targets.push({ id: "source", title: sourceIdentified ? "Prototype OR-7 · contact capteur" : "Source mobile à recouper",
    position: sourcePosition(s.tick), kind: "unknown-contact", observed: sourceIdentified });
  const hint = !record ? "Une balise de Saal a relayé une émission proche d’OR-7. Cette nouvelle piste de campagne demande une vérification sur place."
    : s.phase === "reported" ? s.outcome === "complete" ? "Dernier contact et retour consignés. La position future du prototype devra être réacquise." : "Le retrait est consigné. Tu peux préparer une autre sortie avec les indices conservés."
      : s.phase === "returning" ? atBase ? "Coque stabilisée au point d’entrée : dépose le rapport." : "Rejoins le point d’entrée et ralentis ; le rapport attend le retour physique."
        : !s.echoCleared ? "Examine le premier écho à faible vitesse." : !s.beaconRecovered ? "Approche lentement de la balise pour ramener sa mémoire."
          : !sourceIdentified ? "Recoupe la source mobile depuis des points distincts : " + s.sourceSamples.length + "/" + samplesRequired(s) + " relevés."
            : !s.approachHeld ? "Identité capteur établie. Maintiens une approche stable pendant deux secondes ; aucun pilote n’est identifié."
              : "Approche attestée. Engage le retour avant de consigner le dernier contact.";
  return { phase: record?.phase ?? "absent", outcome: s.outcome, intent: record?.intent ?? null, attempt: s.attempt,
    flight: clone(s.flight), tick: s.tick, speed: speed(s), targets, hint, echoCleared: s.echoCleared, beaconRecovered: s.beaconRecovered,
    sourceSamples: clone(s.sourceSamples), sourceSampleCount: s.sourceSamples.length, samplesRequired: samplesRequired(s), sourceIdentified,
    holdRequested: s.holdRequested, holdTicks: s.holdTicks, holdRequired: 8, approachHeld: s.approachHeld,
    approachReceipt: clone(s.approachReceipt), atBase,
    canInspectEcho: !!record && s.phase === "searching" && !s.echoCleared && near(s, ECHO, 5, 2),
    canRecoverBeacon: !!record && s.phase === "searching" && s.echoCleared && !s.beaconRecovered && near(s, BEACON, 4, 1.5),
    canSampleSource: !!record && canSample(s), canHoldApproach: !!record && !s.holdRequested && !s.approachHeld && canHold(s),
    canReport: !!record && s.phase === "returning" && atBase,
    returnReserve: !!record && record.history.length >= WARP_PROTOTYPE_SEARCH_HISTORY_LIMIT_V10 - RETURN_RESERVE };
}
