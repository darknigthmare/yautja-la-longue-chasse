import type { ClanShipRoomId } from './clanShipDocking';

/** Authored clan-deck adaptation. The aviary and scout bay are original clan
 * facilities, not a claim about the displayed film ship's canonical architecture.
 * Geometry belongs to this module, never to a painted backdrop. World units
 * are independent of CSS scale and camera. */
export const CLAN_SHIP_INTERIOR_METRICS = Object.freeze({
  width: 1440,
  height: 800,
  actorRadius: 18,
  speed: 300,
  interactionReach: 64,
  maxFrameSeconds: 0.05,
  floor: Object.freeze({ x: 64, y: 490, width: 1312, height: 218 }),
});

export interface ClanShipInteriorPoint { x: number; y: number }
export interface ClanShipInteriorRect extends ClanShipInteriorPoint { width: number; height: number }
export interface ClanShipInteriorActor extends ClanShipInteriorPoint { facing: -1 | 1 }
export type ClanShipInteriorArt = 'console' | 'rack' | 'bed' | 'terminal' | 'forge' |
  'aviary-perch' | 'aviary-care-station' | 'drone-workbench' | 'drone-charge-cradle';
export interface ClanShipInteriorFixture {
  id: string;
  art: ClanShipInteriorArt;
  x: number;
  y: number;
  width: number;
  height: number;
  footprint: ClanShipInteriorRect;
}
export interface ClanShipInteriorDoor extends ClanShipInteriorPoint {
  targetRoomId: ClanShipRoomId;
  side: 'left' | 'right';
}
export interface ClanShipInteriorRoom {
  id: ClanShipRoomId;
  label: string;
  subtitle: string;
  serviceLabel: string;
  accent: string;
  servicePoint: ClanShipInteriorPoint;
  doors: readonly ClanShipInteriorDoor[];
  fixtures: readonly ClanShipInteriorFixture[];
}

export const CLAN_SHIP_INTERIOR_ROOM_ORDER: readonly ClanShipRoomId[] = [
  'hangar', 'reconnaissance', 'armurerie', 'entrainement', 'conseil', 'archives', 'trophees', 'soins', 'voliere',
];
const HISTORICAL_ROOM_ORDER: readonly ClanShipRoomId[] = [
  'hangar', 'armurerie', 'entrainement', 'conseil', 'archives', 'trophees', 'soins',
];
function doorsFor(id: ClanShipRoomId): readonly ClanShipInteriorDoor[] {
  if (id === 'voliere') return [
    { targetRoomId: 'soins', side: 'left', x: 128, y: 635 },
    { targetRoomId: 'hangar', side: 'right', x: 1312, y: 635 },
  ];
  if (id === 'reconnaissance') return [
    { targetRoomId: 'hangar', side: 'left', x: 128, y: 635 },
    { targetRoomId: 'armurerie', side: 'right', x: 1312, y: 635 },
  ];
  const index = HISTORICAL_ROOM_ORDER.indexOf(id);
  const doors: ClanShipInteriorDoor[] = [
    { targetRoomId: HISTORICAL_ROOM_ORDER[(index + HISTORICAL_ROOM_ORDER.length - 1) % HISTORICAL_ROOM_ORDER.length], side: 'left', x: 128, y: 635 },
    { targetRoomId: HISTORICAL_ROOM_ORDER[(index + 1) % HISTORICAL_ROOM_ORDER.length], side: 'right', x: 1312, y: 635 },
  ];
  // Keep the historical thresholds and paired spawns, including the medical
  // return escort at hangar x128. New rooms add passages without moving them.
  if (id === 'hangar') doors.push(
    { targetRoomId: 'voliere', side: 'left', x: 336, y: 635 },
    { targetRoomId: 'reconnaissance', side: 'right', x: 1104, y: 635 },
  );
  if (id === 'soins') doors.push({ targetRoomId: 'voliere', side: 'right', x: 1104, y: 635 });
  if (id === 'armurerie') doors.push({ targetRoomId: 'reconnaissance', side: 'left', x: 336, y: 635 });
  return doors;
}

/** Collision footprints and art sockets are authored together. A 100+ unit
 * foreground lane remains open in every room; fixture approaches stay free. */
