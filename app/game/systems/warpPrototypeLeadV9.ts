/** Original investigation for La Longue Chasse. These observations establish a
 * lead about the prototype; they grant no affiliation, Warp module or ending.
 * Each accepted step belongs to the confirmed campaign, including walking. */
export const WARP_PROTOTYPE_LEAD_VERSION_V9 = 9 as const;
export const WARP_PROTOTYPE_LEAD_LIMIT_V9 = 16;
export const WARP_PROTOTYPE_LEAD_BACKGROUND_V9 = "/game/warp-universe/20261109/200_module_salle_avatar_fond.png";
export const WARP_PROTOTYPE_LEAD_POSTS_V9 = [
  { id: "signal", title: "Console du signal", position: 3,
    reading: "La console a conservé deux impulsions portant la signature d’essai OR-7. Elle montre un passage enregistré, pas la position actuelle du vaisseau." },
  { id: "register", title: "Registre du prototype", position: 8,
    reading: "Le registre associe OR-7 au prototype de l’Observatoire. Sa dernière entrée mentionne un départ ; aucune réception de retour ne figure sur ce feuillet." },
  { id: "relay", title: "Relais de départ", position: 13,
    reading: "Le relais porte la même signature OR-7. La ligne d’autorisation de cette sortie est vide. Le relevé ne contient ni visage ni nom permettant d’identifier son pilote." },
] as const;
export type WarpPrototypeLeadPostV9 = typeof WARP_PROTOTYPE_LEAD_POSTS_V9[number]["id"];
export type WarpPrototypeLeadConclusionV9 = "trace-prototype" | "identity-confirmed" | "module-recovered";
export const WARP_PROTOTYPE_LEAD_CONCLUSIONS_V9: readonly { id: WarpPrototypeLeadConclusionV9; label: string }[] = [
  { id: "trace-prototype", label: "Relier le passage au prototype et demander de vérifier son autorisation" },
  { id: "identity-confirmed", label: "Attribuer le départ à Spiked Tail" },
  { id: "module-recovered", label: "Déclarer le module du prototype récupéré" },
];
export type WarpPrototypeLeadCommandV9 =
  | { type: "start"; expectedRevision: number }
  | { type: "walk"; direction: -1 | 1; expectedRevision: number }
  | { type: "observe"; postId: WarpPrototypeLeadPostV9; expectedRevision: number }
  | { type: "report"; conclusion: WarpPrototypeLeadConclusionV9; expectedRevision: number };
export interface WarpPrototypeLeadRecordV9 {
  version: 9; ownerCreatedAt: string; hullInstanceId: string; revision: number;
  position: number; facing: -1 | 1; walked: number; observations: WarpPrototypeLeadPostV9[];
  status: "field" | "reported"; lastCommand: WarpPrototypeLeadCommandV9;
}
export interface WarpPrototypeLeadContextV9 {
  ownerCreatedAt: string; hullInstanceId: string | null;
  blooded: boolean; adjutant: boolean; personalShip: boolean;
  /** A caller must name a real competing activity or closed campaign here. */
  blockedReason?: string;
}
export type WarpPrototypeLeadInspectionV9 = {
  status: "absent" | "valid" | "future-version" | "invalid-save";
  state: WarpPrototypeLeadRecordV9 | null;
};
export type WarpPrototypeLeadResultV9 =
  | { accepted: true; changed: boolean; state: WarpPrototypeLeadRecordV9; message: string }
  | { accepted: false; changed: false; state: null; message: string };

const object = (value: unknown): value is Record<string, unknown> =>
  value !== null && typeof value === "object" && !Array.isArray(value);
const keys = (value: Record<string, unknown>, expected: readonly string[]) =>
  Object.keys(value).length === expected.length && expected.every(key => Object.hasOwn(value, key));
const integer = (value: unknown): value is number =>
  typeof value === "number" && Number.isSafeInteger(value) && value >= 0 && value <= 1_000_000;
