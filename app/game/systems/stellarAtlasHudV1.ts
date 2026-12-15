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
  // Portrait fallback until the rail has been measured in layout.
  barHeight: "124px",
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
  /** Rendered glyph size when the layout lowered the floor (crowded phone chart); default {@link stellarGlyphScaleV1}. */
  readonly glyph?: number;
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
  /** Lower floors tried, in order, only when no framing lets every label fit. */
  crowdedGlyphFloors: Object.freeze([0.76, 0.68]),
  /** The fit ignores user zoom beyond the default chart zoom: zooming in is a choice. */
  maxFitZoom: 1.15,
});

/** Rendered size of a chart glyph (disc, name, marker) at a framing scale. */
export function stellarGlyphScaleV1(scale: number, floor: number = STELLAR_CHART_FIT_V1.glyphFloor): number {
  return Math.max(scale, floor);
}

/** Scale a glyph applies inside a layer framed at `scale` so it renders at {@link stellarGlyphScaleV1}. */
export function stellarGlyphCounterScaleV1(scale: number, glyph: number = stellarGlyphScaleV1(scale)): number {
  return scale > 0 ? Math.round(glyph / scale * 1000) / 1000 : 1;
}

function overlaps(a: StellarRectV1, b: StellarRectV1): boolean {
  return a.left < b.right && a.right > b.left && a.top < b.bottom && a.bottom > b.top;
}

function hiddenIn(
  input: StellarChartFitInputV1,
  points: readonly StellarChartPointV1[],
  framing: Pick<StellarChartFramingV1, "scale" | "x" | "y" | "glyph">,
): number {
  const base = input.footprint ?? STELLAR_CHART_FIT_V1.footprint;
  const glyph = framing.glyph ?? stellarGlyphScaleV1(framing.scale);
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

/* ---- Chart labels: no node, name or marker over another ---------------- */

/** A chart node as measured in layout pixels (before zoom and framing). */
export interface StellarLabelNodeV1 {
  readonly id: string;
  /** Anchor (disc centre) in percent of the stage, user zoom applied. */
  readonly x: number;
  readonly y: number;
  /** Full node box width (disc, name and subtitle). */
  readonly width: number;
  /** Node box width with the subtitle hidden (disc and name only). */
  readonly compactWidth: number;
  readonly height: number;
  /** Distance from the box's left edge to the disc centre. */
  readonly anchor: number;
  /** The locked target: placed right after the star, never displaced by another node. */
  readonly locked?: boolean;
}

/** A centred chart glyph (the star, a signal marker) in layout pixels. */
export interface StellarLabelGlyphV1 {
  readonly id: string;
  readonly x: number;
  readonly y: number;
  readonly width: number;
  readonly height: number;
  /** Marker width with its title hidden (glyph only, the name stays its accessible label). */
  readonly compactWidth?: number;
}

/** Input of {@link stellarLabelLayoutV1}. */
export interface StellarLabelInputV1 {
  readonly stage: { readonly width: number; readonly height: number };
  readonly framing: Pick<StellarChartFramingV1, "scale" | "x" | "y" | "glyph">;
  /** User zoom of the node layer (nodes and star are drawn inside it). */
  readonly zoom: number;
  /** HUD surfaces a displaced glyph must not slide under. */
  readonly occluders?: readonly StellarRectV1[];
  /** The system's star: fixed, never moved nor covered. */
  readonly star?: StellarLabelGlyphV1 | null;
  readonly nodes: readonly StellarLabelNodeV1[];
  /** Signal markers: lowest priority, placed last. */
  readonly markers?: readonly StellarLabelGlyphV1[];
  /** Phone-sized HUD: names without subtitles first. */
  readonly preferCompact?: boolean;
}

/** Placement of one glyph: label side, subtitle hidden, displacement in stage pixels. */
export interface StellarLabelPlacementV1 {
  readonly side: "right" | "left";
  readonly compact: boolean;
  /** Phone chart only: the disc alone, its name kept as the accessible label (never the locked target). */
  readonly bare?: boolean;
  readonly dx: number;
  readonly dy: number;
}

/** Result of {@link stellarLabelLayoutV1}: placements and the rectangles they occupy on stage. */
export interface StellarLabelLayoutV1 {
  readonly placements: Readonly<Record<string, StellarLabelPlacementV1>>;
  readonly rects: readonly { readonly id: string; readonly rect: StellarRectV1 }[];
  /** Pairs still overlapping (0 when every glyph found a free place). */
  readonly collisions: number;
}

/** Label layout tuning: displacement rings and the gap kept between glyphs. */
export const STELLAR_LABEL_LAYOUT_V1 = Object.freeze({ ringStep: 10, rings: 8, gap: 8, margin: 4,
  /** The locked node is drawn 5.5 % larger (`.galaxy-v10-node.selected`); its box is reserved at that size. */
  lockedScale: 1.06,
  /** A glyph moved further than this (stage px) is tied to its true position by a leader line. */
  leaderFrom: 24,
  /** Framings whose labels are tried per scale before zooming the orbits out further. */
  candidatesPerScale: 16 });

const LABEL_DIRECTIONS: readonly (readonly [number, number])[] = Object.freeze([
  [0, -1], [0, 1], [1, 0], [-1, 0], [1, -1], [-1, -1], [1, 1], [-1, 1],
]);

function overlapArea(a: StellarRectV1, b: StellarRectV1): number {
  const w = Math.min(a.right, b.right) - Math.max(a.left, b.left);
  const h = Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top);
  return w > 0 && h > 0 ? w * h : 0;
}

