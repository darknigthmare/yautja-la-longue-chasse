/**
 * The Isles V1 · the Bible suite on screen and in the scene (phase 2b, 13 December 2026).
 *
 * Pure helpers between the host (islesBibleSuiteHostV1.ts) and IslesModeV1.tsx:
 * - `islesBibleSuiteUiStepV1`: keeps the subtitle queue and the last radio line, and builds the HUD strip view;
 * - `islesBibleSuiteEntitiesV1`: appends the suite's things to the scene's entity list (rival hunters, Thar-Kesh, trial
 *   rings, the infra draw lists by graphics quality, the decor of Grayhaven), reusing pooled entity objects so that the
 *   per-frame path allocates nothing once the pool is warm;
 * - `islesBibleSuitePanelViewV1`: the data of the « Bible » sub-panel (lairs, Mara's market, trials, island missions,
 *   settings), computed only while the panel is open.
 * Every number lives in ISLES_BIBLE_SUITE_UI_V1.
 */
import type {IslesViewEntityV1} from "./islesSceneV1";
import {
  islesBibleSuiteBountiesV1, islesBibleSuiteLairPanelV1, islesBibleSuiteMarketV1, islesBibleSuiteMissionBoardV1, islesBibleSuiteTrialListV1,
  type IslesBibleSuiteOutV1, type IslesBibleSuiteStateV1,
} from "./islesBibleSuiteHostV1";
import {
  ISLES_ACTIONS_V1, ISLES_DIFFICULTIES_V1, ISLES_THERMAL_PALETTES_V1, islesActionKeyLabelV1, islesMarkerStyleV1, islesPadRadialEntriesV1, islesTextScaleV1,
  type IslesAccessibilityV1, type IslesColorModeV1, type IslesDifficultyIdV1, type IslesEffectScalesV1, type IslesMarkerKindV1,
} from "./islesBibleSuiteSettingsV1";
import type {IslesSuiteGrayhavenStoryV1} from "./islesBibleSuiteGrayhavenV1";
import {islesAiDifficultyPanelV1} from "./islesAiDifficultyV1";

/** Graphics quality of the suite's draw lists (islesSuiteWorldBudgetV1 reads the same three words). */
export type IslesSuiteQualityV1 = "low" | "medium" | "high";

/** Tuning of the suite's screen and scene (colours, caps by quality, distances). */
export const ISLES_BIBLE_SUITE_UI_V1 = Object.freeze({
  /** Subtitles waiting at most (the oldest is dropped beyond). */
  maxSubtitles: 4,
  /** Metres beyond which nothing of the suite is drawn. */
  drawMeters: 260,
  /** At most this many of each kind drawn per frame, by quality (low cuts the decorative lamps and lights). */
  caps: {low: {lamps: 0, lights: 0, stacks: 2, lanterns: 4}, medium: {lamps: 24, lights: 12, stacks: 6, lanterns: 10}, high: {lamps: 80, lights: 40, stacks: 12, lanterns: 24}} as const,
  colors: {rival: "#6f7a4a", thar: "#4a1a16", ring: "#7fe3ff", ringNext: "#ffd36a", start: "#ffb547", lampPost: "#3a3d40", stack: "#8a857c", aviation: "#ff3a2a",
    altarMark: "#c4453a", mask: "#d8cfb8", lanternLit: "#ffb547", lanternDark: "#5a4a3a", vashtar: "#ffdf8a", victim: "#7a2a22"},
  /** Scale of the Thar-Kesh body against a rival's (he is larger: a Bad Blood veteran). */
  tharScale: 1.25,
  /** A lamp post that falls on a roof, a wall or the water moves at most this far (2 m steps) to open ground, else is not drawn. */
  lampSnapMeters: 6,
  /** Ring marker scale (the scene's marker is a 0.9 m ring). */
  ringScale: 4,
  /** Lanterns of the square of Grayhaven: a circle of this radius around the festival spot. */
  lanternRadius: 9,
  /** A cache of a zone point (loot): components in [min, max] and the chance of a medicomp, rolled from the point's seed. */
  cacheLoot: {components: [1, 3] as const, medicompChance: 0.3},
  /** Metres around a rescue participant of an event where G frees it. */
  rescueMeters: 3,
  /** Reinforced outlines: a ring under each body within this many metres (player, armed people, non-combatants). */
  outlineMeters: 60,
  outlineScale: 1.6,
  /** Onboarding snapshot: trophies carried that count as « mains pleines », metres to the altar, metres above the ground
   * that count as « hauteur », metres within which an unarmed person is « en vue ». */
  /** Health of a vehicle the suite places (scavenger trucks of Grayhaven's camps). */
  propVehicleHealth: 120,
  carriedFull: 3, altarMeters: 8, heightLayerMeters: 2.5, unarmedSightMeters: 25,
});