const ownerId = (value: unknown): value is string =>
  typeof value === "string" && value.length <= 64 && /^\d{4}-\d{2}-\d{2}T/.test(value) && Number.isFinite(Date.parse(value));
const hullId = (value: unknown): value is string =>
  typeof value === "string" && value.length > 0 && value.length <= 160 && !/[\u0000-\u001f]/.test(value);
const closeTo = (position: number, post: number) => Math.abs(position - post) <= 1;
const same = (a: unknown, b: unknown) => JSON.stringify(a ?? null) === JSON.stringify(b ?? null);
const reject = (message: string): WarpPrototypeLeadResultV9 =>
  ({ accepted: false, changed: false, state: null, message });

function command(raw: unknown): WarpPrototypeLeadCommandV9 | null {
  if (!object(raw) || !integer(raw.expectedRevision)) return null;
  const expectedRevision = raw.expectedRevision;
  if (raw.type === "start" && keys(raw, ["type", "expectedRevision"]))
    return { type: "start", expectedRevision };
  if (raw.type === "walk" && keys(raw, ["type", "direction", "expectedRevision"]) && (raw.direction === -1 || raw.direction === 1))
    return { type: "walk", direction: raw.direction, expectedRevision };
  if (raw.type === "observe" && keys(raw, ["type", "postId", "expectedRevision"]) &&
      WARP_PROTOTYPE_LEAD_POSTS_V9.some(post => post.id === raw.postId))
    return { type: "observe", postId: raw.postId as WarpPrototypeLeadPostV9, expectedRevision };
  if (raw.type === "report" && keys(raw, ["type", "conclusion", "expectedRevision"]) &&
      WARP_PROTOTYPE_LEAD_CONCLUSIONS_V9.some(entry => entry.id === raw.conclusion))
    return { type: "report", conclusion: raw.conclusion as WarpPrototypeLeadConclusionV9, expectedRevision };
  return null;
}

/** Read-only: absent archives do not acquire a journal or a completed enquiry. */
export function inspectWarpPrototypeLeadV9(raw: unknown, ownerCreatedAt: string): WarpPrototypeLeadInspectionV9 {
  if (raw === undefined || raw === null) return { status: "absent", state: null };
  const invalid: WarpPrototypeLeadInspectionV9 = { status: "invalid-save", state: null };
  if (!object(raw)) return invalid;
  if (typeof raw.version === "number" && raw.version > WARP_PROTOTYPE_LEAD_VERSION_V9)
    return { status: "future-version", state: null };
  if (!keys(raw, ["version", "ownerCreatedAt", "hullInstanceId", "revision", "position", "facing", "walked", "observations", "status", "lastCommand"]) ||
      raw.version !== WARP_PROTOTYPE_LEAD_VERSION_V9 || !ownerId(ownerCreatedAt) || raw.ownerCreatedAt !== ownerCreatedAt ||
      !hullId(raw.hullInstanceId) || !integer(raw.revision) || raw.revision < 1 ||
      !integer(raw.position) || raw.position > WARP_PROTOTYPE_LEAD_LIMIT_V9 ||
      (raw.facing !== -1 && raw.facing !== 1) || !integer(raw.walked) ||
      !Array.isArray(raw.observations) || raw.observations.length > WARP_PROTOTYPE_LEAD_POSTS_V9.length ||
      raw.observations.some((id, index) => id !== WARP_PROTOTYPE_LEAD_POSTS_V9[index].id) ||
      (raw.status !== "field" && raw.status !== "reported")) return invalid;
  const last = command(raw.lastCommand);
  if (!last || last.expectedRevision !== raw.revision - 1 ||
      raw.revision !== 1 + raw.walked + raw.observations.length + Number(raw.status === "reported") ||
      raw.walked < raw.position || (raw.walked - raw.position) % 2 !== 0) return invalid;
  const finalPost = raw.observations.length ? WARP_PROTOTYPE_LEAD_POSTS_V9[raw.observations.length - 1] : null;
  if (finalPost && raw.walked < Math.max(raw.position, 2 * (finalPost.position - 1) - raw.position)) return invalid;
  if (raw.status === "reported" && (raw.observations.length !== 3 || !closeTo(raw.position, 0))) return invalid;
  if (last.type === "start" && (raw.revision !== 1 || raw.position !== 0 || raw.facing !== 1 ||
      raw.walked !== 0 || raw.observations.length !== 0 || raw.status !== "field")) return invalid;
  if (last.type === "walk" && (raw.walked < 1 || raw.facing !== last.direction || raw.status !== "field" ||
      raw.position - last.direction < 0 || raw.position - last.direction > WARP_PROTOTYPE_LEAD_LIMIT_V9)) return invalid;
  if (last.type === "observe" && (!finalPost || last.postId !== finalPost.id ||
      !closeTo(raw.position, finalPost.position) || raw.status !== "field")) return invalid;
  if (last.type === "report" && (raw.status !== "reported" || last.conclusion !== "trace-prototype")) return invalid;
  if (raw.status === "reported" && last.type !== "report") return invalid;
  return { status: "valid", state: {
    version: WARP_PROTOTYPE_LEAD_VERSION_V9, ownerCreatedAt, hullInstanceId: raw.hullInstanceId,
    revision: raw.revision, position: raw.position, facing: raw.facing, walked: raw.walked,
    observations: [...raw.observations] as WarpPrototypeLeadPostV9[], status: raw.status, lastCommand: last,
  } };
}