export const CLAN_SHIP_INTERIOR_ROOMS: Readonly<Record<ClanShipRoomId, ClanShipInteriorRoom>> = {
  hangar: {
    id: 'hangar', label: 'Hangar du clan', subtitle: 'Baie d’amarrage · vaisseau personnel à quai',
    serviceLabel: 'Rejoindre le vaisseau personnel', accent: '#83e3cd', servicePoint: { x: 820, y: 650 }, doors: doorsFor('hangar'),
    fixtures: [
      { id: 'berth-console', art: 'console', x: 625, y: 575, width: 275, height: 165, footprint: { x: 515, y: 530, width: 220, height: 45 } },
      { id: 'berth-terminal', art: 'terminal', x: 1060, y: 560, width: 110, height: 210, footprint: { x: 1020, y: 525, width: 80, height: 35 } },
    ],
  },
  armurerie: {
    id: 'armurerie', label: 'Armurerie', subtitle: 'Râteliers · préparation de l’équipement',
    serviceLabel: 'Préparer l’équipement', accent: '#edba7c', servicePoint: { x: 700, y: 635 }, doors: doorsFor('armurerie'),
    fixtures: [
      { id: 'armory-rack', art: 'rack', x: 665, y: 555, width: 390, height: 215, footprint: { x: 500, y: 520, width: 330, height: 35 } },
      { id: 'armory-forge', art: 'forge', x: 1010, y: 580, width: 165, height: 245, footprint: { x: 950, y: 540, width: 120, height: 40 } },
    ],
  },
  entrainement: {
    id: 'entrainement', label: 'Cercle d’entraînement', subtitle: 'Espace de pratique · épreuves du chasseur',
    serviceLabel: 'Ouvrir l’entraînement', accent: '#e1bd81', servicePoint: { x: 1010, y: 650 }, doors: doorsFor('entrainement'),
    fixtures: [
      { id: 'training-rack', art: 'rack', x: 410, y: 565, width: 300, height: 170, footprint: { x: 280, y: 535, width: 260, height: 30 } },
      { id: 'training-station', art: 'forge', x: 1000, y: 575, width: 165, height: 245, footprint: { x: 940, y: 535, width: 120, height: 40 } },
    ],
  },
  conseil: {
    id: 'conseil', label: 'Salle du conseil', subtitle: 'Table stratégique · campagnes du clan',
    serviceLabel: 'Ouvrir la table holo de guerre du clan', accent: '#b9dc8b', servicePoint: { x: 740, y: 650 }, doors: doorsFor('conseil'),
    fixtures: [
      { id: 'council-table', art: 'console', x: 730, y: 580, width: 560, height: 325, footprint: { x: 480, y: 515, width: 500, height: 65 } },
      { id: 'council-terminal', art: 'terminal', x: 350, y: 550, width: 105, height: 205, footprint: { x: 310, y: 520, width: 80, height: 30 } },
    ],
  },
  archives: {
    id: 'archives', label: 'Archives du clan', subtitle: 'Mémoire · codex et chroniques',
    serviceLabel: 'Consulter les archives', accent: '#94ccec', servicePoint: { x: 790, y: 645 }, doors: doorsFor('archives'),
    fixtures: [
      { id: 'archive-terminal', art: 'terminal', x: 790, y: 575, width: 135, height: 265, footprint: { x: 740, y: 530, width: 100, height: 45 } },
      { id: 'archive-console', art: 'console', x: 390, y: 555, width: 265, height: 160, footprint: { x: 280, y: 520, width: 220, height: 35 } },
    ],
  },
  trophees: {
    id: 'trophees', label: 'Galerie des trophées', subtitle: 'Mémoire des chasses · atelier rituel',
    serviceLabel: 'Ouvrir l’atelier des trophées', accent: '#dcc387', servicePoint: { x: 830, y: 650 }, doors: doorsFor('trophees'),
    fixtures: [
      { id: 'trophy-workbench', art: 'console', x: 820, y: 580, width: 295, height: 175, footprint: { x: 700, y: 535, width: 240, height: 45 } },
      { id: 'trophy-catalogue', art: 'terminal', x: 400, y: 565, width: 115, height: 225, footprint: { x: 355, y: 530, width: 90, height: 35 } },
    ],
  },
  soins: {
    id: 'soins', label: 'Baie médicale', subtitle: 'Soins · récupération entre les chasses',
    serviceLabel: 'Accéder aux soins', accent: '#8ce5bd', servicePoint: { x: 740, y: 655 }, doors: doorsFor('soins'),
    // Native painted silhouettes begin below the rear patient gallery. The
    // same translation moves the physical furniture; service reach stays clear.
    fixtures: [
      { id: 'medical-bed', art: 'bed', x: 730, y: 615, width: 315, height: 175, footprint: { x: 590, y: 560, width: 280, height: 55 } },
      { id: 'medical-terminal', art: 'terminal', x: 1030, y: 700, width: 105, height: 205, footprint: { x: 990, y: 670, width: 80, height: 30 } },
    ],
  },
  voliere: {
    id: 'voliere', label: 'Volière du clan', subtitle: 'Aménagement original du clan · repos, soins et préparation des éclaireurs ailés',
    serviceLabel: 'Consulter le registre de la volière', accent: '#c6d9a1', servicePoint: { x: 740, y: 650 }, doors: doorsFor('voliere'),
    fixtures: [
      { id: 'aviary-perch-west', art: 'aviary-perch', x: 385, y: 565, width: 340, height: 330, footprint: { x: 285, y: 530, width: 200, height: 35 } },
      { id: 'aviary-care-station', art: 'aviary-care-station', x: 740, y: 580, width: 340, height: 215, footprint: { x: 600, y: 540, width: 280, height: 40 } },
      { id: 'aviary-perch-east', art: 'aviary-perch', x: 1090, y: 560, width: 280, height: 300, footprint: { x: 1010, y: 530, width: 160, height: 30 } },
    ],
  },
  reconnaissance: {
    id: 'reconnaissance', label: 'Baie de reconnaissance', subtitle: 'Aménagement original du clan · maintenance et préparation des drones',
    serviceLabel: 'Consulter l’atelier de reconnaissance', accent: '#8acfdc', servicePoint: { x: 760, y: 650 }, doors: doorsFor('reconnaissance'),
    fixtures: [
      { id: 'recon-charge-cradle', art: 'drone-charge-cradle', x: 380, y: 575, width: 260, height: 285, footprint: { x: 285, y: 535, width: 190, height: 40 } },
      { id: 'recon-workbench', art: 'drone-workbench', x: 760, y: 585, width: 400, height: 230, footprint: { x: 580, y: 540, width: 360, height: 45 } },
      { id: 'recon-reserve-cradle', art: 'drone-charge-cradle', x: 1110, y: 570, width: 220, height: 245, footprint: { x: 1035, y: 535, width: 150, height: 35 } },
    ],
  },
};

