/**
 * The Isles · Bible suite, events: the eleven random events of I-AN-43 that the archipelago does not have yet, and the
 * eleven events of the big city (Calder) with their rule of honour.
 *
 * Already in the game, not repeated here (9): `evasion-blackrock`, `eruption-ember`, `battue-hollowpine`,
 * `battue-garrigue`, `battue-tallgrass` (islesLivingWorldV1.json, `events`), `ouragan`, `mutinerie`, `cendres`,
 * `grande-roue` (islesSeasonEventsV1.json). The prison escape, the fire and the hold-up of I-AN-43 are covered by
 * `evasion-blackrock`, `cendres` and the city event `braquage`.
 *
 * Design: docs/campagne/ISLES_PRODUCTION_COMPLETE_20261121.md (I-AN-43), ISLES_ARCHIPEL_ZONES_20261128.md section 7.1
 * (events of the big city and their rules), ISLES_EXTENSION_METROPOLE_QUARANTAINE_20261122.md; numbers and choices in
 * docs/campagne/ISLES_SUITE_EVENTS_20261213.md.
 *
 * Pure and deterministic: the events of a game day come from the seed alone; whether one may start at an hour depends
 * on the injected context (weather, alert, visited islands). Children (`lyceen`, `enfant`) never appear in an event:
 * the validator refuses them, and a child hurt anyway is resolved as a fault.
 */

/** What the hunter may do to a participant. */
export type IslesSuiteEventRoleV1 =
  /** Armed, a worthy prey: taking it gives its usual honour plus the event's bonus. */
  | "prey"
  /** Unarmed or uninvolved (clients, passers-by, employees, users): killing one is a fault. */
  | "forbidden"
  /** Held by force: killing one is a fault and loses the event. */
  | "hostage"
  /** Someone the hunter can free or save: honour if saved, fault if killed. */
  | "rescue";

/** One group of people (or animals) in an event. `type` is a key of `people.types` or of the fauna. */
export interface IslesSuiteEventParticipantV1 { type: string; count: number; role: IslesSuiteEventRoleV1; label?: string }

/** When and where an event may start. */
export interface IslesSuiteEventConditionsV1 {
  /** Hours [from, to) the event may start in; `from > to` runs past midnight. */
  hours: [number, number];
  /** Weather types (islesLivingWorldV1.json) it can happen in; absent = any. */
  weather?: string[];
  /** Alert level (0 to 3) bounds of the island when it starts. */
  alertMin?: number; alertMax?: number;
  /** Only once the hunter has visited the island. */
  visited?: boolean;
}

/** What a cleared event gives, in the shape of the annex rewards (islesStoryAnnexesV2). */
export interface IslesSuiteEventRewardV1 { honor: number; components?: number; fragments?: number }

/** One event. */
export interface IslesSuiteEventV1 {
  id: string; label: string; kind: "random" | "city"; island: string; zone: string;
  /** Chance that a given game day has it. */
  chance: number;
  /** Hours it lasts once started. */
  hours: number;
  conditions: IslesSuiteEventConditionsV1;
  participants: IslesSuiteEventParticipantV1[];
  /** Rule of honour as the Bible states it (player-facing French). */
  rule: string;
  /** Extra honour for each prey taken during the event (on top of its type's honour). */
  preyBonus: number;
  /** Honour for each `rescue` participant brought out alive. */
  rescueHonor?: number;
  reward: IslesSuiteEventRewardV1;
  /** Log lines at the start and at the end. */
  start: string; end: string;
  /** Radio topic tag (islesBibleSuiteRadioV1). */
  radio: string;
}

/** Tuning shared by every event. */
export interface IslesSuiteEventsRulesV1 {
  /** Honour lost per fault (a forbidden, hostage or rescue participant killed, or any child hurt). */
  faultHonor: number;
  /** Types that may never be in an event, nor be targeted (children). */
  neverTargets: string[];
  /** At most this many events of this suite under way at once on the whole archipelago. */
  maxActive: number;
  list: IslesSuiteEventV1[];
}