export function warpPrototypeLeadAccessV9(context: WarpPrototypeLeadContextV9, current: WarpPrototypeLeadRecordV9 | null): string | null {
  if (!ownerId(context.ownerCreatedAt)) return "La campagne de ce relevé ne peut pas être identifiée.";
  if (context.blockedReason) return context.blockedReason;
  if (!context.blooded || !context.adjutant) return "L’Observatoire attend le rite Blooded et la nomination Adjutant.";
  if (!context.personalShip || !hullId(context.hullInstanceId)) return "La coque personnelle remise au chantier naval est requise.";
  if (current && current.hullInstanceId !== context.hullInstanceId)
    return "Ce relevé reste lié à la coque qui l’a ouvert. Il est conservé sans être transféré à une autre coque.";
  return null;
}

export function actWarpPrototypeLeadV9(
  raw: unknown, context: WarpPrototypeLeadContextV9, requested: WarpPrototypeLeadCommandV9,
): WarpPrototypeLeadResultV9 {
  const inspected = inspectWarpPrototypeLeadV9(raw, context.ownerCreatedAt), action = command(requested);
  if (inspected.status !== "absent" && inspected.status !== "valid")
    return reject("Le relevé du prototype est protégé : reprends une archive compatible sans remplacer ses observations.");
  if (!action) return reject("L’ordre de relevé est illisible.");
  const current = inspected.state;
  // A repeated acknowledgement can reconcile a write whose confirmation was lost.
  // It never replays movement or awards a second report.
  if (current && current.revision === action.expectedRevision + 1 && same(current.lastCommand, action))
    return { accepted: true, changed: false, state: current, message: "Ce geste figure déjà dans le relevé confirmé." };
  if ((current?.revision ?? 0) !== action.expectedRevision)
    return reject("Le relevé a changé. Relis le dernier état confirmé avant de reprendre.");
  const denied = warpPrototypeLeadAccessV9(context, current);
  if (denied) return reject(denied);
  if (action.expectedRevision >= 999_990) return reject("Le registre a atteint sa limite de révision. Ses observations restent conservées.");
  if (!current) {
    if (action.type !== "start") return reject("Ouvre le relevé à l’entrée de l’Observatoire.");
    return { accepted: true, changed: true, state: {
      version: WARP_PROTOTYPE_LEAD_VERSION_V9, ownerCreatedAt: context.ownerCreatedAt,
      hullInstanceId: context.hullInstanceId!, revision: 1, position: 0, facing: 1, walked: 0,
      observations: [], status: "field", lastCommand: action,
    }, message: "Relevé ouvert. Rejoins la console du signal ; le dossier conservera chaque déplacement confirmé." };
  }
  if (current.status === "reported") return reject("Le dossier de cette piste est déjà enregistré.");
  const next: WarpPrototypeLeadRecordV9 = { ...current, observations: [...current.observations],
    revision: current.revision + 1, lastCommand: action };
  if (action.type === "walk") {
    const position = current.position + action.direction;
    if (position < 0 || position > WARP_PROTOTYPE_LEAD_LIMIT_V9) return reject("La passerelle s’arrête ici.");
    next.position = position; next.facing = action.direction; next.walked += 1;
    return { accepted: true, changed: true, state: next, message: "Déplacement confirmé dans l’Observatoire." };
  }
  if (action.type === "observe") {
    const post = WARP_PROTOTYPE_LEAD_POSTS_V9[current.observations.length];
    if (!post || action.postId !== post.id) return reject("Reprends le poste indiqué par les observations déjà acquises.");
    if (!closeTo(current.position, post.position)) return reject("Approche du poste avant de relever son contenu.");
    next.observations.push(post.id);
    return { accepted: true, changed: true, state: next, message: post.reading };
  }
  if (action.type === "report") {
    if (current.observations.length !== 3) return reject("Les trois relevés sont nécessaires pour comparer les signatures.");
    if (!closeTo(current.position, 0)) return reject("Rapporte les observations à la table d’entrée.");
    if (action.conclusion === "identity-confirmed")
      return reject("Aucun des trois relevés ne montre le pilote. Ils ne permettent pas d’accuser Spiked Tail.");
    if (action.conclusion === "module-recovered")
      return reject("Tu as relevé une trace, pas récupéré un module. Aucune pièce du prototype n’a été rapportée.");
    next.status = "reported";
    return { accepted: true, changed: true, state: next,
      message: "Piste enregistrée : la signature correspond au prototype. L’autorisation de sa sortie reste à vérifier ; son pilote et sa position actuelle ne sont pas établis." };
  }
  return reject("Ce relevé est déjà ouvert. Reprends sa position confirmée.");
}

