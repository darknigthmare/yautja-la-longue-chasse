/**
 * Stellar atlas HUD V1 — pure presentation state for the in-game star chart.
 *
 * The galaxy map (`GalaxyMapPanel`) owns navigation, flight and saves. This
 * module only decides which HUD drawers are open, which drawers apply to the
 * current chart context, what the compact target card says and which tuning
 * tokens the HUD uses. Nothing here reads or writes a save.
 *
 * Rules (validated with the user, 13 Dec 2026):
 * - at most one side drawer and one bottom drawer are open at the same time;
 * - Escape (or pad B) closes the most recently opened drawer first;
 * - a click on the empty chart closes every open drawer;
 * - clicking a node traces the route and shows the compact card only; the
 *   card's "Détails" action opens the `releve` drawer.
 */

/** Identifier of a HUD drawer of the star chart. */
export type StellarDrawerIdV1 = "releve" | "capteurs" | "chasses" | "theatres" | "cap" | "couloirs";

/** Screen slot a drawer slides into; one drawer per slot. */
export type StellarDrawerSlotV1 = "side" | "bottom";

/** Static description of a drawer, used by the rail and the drawer header. */
export interface StellarDrawerDefinitionV1 {
  readonly id: StellarDrawerIdV1;
  readonly slot: StellarDrawerSlotV1;
  /** Edge the drawer slides from. */
  readonly edge: "left" | "right" | "bottom";
  /** Short rail label, in the voice of the hunting ship's chart instrument. */
  readonly label: string;
  /** One-line purpose shown under the drawer title. */
  readonly purpose: string;
  /** Original glyph drawn for this project (no franchise symbol). */
  readonly glyph: string;
}

/** All drawers, in rail order. */
export const STELLAR_DRAWERS_V1: readonly StellarDrawerDefinitionV1[] = Object.freeze([
  { id: "releve", slot: "side", edge: "right", label: "Relevé",
    purpose: "Fiche de la cible verrouillée, itinéraire et reconnaissance.", glyph: "◈" },
  { id: "capteurs", slot: "side", edge: "right", label: "Capteurs",
    purpose: "Balayage de proximité, veille des patrouilles, radar et signaux orbitaux.", glyph: "⌖" },
  { id: "chasses", slot: "side", edge: "right", label: "Terrains",
    purpose: "Terrains de chasse du système et port de station.", glyph: "✦" },
  { id: "theatres", slot: "side", edge: "left", label: "Théâtres",
    purpose: "Fronts de clan, réserves de proies, stations et chronologies.", glyph: "⟁" },
  { id: "cap", slot: "side", edge: "left", label: "Cap",
    purpose: "Destinations hors carte : monde natal, Warp, Sol et dossiers.", glyph: "⌬" },
  { id: "couloirs", slot: "bottom", edge: "bottom", label: "Couloirs",
    purpose: "Poste de route : liaisons, trajets engagés et contacts.", glyph: "⇌" },
] as const satisfies readonly StellarDrawerDefinitionV1[]);

const DEFINITION_BY_ID = new Map(STELLAR_DRAWERS_V1.map(definition => [definition.id, definition]));

/** Returns the static definition of a drawer. */
export function stellarDrawerDefinitionV1(id: StellarDrawerIdV1): StellarDrawerDefinitionV1 {
  const definition = DEFINITION_BY_ID.get(id);
  if (!definition) throw new Error("Unknown stellar drawer: " + id);
  return definition;
}

/** Open drawers; `order` lists open drawers from oldest to most recent. */
export interface StellarDrawerStateV1 {
  readonly side: StellarDrawerIdV1 | null;
  readonly bottom: StellarDrawerIdV1 | null;
  readonly order: readonly StellarDrawerIdV1[];
}

/** Everything closed: the chart starts clean. */
export const STELLAR_DRAWERS_CLOSED_V1: StellarDrawerStateV1 = Object.freeze({ side: null, bottom: null, order: [] });

/** Chart facts that decide which drawers apply. */
export interface StellarHudContextV1 {
  readonly level: "galaxy" | "sector" | "system" | "planet" | "mission";
  /** A sector, system or body is targeted on the chart. */
  readonly hasTarget: boolean;
  /** The host provides the personal-ship log (routes, signals, hunts). */
  readonly hasOrbitalLog: boolean;
  /** The host provides a route post for the bottom drawer. */
  readonly hasRoutesPanel: boolean;
  /** At least one off-chart destination callback is available. */
  readonly hasDestinations: boolean;
  /** The personal ship is docked in a station port (its interior stays reachable). */
  readonly portActive?: boolean;
}