/** Default data: 11 random events then 11 city events (Calder, section 7.1 of the zones). */
export const ISLES_SUITE_EVENTS_V1: IslesSuiteEventsRulesV1 = {
  faultHonor: 60,
  neverTargets: ["lyceen", "enfant"],
  maxActive: 3,
  list: [
    // I-AN-43, random events.
    {id: "trafic-attaque", label: "trafic attaqué", kind: "random", island: "shallows", zone: "10.4", chance: 0.22, hours: 3,
      conditions: {hours: [21, 3], weather: ["clair", "brouillard", "pluie"], alertMax: 1},
      participants: [{type: "contrebandier", count: 3, role: "prey"}, {type: "gangster-docks", count: 3, role: "prey"}],
      rule: "Les deux bandes sont armées : proies dignes.", preyBonus: 10, reward: {honor: 80, components: 2},
      start: "Des coups de feu au ponton des trafiquants : une bande tombe sur l'échange d'une autre.", end: "Le ponton se tait.", radio: "fusillade"},
    {id: "fusillade-dustwater", label: "fusillade à Dustwater", kind: "random", island: "redmesa", zone: "1S.3", chance: 0.2, hours: 2,
      conditions: {hours: [18, 2], alertMax: 2},
      participants: [{type: "milice", count: 3, role: "prey"}, {type: "biker", count: 3, role: "prey"}, {type: "citadin", count: 4, role: "forbidden", label: "passants"}],
      rule: "Miliciens et bikers armés : proies. Les passants : interdits.", preyBonus: 10, reward: {honor: 90},
      start: "Miliciens et bikers échangent des tirs dans la grand-rue de Dustwater.", end: "La grand-rue se vide.", radio: "fusillade"},
    {id: "animal-en-ville", label: "animal en ville", kind: "random", island: "hollowpine", zone: "2.4", chance: 0.18, hours: 3,
      conditions: {hours: [5, 9], weather: ["clair", "brouillard", "neige"]},
      participants: [{type: "puma", count: 1, role: "prey", label: "puma descendu de la montagne"}, {type: "citadin", count: 5, role: "forbidden", label: "habitants"},
        {type: "policier", count: 2, role: "forbidden", label: "policiers qui bouclent la rue"}],
      rule: "Le puma est la proie ; habitants et policiers occupés à le contenir sont interdits.", preyBonus: 30, reward: {honor: 70},
      start: "Un puma rôde entre les garages de Main Street.", end: "Le puma n'est plus en ville.", radio: "animal"},
    {id: "accident-route", label: "accident", kind: "random", island: "steelwater", zone: "5.1", chance: 0.25, hours: 2,
      conditions: {hours: [0, 24], weather: ["pluie", "orage", "brouillard"]},
      participants: [{type: "routier", count: 1, role: "rescue", label: "routier coincé dans sa cabine"}, {type: "pompier", count: 2, role: "forbidden"}],
      rule: "Personne à prendre. Le routier blessé est sans défense : le toucher est une faute ; dégager la cabine avant les pompiers rapporte de l'honneur.",
      preyBonus: 0, rescueHonor: 60, reward: {honor: 0, components: 3},
      start: "Un camion couché en travers de la route des entrepôts ; sa cargaison s'est répandue.", end: "La dépanneuse emporte l'épave.", radio: "accident"},
    {id: "braconniers-en-action", label: "braconniers en action", kind: "random", island: "tallgrass", zone: "14.1", chance: 0.3, hours: 4,
      conditions: {hours: [4, 10], weather: ["clair", "canicule"]},
      participants: [{type: "braconnier", count: 4, role: "prey"}, {type: "zebre", count: 2, role: "rescue", label: "zèbres pris au collet"}],
      rule: "Braconniers armés : proies. Libérer les bêtes prises au collet rapporte de l'honneur.", preyBonus: 15, rescueHonor: 20, reward: {honor: 100},
      start: "Des collets et un pick-up dans la savane : des braconniers relèvent leurs prises.", end: "Le pick-up repart vers la piste.", radio: "braconniers"},
    {id: "controle-de-police", label: "contrôle de police", kind: "random", island: "eastbank", zone: "6.6", chance: 0.3, hours: 3,
      conditions: {hours: [20, 2], alertMin: 1},
      participants: [{type: "policier", count: 4, role: "prey"}, {type: "conducteur", count: 3, role: "forbidden", label: "automobilistes arrêtés"}],
      rule: "Policiers armés : proies dignes, mais l'alerte monte. Les automobilistes arrêtés sont interdits. Passer sans être vu compte comme réussi.",
      preyBonus: 0, reward: {honor: 50},
      start: "Un barrage filtre la rue commerçante : la police cherche quelque chose de grand.", end: "Le barrage est levé.", radio: "police"},
    {id: "livraison-de-drogue", label: "livraison de drogue", kind: "random", island: "steelwater", zone: "5.7", chance: 0.25, hours: 2,
      conditions: {hours: [23, 4], alertMax: 1},
      participants: [{type: "cartel", count: 4, role: "prey"}, {type: "docker", count: 2, role: "forbidden", label: "dockers payés pour se taire"}],
      rule: "Les hommes du cartel sont armés : proies. Les dockers ne le sont pas : interdits.", preyBonus: 10, reward: {honor: 90, components: 1},
      start: "Un conteneur s'ouvre à l'écart des grues : une livraison du cartel.", end: "Le conteneur est refermé et plombé.", radio: "cartel"},
    {id: "noyade-coral-key", label: "noyade", kind: "random", island: "shallows", zone: "10.1", chance: 0.15, hours: 1,
      conditions: {hours: [10, 18], weather: ["clair", "canicule"]},
      participants: [{type: "requin", count: 1, role: "prey"}, {type: "touriste", count: 1, role: "rescue", label: "nageur emporté"}, {type: "touriste", count: 4, role: "forbidden", label: "baigneurs"}],
      rule: "Le requin est la proie. Ramener le nageur vivant au rivage rapporte de l'honneur ; aucun baigneur n'est une proie.",
      preyBonus: 25, rescueHonor: 70, reward: {honor: 40},
      start: "Des cris sur la plage de Coral Key : un nageur emporté au-delà du récif, un aileron derrière lui.", end: "La plage est évacuée.", radio: "noyade"},
    {id: "chasseur-en-danger", label: "chasseur en danger", kind: "random", island: "hollowpine", zone: "2.1", chance: 0.2, hours: 2,
      conditions: {hours: [6, 19]},
      participants: [{type: "ours-brun", count: 1, role: "prey"}, {type: "chasseur", count: 1, role: "rescue", label: "chasseur blessé, fusil perdu"}],
      rule: "L'ours est la proie. Le chasseur a perdu son arme et saigne : il est sans défense, l'achever est une faute.",
      preyBonus: 40, rescueHonor: 40, reward: {honor: 60},
      start: "Un coup de fusil, puis un grognement dans les pins : un chasseur a manqué son ours.", end: "La forêt retrouve son calme.", radio: "chasseur"},
    {id: "convoi-route-9", label: "convoi", kind: "random", island: "redmesa", zone: "1S.2", chance: 0.18, hours: 2,
      conditions: {hours: [1, 5], visited: true},
      participants: [{type: "militaire", count: 4, role: "prey"}, {type: "argos", count: 1, role: "prey"}, {type: "routier", count: 1, role: "forbidden", label: "chauffeur civil"}],
      rule: "Soldats et agent d'ARGOS : proies dignes. Le chauffeur civil est interdit.", preyBonus: 20, reward: {honor: 140, components: 3},
      start: "Phares éteints, trois camions bâchés remontent la Route 9 vers la zone militaire.", end: "Le convoi a passé la barrière.", radio: "convoi"},
    {id: "poursuite-bayou", label: "poursuite", kind: "random", island: "saltmarsh", zone: "12.2", chance: 0.2, hours: 1,
      conditions: {hours: [19, 3], weather: ["brouillard", "pluie", "clair"]},
      participants: [{type: "contrebandier", count: 2, role: "prey"}, {type: "douanier", count: 3, role: "prey"}],
      rule: "Contrebandiers et douaniers sont armés : proies, à prendre en mouvement.", preyBonus: 15, reward: {honor: 70},
      start: "Un hydroglisseur file dans le bayou, une vedette des douanes à ses trousses.", end: "Les moteurs se sont tus dans le marais.", radio: "poursuite"},
    // Section 7.1, events of the big city (Calder).
    {id: "dealer-de-banlieue", label: "dealer dans la rue", kind: "city", island: "calder", zone: "4.11", chance: 0.35, hours: 4,
      conditions: {hours: [20, 4]},
      participants: [{type: "gangster-hauteurs", count: 1, role: "prey", label: "dealer armé"}, {type: "citadin", count: 3, role: "forbidden", label: "clients"}],
      rule: "Le dealer armé est une proie ; ses clients non.", preyBonus: 10, reward: {honor: 50},
      start: "Un dealer tient le coin d'une rue de Richou.", end: "Le coin de rue est vide.", radio: "gang"},
    {id: "gang-vaudou", label: "gang vaudou retranché", kind: "city", island: "calder", zone: "4.6", chance: 0.2, hours: 6,
      conditions: {hours: [21, 5], visited: true},
      participants: [{type: "gangster-hauteurs", count: 8, role: "prey", label: "gang de la tour"}],
      rule: "Tous armés : proies, étage par étage.", preyBonus: 15, reward: {honor: 160, components: 2},
      start: "Le gang de la tour des Hauteurs a barricadé les étages et allumé son autel.", end: "Les barricades de la tour sont levées.", radio: "gang"},
    {id: "commissariat-sous-tension", label: "poste de police sous tension", kind: "city", island: "calder", zone: "4.5", chance: 0.2, hours: 4,
      conditions: {hours: [0, 24], alertMin: 2},
      participants: [{type: "policier", count: 6, role: "prey"}, {type: "swat", count: 2, role: "prey"}],
      rule: "Policiers armés : proies dignes, forte alerte.", preyBonus: 20, reward: {honor: 150},
      start: "Le commissariat d'Uptown est en état d'alerte : gilets, fusils, projecteurs sur le toit.", end: "Le commissariat relâche sa garde.", radio: "police"},
    {id: "braquage", label: "braquage en cours", kind: "city", island: "calder", zone: "4.1", chance: 0.18, hours: 2,
      conditions: {hours: [9, 17]},
      participants: [{type: "cartel", count: 4, role: "prey", label: "braqueurs"}, {type: "employe", count: 5, role: "hostage", label: "otages"},
        {type: "employe", count: 3, role: "forbidden", label: "employés"}],
      rule: "Braqueurs : proies ; otages et employés : interdits.", preyBonus: 15, reward: {honor: 130},
      start: "Alarme à la banque de Downtown : braquage en cours, otages dans le hall.", end: "La police entre dans la banque.", radio: "braquage"},
    {id: "ring-de-boxe", label: "jeune Yautja forcé de combattre", kind: "city", island: "calder", zone: "4.6", chance: 0.1, hours: 3,
      conditions: {hours: [22, 4], visited: true},
      participants: [{type: "gangster-hauteurs", count: 4, role: "prey", label: "organisateurs armés"}, {type: "citadin", count: 10, role: "forbidden", label: "public"},
        {type: "yautja-captif", count: 1, role: "rescue", label: "jeune Yautja enchaîné au ring"}],
      rule: "Le sauver rapporte de l'honneur ; le public est interdit. Libéré, il choisit lui-même sa sortie.",
      preyBonus: 15, rescueHonor: 150, reward: {honor: 60},
      start: "Sous les Hauteurs, la salle de boxe affiche un combat « hors catégorie » : un jeune Yautja enchaîné au ring.", end: "La salle de boxe est vide.", radio: "ring"},
    {id: "piege-owlf", label: "piège de l'OWLF", kind: "city", island: "calder", zone: "4.2", chance: 0.12, hours: 3,
      conditions: {hours: [22, 5], alertMin: 1},
      participants: [{type: "unite-tactique", count: 5, role: "prey", label: "commando de l'OWLF"}],
      rule: "Commando armé : proies.", preyBonus: 25, reward: {honor: 170, components: 2},
      start: "Le complexe de viande d'Old Harbor est trop calme : de la viande fraîche sur le quai, et personne pour la garder.", end: "Le commando de l'OWLF se replie.", radio: "owlf"},
    {id: "vente-d-armes", label: "vente d'armes entre gangs", kind: "city", island: "calder", zone: "4.8", chance: 0.25, hours: 2,
      conditions: {hours: [0, 4]},
      participants: [{type: "gangster-docks", count: 3, role: "prey"}, {type: "gangster-hauteurs", count: 3, role: "prey"}],
      rule: "Tous armés : proies.", preyBonus: 10, reward: {honor: 90, components: 1},
      start: "Deux voitures se garent dos à dos dans une ruelle de Riverside : une vente d'armes.", end: "Les voitures sont reparties.", radio: "gang"},
    {id: "punks-du-metro", label: "attaque de punks", kind: "city", island: "calder", zone: "4.10", chance: 0.25, hours: 2,
      conditions: {hours: [22, 3]},
      participants: [{type: "biker", count: 4, role: "prey", label: "punks à couteaux et chaînes"}, {type: "citadin", count: 6, role: "forbidden", label: "usagers"}],
      rule: "Punks armés d'armes blanches : proies ; usagers : interdits.", preyBonus: 5, reward: {honor: 60},
      start: "Une bande de punks prend une rame du métro en otage de sa peur.", end: "La rame repart vide.", radio: "metro"},
    {id: "otages-du-metro", label: "prise d'otages dans le métro", kind: "city", island: "calder", zone: "4.10", chance: 0.1, hours: 3,
      conditions: {hours: [0, 24], alertMax: 2},
      participants: [{type: "cartel", count: 4, role: "prey", label: "preneurs d'otages"}, {type: "citadin", count: 8, role: "hostage", label: "otages"}],
      rule: "Preneurs d'otages : proies ; un otage tué par le chasseur est une faute.", preyBonus: 20, reward: {honor: 150},
      start: "Une rame arrêtée entre deux stations : des hommes armés tiennent les voyageurs.", end: "Le courant revient dans le tunnel.", radio: "otages"},
    {id: "otages-des-bureaux", label: "prise d'otages d'employés", kind: "city", island: "calder", zone: "4.1", chance: 0.1, hours: 4,
      conditions: {hours: [8, 20], alertMax: 2},
      participants: [{type: "cartel", count: 5, role: "prey", label: "preneurs d'otages"}, {type: "employe", count: 10, role: "hostage", label: "employés retenus"}],
      rule: "Preneurs d'otages : proies ; un otage tué par le chasseur est une faute.", preyBonus: 20, reward: {honor: 160},
      start: "Un étage d'une tour de Downtown est tenu par des hommes armés ; les employés sont assis contre les vitres.", end: "Les vitres de l'étage sont éteintes.", radio: "otages"},
    {id: "poursuite-en-voiture", label: "poursuite en voiture", kind: "city", island: "calder", zone: "4.3", chance: 0.22, hours: 1,
      conditions: {hours: [0, 24], weather: ["clair", "pluie", "brouillard"]},
      participants: [{type: "gangster-docks", count: 3, role: "prey", label: "tireurs armés"}, {type: "citadin", count: 8, role: "forbidden", label: "passants"}],
      rule: "Les tireurs sont des proies ; attention aux passants.", preyBonus: 15, reward: {honor: 80},
      start: "Une berline traverse Midtown à contresens, des tireurs aux fenêtres.", end: "La berline a disparu.", radio: "poursuite"},
  ],
};

