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
  | { readonly type: "reconcile"; readonly context: StellarHudContextV1 }
  /** Short screens (phone in landscape): keep only the latest drawer. */
  | { readonly type: "single" };

/** Below this stage height the chart keeps a single drawer open (phone in landscape). */
export const STELLAR_COMPACT_HEIGHT_V1 = 560;

/** True when a stage of this height uses the compact HUD (one drawer at a time). */
export function stellarCompactHudV1(stageHeight: number): boolean {
  return stageHeight > 0 && stageHeight <= STELLAR_COMPACT_HEIGHT_V1;
}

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
    case "single": {
      const latest = state.order[state.order.length - 1];
      return state.order.length > 1 && latest
        ? { side: state.side === latest ? latest : null, bottom: state.bottom === latest ? latest : null, order: [latest] }
        : state;
    }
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
  /** Bottom drawer height (compact: the route post lays out in columns). */
  bottomHeight: "clamp(180px, 36svh, 380px)",
  /** Bottom drawer height once the hunter asks for more ("Agrandir"). */
  bottomHeightTall: "max(clamp(180px, 36svh, 380px), min(62svh, calc(100svh - 220px)))",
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

/* ---- Chart framing: keep every selectable node clear of the HUD ---------- */

/** Axis-aligned rectangle in stage pixels (origin: stage top-left). */
export interface StellarRectV1 {
  readonly left: number;
  readonly top: number;
  readonly right: number;
  readonly bottom: number;
}

/** A chart point in percent of the stage, as rendered before framing. */
export interface StellarChartPointV1 {
  readonly x: number;
  readonly y: number;
}

/** Pixel extent, around a point, that must stay visible for it to be selectable. */
export interface StellarFootprintV1 {
  readonly left: number;
  readonly right: number;
  readonly top: number;
  readonly bottom: number;
}

/** Input of {@link stellarChartFramingV1}. */
export interface StellarChartFitInputV1 {
  /** Stage size in pixels. */
  readonly stage: { readonly width: number; readonly height: number };
  /** Essential points (the chart's nodes: bodies, systems, sectors) in percent of the stage. */
  readonly points: readonly StellarChartPointV1[];
  /**
   * Secondary points (signal markers, the ship): kept clear when possible, but
   * a best effort never hides an essential node to save one of them.
   */
  readonly secondary?: readonly StellarChartPointV1[];
  /** HUD surfaces that hide the chart (bar panels, open drawers, locked card…). */
  readonly occluders: readonly StellarRectV1[];
  readonly footprint?: StellarFootprintV1;
  /** Minimum distance, in pixels, between a footprint and the stage edge. */
  readonly margin?: number;
  /** Smallest scale the framing may use; below it the chart becomes unreadable. */
  readonly minScale?: number;
  /** Translation search step in pixels. */
  readonly step?: number;
}

/**
 * Chart framing: `transform: translate(x px, y px) scale(scale)` with origin
 * at the stage top-left. `hidden` counts the points still covered (0 when
 * `fits`).
 */
export interface StellarChartFramingV1 {
  readonly scale: number;
  readonly x: number;
  readonly y: number;
  readonly fits: boolean;
  readonly hidden: number;
  /** Essential points (nodes) still covered; 0 whenever `fits`. */
  readonly hiddenNodes: number;
}

/** Framing that leaves the chart untouched. */
export const STELLAR_CHART_FRAMING_IDENTITY_V1: StellarChartFramingV1 = Object.freeze({ scale: 1, x: 0, y: 0, fits: true, hidden: 0, hiddenNodes: 0 });

/**
 * Framing tuning. The footprint covers a node's celestial disc (58 px, anchored
 * 33 px from its left edge) and the start of its name; a label tail may run
 * under a drawer, the disc and the name's first letters never do.
 * Below `glyphFloor` the chart's positions keep shrinking but its glyphs
 * (discs, names, markers) stop at that size: the layer is counter-scaled by
 * {@link stellarGlyphCounterScaleV1} so names stay readable.
 */
export const STELLAR_CHART_FIT_V1 = Object.freeze({
  footprint: Object.freeze({ left: 34, right: 96, top: 30, bottom: 30 }),
  margin: 8,
  minScale: 0.52,
  step: 12,
  /** Scales tried, from untouched to the most zoomed-out. */
  scales: Object.freeze([1, 0.94, 0.88, 0.82, 0.76, 0.7, 0.64, 0.58, 0.52]),
  /** Smallest rendered size of a glyph, relative to its design size. */
  glyphFloor: 0.86,
  /** The fit ignores user zoom beyond the default chart zoom: zooming in is a choice. */
  maxFitZoom: 1.15,
});

/** Rendered size of a chart glyph (disc, name, marker) at a framing scale. */
export function stellarGlyphScaleV1(scale: number): number {
  return Math.max(scale, STELLAR_CHART_FIT_V1.glyphFloor);
}

/** Scale a glyph applies inside a layer framed at `scale` so it renders at {@link stellarGlyphScaleV1}. */
export function stellarGlyphCounterScaleV1(scale: number): number {
  return scale > 0 ? Math.round(stellarGlyphScaleV1(scale) / scale * 1000) / 1000 : 1;
}

function overlaps(a: StellarRectV1, b: StellarRectV1): boolean {
  return a.left < b.right && a.right > b.left && a.top < b.bottom && a.bottom > b.top;
}