export type ClanShipSupportFacilityKindV2 = 'aviary' | 'drone-bay';
export interface ClanShipSupportFacilityObservationV2 {
  ownerCreatedAt: string;
  roomId: 'voliere' | 'reconnaissance';
  kind: ClanShipSupportFacilityKindV2;
  locationId: 'clan-ship:voliere' | 'clan-ship:reconnaissance';
  ownerDistancePx: number;
  active: boolean;
  accessible: boolean;
}
/** Fresh physical observation only. The campaign service validates its saved
 * owner, active-hunt lock and distance again before committing any action. */
export function observeClanShipSupportFacilityV2(roomId: ClanShipRoomId, actor: ClanShipInteriorPoint,
  ownerCreatedAt: string, active: boolean): ClanShipSupportFacilityObservationV2 | null {
  if (roomId !== 'voliere' && roomId !== 'reconnaissance' || !finitePoint(actor)) return null;
  const room = CLAN_SHIP_INTERIOR_ROOMS[roomId];
  return { ownerCreatedAt, roomId, kind: roomId === 'voliere' ? 'aviary' : 'drone-bay',
    locationId: roomId === 'voliere' ? 'clan-ship:voliere' : 'clan-ship:reconnaissance',
    ownerDistancePx: distance(actor, room.servicePoint), active,
    accessible: isClanShipInteriorWalkable(roomId, actor) && isClanShipInteriorSegmentWalkable(roomId, actor, room.servicePoint) };
}

/** The care attendant has a separate post to the right of the patient gallery.
 * Like the other stationary crew, this raised socket creates no floor obstacle. */
export function clanShipInteriorCrewPoint(roomId: ClanShipRoomId): ClanShipInteriorPoint {
  const room = CLAN_SHIP_INTERIOR_ROOMS[roomId];
  return { x: roomId === 'soins' ? 1160 : roomId === 'conseil' ? 1120 : Math.min(1160, room.servicePoint.x + 180), y: 500 };
}

