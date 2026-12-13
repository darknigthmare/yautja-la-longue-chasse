/** The Isles V1 · the services that keep the islands running (section `services` of app/game/data/islesResidentsV1.json;
 * owner decisions of 13 December 2026, answers 31 and 44): emergency crews with their delays and what they do on the
 * scene (police, medical rescue, firefighters, plus road works and the media), regular rounds (mail, deliveries, refuse
 * collection, street sweeping), shops with their opening hours, transports that run on time, and the whole night life.
 * Durations are game minutes; hours are decimal, and an hour above 24 means after midnight of the same evening.
 * The rule of the people holds: no police on the islands without a town; rescue reaches them late, by air or by sea.
 * Pure and deterministic; the state is plain data and can be saved or sent as it is. */
import type { IslesResidentsSiteV1 } from "./islesResidentsScheduleV1";

/** One step of what a crew does on the scene. `testimony`: witnesses talk during it (notoriety event `temoignage`). */
export interface IslesServicePhaseV1 { id: string; label: string; minutes: number; testimony?: boolean }

/** One emergency service of the data. */
export interface IslesEmergencyKindV1 {
  label: string; vehicle: string; crew: Record<string, number>; stations: string[];
  delay: {base: number; perKm: number; fallbackKm: number}; units: number;
  /** Hours between which the crew goes out; always when absent. */
  hours?: [number, number];
  /** Tier of notoriety from which it bothers to come. */
  minTier?: string;
  phases: IslesServicePhaseV1[]; onHunter: string;
}

/** What an island's own service changes for one emergency service; null: nobody comes. */
export type IslesServiceAccessV1 = null | {label?: string; vehicle?: string; crew?: Record<string, number>; delayFactor?: number; delay?: {base: number; perKm: number; fallbackKm: number}};

/** A shop of the data. Windows are [open, close]; past 24 is after midnight. */
export interface IslesShopKindV1 { label: string; stamps: string[]; semaine: [number, number][]; weekend: [number, number][];
  staff: Record<string, number>; clients: Record<string, number>; peak: [number, number][] }

/** A regular round of the data. */
export interface IslesRoundKindV1 { label: string; type: string; days: number[]; from: number; to: number; stamps: string[]; stopsPerHour: number }

/** A kind of transport that keeps a timetable. */
export interface IslesTransitKindV1 { first: number; last: number; peak: [number, number][]; peakFactor: number; eveningFrom: number; eveningFactor: number; night: {everyMinutes: number} | null }

/** Something that lives at night in zones of some stamps. */
export interface IslesNightVenueV1 { label: string; stamps: string[]; hours: [number, number]; days: "tous" | "weekend"; crowd: Record<string, number>;
  weekendFactor: number; tenue: string; armed?: boolean }

/** The sections of the data this module reads (pass the whole file). */
export interface IslesServicesRulesV1 {
  calendar: {daysPerWeek: number; weekendDays: number[]};
  notoriety: {tiers: {id: string; from: number}[]};
  services: {
    emergency: {
      kinds: Record<string, IslesEmergencyKindV1>;
      onHunter: Record<string, {label: string; ends: boolean; alertRaise?: number; notoriety?: string; calls?: string[]}>;
      modifiers: {night: number; storm: number; returnMinutes: number; maxQueue: number; sameSceneMeters: number};
      access: Record<string, Record<string, IslesServiceAccessV1> | string>;
      incidents: Record<string, string[] | string>;
    };
    rounds: Record<string, IslesRoundKindV1 | string | number>;
    shops: {closeAtAlert: number; peakFactor: number; kinds: Record<string, IslesShopKindV1>};
    transit: {kinds: Record<string, IslesTransitKindV1>;
      punctuality: {onTimeSeconds: number; delayPerAlertLevel: number; stormDelay: number; suspendAtAlert: number};
      waiting: {perMinuteOffPeak: number; perMinutePeak: number; most: number; types: Record<string, number>}};
    nightlife: {from: number; to: number; weekendNights: number[]; rainFactor: number; venues: Record<string, IslesNightVenueV1>};
  };
}

/** Game time of the services: `hour` 0..24, `day` whole days since the start (day 0 is a Monday unless `weekday` says otherwise). */
export interface IslesServicesClockV1 { hour: number; day?: number; weekday?: number }