/** What a cache gives: components and maybe one medicomp. Deterministic from its seed. */
export function islesSuiteCacheLootV1(seed: number): {components: number; medicomp: boolean} {
  const [min, max] = ISLES_BIBLE_SUITE_UI_V1.cacheLoot.components;
  let h = Math.imul(seed ^ 0x9e3779b1, 0x85ebca6b) >>> 0;
  const components = min + (h % (max - min + 1));
  h = Math.imul(h ^ (h >>> 13), 0xc2b2ae35) >>> 0;
  return {components, medicomp: h / 4294967296 < ISLES_BIBLE_SUITE_UI_V1.cacheLoot.medicompChance};
}

/**
 * Whether a trophy of the profile may be traded at Mara's (decision of 13 December 2026): never an exceptional one —
 * a boss (its kind is a boss id or a boss spoil), a legendary (a named trophy), a relic, or a reward of the Bible or the suite.
 */
export function islesSuiteTradeableTrophyV1(trophy: {id: string; kind: string; named?: string}, exceptionalKinds: ReadonlySet<string>): boolean {
  return !trophy.named && !exceptionalKinds.has(trophy.kind) && !trophy.kind.startsWith("relique:") && !trophy.id.startsWith("bible:") && !trophy.id.startsWith("suite:");
}

/** Marker colour of a kind in the colour mode of the settings (islesMarkerStyleV1). */
export function islesSuiteMarkerColorV1(kind: IslesMarkerKindV1, mode: IslesColorModeV1): string {
  return islesMarkerStyleV1(kind, mode).color;
}

/** The thermal ramp of a colour mode as SVG feComponentTransfer tables (one per channel, cold to hot). */
export function islesSuiteThermalTablesV1(mode: IslesColorModeV1): {r: string; g: string; b: string} {
  const ramp = ISLES_THERMAL_PALETTES_V1[mode];
  const channel = (offset: number) => ramp.map(hex => (parseInt(hex.slice(1 + offset, 3 + offset), 16) / 255).toFixed(3)).join(" ");
  return {r: channel(0), g: channel(2), b: channel(4)};
}

/** The HUD strip of the suite (radio banner, subtitle, objective, hint, chrono) and the accessibility it applies. */
export interface IslesBibleSuiteHudV1 {
  radio: string | null;
  subtitle: {speaker: string; text: string; gesture: string | null} | null;
  objective: string | null;
  hint: string | null;
  combatForbidden: string | null;
  trial: IslesBibleSuiteOutV1["hud"]["trial"];
  /** Text scale (settings text size) and whether subtitles show. */
  textScale: number;
  subtitles: boolean;
  /** Multipliers of shake, flashes and blur (0..1). */
  effects: IslesEffectScalesV1;
  colorMode: IslesAccessibilityV1["colorMode"];
  quality: IslesSuiteQualityV1;
  /** Thar-Kesh while he fights: his name, phase and health (0..1) for the boss bar. */
  boss?: {label: string; phase: string; health01: number} | null;
  /** The gamepad radial menu while it is held open: entry labels and the highlighted one. */
  radial?: {entries: string[]; pick: number | null} | null;
}

/** The screen memory of the suite: subtitle queue, entity pool. */
export interface IslesBibleSuiteUiStateV1 {
  queue: {speaker: string; text: string; gesture: string | null; seconds: number}[];
  /** Real seconds at which the subtitle in front started (-1: none). */
  frontSince: number;
  pool: Map<string, IslesViewEntityV1>;
}

export function createIslesBibleSuiteUiV1(): IslesBibleSuiteUiStateV1 {
  return {queue: [], frontSince: -1, pool: new Map()};
}