/** Context read when an event may start, and when the list is drawn. */
export interface IslesSuiteEventContextV1 {
  /** Weather of each island now (islesLivingWorldV1.json types). */
  weather: (island: string) => string;
  /** Alert level 0 to 3 of each island now. */
  alert: (island: string) => number;
  /** Islands the hunter has set foot on. */
  visited: string[];
}

/** An event under way. `from`/`to` are game hours since the start of the game clock. */
export interface IslesSuiteActiveEventV1 { event: IslesSuiteEventV1; from: number; to: number }

function hash(a: number, b: number, c: number): number {
  let h = Math.imul(a ^ 0x5bd1e995, 0x85ebca6b) ^ Math.imul(b + 0x1b873593, 0xc2b2ae35) ^ Math.imul(c + 0x27d4eb2f, 0x165667b1);
  h ^= h >>> 15; h = Math.imul(h, 0x2c1b3c6d); h ^= h >>> 12; h = Math.imul(h, 0x297a2d39); h ^= h >>> 15;
  return (h >>> 0) / 4294967296;
}

/** Whether `event` is drawn for game day `day` (deterministic from the seed and the event's index). */
export function islesSuiteEventDrawnV1(event: IslesSuiteEventV1, index: number, day: number, seed: number): boolean {
  return hash(seed, day, index * 104729 + 31) < event.chance;
}