/** Commands accepted by {@link reduceStellarDrawersV1}. */
export type StellarDrawerActionV1 =
  | { readonly type: "open"; readonly id: StellarDrawerIdV1 }
  | { readonly type: "toggle"; readonly id: StellarDrawerIdV1 }
  | { readonly type: "close"; readonly id: StellarDrawerIdV1 }
  | { readonly type: "escape" }
  | { readonly type: "outside" }
  | { readonly type: "reconcile"; readonly context: StellarHudContextV1 };

/** True when the drawer has something to show in this chart context. */
export function stellarDrawerAvailableV1(id: StellarDrawerIdV1, context: StellarHudContextV1): boolean {
  switch (id) {
    case "releve": return context.hasTarget;
    case "capteurs": return context.level === "system";
    case "chasses": return (context.level === "system" && context.hasOrbitalLog) || !!context.portActive;
    case "theatres": return true;
    case "cap": return context.hasDestinations;
    case "couloirs": return context.hasRoutesPanel;
  }
}

function without(order: readonly StellarDrawerIdV1[], id: StellarDrawerIdV1 | null): StellarDrawerIdV1[] {
  return order.filter(entry => entry !== id);
}

function closeDrawer(state: StellarDrawerStateV1, id: StellarDrawerIdV1): StellarDrawerStateV1 {
  if (state.side !== id && state.bottom !== id) return state;
  return {
    side: state.side === id ? null : state.side,
    bottom: state.bottom === id ? null : state.bottom,
    order: without(state.order, id),
  };
}

function openDrawer(state: StellarDrawerStateV1, id: StellarDrawerIdV1): StellarDrawerStateV1 {
  const { slot } = stellarDrawerDefinitionV1(id);
  const displaced = slot === "side" ? state.side : state.bottom;
  if (displaced === id) {
    // Already open: only bring it to the front of the Escape order.
    return { ...state, order: [...without(state.order, id), id] };
  }
  return {
    side: slot === "side" ? id : state.side,
    bottom: slot === "bottom" ? id : state.bottom,
    order: [...without(without(state.order, displaced), id), id],
  };
}

/**
 * Pure drawer reducer. Returns the same object when nothing changes so React
 * can skip renders.
 */
export function reduceStellarDrawersV1(
  state: StellarDrawerStateV1,
  action: StellarDrawerActionV1,
): StellarDrawerStateV1 {
  switch (action.type) {
    case "open": return openDrawer(state, action.id);
    case "close": return closeDrawer(state, action.id);
    case "toggle":
      return state.side === action.id || state.bottom === action.id
        ? closeDrawer(state, action.id)
        : openDrawer(state, action.id);
    case "escape": {
      const latest = state.order[state.order.length - 1];
      return latest ? closeDrawer(state, latest) : state;
    }
    case "outside":
      return state.order.length ? STELLAR_DRAWERS_CLOSED_V1 : state;
    case "reconcile": {
      let next = state;
      for (const id of state.order) {
        if (!stellarDrawerAvailableV1(id, action.context)) next = closeDrawer(next, id);
      }
      return next;
    }
  }
}

/** Most recently opened drawer, i.e. the one Escape closes next. */
export function stellarTopDrawerV1(state: StellarDrawerStateV1): StellarDrawerIdV1 | null {
  return state.order[state.order.length - 1] ?? null;
}

/** True when the drawer is open. */
export function stellarDrawerOpenV1(state: StellarDrawerStateV1, id: StellarDrawerIdV1): boolean {
  return state.side === id || state.bottom === id;
}

/** Input of the compact target card (hover/focus or locked target). */
export interface StellarContextInputV1 {
  readonly kind: "sector" | "system" | "body" | "mission";
  /** Body kind label already localised by the navigation data, if any. */
  readonly kindLabel?: string | null;
  readonly name: string;
  /** Up to two facts taken from the navigation data. */
  readonly facts: readonly (readonly [label: string, value: string | number])[];
  /** The card describes a hover preview rather than the locked target. */
  readonly preview: boolean;
  /** The ship is close enough to enter the target. */
  readonly canEnter: boolean;
  /** The ship is flying an autopilot course to this target. */
  readonly onCourse: boolean;
  /** Whether the `releve` drawer can show more. */
  readonly detailsAvailable: boolean;
}

/** One action of the compact card. */
export interface StellarContextActionV1 {
  readonly id: "enter" | "trace" | "details";
  readonly label: string;
}

/** Content of the compact target card. */
export interface StellarContextCardV1 {
  readonly eyebrow: string;
  readonly title: string;
  readonly facts: readonly (readonly [string, string])[];
  readonly status: string;
  readonly actions: readonly StellarContextActionV1[];
}