/** Reads a stored quality word, medium by default. */
export function islesSuiteQualityV1(raw: unknown): IslesSuiteQualityV1 {
  return raw === "low" || raw === "medium" || raw === "high" ? raw : "medium";
}

/**
 * One frame of the screen: queues the subtitles of `out`, drops the one in front once its seconds ran out (real seconds
 * `now`), and returns the strip to show. `out` may be null (no step this frame): the queue still runs.
 */
export function islesBibleSuiteUiStepV1(ui: IslesBibleSuiteUiStateV1, suite: IslesBibleSuiteStateV1, out: IslesBibleSuiteOutV1 | null, now: number,
  quality: IslesSuiteQualityV1): IslesBibleSuiteHudV1 {
  const a = suite.settings.accessibility;
  if (out) for (const line of out.subtitles) ui.queue.push({speaker: line.speaker, text: line.text, gesture: line.gesture ?? null, seconds: line.seconds});
  while (ui.queue.length > ISLES_BIBLE_SUITE_UI_V1.maxSubtitles) { ui.queue.shift(); ui.frontSince = now; }
  if (ui.queue.length && ui.frontSince < 0) ui.frontSince = now;
  while (ui.queue.length && now - ui.frontSince >= ui.queue[0].seconds) { ui.queue.shift(); ui.frontSince = ui.queue.length ? now : -1; }
  const front = ui.queue[0];
  return {radio: suite.radioLine?.text ?? null, subtitle: front ? {speaker: front.speaker, text: front.text, gesture: front.gesture} : null,
    objective: out?.hud.objective ?? null, hint: out?.hud.hint ?? null, combatForbidden: out?.hud.combatForbidden ?? null, trial: out?.hud.trial ?? null,
    textScale: islesTextScaleV1(a), subtitles: a.subtitles, effects: a.effects, colorMode: a.colorMode, quality};
}

/** What the entity builder needs of the world. */
export interface IslesBibleSuiteSceneCtxV1 {
  hunter: {x: number; z: number};
  heightAt: (x: number, z: number) => number;
  /** Whether a lamp post may stand at a point (open walkable ground, not a roof, the water or a wall); all when omitted. */
  lampOk?: (x: number, z: number) => boolean;
  quality: IslesSuiteQualityV1;
  /** The festival spot of Grayhaven's square and the altar of the judgement, when known. */
  square: {x: number; z: number} | null;
  altar: {x: number; z: number} | null;
  /** Whether the hunter is below or inside (nothing of the surface is drawn then). */
  inside: boolean;
  /** Colour mode of the settings: the next ring takes the « objectif » marker colour of that mode. */
  colorMode?: IslesColorModeV1;
}

/** A reinforced outline (accessibility): a pooled ring marker under a body, in the marker colour of its kind. */
export function islesSuiteOutlineV1(ui: IslesBibleSuiteUiStateV1, list: IslesViewEntityV1[], id: string, x: number, y: number, z: number, color: string): void {
  const e = pooled(ui, "suite:outline:" + id, "marker");
  e.x = x; e.y = y; e.z = z; e.color = color; e.scale = ISLES_BIBLE_SUITE_UI_V1.outlineScale; list.push(e);
}

/** A pooled entity, reset to `kind` and placed; the same object is returned every frame for the same id. */
function pooled(ui: IslesBibleSuiteUiStateV1, id: string, kind: IslesViewEntityV1["kind"]): IslesViewEntityV1 {
  let e = ui.pool.get(id);
  if (!e) { e = {id, kind, x: 0, y: 0, z: 0, facing: 0}; ui.pool.set(id, e); }
  return e;
}

/**
 * Appends what the suite draws this frame to `list` (the scene's entity list). Uses `out.render` of the last step.
 * Rival hunters and Thar-Kesh use the scene's Yautja volume; rings are markers (the next one also a beacon); the infra
 * lamps, lights and stacks are simple decor volumes, capped by quality; Grayhaven's altar mark and lanterns too.
 */