/** A call to an emergency service. `minute`: game minutes since the start. */
export interface IslesServiceCallV1 { service: string; islandId: string; x: number; z: number; minute: number }

/** What the caller knows of the island at the time of a call. `responder` is the island's service in the `people` section
 * (`police`, `armee`, `aucun`); `sites` lets the crew leave from the nearest station; `delayFactor` is the notoriety's
 * `serviceDelayFactor`; `notorietyScore` decides whether the media come. */
export interface IslesServiceContextV1 { responder: string; hour: number; night?: boolean; storm?: boolean; delayFactor?: number; notorietyScore?: number;
  sites?: readonly IslesResidentsSiteV1[] }

export type IslesDispatchStatusV1 = "attente" | "en-route" | "sur-place" | "termine" | "replie";

/** A crew on its way or at work. Minutes are game minutes since the start. */
export interface IslesDispatchV1 {
  id: number; service: string; label: string; vehicle: string; islandId: string; x: number; z: number;
  /** Who gets out of the vehicle, by type of the `people` section. */
  crew: Record<string, number>;
  calledAt: number; departAt: number; arriveAt: number;
  status: IslesDispatchStatusV1;
  /** Step being done on the scene (-1 before the arrival), when it ends, and the steps themselves. */
  phase: number; phaseEndsAt: number; phases: IslesServicePhaseV1[];
  /** What the crew does when it sees the hunter. */
  onHunter: string;
  /** Minute from which the unit can answer another call. */
  freeAt: number;
}

/** Every crew out or not yet back. */
export interface IslesServicesStateV1 { nextId: number; dispatches: IslesDispatchV1[] }

export type IslesServiceEventV1 =
  | {type: "depart"; id: number; service: string}
  | {type: "arrivee"; id: number; service: string; crew: Record<string, number>; x: number; z: number}
  /** A step starts on the scene. */
  | {type: "phase"; id: number; service: string; phase: string; label: string}
  /** A step during which witnesses talked is over. */
  | {type: "temoignage"; id: number; service: string; islandId: string}
  | {type: "fin"; id: number; service: string};

const objectOf = <T>(value: T | string | number | null | undefined): T | undefined => typeof value === "object" && value !== null ? value : undefined;
const mod = (value: number, by: number): number => ((value % by) + by) % by;

/** No crew out. */
export function createIslesServicesV1(): IslesServicesStateV1 { return {nextId: 1, dispatches: []}; }

/** The weekday (0 = Monday) of a clock, and of the evening before. */
function weekdays(rules: IslesServicesRulesV1, clock: IslesServicesClockV1): {today: number; eve: number; hour: number} {
  const week = Math.max(1, rules.calendar.daysPerWeek), absolute = (clock.day ?? 0) * 24 + clock.hour, day = Math.floor(absolute / 24);
  const today = mod((clock.weekday ?? (clock.day ?? 0)) + day - (clock.day ?? 0), week);
  return {today, eve: mod(today - 1, week), hour: absolute - day * 24};
}

const within = (windows: readonly [number, number][], hour: number): boolean => windows.some(([from, to]) => hour >= from && hour < to);

/** Calls an emergency service. The crew leaves from the nearest station of the island (or from `fallbackKm`), later at
 * night, in a storm, or when every unit of the island is busy (it then leaves when one is back), sooner on an island that
 * fears the hunter. Nobody comes where the island has no such service; a call for a scene a crew of that service is
 * already bound for returns that crew. `refused` says in French why nobody comes. Pure. */