/**
 * Resolves label/node collisions on the framed chart. The star stays put;
 * the locked target is placed next, then the other nodes in input order,
 * then the signal markers. Each tries, nearest first, a label on the right
 * or on the left, with or without its subtitle, then small displacements in
 * rings around its orbit position, and keeps the first spot that overlaps
 * nothing already placed, no HUD surface and no stage edge. Pure and
 * deterministic.
 */
export function stellarLabelLayoutV1(input: StellarLabelInputV1): StellarLabelLayoutV1 {
  const layout = labelLayoutPass(input);
  if (layout.collisions === 0 || input.preferCompact) return layout;
  // Still crowded: names without subtitles first, kept only if it frees more glyphs.
  const compact = labelLayoutPass({ ...input, preferCompact: true });
  return compact.collisions < layout.collisions ? compact : layout;
}

function labelLayoutPass(input: StellarLabelInputV1): StellarLabelLayoutV1 {
  const { width, height } = input.stage;
  const { scale, x: offsetX, y: offsetY } = input.framing;
  const { ringStep, rings, gap, margin } = STELLAR_LABEL_LAYOUT_V1;
  const glyph = input.framing.glyph ?? stellarGlyphScaleV1(scale);
  const nodeSize = input.zoom * glyph;
  const markerSize = glyph;
  const toStage = (px: number, py: number) => ({ x: (px / 100) * width * scale + offsetX, y: (py / 100) * height * scale + offsetY });
  const placed: { id: string; rect: StellarRectV1 }[] = [];
  const placements: Record<string, StellarLabelPlacementV1> = {};
  const obstacles = input.occluders ?? [];
  let collisions = 0;
  // Hard limits: a glyph never leaves the chart area nor slides under the HUD.
  const allowed = (rect: StellarRectV1) =>
    rect.left >= margin && rect.top >= margin && rect.right <= width - margin && rect.bottom <= height - margin &&
    !obstacles.some(other => overlapArea(rect, other) > 0);
  const cost = (rect: StellarRectV1) => {
    let area = 0;
    for (const other of placed) area += overlapArea(rect, other.rect);
    return area;
  };
  const inflate = (rect: StellarRectV1): StellarRectV1 =>
    ({ left: rect.left - gap / 2, top: rect.top - gap / 2, right: rect.right + gap / 2, bottom: rect.bottom + gap / 2 });
  const offsets: [number, number][] = [[0, 0]];
  for (let ring = 1; ring <= rings; ring += 1) {
    for (const [ux, uy] of LABEL_DIRECTIONS) offsets.push([ux * ring * ringStep, uy * ring * ringStep]);
  }
  type Candidate = { placement: StellarLabelPlacementV1; rect: StellarRectV1 };
  const choose = (id: string, candidates: (dx: number, dy: number) => Candidate[]) => {
    let best: (Candidate & { area: number }) | null = null;
    for (const [dx, dy] of offsets) {
      for (const candidate of candidates(dx, dy)) {
        if (!allowed(candidate.rect)) continue;
        const area = cost(inflate(candidate.rect));
        if (area === 0) { placements[id] = candidate.placement; placed.push({ id, rect: candidate.rect }); return; }
        if (!best || area < best.area) best = { ...candidate, area };
      }
    }
    // On narrow charts a card or the zoom strip can cover every regular
    // offset. Project the smallest label onto the measured edges. Prefer
    // the nearest clear site while keeping the true destination unchanged.
    if (width <= 640 && (!best || cost(best.rect) > 0)) {
      const variants = candidates(0, 0);
      const compact = variants.filter(v => v.placement.compact);
      const bare = compact.filter(v => v.placement.bare);
      const options = bare.length ? bare : compact.length ? compact : variants;
      const boundaries = [...obstacles, ...placed.map(entry => entry.rect)];
      let nearest = Infinity;
      for (const icon of options) {
        const { left, right, top, bottom } = icon.rect;
        const xs = new Set([0, Math.ceil(margin - left), Math.floor(width - margin - right)]);
        const ys = new Set([0, Math.ceil(margin - top), Math.floor(height - margin - bottom)]);
        for (const box of boundaries) {
          xs.add(Math.floor(box.left - right - gap)).add(Math.ceil(box.right - left + gap));
          ys.add(Math.floor(box.top - bottom - gap)).add(Math.ceil(box.bottom - top + gap));
        }
        for (const dx of xs) for (const dy of ys) {
          const distance = dx * dx + dy * dy;
          if (distance >= nearest || left + dx < margin || right + dx > width - margin) continue;
          const rect = { left: left + dx, right: right + dx, top: top + dy, bottom: bottom + dy };
          if (!allowed(rect)) continue;
          const area = cost(rect);
          if (area > 0 && best && area >= best.area) continue;
          if (!area) nearest = distance;
          best = { rect, placement: { ...icon.placement, dx, dy }, area };
        }
      }
    }
    // Best spot only misses the breathing gap: no collision. No allowed spot at all: it stays put and counts.
    const fallback = best ?? { ...candidates(0, 0)[0], area: 1 };
    collisions += (best ? 0 : 1) + placed.filter(other => overlapArea(fallback.rect, other.rect) > 0).length;
    placements[id] = fallback.placement;
    placed.push({ id, rect: fallback.rect });
  };
  if (input.star) {
    const centre = toStage(input.star.x, input.star.y);
    const w = input.star.width * input.zoom * scale / 2, h = input.star.height * input.zoom * scale / 2;
    const rect = { left: centre.x - w, top: centre.y - h, right: centre.x + w, bottom: centre.y + h };
    if (!allowed(rect)) collisions += 1;
    placed.push({ id: input.star.id, rect });
    placements[input.star.id] = { side: "right", compact: false, dx: 0, dy: 0 };
  }
  const nodes = [...input.nodes.filter(node => node.locked), ...input.nodes.filter(node => !node.locked)];
  for (const node of nodes) {
    const centre = toStage(node.x, node.y);
    const size = nodeSize * (node.locked ? STELLAR_LABEL_LAYOUT_V1.lockedScale : 1);
    const a = node.anchor * size, h = node.height * size / 2;
    const variants: (readonly ["right" | "left", boolean, boolean])[] = input.preferCompact
      ? [["right", true, false], ["left", true, false], ...(node.locked ? [] : [["right", true, true] as const])]
      : [["right", false, false], ["left", false, false], ["right", true, false], ["left", true, false]];
    choose(node.id, (dx, dy) => variants.map(([side, compact, bare]) => {
      const w = (bare ? 2 * node.anchor : compact ? node.compactWidth : node.width) * size;
      const cx = centre.x + dx, cy = centre.y + dy;
      const rect = side === "right"
        ? { left: cx - a, right: cx - a + w, top: cy - h, bottom: cy + h }
        : { left: cx + a - w, right: cx + a, top: cy - h, bottom: cy + h };
      return { placement: bare ? { side, compact, bare, dx, dy } : { side, compact, dx, dy }, rect };
    }));
  }
  for (const marker of input.markers ?? []) {
    const centre = toStage(marker.x, marker.y);
    const w = marker.width * markerSize / 2, h = marker.height * markerSize / 2;
    const narrow = (marker.compactWidth ?? marker.width) * markerSize / 2;
    const variants: (readonly [boolean, number])[] = marker.compactWidth === undefined ? [[false, w]]
      : input.preferCompact ? [[true, narrow], [false, w]] : [[false, w], [true, narrow]];
    choose(marker.id, (dx, dy) => variants.map(([compact, half]) => ({ placement: { side: "right" as const, compact, dx, dy },
      rect: { left: centre.x + dx - half, right: centre.x + dx + half, top: centre.y + dy - h, bottom: centre.y + dy + h } })));
  }
  return { placements, rects: placed, collisions };
}