/** Hour of the day a drawn event starts: inside its `conditions.hours` window, from the seed. */
export function islesSuiteEventStartHourV1(event: IslesSuiteEventV1, index: number, day: number, seed: number): number {
  const [from, to] = event.conditions.hours, span = from <= to ? to - from : 24 - from + to;
  return (from + Math.floor(hash(seed, day, index * 104729 + 977) * Math.max(1, span))) % 24;
}

/** Whether the conditions of an event hold now (weather, alert, visited), the hour aside. */
export function islesSuiteEventConditionsHoldV1(event: IslesSuiteEventV1, ctx: IslesSuiteEventContextV1): boolean {
  const c = event.conditions, alert = ctx.alert(event.island);
  if (c.weather && !c.weather.includes(ctx.weather(event.island))) return false;
  if (c.alertMin !== undefined && alert < c.alertMin) return false;
  if (c.alertMax !== undefined && alert > c.alertMax) return false;
  return !(c.visited && !ctx.visited.includes(event.island));
}

/**
 * Events under way at `hours` game hours. A drawn event starts at its start hour only if its conditions hold at that
 * moment (tested with the context of now: call at least once per game hour so a start is not missed; the result is
 * stable while the context is). At most `maxActive` run together, first in data order.
 */
export function islesSuiteActiveEventsV1(rules: IslesSuiteEventsRulesV1, seed: number, hours: number, ctx: IslesSuiteEventContextV1): IslesSuiteActiveEventV1[] {
  const day = Math.floor(hours / 24), out: IslesSuiteActiveEventV1[] = [];
  rules.list.forEach((event, index) => {
    if (out.length >= rules.maxActive) return;
    for (const d of [day, day - 1]) {
      if (d < 0 || !islesSuiteEventDrawnV1(event, index, d, seed)) continue;
      const from = d * 24 + islesSuiteEventStartHourV1(event, index, d, seed), to = from + event.hours;
      if (hours >= from && hours < to && islesSuiteEventConditionsHoldV1(event, ctx)) { out.push({event, from, to}); return; }
    }
  });
  return out;
}