export function islesBibleSuiteEntitiesV1(ui: IslesBibleSuiteUiStateV1, out: IslesBibleSuiteOutV1 | null, list: IslesViewEntityV1[], ctx: IslesBibleSuiteSceneCtxV1): void {
  if (!out || ctx.inside) return;
  const T = ISLES_BIBLE_SUITE_UI_V1, C = T.colors, cap = T.caps[ctx.quality], far = T.drawMeters, hx = ctx.hunter.x, hz = ctx.hunter.z;
  const near = (x: number, z: number) => Math.abs(x - hx) < far && Math.abs(z - hz) < far;
  const put = (id: string, kind: IslesViewEntityV1["kind"], x: number, z: number, more: (e: IslesViewEntityV1) => void, y?: number) => {
    const e = pooled(ui, id, kind);
    e.x = x; e.z = z; e.y = y ?? ctx.heightAt(x, z); e.facing = 0; e.scale = undefined; e.size = undefined; e.color = undefined;
    more(e); list.push(e);
  };
  const r = out.render;
  for (const rival of r.rivals) if (near(rival.x, rival.z)) put("suite:rival:" + rival.id, "yautja", rival.x, rival.z, e => {
    e.facing = rival.heading; e.color = C.rival; e.moving = rival.intent !== "claim-watch" && rival.intent !== "greet"; });
  if (r.thar.fight && near(r.thar.fight.x, r.thar.fight.z)) put("suite:thar", "yautja", r.thar.fight.x, r.thar.fight.z, e => { e.color = C.thar; e.scale = T.tharScale; });
  for (const victim of r.thar.victims) if (!victim.found && near(victim.x, victim.z)) put("suite:victim:" + victim.id, "decor", victim.x, victim.z, e => { e.size = [1.8, 0.6, 0.3]; e.color = C.victim; });
  for (const trial of r.trialRings) {
    const rings = trial.rings;
    if (trial.start && rings.length) { const p = rings[0]; if (near(p.x, p.z)) put("suite:trial:" + trial.trialId + ":start", "marker", p.x, p.z, e => { e.color = C.start; e.scale = T.ringScale; }, p.y); continue; }
    const next = rings[trial.next], after = rings[trial.next + 1];
    if (next) {
      put("suite:trial:next", "marker", next.x, next.z, e => { e.color = ctx.colorMode && ctx.colorMode !== "standard" ? islesSuiteMarkerColorV1("objectif", ctx.colorMode) : C.ringNext; e.scale = T.ringScale; }, next.y);
      put("suite:trial:beacon", "beacon", next.x, next.z, () => undefined, next.y);
    }
    if (after) put("suite:trial:after", "marker", after.x, after.z, e => { e.color = C.ring; e.scale = T.ringScale * 0.8; }, after.y);
  }
  const world = r.world;
  if (world) {
    let n = 0;
    for (const lamp of world.draw.lamps) { if (n >= cap.lamps) break; if (!near(lamp[0], lamp[1])) continue;
      // A post that falls on a roof, a wall or the water moves to the nearest open ground within `lampSnapMeters`, else is dropped.
      let lx = lamp[0], lz = lamp[1];
      if (ctx.lampOk && !ctx.lampOk(lx, lz)) {
        let found = false;
        for (let r = 2; r <= T.lampSnapMeters && !found; r += 2) for (let k = 0; k < 8 && !found; k++) {
          const x = lamp[0] + Math.cos(k * Math.PI / 4) * r, z = lamp[1] + Math.sin(k * Math.PI / 4) * r;
          if (ctx.lampOk(x, z)) { lx = x; lz = z; found = true; }
        }
        if (!found) continue;
      }
      put("suite:lamp:" + n, "decor", lx, lz, e => { e.size = [0.25, 0.25, 6]; e.color = C.lampPost; }); n++; }
    n = 0;
    for (const light of world.draw.lights) { if (n >= cap.lights) break; if (light.level <= 0 || !near(light.x, light.z)) continue;
      put("suite:light:" + light.id, "decor", light.x, light.z, e => { e.size = [0.6, 0.6, 0.6]; e.color = light.color; }, ctx.heightAt(light.x, light.z) + light.y); n++; }
    n = 0;
    for (const stack of world.draw.stacks) { if (n >= cap.stacks) break; if (!near(stack.x, stack.z)) continue;
      put("suite:stack:" + stack.id, "decor", stack.x, stack.z, e => { e.size = [5, 5, stack.height]; e.color = C.stack; });
      for (let i = 0; i < stack.aviation.length; i++) { const a = stack.aviation[i]; if (a.level > 0) put("suite:stack:" + stack.id + ":av" + i, "decor", stack.x, stack.z,
        e => { e.size = [0.8, 0.8, 0.5]; e.color = C.aviation; }, ctx.heightAt(stack.x, stack.z) + a.y); }
      n++; }
  }
  const g = r.grayhaven;
  if (g && ctx.altar && g.altar.mark && near(ctx.altar.x, ctx.altar.z)) {
    put("suite:altar-mark", "decor", ctx.altar.x + 1.5, ctx.altar.z, e => { e.size = [0.2, 1.4, 1.4]; e.color = C.altarMark; });
    if (g.altar.mask !== "absent") put("suite:altar-mask", "decor", ctx.altar.x - 1.5, ctx.altar.z, e => { e.size = [0.5, 0.6, g.altar.mask === "broken" ? 0.2 : 0.6]; e.color = C.mask; });
  }
  if (g && ctx.square && near(ctx.square.x, ctx.square.z)) {
    const count = Math.min(cap.lanterns, g.lanterns.count);
    for (let i = 0; i < count; i++) {
      const a = i / Math.max(1, count) * Math.PI * 2, x = ctx.square.x + Math.cos(a) * T.lanternRadius, z = ctx.square.z + Math.sin(a) * T.lanternRadius;
      put("suite:lantern:" + i, "decor", x, z, e => { e.size = [0.4, 0.4, 0.5]; e.color = g.lanterns.lit ? C.lanternLit : C.lanternDark; }, ctx.heightAt(x, z) + 2.4);
    }
    if (g.lanterns.vashtar !== "none") put("suite:lantern:vashtar", "decor", ctx.square.x, ctx.square.z, e => { e.size = [0.7, 0.7, 0.8];
      e.color = g.lanterns.vashtar === "lit" ? C.vashtar : C.lanternDark; }, ctx.heightAt(ctx.square.x, ctx.square.z) + 3);
  }
}