export function islesServicesCallV1(state: IslesServicesStateV1, rules: IslesServicesRulesV1, call: IslesServiceCallV1, context: IslesServiceContextV1):
  {state: IslesServicesStateV1; dispatch: IslesDispatchV1 | null; refused: string | null} {
  const data = rules.services.emergency, kind = data.kinds[call.service];
  if (!kind) return {state, dispatch: null, refused: "Ce service n’existe pas."};
  const access = objectOf<Record<string, IslesServiceAccessV1>>(data.access[context.responder]);
  const own = access && call.service in access ? access[call.service] : undefined;
  if (own === null) return {state, dispatch: null, refused: "Aucun service de ce genre ne vient sur cette île (" + kind.label + ")."};
  if (kind.minTier) {
    const tier = rules.notoriety.tiers.find(item => item.id === kind.minTier);
    if (tier && (context.notorietyScore ?? 0) < tier.from) return {state, dispatch: null, refused: "Personne ne se déplace encore pour une simple rumeur (" + kind.label + ")."};
  }
  const active = state.dispatches.filter(item => item.service === call.service && item.islandId === call.islandId && item.freeAt > call.minute);
  const same = active.find(item => (item.status === "attente" || item.status === "en-route" || item.status === "sur-place")
    && Math.hypot(item.x - call.x, item.z - call.z) <= data.modifiers.sameSceneMeters);
  if (same) return {state, dispatch: same, refused: null};
  if (active.length - kind.units >= data.modifiers.maxQueue) return {state, dispatch: null, refused: "Toutes les équipes sont déjà prises (" + kind.label + ")."};
  const delay = own?.delay ?? kind.delay;
  const stations = (context.sites ?? []).filter(site => site.islandId === call.islandId && kind.stations.includes(site.stamp));
  const km = own?.delay || !stations.length ? delay.fallbackKm : Math.min(...stations.map(site => Math.hypot(site.x - call.x, site.z - call.z))) / 1000;
  const travel = (delay.base + delay.perKm * km) * (context.night ? data.modifiers.night : 1) * (context.storm ? data.modifiers.storm : 1)
    * (own?.delayFactor ?? 1) * (context.delayFactor ?? 1);
  // Every unit busy: the crew leaves when the first one is back.
  const busy = active.map(item => item.freeAt).sort((a, b) => a - b);
  let departAt = busy.length >= kind.units ? Math.max(call.minute, busy[busy.length - kind.units]) : call.minute;
  if (kind.hours) {
    const hour = mod(context.hour + (departAt - call.minute) / 60, 24), [from, to] = kind.hours;
    if (hour < from) departAt += (from - hour) * 60;
    else if (hour >= to) departAt += (24 - hour + from) * 60;
  }
  const arriveAt = departAt + travel, work = kind.phases.reduce((sum, phase) => sum + phase.minutes, 0);
  const dispatch: IslesDispatchV1 = {id: state.nextId, service: call.service, label: own?.label ?? kind.label, vehicle: own?.vehicle ?? kind.vehicle,
    islandId: call.islandId, x: call.x, z: call.z, crew: {...(own?.crew ?? kind.crew)}, calledAt: call.minute, departAt, arriveAt,
    status: "attente", phase: -1, phaseEndsAt: arriveAt, phases: kind.phases.map(phase => ({...phase})), onHunter: kind.onHunter,
    freeAt: arriveAt + work + data.modifiers.returnMinutes};
  return {state: {nextId: state.nextId + 1, dispatches: [...state.dispatches, dispatch]}, dispatch, refused: null};
}

/** Something happened that needs several services (`corps`, `blesse`, `incendie`, `accident`, `degats`, `apparition`):
 * each service of the data's list is called in order. Returns the crews sent and, in French, why some did not come. Pure. */
export function islesServicesIncidentV1(state: IslesServicesStateV1, rules: IslesServicesRulesV1,
  incident: {kind: string; islandId: string; x: number; z: number; minute: number}, context: IslesServiceContextV1):
  {state: IslesServicesStateV1; dispatches: IslesDispatchV1[]; refused: {service: string; reason: string}[]} {
  const list = rules.services.emergency.incidents[incident.kind], dispatches: IslesDispatchV1[] = [], refused: {service: string; reason: string}[] = [];
  let next = state;
  for (const service of Array.isArray(list) ? list : []) {
    const result = islesServicesCallV1(next, rules, {service, islandId: incident.islandId, x: incident.x, z: incident.z, minute: incident.minute}, context);
    next = result.state;
    if (result.dispatch) dispatches.push(result.dispatch);
    else if (result.refused) refused.push({service, reason: result.refused});
  }
  return {state: next, dispatches, refused};
}

/** Brings every crew to where it stands at `minute`: departure, arrival (the caller then puts the `crew` on the scene),
 * the steps on the scene one after the other, the end. Crews whose unit is back are forgotten. Pure. */