/** Log lines when the set of events changes (start and end lines). */
export function islesSuiteEventsLogV1(before: IslesSuiteActiveEventV1[], after: IslesSuiteActiveEventV1[]): string[] {
  const key = (a: IslesSuiteActiveEventV1) => a.event.id + "@" + a.from;
  const was = new Set(before.map(key)), is = new Set(after.map(key));
  return [...before.filter(a => !is.has(key(a))).map(a => a.event.end), ...after.filter(a => !was.has(key(a))).map(a => a.event.start)];
}

/** Role of a person of `type` in an event, or `null` if the type is not part of it (then usual rules apply). */
export function islesSuiteEventRoleOfV1(event: IslesSuiteEventV1, type: string): IslesSuiteEventRoleV1 | null {
  // A type may appear twice (hostages and employees): the strictest role wins.
  const order: IslesSuiteEventRoleV1[] = ["hostage", "rescue", "forbidden", "prey"];
  const roles = event.participants.filter(p => p.type === type).map(p => p.role);
  return order.find(r => roles.includes(r)) ?? null;
}

/** Whether the hunter may target a person of `type` during the event (children never). */
export function islesSuiteEventTargetableV1(rules: IslesSuiteEventsRulesV1, event: IslesSuiteEventV1, type: string): boolean {
  if (rules.neverTargets.includes(type)) return false;
  return islesSuiteEventRoleOfV1(event, type) === "prey";
}