let lastLabelKey = "";
let lastLabelLayout: StellarLabelLayoutV1 = { placements: {}, rects: [], collisions: 0 };

/** {@link stellarLabelLayoutV1} with a one-entry cache keyed by value, for render-time calls. */
export function stellarLabelLayoutCachedV1(input: StellarLabelInputV1): StellarLabelLayoutV1 {
  const key = JSON.stringify(input);
  if (key !== lastLabelKey) {
    lastLabelLayout = stellarLabelLayoutV1(input);
    lastLabelKey = key;
  }
  return lastLabelLayout;
}

/** Input of {@link stellarChartLayoutV1}: the framing fit plus the label glyphs (stage, framing and HUD come from the fit). */
export interface StellarChartLayoutInputV1 {
  readonly fit: StellarChartFitInputV1;
  readonly labels: Omit<StellarLabelInputV1, "stage" | "framing" | "occluders">;
}

/** Framing and label layout chosen together by {@link stellarChartLayoutV1}. */
export interface StellarChartLayoutV1 {
  readonly framing: StellarChartFramingV1;
  readonly labels: StellarLabelLayoutV1;
}

/** True when a placement moved its glyph far enough to need a leader line. */
export function stellarLabelNeedsLeaderV1(placement: Pick<StellarLabelPlacementV1, "dx" | "dy"> | undefined): boolean {
  return !!placement && Math.hypot(placement.dx, placement.dy) > STELLAR_LABEL_LAYOUT_V1.leaderFrom;
}