/** Tuning for the interior camera's conversation framing. World units unless
 * noted. `crewLabelWidth` and `actorWidth` mirror the rendered talk button
 * (`.crewLabel`, 200 units) and hunter rig (122 units) so the framed span is
 * the span whose controls are reported in view. */
export const CLAN_SHIP_INTERIOR_CAMERA = Object.freeze({
  /** Horizontal anchor of the hunter in the viewport when following (0..1). */
  followAnchorX: 0.5,
  /** Vertical anchor of the hunter's feet in the viewport (0..1). */
  followAnchorY: 0.82,
  /** Rendered width of a stationary crew member's talk button. */
  crewLabelWidth: 200,
  /** Rendered width of the hunter rig. */
  actorWidth: 122,
  /** Clear space kept between each framed control and the viewport edge. */
  framingMargin: 24,
  /** Beyond interaction reach, the framing fades out over this walking
   * distance. The camera therefore only moves while the hunter moves: no
   * autonomous easing, so reduced-motion players see no extra animation. */
  framingBlendDistance: 160,
});

export interface ClanShipInteriorCameraInput {
  roomId: ClanShipRoomId;
  actor: ClanShipInteriorPoint;
  viewport: { width: number; height: number };
  /** True when at least one stationary crew member stands at this room's crew post. */
  crewPresent: boolean;
}
export interface ClanShipInteriorCamera {
  scale: number;
  /** CSS translation of the world layer, in viewport pixels. */
  x: number;
  y: number;
  /** World x placed at the follow anchor before edge clamping. */
  focusX: number;
  /** 0 = plain hunter follow, 1 = hunter and crew talk target fully framed. */
  framing: number;
}

/** Interior camera (bug fix for the 2bc8a2da8 medical spacing; the attendant
 * stays at her authored post). The camera follows the hunter. When a crew
 * member is the talk target — the hunter is within interaction reach of the
 * room's service point and crew stand at the post — the focus shifts by the
 * smallest amount that keeps both the hunter and the crew talk button inside
 * the viewport. If both cannot fit (very narrow viewports) the hunter keeps
 * priority and plain follow is used. Edge clamping is unchanged. */
export function clanShipInteriorCamera(input: ClanShipInteriorCameraInput): ClanShipInteriorCamera {
  const M = CLAN_SHIP_INTERIOR_METRICS, C = CLAN_SHIP_INTERIOR_CAMERA;
  const { width, height } = input.viewport;
  const scale = Math.max(width / M.width, height / M.height);
  let focusX = input.actor.x, framing = 0;
  if (input.crewPresent && validRoom(input.roomId) && scale > 0) {
    const room = CLAN_SHIP_INTERIOR_ROOMS[input.roomId];
    const crew = clanShipInteriorCrewPoint(input.roomId);
    const away = distance(input.actor, room.servicePoint) - M.interactionReach;
    const weight = away <= 0 ? 1 : C.framingBlendDistance > 0 ? Math.max(0, 1 - away / C.framingBlendDistance) : 0;
    const visible = width / scale;
    const left = Math.min(input.actor.x - C.actorWidth / 2, crew.x - C.crewLabelWidth / 2) - C.framingMargin;
    const right = Math.max(input.actor.x + C.actorWidth / 2, crew.x + C.crewLabelWidth / 2) + C.framingMargin;
    if (weight > 0 && right - left <= visible) {
      const anchor = visible * C.followAnchorX;
      const target = Math.min(left + anchor, Math.max(right - (visible - anchor), input.actor.x));
      focusX = input.actor.x + (target - input.actor.x) * weight;
      framing = weight;
    }
  }
  const x = Math.min(0, Math.max(width - M.width * scale, width * C.followAnchorX - focusX * scale));
  const y = Math.min(0, Math.max(height - M.height * scale, height * C.followAnchorY - input.actor.y * scale));
  return { scale, x, y, focusX, framing };
}

const finitePoint = (point: ClanShipInteriorPoint): boolean => Number.isFinite(point?.x) && Number.isFinite(point?.y);
const validRoom = (roomId: ClanShipRoomId): boolean => Object.prototype.hasOwnProperty.call(CLAN_SHIP_INTERIOR_ROOMS, roomId);
const distance = (a: ClanShipInteriorPoint, b: ClanShipInteriorPoint): number => Math.hypot(a.x - b.x, a.y - b.y);
const copyPoint = (point: ClanShipInteriorPoint): ClanShipInteriorPoint => ({ x: point.x, y: point.y });

