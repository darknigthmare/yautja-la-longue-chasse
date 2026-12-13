/** The Isles V1 · Xeno invasion, « Invasion » (notes de la Bible, ISLES_ARCHIPEL_ZONES section 19.1 : « des humains
 * apparaissent et cherchent les foyers d'infestation pour les éradiquer » ; fiche ISLES_MODES_NOTES_20261213 section 3).
 * Une course à trois camps. Plusieurs foyers tiennent l'île ; des escouades de purge débarquent par vagues, marchent
 * sur les foyers et les brûlent. Le chasseur doit y arriver avant elles : tuer le cœur du foyer et prendre son trophée.
 * Un foyer brûlé est un trophée perdu. Le clan gagne s'il prend plus de foyers que les humains n'en brûlent.
 * Les soldats sont armés : les abattre est permis par le code et rapporte de l'honneur ; les créatures attaquent les
 * deux camps. Ce mode ne fait ni grandir ni pondre les foyers : ils sont un terrain disputé, pas une infestation qui
 * s'étend (mode « Infestation », modules islesInfestation*).
 * Règles pures : même graine et mêmes entrées, même partie. Valeurs dans islesNoteModesV1.json (`xenoInvasion`). */
import {beginIslesModeStepV1, createIslesModeBaseV1, endIslesModeV1, engageIslesModeUnitV1, hurtIslesModeUnitV1, islesModeAllOutV1, islesModeDifficultyV1,
  islesModeDistanceV1, islesModeHealthScaleV1, islesModeInteractsV1, islesModePickV1, islesModeSayV1, islesModeSitesV1, islesModeSpotV1,
  moveIslesModeTowardV1, restoreIslesModeV1, serializeIslesModeV1, spawnIslesModeUnitV1, sweepIslesModeUnitsV1,
  type IslesModeBaseStateV1, type IslesModeCommonRulesV1, type IslesModeHunterSeatV1, type IslesModeInputV1, type IslesModePointV1,
  type IslesModeUnitRulesV1, type IslesModeWorldV1} from "./islesModeCommonV1";

/** Section `xenoInvasion` du fichier de données. */
export interface XenoInvasionRulesV1 {
  durationSeconds: number;
  foci: {count: number; defenders: number; defenderLeash: number; coreHealth: number; trophySeconds: number; trophyRadius: number; honor: number};
  squads: {firstAtSeconds: number; everySeconds: number; size: number; maxActive: number; burnSeconds: number; burnRadius: number; arriveSpread: number};
  units: {defender: IslesModeUnitRulesV1; soldier: IslesModeUnitRulesV1};
  score: {minuteLeft: number; hunterDown: number; focusLost: number};
}

/** Réglages d'une partie. */
export interface XenoInvasionSettingsV1 { difficulty?: string; hunters: IslesModeHunterSeatV1[]; durationSeconds?: number; fociCount?: number }

/** Un foyer. `actif` : disputé ; `purge` : trophée pris par le clan ; `brule` : détruit par les humains. */
export interface XenoInvasionFocusV1 {
  id: string; name: string; x: number; z: number;
  status: "actif" | "purge" | "brule";
  /** Santé du cœur ; les chasseurs le frappent par l'identifiant du foyer. */
  coreHealth: number; coreMax: number;
  /** Secondes de prise de trophée et de mise à feu accumulées. */
  trophy: number; burn: number;
  /** Chasseur qui a tué le cœur. */
  killer: string | null;
}

/** Une escouade de purge ; ses soldats portent son identifiant dans `tag`. */
export interface XenoInvasionSquadV1 { id: string; focusId: string | null; landingX: number; landingZ: number }

/** État d'une partie de Xeno invasion. */
export interface XenoInvasionStateV1 extends IslesModeBaseStateV1 {
  mode: "xeno-invasion";
  durationSeconds: number;
  foci: XenoInvasionFocusV1[];
  squads: XenoInvasionSquadV1[];
  squadTimer: number; squadsSent: number;
  score: {hunters: number; humans: number};
}

const MODE = "xeno-invasion" as const;