/**
 * Chooses the framing with the labels in mind: the first framing (largest
 * scale, then nearest translation) that keeps every node clear of the HUD
 * *and* lets every node, name and marker find a spot without overlap. When
 * space runs short the system's orbits zoom out (smaller scale) rather than
 * pushing labels far away. Falls back to the plain fit and its best-effort
 * labels (`labels.collisions > 0`). Pure and deterministic.
 */
export function stellarChartLayoutV1(input: StellarChartLayoutInputV1): StellarChartLayoutV1 {
  const { fit } = input;
  const label = (framing: StellarChartFramingV1) => stellarLabelLayoutV1({
    ...input.labels, stage: fit.stage, framing, occluders: fit.occluders,
  });
  const plain = stellarChartFramingV1(fit);
  const plainLabels = label(plain);
  const { width, height } = fit.stage;
  if (plainLabels.collisions === 0 || !(width > 0 && height > 0)) return { framing: plain, labels: plainLabels };
  const minScale = fit.minScale ?? STELLAR_CHART_FIT_V1.minScale;
  const step = Math.max(2, fit.step ?? STELLAR_CHART_FIT_V1.step);
  const reachX = Math.ceil(width * 0.3 / step);
  const reachY = Math.ceil(height * 0.3 / step);
  const offsets: [number, number][] = [];
  for (let i = -reachX; i <= reachX; i += 1) {
    for (let j = -reachY; j <= reachY; j += 1) offsets.push([i * step, j * step]);
  }
  offsets.sort((a, b) => (a[0] * a[0] + a[1] * a[1]) - (b[0] * b[0] + b[1] * b[1]) || a[1] - b[1] || a[0] - b[0]);
  const secondary = fit.secondary ?? [];
  let best: StellarChartLayoutV1 = { framing: plain, labels: plainLabels };
  for (const floor of [STELLAR_CHART_FIT_V1.glyphFloor, ...STELLAR_CHART_FIT_V1.crowdedGlyphFloors]) {
  for (const scale of STELLAR_CHART_FIT_V1.scales.filter(value => value >= minScale - 1e-9 && value <= plain.scale + 1e-9)) {
    const glyph = floor === STELLAR_CHART_FIT_V1.glyphFloor ? undefined : stellarGlyphScaleV1(scale, floor);
    const baseX = (1 - scale) * width / 2;
    const baseY = (1 - scale) * height / 2;
    let tried = 0;
    for (const [dx, dy] of offsets) {
      if (tried >= STELLAR_LABEL_LAYOUT_V1.candidatesPerScale) break;
      const candidate = { scale, x: Math.round(baseX + dx), y: Math.round(baseY + dy), ...(glyph === undefined ? {} : { glyph }) };
      if (hiddenIn(fit, fit.points, candidate) > 0 || hiddenIn(fit, secondary, candidate) > 0) continue;
      tried += 1;
      const framing: StellarChartFramingV1 = { ...candidate, fits: true, hidden: 0, hiddenNodes: 0 };
      const labels = label(framing);
      if (labels.collisions === 0) return { framing, labels };
      if (labels.collisions < best.labels.collisions) best = { framing, labels };
    }
  }
  }
  return best;
}

let lastChartLayoutKey = "";
let lastChartLayout: StellarChartLayoutV1 | null = null;

/** {@link stellarChartLayoutV1} with a one-entry cache keyed by value, for render-time calls. */
export function stellarChartLayoutCachedV1(input: StellarChartLayoutInputV1): StellarChartLayoutV1 {
  const key = JSON.stringify(input);
  if (key !== lastChartLayoutKey || !lastChartLayout) {
    lastChartLayout = stellarChartLayoutV1(input);
    lastChartLayoutKey = key;
  }
  return lastChartLayout;
}