export function stepIslesServicesV1(state: IslesServicesStateV1, minute: number): {state: IslesServicesStateV1; events: IslesServiceEventV1[]} {
  const events: IslesServiceEventV1[] = [], dispatches: IslesDispatchV1[] = [];
  for (const before of state.dispatches) {
    const item = {...before};
    if (item.status === "attente" && minute >= item.departAt) { item.status = "en-route"; events.push({type: "depart", id: item.id, service: item.service}); }
    if (item.status === "en-route" && minute >= item.arriveAt) {
      item.status = "sur-place"; item.phase = 0; item.phaseEndsAt = item.arriveAt + (item.phases[0]?.minutes ?? 0);
      events.push({type: "arrivee", id: item.id, service: item.service, crew: {...item.crew}, x: item.x, z: item.z});
      if (item.phases[0]) events.push({type: "phase", id: item.id, service: item.service, phase: item.phases[0].id, label: item.phases[0].label});
    }
    while (item.status === "sur-place" && minute >= item.phaseEndsAt) {
      if (item.phases[item.phase]?.testimony) events.push({type: "temoignage", id: item.id, service: item.service, islandId: item.islandId});
      const next = item.phases[item.phase + 1];
      if (!next) { item.status = "termine"; events.push({type: "fin", id: item.id, service: item.service}); break; }
      item.phase += 1; item.phaseEndsAt += next.minutes;
      events.push({type: "phase", id: item.id, service: item.service, phase: next.id, label: next.label});
    }
    if ((item.status === "termine" || item.status === "replie") && minute >= item.freeAt) continue;
    dispatches.push(item);
  }
  return {state: {...state, dispatches}, events};
}

/** A crew on its way or at work sees the hunter. The police fight and ask for reinforcements (`alertRaise` levels);
 * rescuers, firefighters and road workers leave the scene and call the police; the media film it live (a notoriety
 * event) and leave. Returns what the caller must apply: levels of alert to add, the notoriety event, the services to
 * call. Nothing happens for a crew that is not out. Pure. */
export function islesServicesHunterSeenV1(state: IslesServicesStateV1, rules: IslesServicesRulesV1, dispatchId: number, minute: number):
  {state: IslesServicesStateV1; outcome: {behavior: string; label: string; alertRaise: number; notoriety: string | null; calls: string[]} | null} {
  const item = state.dispatches.find(dispatch => dispatch.id === dispatchId), data = rules.services.emergency;
  const behavior = item ? data.onHunter[item.onHunter] : undefined;
  if (!item || !behavior || (item.status !== "en-route" && item.status !== "sur-place")) return {state, outcome: null};
  const outcome = {behavior: item.onHunter, label: behavior.label, alertRaise: behavior.alertRaise ?? 0, notoriety: behavior.notoriety ?? null, calls: [...(behavior.calls ?? [])]};
  if (!behavior.ends) return {state, outcome};
  const left: IslesDispatchV1 = {...item, status: "replie", freeAt: minute + data.modifiers.returnMinutes};
  return {state: {...state, dispatches: state.dispatches.map(dispatch => dispatch.id === dispatchId ? left : dispatch)}, outcome};
}

/** Every crew as the screen needs it: where it goes, what it does (in French) and in how many minutes it arrives. */
export function islesServicesViewV1(state: IslesServicesStateV1, minute: number):
  {id: number; service: string; label: string; vehicle: string; status: IslesDispatchStatusV1; doing: string; etaMinutes: number; progress: number; x: number; z: number}[] {
  return state.dispatches.map(item => {
    const doing = item.status === "attente" ? "se prépare" : item.status === "en-route" ? "est en route" : item.status === "sur-place" ? item.phases[item.phase]?.label ?? "est sur place"
      : item.status === "replie" ? "a quitté les lieux" : "rentre";
    const span = Math.max(1e-6, item.arriveAt - item.departAt);
    return {id: item.id, service: item.service, label: item.label, vehicle: item.vehicle, status: item.status, doing, etaMinutes: Math.max(0, item.arriveAt - minute),
      progress: Math.min(1, Math.max(0, (minute - item.departAt) / span)), x: item.x, z: item.z};
  });
}