/** Crée une partie : les foyers et leurs défenseurs sont placés par la graine, dans les abris de l'île d'abord. */
export function createXenoInvasionV1(world: IslesModeWorldV1, rules: XenoInvasionRulesV1, common: IslesModeCommonRulesV1, seed: number,
  settings: XenoInvasionSettingsV1): XenoInvasionStateV1 {
  const base = createIslesModeBaseV1(MODE, seed, common, settings.difficulty, settings.hunters);
  const difficulty = islesModeDifficultyV1(common, settings.difficulty).rules;
  const scale = {health: islesModeHealthScaleV1(common, difficulty, base.hunters.length), damage: difficulty.enemyDamage};
  const count = Math.max(1, Math.floor(settings.fociCount ?? rules.foci.count));
  const places: {name: string; x: number; z: number}[] = islesModePickV1(islesModeSitesV1(world, "shelter"), count, base);
  while (places.length < count) places.push({name: "un foyer à ciel ouvert", ...islesModeSpotV1(world, base)});
  const state: XenoInvasionStateV1 = {...base, mode: MODE, durationSeconds: settings.durationSeconds ?? rules.durationSeconds, foci: [], squads: [],
    squadTimer: rules.squads.firstAtSeconds, squadsSent: 0, score: {hunters: 0, humans: 0}};
  for (const place of places) {
    const core = Math.round(rules.foci.coreHealth * scale.health);
    const focus: XenoInvasionFocusV1 = {id: "foyer-" + state.nextId++, name: place.name, x: place.x, z: place.z, status: "actif", coreHealth: core, coreMax: core, trophy: 0, burn: 0, killer: null};
    state.foci.push(focus);
    for (let i = 0; i < rules.foci.defenders; i++) spawnIslesModeUnitV1(state, "defender", "foyer", rules.units.defender, islesModeSpotV1(world, state, focus, 6), scale,
      {homeX: focus.x, homeZ: focus.z, leash: rules.foci.defenderLeash, tag: focus.id});
  }
  islesModeSayV1(state, "Les humains viennent brûler les foyers de l'île. Prends le trophée de chaque foyer avant leurs escouades.", common.logLines);
  return state;
}

/** Honneur du groupe : prises, moins les chutes et les foyers perdus ; le temps restant s'ajoute à la victoire. */
export function xenoInvasionHonorV1(state: XenoInvasionStateV1, rules: XenoInvasionRulesV1, won = state.outcome?.won === true): number {
  let honor = state.hunters.reduce((sum, h) => sum + h.honor - h.downs * rules.score.hunterDown, 0) - state.score.humans * rules.score.focusLost;
  if (won) honor += Math.floor(Math.max(0, state.durationSeconds - state.time) / 60) * rules.score.minuteLeft;
  return Math.max(0, Math.round(honor));
}

/** Verdict de la course à cet instant : « clan » ou « humains » dès que l'issue ne peut plus changer, sinon null.
 * À égalité finale, rien ne distingue le clan : les humains l'emportent. */
export function xenoInvasionLeaderV1(state: XenoInvasionStateV1): "clan" | "humains" | null {
  const open = state.foci.filter(focus => focus.status === "actif").length;
  if (state.score.hunters > state.score.humans + open) return "clan";
  if (state.score.humans >= state.score.hunters + open) return "humains";
  return null;
}

function assign(state: XenoInvasionStateV1, squad: XenoInvasionSquadV1): void {
  const open = state.foci.filter(focus => focus.status === "actif");
  const taken = new Set(state.squads.filter(other => other !== squad).map(other => other.focusId));
  const from: IslesModePointV1 = state.units.find(unit => unit.alive && unit.tag === squad.id) ?? {x: squad.landingX, z: squad.landingZ};
  const pool = open.some(focus => !taken.has(focus.id)) ? open.filter(focus => !taken.has(focus.id)) : open;
  pool.sort((a, b) => islesModeDistanceV1(a, from) - islesModeDistanceV1(b, from) || (a.id < b.id ? -1 : 1));
  squad.focusId = pool[0]?.id ?? null;
}