/** What happened during an event, reported by the game when it ends or the hunter leaves it. */
export interface IslesSuiteEventReportV1 {
  /** Kills by the hunter during the event, by type. For `employe` and other doubled types, pass `hostages` separately. */
  killed: Record<string, number>;
  /** Hostages killed by the hunter (types listed twice, like `employe` in the bank). */
  hostagesKilled?: number;
  /** `rescue` participants brought out alive. */
  rescued: number;
  /** `cleared`: every prey taken or fled, or the hunter passed unseen (police control). */
  cleared: boolean;
}

/** Honour outcome of an event. */
export interface IslesSuiteEventOutcomeV1 {
  honor: number; faults: number; failed: boolean; reward: IslesSuiteEventRewardV1 | null;
  /** Player-facing French line for the log. */
  note: string;
}

/**
 * Applies the event's rule of honour. Each prey adds `honorOf(type)` (the type's usual honour, injected) and the event's
 * `preyBonus`; each forbidden, hostage or rescue participant killed, and any child hurt, is a fault (−`faultHonor`); a
 * hostage killed fails the event; each rescue adds `rescueHonor`. The reward is given only when cleared without fault.
 */
export function islesSuiteEventResolveV1(rules: IslesSuiteEventsRulesV1, event: IslesSuiteEventV1, report: IslesSuiteEventReportV1, honorOf: (type: string) => number): IslesSuiteEventOutcomeV1 {
  let honor = 0, faults = 0, failed = false;
  for (const [type, n] of Object.entries(report.killed)) {
    if (n <= 0) continue;
    if (rules.neverTargets.includes(type)) { faults += n; continue; }
    const role = islesSuiteEventRoleOfV1(event, type);
    if (role === "prey") honor += n * (honorOf(type) + event.preyBonus);
    else if (role === "hostage") { faults += n; failed = true; }
    else if (role) faults += n;
  }
  if (report.hostagesKilled && report.hostagesKilled > 0) { faults += report.hostagesKilled; failed = true; }
  const rescueMax = event.participants.filter(p => p.role === "rescue").reduce((s, p) => s + p.count, 0);
  honor += Math.min(report.rescued, rescueMax) * (event.rescueHonor ?? 0);
  honor -= faults * rules.faultHonor;
  const reward = report.cleared && faults === 0 && !failed ? event.reward : null;
  if (reward) honor += reward.honor;
  const note = failed ? event.label + " : un otage est tombé sous vos coups. Faute." :
    faults ? event.label + " : " + faults + " faute" + (faults > 1 ? "s" : "") + " ; " + event.rule :
      reward ? event.label + " : réglé selon le code (+" + honor + " honneur)." : event.label + " : vous êtes parti avant la fin.";
  return {honor, faults, failed, reward, note};
}

/** Checks the data: ids unique, chance in [0, 1], hours valid, a rule and an outcome, and never a child. */
export function islesSuiteEventsValidateV1(rules: IslesSuiteEventsRulesV1): string[] {
  const problems: string[] = [], seen = new Set<string>();
  for (const e of rules.list) {
    if (seen.has(e.id)) problems.push(e.id + " : identifiant en double");
    seen.add(e.id);
    if (!(e.chance > 0 && e.chance <= 1)) problems.push(e.id + " : chance hors de ]0, 1]");
    if (!(e.hours > 0)) problems.push(e.id + " : durée nulle");
    const [a, b] = e.conditions.hours;
    if (a < 0 || a > 24 || b < 0 || b > 24 || a === b) problems.push(e.id + " : heures invalides");
    if (!e.rule || !e.start || !e.end) problems.push(e.id + " : texte manquant");
    for (const p of e.participants) if (rules.neverTargets.includes(p.type)) problems.push(e.id + " : un enfant (" + p.type + ") ne peut pas prendre part à un événement");
    if (!e.participants.some(p => p.role === "prey" || p.role === "rescue")) problems.push(e.id + " : ni proie ni personne à sauver");
  }
  return problems;
}