/** Context of the panel: the profile's standing, the place, the hour. */
export interface IslesBibleSuitePanelCtxV1 {
  island: string | null; lair: string | null; discovered: readonly string[]; visited: readonly string[]; reputation: number; hour: number; worldHour: number;
  night: boolean; weather: string | null; missionsDone: Readonly<Record<string, string>>; storyFlags: readonly string[]; openIslands: readonly string[];
  story: IslesSuiteGrayhavenStoryV1; trophies: number; lairNames: Readonly<Record<string, string>>; islandName: (id: string) => string;
  /** At Mara's stall (the market is offered only there), and the trophies of the profile that may be traded. */
  atStall?: boolean;
  tradeable?: readonly {id: string; label: string}[];
  /** Ways noted for the ship (fast travel points found), with their place. */
  travel?: readonly {id: string; name: string}[];
}

/** The data of the « Bible » sub-panel. */
export interface IslesBibleSuitePanelViewV1 {
  materials: {bone: number; leather: number; components: number; fragments: number};
  lair: {id: string; name: string; level: number | null; labels: string[]; services: string[]; upgrade: {ok: boolean; label: string | null; cost: string | null; reason: string}} | null;
  market: {open: boolean; atStall: boolean; trophies: number; tradeable: {id: string; label: string}[]; offers: {id: string; label: string; price: number; available: boolean; reason: string | null}[]};
  travel: {id: string; name: string}[];
  trials: {id: string; label: string; island: string; brief: string; unlocked: boolean; inWindow: boolean; best: number | null; medals: string[]; times: {or: number; argent: number; bronze: number}}[];
  missions: {island: string | null; active: string | null; list: {id: string; title: string; giver: string; brief: string; available: boolean; done: boolean}[]; bounties: string[]};
  settings: {difficulty: IslesDifficultyIdV1; locked: boolean; rules: {id: IslesDifficultyIdV1; label: string; text: string}[]; accessibility: IslesAccessibilityV1;
    onboarding: {guidedHunt: boolean; tips: boolean}; bindings: {id: string; label: string; keys: string; pad: string}[]; radial: string[];
    /** Difficulty of the AI (lot J, IA9): presets and sliders. */
    ai: ReturnType<typeof islesAiDifficultyPanelV1>};
}

const seconds = (s: number) => Math.floor(s / 60) + ":" + String(Math.floor(s % 60)).padStart(2, "0");
export const islesSuiteChronoTextV1 = seconds;