/** Avance la partie de `dt` secondes. Un coup vise l'identifiant d'une unité (créature ou soldat) ou d'un foyer
 * (son cœur). Tenir l'action près d'un cœur mort prend le trophée. */
export function stepXenoInvasionV1(state: XenoInvasionStateV1, input: IslesModeInputV1, dt: number, world: IslesModeWorldV1,
  rules: XenoInvasionRulesV1, common: IslesModeCommonRulesV1): void {
  if (state.outcome || !(dt > 0) || !Number.isFinite(dt)) return;
  const strikes = beginIslesModeStepV1(state, input, dt);

  for (const strike of strikes) {
    const unit = state.units.find(item => item.id === strike.targetId && item.alive);
    if (unit) { hurtIslesModeUnitV1(state, unit, strike.damage, strike.hunter); continue; }
    const focus = state.foci.find(item => item.id === strike.targetId && item.status === "actif" && item.coreHealth > 0);
    if (!focus) continue;
    focus.coreHealth = Math.max(0, focus.coreHealth - strike.damage);
    if (focus.coreHealth > 0) continue;
    focus.killer = strike.hunter.id; strike.hunter.kills++;
    state.events.push({type: "core-dead", id: focus.id, by: strike.hunter.id, x: focus.x, z: focus.z});
    islesModeSayV1(state, strike.hunter.name + " tue le cœur du foyer de " + focus.name + ". Reste à prendre le trophée.", common.logLines);
  }

  // Trophées : tenir l'action près d'un cœur mort.
  for (const focus of state.foci) {
    if (focus.status !== "actif" || focus.coreHealth > 0) continue;
    const taker = state.hunters.find(h => islesModeInteractsV1(h, input) && islesModeDistanceV1(h, focus) <= rules.foci.trophyRadius);
    if (!taker) continue;
    focus.trophy += dt;
    if (focus.trophy < rules.foci.trophySeconds) continue;
    focus.status = "purge"; state.score.hunters++; taker.honor += rules.foci.honor;
    state.events.push({type: "focus-claimed", id: focus.id, by: taker.id, x: focus.x, z: focus.z});
    islesModeSayV1(state, taker.name + " prend le trophée du foyer de " + focus.name + " (" + state.score.hunters + " pour le clan).", common.logLines);
  }

  // Débarquements.
  const living = (squad: XenoInvasionSquadV1) => state.units.some(unit => unit.alive && unit.tag === squad.id);
  state.squads = state.squads.filter(living);
  state.squadTimer -= dt;
  if (state.squadTimer <= 0) {
    state.squadTimer += rules.squads.everySeconds;
    if (state.squads.length < rules.squads.maxActive && state.foci.some(focus => focus.status === "actif")) {
      const landings = islesModeSitesV1(world, "landing");
      const landing: IslesModePointV1 = landings.length ? landings[state.squadsSent % landings.length] : islesModeSpotV1(world, state);
      const squad: XenoInvasionSquadV1 = {id: "escouade-" + state.nextId++, focusId: null, landingX: landing.x, landingZ: landing.z};
      const difficulty = islesModeDifficultyV1(common, state.difficulty).rules;
      for (let i = 0; i < rules.squads.size; i++) spawnIslesModeUnitV1(state, "soldier", "humains", rules.units.soldier, islesModeSpotV1(world, state, landing, rules.squads.arriveSpread),
        {health: difficulty.enemyHealth, damage: difficulty.enemyDamage}, {tag: squad.id});
      state.squads.push(squad); state.squadsSent++;
      state.events.push({type: "squad-landed", id: squad.id, x: landing.x, z: landing.z});
      islesModeSayV1(state, "Une escouade de purge débarque.", common.logLines);
    }
  }
  for (const squad of state.squads) {
    const focus = state.foci.find(item => item.id === squad.focusId);
    if (!focus || focus.status !== "actif") assign(state, squad);
  }

  // Unités : créatures de foyer contre tous, soldats contre créatures et chasseurs vus.
  const anyHunter = () => true;
  const burning = new Set<string>();
  for (const unit of state.units) {
    if (!unit.alive) continue;
    if (unit.team === "foyer") {
      if (!engageIslesModeUnitV1(state, unit, dt, world, common.hunter, other => other.team === "humains", anyHunter)) moveIslesModeTowardV1(unit, {x: unit.homeX, z: unit.homeZ}, unit.speed, dt, world);
      continue;
    }
    if (engageIslesModeUnitV1(state, unit, dt, world, common.hunter, other => other.team === "foyer", anyHunter)) continue;
    const squad = state.squads.find(item => item.id === unit.tag), focus = state.foci.find(item => item.id === squad?.focusId);
    if (!focus) { unit.alive = false; state.events.push({type: "squad-withdraws", id: unit.id, x: unit.x, z: unit.z}); continue; }
    if (moveIslesModeTowardV1(unit, focus, unit.speed, dt, world) <= rules.squads.burnRadius && !state.units.some(other => other.alive && other.team === "foyer" && other.tag === focus.id)) burning.add(focus.id);
  }
  for (const focus of state.foci) {
    if (focus.status !== "actif" || !burning.has(focus.id)) continue;
    if (focus.burn === 0) { state.events.push({type: "burn-start", id: focus.id, x: focus.x, z: focus.z}); islesModeSayV1(state, "Une escouade met le feu au foyer de " + focus.name + ".", common.logLines); }
    focus.burn += dt;
    if (focus.burn < rules.squads.burnSeconds) continue;
    focus.status = "brule"; state.score.humans++;
    state.events.push({type: "focus-burned", id: focus.id, x: focus.x, z: focus.z});
    islesModeSayV1(state, "Le foyer de " + focus.name + " brûle : trophée perdu (" + state.score.humans + " pour les humains).", common.logLines);
  }
  sweepIslesModeUnitsV1(state);

  // Fins de partie.
  const leader = xenoInvasionLeaderV1(state);
  if (islesModeAllOutV1(state)) endIslesModeV1(state, false, "chasseurs-tombes", "Tous les chasseurs sont tombés : les humains nettoient l'île à leur façon.", xenoInvasionHonorV1(state, rules, false));
  else if (leader === "clan") endIslesModeV1(state, true, "foyers-pris", "Le clan a pris " + state.score.hunters + " foyers contre " + state.score.humans + " brûlés : la chasse est à lui.", xenoInvasionHonorV1(state, rules, true));
  else if (leader === "humains") endIslesModeV1(state, false, "foyers-brules", "Les humains ont brûlé " + state.score.humans + " foyers : il ne reste rien à rapporter au clan.", xenoInvasionHonorV1(state, rules, false));
  else if (state.time >= state.durationSeconds) {
    const won = state.score.hunters > state.score.humans;
    endIslesModeV1(state, won, won ? "temps-aux-points" : "temps-ecoule", won ? "Le temps est écoulé : le clan mène aux trophées." : "Le temps est écoulé sans avance du clan.", xenoInvasionHonorV1(state, rules, won));
  }
}

/** Ce que le HUD affiche : la marque des deux camps, les foyers encore disputés, le temps restant. */
export function xenoInvasionHudV1(state: XenoInvasionStateV1): {clan: number; humans: number; open: number; remaining: number; squads: number; objective: string} {
  const open = state.foci.filter(focus => focus.status === "actif"), ready = open.some(focus => focus.coreHealth <= 0);
  return {clan: state.score.hunters, humans: state.score.humans, open: open.length, remaining: Math.max(0, Math.ceil(state.durationSeconds - state.time)), squads: state.squads.length,
    objective: state.outcome ? "Course close" : ready ? "Prendre le trophée du cœur abattu" : "Tuer le cœur d'un foyer avant les escouades"};
}

/** Texte de sauvegarde de la partie. */
export const serializeXenoInvasionV1 = (state: XenoInvasionStateV1): string => serializeIslesModeV1(state);

/** Relit une sauvegarde ; null si le texte n'est pas une partie de Xeno invasion valide. */
export const restoreXenoInvasionV1 = (text: string): XenoInvasionStateV1 | null =>
  restoreIslesModeV1<XenoInvasionStateV1>(text, MODE, ["foci", "squads", "squadTimer", "score", "durationSeconds"]);