function expanded(box: ClanShipInteriorRect, margin: number = CLAN_SHIP_INTERIOR_METRICS.actorRadius): ClanShipInteriorRect {
  return { x: box.x - margin, y: box.y - margin, width: box.width + margin * 2, height: box.height + margin * 2 };
}

/** The feet have a conservative square footprint. This same contract is used
 * for manual movement, click paths, door access and browser route assertions. */
export function isClanShipInteriorWalkable(roomId: ClanShipRoomId, point: ClanShipInteriorPoint): boolean {
  if (!validRoom(roomId) || !finitePoint(point)) return false;
  const { floor, actorRadius } = CLAN_SHIP_INTERIOR_METRICS;
  if (point.x < floor.x + actorRadius || point.x > floor.x + floor.width - actorRadius ||
      point.y < floor.y + actorRadius || point.y > floor.y + floor.height - actorRadius) return false;
  return !CLAN_SHIP_INTERIOR_ROOMS[roomId].fixtures.some(({ footprint }) => {
    const box = expanded(footprint);
    return point.x >= box.x && point.x <= box.x + box.width && point.y >= box.y && point.y <= box.y + box.height;
  });
}

function segmentHitsRect(from: ClanShipInteriorPoint, to: ClanShipInteriorPoint, box: ClanShipInteriorRect): boolean {
  let enter = 0;
  let leave = 1;
  for (const axis of ['x', 'y'] as const) {
    const low = box[axis];
    const high = low + (axis === 'x' ? box.width : box.height);
    const delta = to[axis] - from[axis];
    if (Math.abs(delta) < 1e-9) {
      if (from[axis] < low || from[axis] > high) return false;
    } else {
      const one = (low - from[axis]) / delta;
      const two = (high - from[axis]) / delta;
      enter = Math.max(enter, Math.min(one, two));
      leave = Math.min(leave, Math.max(one, two));
      if (enter > leave) return false;
    }
  }
  return true;
}

export function isClanShipInteriorSegmentWalkable(roomId: ClanShipRoomId, from: ClanShipInteriorPoint, to: ClanShipInteriorPoint): boolean {
  return isClanShipInteriorWalkable(roomId, from) && isClanShipInteriorWalkable(roomId, to) &&
    !CLAN_SHIP_INTERIOR_ROOMS[roomId].fixtures.some(({ footprint }) => segmentHitsRect(from, to, expanded(footprint)));
}

export interface ClanShipInteriorPath { points: ClanShipInteriorPoint[]; distance: number }

/** Small visibility graph around expanded fixtures. No snapping into an
 * obstacle, fixed grid corner-cutting or unbounded search. */
export function planClanShipInteriorPath(roomId: ClanShipRoomId, from: ClanShipInteriorPoint, to: ClanShipInteriorPoint): ClanShipInteriorPath | null {
  if (!isClanShipInteriorWalkable(roomId, from) || !isClanShipInteriorWalkable(roomId, to)) return null;
  if (distance(from, to) < 0.001) return { points: [copyPoint(from)], distance: 0 };
  if (isClanShipInteriorSegmentWalkable(roomId, from, to)) return { points: [copyPoint(from), copyPoint(to)], distance: distance(from, to) };
  const nodes = [copyPoint(from), copyPoint(to)];
  for (const { footprint } of CLAN_SHIP_INTERIOR_ROOMS[roomId].fixtures) {
    const box = expanded(footprint, CLAN_SHIP_INTERIOR_METRICS.actorRadius + 2);
    for (const x of [box.x, box.x + box.width]) for (const y of [box.y, box.y + box.height]) {
      if (isClanShipInteriorWalkable(roomId, { x, y })) nodes.push({ x, y });
    }
  }
  const costs = nodes.map(() => Infinity);
  const previous = nodes.map(() => -1);
  const visited = new Set<number>();
  costs[0] = 0;
  while (visited.size < nodes.length) {
    let current = -1;
    for (let i = 0; i < nodes.length; i++) {
      if (!visited.has(i) && Number.isFinite(costs[i]) && (current < 0 || costs[i] < costs[current])) current = i;
    }
    if (current < 0) return null;
    if (current === 1) break;
    visited.add(current);
    for (let next = 0; next < nodes.length; next++) {
      if (visited.has(next) || next === current || !isClanShipInteriorSegmentWalkable(roomId, nodes[current], nodes[next])) continue;
      const cost = costs[current] + distance(nodes[current], nodes[next]);
      if (cost < costs[next]) { costs[next] = cost; previous[next] = current; }
    }
  }
  if (!Number.isFinite(costs[1])) return null;
  const indices = [1];
  while (indices[0] !== 0) {
    const before = previous[indices[0]];
    if (before < 0) return null;
    indices.unshift(before);
  }
  return { points: indices.map(index => copyPoint(nodes[index])), distance: costs[1] };
}