function hiddenIn(
  input: StellarChartFitInputV1,
  points: readonly StellarChartPointV1[],
  framing: Pick<StellarChartFramingV1, "scale" | "x" | "y">,
): number {
  const base = input.footprint ?? STELLAR_CHART_FIT_V1.footprint;
  const glyph = stellarGlyphScaleV1(framing.scale);
  const margin = input.margin ?? STELLAR_CHART_FIT_V1.margin;
  const { width, height } = input.stage;
  let hidden = 0;
  for (const point of points) {
    const cx = (point.x / 100) * width * framing.scale + framing.x;
    const cy = (point.y / 100) * height * framing.scale + framing.y;
    const box = { left: cx - base.left * glyph, right: cx + base.right * glyph, top: cy - base.top * glyph, bottom: cy + base.bottom * glyph };
    const offStage = box.left < margin || box.top < margin || box.right > width - margin || box.bottom > height - margin;
    if (offStage || input.occluders.some(rect => overlaps(box, rect))) hidden += 1;
  }
  return hidden;
}

/**
 * Number of points (essential and secondary) whose footprint is off-stage or
 * under a HUD surface. The footprint shrinks with the glyphs
 * ({@link stellarGlyphScaleV1}).
 */
export function stellarHiddenPointCountV1(
  input: StellarChartFitInputV1,
  framing: Pick<StellarChartFramingV1, "scale" | "x" | "y"> = STELLAR_CHART_FRAMING_IDENTITY_V1,
): number {
  return hiddenIn(input, input.points, framing) + hiddenIn(input, input.secondary ?? [], framing);
}

/**
 * Smallest change of framing that keeps every selectable point clear of the
 * HUD: identity when nothing is covered; otherwise the largest scale (closest
 * to 1) and, at that scale, the translation closest to a centred zoom-out.
 * When no framing clears every point, returns the one hiding the fewest
 * essential nodes, then the fewest secondary points (`fits: false`). Pure and
 * deterministic.
 */
export function stellarChartFramingV1(input: StellarChartFitInputV1): StellarChartFramingV1 {
  const { width, height } = input.stage;
  if (!(width > 0 && height > 0) || input.points.length + (input.secondary?.length ?? 0) === 0) return STELLAR_CHART_FRAMING_IDENTITY_V1;
  if (stellarHiddenPointCountV1(input) === 0) return STELLAR_CHART_FRAMING_IDENTITY_V1;
  const minScale = input.minScale ?? STELLAR_CHART_FIT_V1.minScale;
  const step = Math.max(2, input.step ?? STELLAR_CHART_FIT_V1.step);
  const scales = STELLAR_CHART_FIT_V1.scales.filter(scale => scale >= minScale - 1e-9);
  // Candidate translations, nearest first, around a zoom-out centred on the stage.
  const reachX = Math.ceil(width * 0.3 / step);
  const reachY = Math.ceil(height * 0.3 / step);
  const offsets: [number, number][] = [];
  for (let i = -reachX; i <= reachX; i += 1) {
    for (let j = -reachY; j <= reachY; j += 1) offsets.push([i * step, j * step]);
  }
  offsets.sort((a, b) => (a[0] * a[0] + a[1] * a[1]) - (b[0] * b[0] + b[1] * b[1]) || a[1] - b[1] || a[0] - b[0]);
  const secondary = input.secondary ?? [];
  let best: StellarChartFramingV1 | null = null;
  for (const scale of scales) {
    const baseX = (1 - scale) * width / 2;
    const baseY = (1 - scale) * height / 2;
    for (const [dx, dy] of offsets) {
      const candidate = { scale, x: Math.round(baseX + dx), y: Math.round(baseY + dy) };
      const hiddenNodes = hiddenIn(input, input.points, candidate);
      if (best && hiddenNodes > best.hiddenNodes) continue;
      const hidden = hiddenNodes + hiddenIn(input, secondary, candidate);
      if (hidden === 0) return { ...candidate, fits: true, hidden: 0, hiddenNodes: 0 };
      if (!best || hiddenNodes < best.hiddenNodes || hidden < best.hidden) best = { ...candidate, fits: false, hidden, hiddenNodes };
    }
  }
  return best ?? STELLAR_CHART_FRAMING_IDENTITY_V1;
}

let lastFramingKey = "";
let lastFraming: StellarChartFramingV1 = STELLAR_CHART_FRAMING_IDENTITY_V1;

/**
 * {@link stellarChartFramingV1} with a one-entry cache keyed by value, for
 * render-time calls: the same stage, points and HUD rects give the same object.
 */
export function stellarChartFramingCachedV1(input: StellarChartFitInputV1): StellarChartFramingV1 {
  const key = JSON.stringify(input);
  if (key !== lastFramingKey) {
    lastFraming = stellarChartFramingV1(input);
    lastFramingKey = key;
  }
  return lastFraming;
}

/**
 * Point as rendered by the chart's user zoom (`scale(zoom)` around `anchor`,
 * both in percent of the stage). Used to feed {@link stellarChartFramingV1}.
 */
export function stellarZoomedPointV1(point: StellarChartPointV1, anchor: StellarChartPointV1, zoom: number): StellarChartPointV1 {
  return { x: anchor.x + (point.x - anchor.x) * zoom, y: anchor.y + (point.y - anchor.y) * zoom };
}