/** Replays exactly one accepted command; unrelated writes preserve the record.
 * Explicit archive restoration remains owned by the campaign import service. */
export function isWarpPrototypeLeadSuccessorV9(
  previous: unknown, next: unknown, context: WarpPrototypeLeadContextV9,
): boolean {
  if (same(previous, next)) return true;
  const before = inspectWarpPrototypeLeadV9(previous, context.ownerCreatedAt);
  const after = inspectWarpPrototypeLeadV9(next, context.ownerCreatedAt);
  if ((before.status !== "absent" && before.status !== "valid") || after.status !== "valid" || !after.state) return false;
  const replay = actWarpPrototypeLeadV9(before.state, context, after.state.lastCommand);
  return replay.accepted && replay.changed && same(replay.state, after.state);
}

export function warpPrototypeLeadViewV9(record: WarpPrototypeLeadRecordV9 | null) {
  const count = record?.observations.length ?? 0;
  return {
    status: record?.status ?? "absent",
    position: record?.position ?? 0, facing: record?.facing ?? 1,
    observations: WARP_PROTOTYPE_LEAD_POSTS_V9.slice(0, count).map(post => ({ ...post })),
    nextPost: record?.status === "field" && count < 3
      ? { id: WARP_PROTOTYPE_LEAD_POSTS_V9[count].id, title: WARP_PROTOTYPE_LEAD_POSTS_V9[count].title,
          position: WARP_PROTOTYPE_LEAD_POSTS_V9[count].position } : null,
    canReport: record?.status === "field" && count === 3 && closeTo(record.position, 0),
    conclusion: record?.status === "reported"
      ? "Le passage OR-7 correspond au prototype de l’Observatoire. Son autorisation de sortie reste à vérifier ; les relevés n’établissent ni le pilote ni sa position actuelle." : null,
  };
}