const KIND_EYEBROW: Readonly<Record<StellarContextInputV1["kind"], string>> = {
  sector: "Secteur de chasse",
  system: "Système",
  body: "Corps céleste",
  mission: "Contrat de chasse",
};

/**
 * Builds the compact card: what the hunter sees on hover/focus, and the
 * actions that apply now. A preview never offers actions: the hunter must
 * lock the target first, so the card never promises an action on the wrong
 * node.
 */
export function stellarContextCardV1(input: StellarContextInputV1): StellarContextCardV1 {
  const eyebrow = (input.kindLabel ? input.kindLabel : KIND_EYEBROW[input.kind]) +
    (input.preview ? " · survol" : " · cible verrouillée");
  const facts = input.facts.slice(0, 2).map(([label, value]) => [label, String(value)] as const);
  const status = input.preview
    ? "Sélectionne pour verrouiller la cible."
    : input.canEnter ? "À portée : entrée possible."
      : input.onCourse ? "Trajectoire verrouillée, approche en cours."
        : "Hors de portée : trace la route.";
  const actions: StellarContextActionV1[] = [];
  if (!input.preview) {
    actions.push(input.canEnter ? { id: "enter", label: "Entrer" } : { id: "trace", label: "Tracer la route" });
    if (input.detailsAvailable) actions.push({ id: "details", label: "Détails" });
  }
  return { eyebrow, title: input.name, facts, status, actions };
}

/**
 * HUD tuning tokens. Values are copied from the Isles biomask HUD tokens
 * (`--ih-*`, IslesModeV1.module.css on the isles-hud branch) so both HUDs read
 * as one family; the drawer sizes are this HUD's own.
 */
export const STELLAR_HUD_TOKENS_V1 = Object.freeze({
  durFast: "120ms",
  durBase: "220ms",
  durSlow: "480ms",
  ease: "cubic-bezier(.2,.7,.2,1)",
  textXs: ".6875rem",
  textSm: ".8125rem",
  textMd: ".9375rem",
  textLg: "1.125rem",
  textXl: "1.625rem",
  space1: "4px",
  space2: "8px",
  space3: "12px",
  space4: "16px",
  space6: "24px",
  radiusControl: "6px",
  radiusMenu: "12px",
  ink: "#eef4ef",
  inkDim: "#b7c6bd",
  inkFaint: "#7f8f87",
  surface: "rgba(6,11,9,.74)",
  surfaceSoft: "rgba(6,11,9,.42)",
  surfaceStrong: "rgba(5,9,8,.9)",
  line: "rgba(238,244,239,.14)",
  lineStrong: "rgba(238,244,239,.32)",
  accent: "#ff6a3d",
  cyan: "#7fe3ff",
  amber: "#ffb547",
  objective: "#ffd36a",
  danger: "#ff5a47",
  focus: "#ffd36a",
  menuBg: "#0a100e",
  menuAccent: "#d1e9ab",
  menuRaised: "rgba(255,255,255,.035)",
  menuSelected: "rgba(209,233,171,.09)",
  textShadow: "0 1px 2px rgba(0,0,0,.85)",
  /** Reserved band under the game's own top bar (62 px) plus a margin. */
  topBand: "70px",
  /** Minimum touch target for every HUD control. */
  target: "44px",
  /** Side drawer width: readable at 1280×720 and capped on wide screens. */
  sideWidth: "clamp(300px, 30vw, 440px)",
  /** Theatre (atlas) drawer is wider: it holds a full archive. */
  wideWidth: "clamp(340px, 46vw, 760px)",
  /** Bottom drawer height. */
  bottomHeight: "clamp(200px, 42svh, 420px)",
} as const);

/** Token key of {@link STELLAR_HUD_TOKENS_V1}. */
export type StellarHudTokenV1 = keyof typeof STELLAR_HUD_TOKENS_V1;

/** Maps a camelCase token key to its CSS custom property (`--sah-*`). */
export function stellarHudCssVarNameV1(key: StellarHudTokenV1): string {
  return "--sah-" + key.replace(/[A-Z0-9]/g, character => "-" + character.toLowerCase());
}

/** All tokens as CSS custom properties, for a root `style` attribute. */
export function stellarHudCssVarsV1(): Readonly<Record<string, string>> {
  const variables: Record<string, string> = {};
  for (const key of Object.keys(STELLAR_HUD_TOKENS_V1) as StellarHudTokenV1[]) {
    variables[stellarHudCssVarNameV1(key)] = STELLAR_HUD_TOKENS_V1[key];
  }
  return variables;
}