/** The regular rounds passing through a zone of this stamp right now: the mail, deliveries, refuse collection, street
 * sweeping, supplies, gardeners. `stop` counts the doors served since the round began (the caller maps it to the
 * households of the zone); `progress` is 0..1 through the round. Rounds stop from the alert `suspendAtAlert` on. */
export function islesServiceRoundsV1(rules: IslesServicesRulesV1, stamp: string, clock: IslesServicesClockV1, context: {alertLevel?: number} = {}):
  {id: string; label: string; type: string; progress: number; stop: number}[] {
  const rounds = rules.services.rounds, suspend = typeof rounds.suspendAtAlert === "number" ? rounds.suspendAtAlert : Infinity;
  if ((context.alertLevel ?? 0) >= suspend) return [];
  const {today, eve, hour} = weekdays(rules, clock), running: {id: string; label: string; type: string; progress: number; stop: number}[] = [];
  for (const [id, value] of Object.entries(rounds)) {
    const round = objectOf<IslesRoundKindV1>(value);
    if (!round || !round.stamps.includes(stamp)) continue;
    // A round that began yesterday evening may still be running after midnight.
    const at = round.days.includes(today) && hour >= round.from && hour < round.to ? hour
      : round.days.includes(eve) && hour + 24 >= round.from && hour + 24 < round.to ? hour + 24 : null;
    if (at === null) continue;
    running.push({id, label: round.label, type: round.type, progress: (at - round.from) / Math.max(1e-6, round.to - round.from), stop: Math.floor((at - round.from) * round.stopsPerHour)});
  }
  return running;
}

/** The shops of a zone of this stamp right now: open or closed (by the hour, or by the alert from `closeAtAlert` on),
 * busy or not, who serves and who shops (heads by type of the `people` section; nobody when closed). */
export function islesShopsV1(rules: IslesServicesRulesV1, stamp: string, clock: IslesServicesClockV1, context: {alertLevel?: number} = {}):
  {id: string; label: string; open: boolean; closedBy: "horaire" | "alerte" | null; peak: boolean; staff: Record<string, number>; clients: Record<string, number>}[] {
  const shops = rules.services.shops, {today, eve, hour} = weekdays(rules, clock), weekend = (day: number) => rules.calendar.weekendDays.includes(day);
  const list: ReturnType<typeof islesShopsV1> = [];
  for (const [id, shop] of Object.entries(shops.kinds)) {
    if (!shop.stamps.includes(stamp)) continue;
    const hours = (day: number) => weekend(day) ? shop.weekend : shop.semaine;
    const late = !within(hours(today), hour) && within(hours(eve), hour + 24), byHour = late || within(hours(today), hour);
    const alarmed = (context.alertLevel ?? 0) >= shops.closeAtAlert, open = byHour && !alarmed, peak = open && within(shop.peak, late ? hour + 24 : hour);
    const clients: Record<string, number> = {};
    if (open) for (const [type, heads] of Object.entries(shop.clients)) clients[type] = Math.round(heads * (peak ? shops.peakFactor : 1));
    list.push({id, label: shop.label, open, closedBy: open ? null : byHour ? "alerte" : "horaire", peak, staff: open ? {...shop.staff} : {}, clients});
  }
  return list;
}

/** How a line of this kind of transport runs right now: whether it runs (first and last departure, night service,
 * suspended from the alert `suspendAtAlert` on), every how many minutes (shorter at rush hour, longer in the evening),
 * how late it is (the alert and the storm), and who waits at a stop (heads by type). `everyMinutes` is the cadence of the
 * line in the living-world data. A kind without a timetable runs all day at its cadence. */