/** Bounded, sub-stepped controller with wall sliding and normalized diagonals.
 * A resumed/background frame can never fling the actor through a fixture. */
export function stepClanShipInteriorActor(
  roomId: ClanShipRoomId, actor: ClanShipInteriorActor, direction: ClanShipInteriorPoint, elapsedSeconds: number,
): ClanShipInteriorActor {
  if (!isClanShipInteriorWalkable(roomId, actor) || !finitePoint(direction) || !Number.isFinite(elapsedSeconds) || elapsedSeconds <= 0) return actor;
  const magnitude = Math.max(1, Math.hypot(direction.x, direction.y));
  const seconds = Math.min(CLAN_SHIP_INTERIOR_METRICS.maxFrameSeconds, elapsedSeconds);
  const dx = direction.x / magnitude * CLAN_SHIP_INTERIOR_METRICS.speed * seconds;
  const dy = direction.y / magnitude * CLAN_SHIP_INTERIOR_METRICS.speed * seconds;
  const count = Math.max(1, Math.ceil(Math.max(Math.abs(dx), Math.abs(dy)) / (CLAN_SHIP_INTERIOR_METRICS.actorRadius / 2)));
  let point = { x: actor.x, y: actor.y };
  for (let i = 0; i < count; i++) {
    const both = { x: point.x + dx / count, y: point.y + dy / count };
    if (isClanShipInteriorSegmentWalkable(roomId, point, both)) point = both;
    else {
      const horizontal = { x: point.x + dx / count, y: point.y };
      if (isClanShipInteriorSegmentWalkable(roomId, point, horizontal)) point = horizontal;
      const vertical = { x: point.x, y: point.y + dy / count };
      if (isClanShipInteriorSegmentWalkable(roomId, point, vertical)) point = vertical;
    }
  }
  if (distance(actor, point) < 1e-8) return actor;
  return { ...point, facing: Math.abs(point.x - actor.x) > 0.001 ? point.x < actor.x ? -1 : 1 : actor.facing };
}

export function stepClanShipInteriorPath(
  roomId: ClanShipRoomId, actor: ClanShipInteriorActor, waypoints: readonly ClanShipInteriorPoint[], elapsedSeconds: number,
): { actor: ClanShipInteriorActor; remaining: ClanShipInteriorPoint[]; arrived: boolean; blocked: boolean } {
  const remaining = waypoints.map(copyPoint);
  let nextActor = actor;
  let seconds = Number.isFinite(elapsedSeconds) ? Math.max(0, Math.min(CLAN_SHIP_INTERIOR_METRICS.maxFrameSeconds, elapsedSeconds)) : 0;
  let blocked = !isClanShipInteriorWalkable(roomId, actor);
  while (!blocked && remaining.length && seconds > 0) {
    const target = remaining[0];
    const span = distance(nextActor, target);
    if (span <= 0.05) { remaining.shift(); continue; }
    if (!isClanShipInteriorSegmentWalkable(roomId, nextActor, target)) { blocked = true; break; }
    const time = Math.min(seconds, span / CLAN_SHIP_INTERIOR_METRICS.speed);
    const stepped = stepClanShipInteriorActor(roomId, nextActor, { x: (target.x - nextActor.x) / span, y: (target.y - nextActor.y) / span }, time);
    if (distance(nextActor, stepped) <= 1e-8) { blocked = true; break; }
    nextActor = stepped;
    seconds -= time;
    if (distance(nextActor, target) <= 0.05) remaining.shift();
  }
  return { actor: nextActor, remaining, arrived: !blocked && remaining.length === 0, blocked };
}

