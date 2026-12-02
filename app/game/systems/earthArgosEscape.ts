/** Capture annex of the Earth field register.  A tick is one confirmed 15 s interval of active play. */
export const EARTH_ARGOS_CONTRACT_ID = "T-CT-19A";
export const ARGOS_TICK_SECONDS = 15;
export const ARGOS_RESCUE_SECONDS = 15 * 60;
export const ARGOS_LOCKERS = {
  mask: "Biomasque",
  gauntlet: "Gantelet de poignet",
  arsenal: "Arsenal de chasse",
} as const;
export const ARGOS_CAPTIVES = { fauna: "Faune captive", hunter: "Chasseur Yautja" } as const;
type Locker = keyof typeof ARGOS_LOCKERS;
type Captive = keyof typeof ARGOS_CAPTIVES;
const lockers = ["mask", "gauntlet", "arsenal"] as const;

export const ARGOS_ROOMS = {
  cell: { label: "Cellule", links: ["passage"], note: "Echeverría t’observe derrière la vitre. Le verrou des entraves est à portée." },
  passage: { label: "Galerie de service", links: ["cell", "lockers", "lab", "control"], note: "Les pas d’une patrouille résonnent sur la grille." },
  lockers: { label: "Consigne", links: ["passage", "lab"], note: "Trois casiers isolent ton équipement." },
  lab: { label: "Laboratoire", links: ["lockers", "passage"], note: "Deux enclos bloquent leurs occupants sous la lumière blanche." },
  control: { label: "Poste de surveillance", links: ["passage", "roof"], note: "La console commande le sas du toit." },
  roof: { label: "Toit", links: ["control"], note: "La bordure du toit donne sur le point d’extraction." },
} as const satisfies Record<string, { label: string; links: readonly string[]; note: string }>;
type Room = keyof typeof ARGOS_ROOMS;

type Escape = {
  kind: "escape"; capturedAtTurn: number; room: Room; freed: boolean; open: boolean; covered: boolean; turn: number;
  seconds: number; gear: Locker[]; captives: Captive[]; lastEvent: string;
};
type Recovery = {
  kind: "recovery"; room: Room; open: boolean; covered: boolean; turn: number; gear: Locker[]; lastEvent: string;
};
export type ArgosOperation = Escape | Recovery;
export type ArgosReport = {
  outcome: "escaped" | "rescued"; capturedAtTurn: number; seconds: number;
  gear: Locker[]; abandoned: Locker[]; captives: Captive[]; honorLoss: number; recoveredLater: Locker[];
};
export type EarthArgosJournal = {
  operation: ArgosOperation | null;
  report: ArgosReport | null;
  honorLoss: number;
};
export type EarthArgosAction =
  | { kind: "move"; room: Room }
  | { kind: "locker"; locker: Locker }
  | { kind: "free"; captive: Captive }
  | { kind: "unbind" | "hide" | "door" | "exit" | "tick" | "recover" };
export type EarthArgosOrder = { kind: "field-argos"; action: EarthArgosAction };

export function createEarthArgosJournal(): EarthArgosJournal {
  return { operation: null, report: null, honorLoss: 0 };
}

export function startEarthArgosEscape(journal: EarthArgosJournal, turn: number): EarthArgosJournal {
  return {
    ...journal,
    operation: {
      kind: "escape", capturedAtTurn: turn, room: "cell", freed: false, open: false, covered: false, turn: 0,
      seconds: 0, gear: [], captives: [], lastEvent: "« Tu m’entends ? » Echeverría examine tes entraves.",
    },
  };
}

export const earthArgosRemainingGear = (report: ArgosReport | null) =>
  report?.abandoned.filter(locker => !report.recoveredLater.includes(locker)) ?? [];

export const earthArgosPatrolAtPassage = (operation: ArgosOperation) => operation.turn % 3 === 0;

function finishEscape(journal: EarthArgosJournal, operation: Escape, outcome: ArgosReport["outcome"]): EarthArgosJournal {
  // T-SC-09 stages the clan returning the captive hunter’s mask.
  const gear = outcome === "rescued" && !operation.gear.includes("mask") ? [...operation.gear, "mask" as const] : operation.gear;
  const abandoned = lockers.filter(locker => !gear.includes(locker));
  const honorLoss = (outcome === "rescued" ? 75 : 0) + abandoned.length * 50;
  return {
    operation: null, honorLoss: journal.honorLoss + honorLoss,
    report: { outcome, capturedAtTurn: operation.capturedAtTurn, seconds: operation.seconds,
      gear, abandoned, captives: operation.captives, honorLoss, recoveredLater: [] },
  };
}