/** Builds the panel's data (call only while it is open). */
export function islesBibleSuitePanelViewV1(suite: IslesBibleSuiteStateV1, ctx: IslesBibleSuitePanelCtxV1): IslesBibleSuitePanelViewV1 {
  const m = suite.rewards.materials;
  let lair: IslesBibleSuitePanelViewV1["lair"] = null;
  if (ctx.lair) {
    const p = islesBibleSuiteLairPanelV1(suite, ctx.lair, ctx.discovered), next = p.upgrade.next;
    lair = {id: ctx.lair, name: ctx.lairNames[ctx.lair] ?? ctx.lair, level: p.level, labels: p.labels, services: [...p.services],
      upgrade: {ok: p.upgrade.ok, label: next ? "Niveau " + next.level + " · " + next.label : null,
        cost: next ? next.cost.bone + " os · " + next.cost.leather + " cuir · " + next.cost.components + " composants" : null, reason: p.upgrade.reason}};
  }
  const market = islesBibleSuiteMarketV1(suite, ctx.story, ctx.worldHour);
  const trials = islesBibleSuiteTrialListV1(suite, {visited: ctx.visited, reputation: ctx.reputation, hour: ctx.hour, weather: ctx.weather})
    .map(t => ({id: t.id, label: t.label, island: ctx.islandName(t.island), brief: t.brief, unlocked: t.unlocked, inWindow: t.inWindow, best: t.best, medals: [...t.medals],
      times: {or: t.times.or, argent: t.times.argent, bronze: t.times.bronze}}));
  const board = ctx.island ? islesBibleSuiteMissionBoardV1(suite, ctx.island, {missionsDone: ctx.missionsDone, storyFlags: ctx.storyFlags, night: ctx.night,
    reputation: ctx.reputation, openIslands: ctx.openIslands}) : [];
  const bounties = islesBibleSuiteBountiesV1(suite, {island: ctx.island, night: ctx.night, missionsDone: ctx.missionsDone});
  const s = suite.settings, b = s.bindings;
  return {
    materials: {bone: m.bone, leather: m.leather, components: m.components, fragments: m.fragments},
    lair,
    travel: [...(ctx.travel ?? [])],
    market: {open: market.open, atStall: ctx.atStall ?? false, trophies: ctx.trophies, tradeable: [...(ctx.tradeable ?? [])], offers: market.offers.map(o => ({id: o.id, label: o.label, price: o.price, available: o.available, reason: o.reason}))},
    trials,
    missions: {island: ctx.island ? ctx.islandName(ctx.island) : null, active: suite.islands.active?.id ?? null,
      list: board.map(item => ({id: item.mission.id, title: item.mission.title, giver: item.mission.giver.name, brief: item.mission.brief, available: item.available, done: item.done})),
      bounties: bounties.map(bounty => bounty.label + " · " + bounty.text + " · honneur " + bounty.honor)},
    settings: {difficulty: s.difficulty.id, locked: s.difficulty.lockedAtCreation || s.difficulty.id === "hardcore",
      rules: (Object.keys(ISLES_DIFFICULTIES_V1) as IslesDifficultyIdV1[]).map(id => { const d = ISLES_DIFFICULTIES_V1[id];
        return {id, label: d.label, text: "vue des humains ×" + d.humanSightMultiplier + " · alerte ×" + d.alertRiseMultiplier + " · retombe en " + d.alertLoseSeconds + " s · contamination "
          + d.contamination.label + (d.marks.automatic ? " · marques automatiques" : " · scan pour marquer") + (d.death.reputationLevelsLost ? " · la mort coûte un niveau de réputation" : "")
          + (d.changeableAnytime ? "" : " · fixé à la création")}; }),
      accessibility: s.accessibility, onboarding: {guidedHunt: s.onboarding.guidedHunt, tips: s.onboarding.tips}, ai: islesAiDifficultyPanelV1(s.ai),
      bindings: ISLES_ACTIONS_V1.map(action => ({id: action.id, label: action.label, keys: islesActionKeyLabelV1(b, action.id, "keyboard"), pad: islesActionKeyLabelV1(b, action.id, "gamepad")})),
      radial: islesPadRadialEntriesV1(b).map(entry => ISLES_ACTIONS_V1.find(action => action.id === entry.action)?.label ?? entry.action)},
  };
}