export function clanShipInteriorRoomRoute(from: ClanShipRoomId, to: ClanShipRoomId): ClanShipRoomId[] {
  if (!validRoom(from) || !validRoom(to)) return [];
  const queue: ClanShipRoomId[][] = [[from]];
  const seen = new Set<ClanShipRoomId>([from]);
  for (let head = 0; head < queue.length; head++) {
    const route = queue[head];
    const room = route[route.length - 1];
    if (room === to) return route;
    for (const door of CLAN_SHIP_INTERIOR_ROOMS[room].doors) {
      if (!seen.has(door.targetRoomId)) { seen.add(door.targetRoomId); queue.push([...route, door.targetRoomId]); }
    }
  }
  return [];
}

export function clanShipInteriorSpawn(roomId: ClanShipRoomId, from?: ClanShipRoomId): ClanShipInteriorActor {
  const door = validRoom(roomId) ? CLAN_SHIP_INTERIOR_ROOMS[roomId].doors.find(candidate => candidate.targetRoomId === from) : undefined;
  return { x: door?.side === 'right' ? 1200 : 240, y: 645, facing: door?.side === 'right' ? -1 : 1 };
}

export type ClanShipInteriorInteraction = { type: 'service'; point: ClanShipInteriorPoint } | { type: 'door'; point: ClanShipInteriorDoor };
export function nearbyClanShipInteriorInteraction(roomId: ClanShipRoomId, point: ClanShipInteriorPoint): ClanShipInteriorInteraction | null {
  if (!isClanShipInteriorWalkable(roomId, point)) return null;
  const room = CLAN_SHIP_INTERIOR_ROOMS[roomId];
  const candidates: ClanShipInteriorInteraction[] = [
    { type: 'service', point: room.servicePoint }, ...room.doors.map(door => ({ type: 'door' as const, point: door })),
  ];
  const nearby = candidates.filter(candidate => distance(candidate.point, point) <= CLAN_SHIP_INTERIOR_METRICS.interactionReach);
  nearby.sort((a, b) => distance(a.point, point) - distance(b.point, point));
  return nearby[0] ?? null;
}

export function canClanShipInteriorTransition(from: ClanShipRoomId, to: ClanShipRoomId, point: ClanShipInteriorPoint): boolean {
  if (!isClanShipInteriorWalkable(from, point) || !validRoom(to)) return false;
  const door = CLAN_SHIP_INTERIOR_ROOMS[from].doors.find(candidate => candidate.targetRoomId === to);
  return !!door && distance(door, point) <= CLAN_SHIP_INTERIOR_METRICS.interactionReach;
}

export interface ClanShipInteriorPadState { identity: string; ready: boolean; confirm: boolean; operations: boolean; incidents: boolean; back: boolean; start: boolean }
export interface ClanShipInteriorPadSample {
  identity: string; x: number; y: number; confirm: boolean; operations?: boolean; incidents?: boolean; back: boolean; start: boolean;
}
export const freshClanShipInteriorPad = (): ClanShipInteriorPadState => ({ identity: '', ready: false, confirm: false, operations: false, incidents: false, back: false, start: false });

/** A held pad cannot leak across boarding, doors, services or settings. Every
 * newly-owned input context first observes a complete neutral sample. */
export function stepClanShipInteriorPad(before: ClanShipInteriorPadState, sample: ClanShipInteriorPadSample | null) {
  const idle = { x: 0, y: 0, interact: false, operations: false, incidents: false, back: false, settings: false };
  if (!sample?.identity || !finitePoint(sample)) return { state: freshClanShipInteriorPad(), ...idle };
  const state = before.identity === sample.identity ? before : { ...freshClanShipInteriorPad(), identity: sample.identity };
  const neutral = Math.abs(sample.x) <= 0.2 && Math.abs(sample.y) <= 0.2 && !sample.confirm && !sample.operations && !sample.incidents && !sample.back && !sample.start;
  const next = { identity: sample.identity, ready: state.ready || neutral, confirm: sample.confirm, operations: !!sample.operations, incidents: !!sample.incidents, back: sample.back, start: sample.start };
  if (!state.ready) return { state: next, ...idle };
  const settings = sample.start && !state.start;
  const back = !settings && sample.back && !state.back;
  const incidents = !settings && !back && !!sample.incidents && !state.incidents;
  const operations = !settings && !back && !incidents && !!sample.operations && !state.operations;
  const axis = (value: number) => Math.abs(value) <= 0.2 ? 0 : Math.sign(value) * Math.min(1, (Math.abs(value) - 0.2) / 0.8);
  return { state: next, x: axis(sample.x), y: axis(sample.y), settings, back, operations, incidents, interact: !settings && !back && !operations && !incidents && sample.confirm && !state.confirm };
}