export function advanceEarthArgos(journal: EarthArgosJournal, action: EarthArgosAction): EarthArgosJournal | null {
  const { operation, report } = journal;
  if (action.kind === "recover") {
    if (operation || !earthArgosRemainingGear(report).length) return null;
    return { ...journal, operation: { kind: "recovery", room: "roof", open: true, covered: false, turn: 0, gear: [],
      lastEvent: "Le pont t’a redéposé sur le toit. Le registre d’ARGOS indique les casiers à vider." } };
  }
  if (!operation) return null;
  const next = { ...operation, turn: operation.turn + 1 };
  const { room } = operation;
  const update = (lastEvent: string, change: Partial<Pick<ArgosOperation, "room" | "open" | "covered" | "gear">> = {}): EarthArgosJournal =>
    ({ ...journal, operation: { ...next, ...change, lastEvent } });
  if (action.kind === "tick") {
    if (operation.kind !== "escape") return null;
    const elapsed = { ...operation, seconds: operation.seconds + ARGOS_TICK_SECONDS };
    return elapsed.seconds >= ARGOS_RESCUE_SECONDS ? finishEscape(journal, elapsed, "rescued") : { ...journal, operation: elapsed };
  }
  if (action.kind === "unbind") {
    if (operation.kind !== "escape" || room !== "cell" || operation.freed) return null;
    return { ...journal, operation: { ...operation, turn: next.turn, freed: true, lastEvent: "Les entraves cèdent. La galerie est accessible." } };
  }
  if (operation.kind === "escape" && !operation.freed) return null;
  switch (action.kind) {
    case "move": {
      const links: readonly Room[] = ARGOS_ROOMS[room].links;
      if (!links.includes(action.room) || (action.room === "roof" && !operation.open)) return null;
      if ((room === "passage" || action.room === "passage") && earthArgosPatrolAtPassage(operation) && !operation.covered) {
        return update("La patrouille bloque la galerie. Tu attends en retrait.");
      }
      return update(ARGOS_ROOMS[action.room].note, { room: action.room, covered: false });
    }
    case "hide":
      if (room === "roof" || operation.covered) return null;
      return update("Tu attends hors de la vue de la patrouille.", { covered: true });
    case "locker": {
      const available = operation.kind === "escape" ? lockers : earthArgosRemainingGear(report);
      if (room !== "lockers" || !available.includes(action.locker) || operation.gear.includes(action.locker)) return null;
      return update(ARGOS_LOCKERS[action.locker] + " récupéré.", { gear: [...operation.gear, action.locker] });
    }
    case "free":
      if (operation.kind !== "escape" || room !== "lab" || operation.captives.includes(action.captive)) return null;
      return { ...journal, operation: { ...operation, turn: next.turn, captives: [...operation.captives, action.captive],
        lastEvent: "Sortie de l’enclos · " + ARGOS_CAPTIVES[action.captive] } };
    case "door":
      if (room !== "control" || operation.open) return null;
      return update("Le sas du toit est ouvert.", { open: true });
    case "exit":
      if (room !== "roof") return null;
      if (operation.kind === "escape") return finishEscape(journal, operation, "escaped");
      if (!report || !operation.gear.length) return null;
      return { ...journal, operation: null, report: { ...report, recoveredLater: [...report.recoveredLater, ...operation.gear] } };
  }
}

export function readEarthArgosAction(value: unknown): EarthArgosAction | null {
  if (!value || typeof value !== "object" || Array.isArray(value)) return null;
  const action = value as Record<string, unknown>;
  if (action.kind === "move" && typeof action.room === "string" && Object.hasOwn(ARGOS_ROOMS, action.room)) {
    return { kind: "move", room: action.room as Room };
  }
  if (action.kind === "locker" && typeof action.locker === "string" && Object.hasOwn(ARGOS_LOCKERS, action.locker)) {
    return { kind: "locker", locker: action.locker as Locker };
  }
  if (action.kind === "free" && typeof action.captive === "string" && Object.hasOwn(ARGOS_CAPTIVES, action.captive)) {
    return { kind: "free", captive: action.captive as Captive };
  }
  if (action.kind === "unbind" || action.kind === "hide" || action.kind === "door" || action.kind === "exit" ||
      action.kind === "tick" || action.kind === "recover") return { kind: action.kind };
  return null;
}