export function islesTransitServiceV1(rules: IslesServicesRulesV1, kind: string, everyMinutes: number, clock: IslesServicesClockV1, context: {alertLevel?: number; storm?: boolean} = {}):
  {running: boolean; headwayMinutes: number; delaySeconds: number; onTime: boolean; peak: boolean; waiting: Record<string, number>} {
  const transit = rules.services.transit, spec = transit.kinds[kind], {hour} = weekdays(rules, clock), level = context.alertLevel ?? 0;
  const delaySeconds = level * transit.punctuality.delayPerAlertLevel + (context.storm ? transit.punctuality.stormDelay : 0);
  let running = true, headway = everyMinutes, peak = false;
  if (spec) {
    const day = hour >= spec.first && hour < spec.last, late = hour + 24 < spec.last;
    peak = day && within(spec.peak, hour);
    if (day || late) headway = everyMinutes * (peak ? spec.peakFactor : late || hour >= spec.eveningFrom ? spec.eveningFactor : 1);
    else if (spec.night) headway = spec.night.everyMinutes;
    else running = false;
  }
  if (level >= transit.punctuality.suspendAtAlert) running = false;
  const waiting: Record<string, number> = {};
  if (running) {
    const heads = Math.min(transit.waiting.most, Math.round(headway * (peak ? transit.waiting.perMinutePeak : transit.waiting.perMinuteOffPeak)));
    const types = Object.keys(transit.waiting.types), total = types.reduce((sum, type) => sum + transit.waiting.types[type], 0);
    let left = heads;
    for (const type of types) { const share = Math.min(left, Math.round(heads * transit.waiting.types[type] / Math.max(1e-6, total))); if (share > 0) { waiting[type] = share; left -= share; } }
    if (left > 0 && types.length) waiting[types[0]] = (waiting[types[0]] ?? 0) + left;
  }
  return {running, headwayMinutes: headway, delaySeconds, onTime: delaySeconds <= transit.punctuality.onTimeSeconds, peak, waiting};
}

/** What lives at night in a zone of this stamp right now: bar terraces, the queue of a club, the last film, a night
 * market, people walking home, a fire on the beach, lamp fishing, the bakery's first batch, the night shift on the
 * quays, night rounds, the emergency night watch… with who stands there (heads by type of the `people` section) and
 * in which clothes. Fewer people go out when the island fears the hunter (`nightOutFactor`), in the rain, and nobody
 * under a curfew or from the alert `shops.closeAtAlert` on, except those on duty (`armed`). Empty by day. */
export function islesNightlifeV1(rules: IslesServicesRulesV1, stamp: string, clock: IslesServicesClockV1,
  context: {nightOutFactor?: number; curfew?: boolean; rain?: boolean; alertLevel?: number} = {}):
  {id: string; label: string; tenue: string; onDuty: boolean; counts: Record<string, number>}[] {
  const night = rules.services.nightlife, {today, eve, hour} = weekdays(rules, clock);
  const at = hour + 24 < night.to ? hour + 24 : hour, evening = at >= 24 ? eve : today;
  if (at < night.from || at >= night.to) return [];
  const weekend = night.weekendNights.includes(evening), shut = !!context.curfew || (context.alertLevel ?? 0) >= rules.services.shops.closeAtAlert;
  const alive: ReturnType<typeof islesNightlifeV1> = [];
  for (const [id, venue] of Object.entries(night.venues)) {
    if (!venue.stamps.includes(stamp) || at < venue.hours[0] || at >= venue.hours[1] || (venue.days === "weekend" && !weekend)) continue;
    const onDuty = !!venue.armed;
    const factor = (weekend ? venue.weekendFactor : 1) * (onDuty ? 1 : shut ? 0 : (context.nightOutFactor ?? 1) * (context.rain ? night.rainFactor : 1));
    const counts: Record<string, number> = {};
    for (const [type, heads] of Object.entries(venue.crowd)) { const here = Math.round(heads * factor); if (here > 0) counts[type] = here; }
    if (Object.keys(counts).length) alive.push({id, label: venue.label, tenue: venue.tenue, onDuty, counts});
  }
  return alive;
}

/** Heads by type of everything that lives at night in a zone of this stamp right now: the sum of islesNightlifeV1, in
 * the shape of a table of the `people` section (to add to the night table of the zone). */
export function islesNightCountsV1(rules: IslesServicesRulesV1, stamp: string, clock: IslesServicesClockV1,
  context: {nightOutFactor?: number; curfew?: boolean; rain?: boolean; alertLevel?: number} = {}): Record<string, number> {
  const total: Record<string, number> = {};
  for (const venue of islesNightlifeV1(rules, stamp, clock, context)) for (const [type, heads] of Object.entries(venue.counts)) total[type] = (total[type] ?? 0) + heads;
  return total;
}
