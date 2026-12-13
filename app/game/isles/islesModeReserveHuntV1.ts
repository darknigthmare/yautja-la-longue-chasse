/** The Isles V1 · Reserve Hunt, « Chasse de la Réserve » (notes de la Bible, ISLES_ARCHIPEL_ZONES section 19.1 : titre
 * seul, « proche du Grand gibier » ; fiche ISLES_MODES_NOTES_20261213 section 5).
 * Les notes ne disent rien de ce mode. Il reprend donc ce que le jeu appelle déjà la Réserve (app/game/systems/
 * reserveHuntV1.ts : des proies gardées en stase, un lot choisi, une avance laissée à la proie) et le pose sur une île
 * fermée : le clan largue un lot de proies, leur laisse une avance, puis ouvre la chasse. Chaque proie tuée doit être
 * prise en trophée ; une proie qui atteint une sortie de l'île est perdue. La partie se gagne en rapportant la pièce
 * maîtresse du lot et assez de trophées (le quota) ; elle se perd si la pièce maîtresse s'échappe, si le quota devient
 * hors d'atteinte, si le temps passe ou si les chasseurs tombent.
 * Code du clan : une proie de la Réserve doit pouvoir se défendre (`armed`) ; un lot qui ne le respecte pas est refusé.
 * Règles pures : même graine et mêmes entrées, même partie. Valeurs dans islesNoteModesV1.json (`reserveHunt`). */
import {beginIslesModeStepV1, createIslesModeBaseV1, endIslesModeV1, engageIslesModeUnitV1, hurtIslesModeHunterV1, hurtIslesModeUnitV1, islesModeAllOutV1,
  islesModeDifficultyV1, islesModeDistanceV1, islesModeHealthScaleV1, islesModeHunterActiveV1, islesModeInteractsV1, islesModePerceivesV1, islesModeSayV1,
  islesModeSitesV1, islesModeSpotV1, moveIslesModeTowardV1, restoreIslesModeV1, serializeIslesModeV1, spawnIslesModeUnitV1, sweepIslesModeUnitsV1,
  type IslesModeBaseStateV1, type IslesModeCommonRulesV1, type IslesModeHunterSeatV1, type IslesModeHunterV1, type IslesModeInputV1, type IslesModePointV1,
  type IslesModeUnitRulesV1, type IslesModeUnitV1, type IslesModeWorldV1} from "./islesModeCommonV1";

/** Conduite d'une proie : elle fuit vers une sortie, attend en embuscade, ou traque le chasseur. */
export type ReserveHuntBehaviourV1 = "fuit" | "embusque" | "traque";

/** Fiche d'une proie de la Réserve. `armed` : elle peut se défendre (armes ou armes naturelles). */
export interface ReserveHuntPreyRulesV1 extends IslesModeUnitRulesV1 { behaviour: ReserveHuntBehaviourV1; armed: boolean }

/** Un lot : les proies ordinaires et la pièce maîtresse. */
export interface ReserveHuntLotRulesV1 { label: string; prey: {kind: string; count: number}[]; alpha: string }

/** Section `reserveHunt` du fichier de données. */
export interface ReserveHuntRulesV1 {
  durationSeconds: number;
  headStartOptions: number[]; defaultHeadStart: number; defaultLot: string;
  /** Part de la valeur du lot à rapporter en trophées. */
  quotaShare: number;
  minDropMeters: number; dropSpread: number;
  exitRadius: number;
  /** Une proie qui fuit ne cherche la sortie qu'après ce délai de chasse. */
  escapeAfterSeconds: number;
  /** Part de santé sous laquelle une proie en embuscade rompt et fuit. */
  fleeHealthShare: number;
  /** Mise à mort propre : coup fatal porté d'aussi près ; son trophée vaut `cleanKillFactor` fois plus. */
  cleanKillMeters: number; cleanKillFactor: number;
  trophySeconds: number; trophyRadius: number;
  /** Facteurs de la pièce maîtresse. */
  alpha: {health: number; damage: number; honor: number};
  prey: Record<string, ReserveHuntPreyRulesV1>;
  lots: Record<string, ReserveHuntLotRulesV1>;
  score: {minuteLeft: number; hunterDown: number; escaped: number};
}

/** Réglages d'une partie. */
export interface ReserveHuntSettingsV1 { difficulty?: string; hunters: IslesModeHunterSeatV1[]; lot?: string; headStartSeconds?: number; durationSeconds?: number }

export type ReserveHuntPhaseV1 = "lacher" | "chasse" | "termine";

/** Suivi d'une proie du lot. `value` : honneur de son trophée ; `clean` : mise à mort propre. */
export interface ReserveHuntEntryV1 { id: string; kind: string; alpha: boolean; value: number; status: "libre" | "abattue" | "trophee" | "echappee"; clean: boolean; by: string | null }

/** État d'une partie de Reserve Hunt. */
export interface ReserveHuntModeStateV1 extends IslesModeBaseStateV1 {
  mode: "reserve-hunt";
  phase: ReserveHuntPhaseV1;
  lot: string; durationSeconds: number;
  /** Secondes d'avance qui restent aux proies. */
  headStart: number;
  entries: ReserveHuntEntryV1[];
  /** Honneur à rapporter, et honneur rapporté. */
  quota: number; taken: number;
}

const MODE = "reserve-hunt" as const;

/** Ce qui empêche de lancer ce lot, en phrases pour le joueur ; liste vide si le lot est conforme au code. */
export function reserveHuntLotIssuesV1(rules: ReserveHuntRulesV1, lotId: string): string[] {
  const lot = rules.lots[lotId];
  if (!lot) return ["Ce lot n'existe pas dans la Réserve."];
  const issues: string[] = [];
  for (const kind of new Set([...lot.prey.map(item => item.kind), lot.alpha])) {
    const prey = rules.prey[kind];
    if (!prey) issues.push("La Réserve ne garde aucune proie « " + kind + " ».");
    else if (!prey.armed) issues.push("Le code du clan exige une proie capable de se défendre : " + prey.label + " ne l'est pas.");
  }
  return issues;
}

/** Crée une partie : le lot est largué loin des chasseurs et reçoit son avance. Lève une erreur si le lot est refusé. */
export function createReserveHuntModeV1(world: IslesModeWorldV1, rules: ReserveHuntRulesV1, common: IslesModeCommonRulesV1, seed: number,
  settings: ReserveHuntSettingsV1): ReserveHuntModeStateV1 {
  const lotId = settings.lot ?? rules.defaultLot, issues = reserveHuntLotIssuesV1(rules, lotId);
  if (issues.length) throw new Error(issues.join(" "));
  const lot = rules.lots[lotId];
  const base = createIslesModeBaseV1(MODE, seed, common, settings.difficulty, settings.hunters);
  const difficulty = islesModeDifficultyV1(common, settings.difficulty).rules;
  const scale = {health: islesModeHealthScaleV1(common, difficulty, base.hunters.length), damage: difficulty.enemyDamage};
  const headStart = rules.headStartOptions.includes(settings.headStartSeconds ?? NaN) ? settings.headStartSeconds as number : rules.defaultHeadStart;
  const state: ReserveHuntModeStateV1 = {...base, mode: MODE, phase: headStart > 0 ? "lacher" : "chasse", lot: lotId, durationSeconds: settings.durationSeconds ?? rules.durationSeconds,
    headStart, entries: [], quota: 0, taken: 0};
  const drops = islesModeSitesV1(world, "drop");
  const place = (index: number): IslesModePointV1 => {
    for (let attempt = 0; attempt < 16; attempt++) {
      const spot = drops.length ? islesModeSpotV1(world, state, drops[(index + attempt) % drops.length], rules.dropSpread / 4) : islesModeSpotV1(world, state);
      if (state.hunters.every(h => islesModeDistanceV1(h, spot) >= rules.minDropMeters)) return spot;
    }
    return islesModeSpotV1(world, state, state.hunters[0], rules.dropSpread);
  };
  const release = (kind: string, alpha: boolean) => {
    const prey = rules.prey[kind];
    const unit = spawnIslesModeUnitV1(state, kind, "proie", prey, place(state.entries.length),
      alpha ? {health: scale.health * rules.alpha.health, damage: scale.damage * rules.alpha.damage} : scale, {keep: true, tag: prey.behaviour});
    if (alpha) { unit.honor = prey.honor * rules.alpha.honor; unit.label = prey.label + ", pièce maîtresse du lot"; }
    state.entries.push({id: unit.id, kind, alpha, value: unit.honor, status: "libre", clean: false, by: null});
  };
  for (const item of lot.prey) for (let i = 0; i < item.count; i++) release(item.kind, false);
  release(lot.alpha, true);
  state.quota = Math.ceil(state.entries.reduce((sum, entry) => sum + entry.value, 0) * rules.quotaShare);
  islesModeSayV1(state, "La Réserve s'ouvre : « " + lot.label + " », " + state.entries.length + " proies larguées sur l'île." + (headStart > 0 ? " Elles ont " + headStart + " secondes d'avance." : ""), common.logLines);
  return state;
}

/** Honneur du groupe : trophées rapportés, moins les chutes et les proies échappées ; le temps restant s'ajoute à la victoire. */
export function reserveHuntHonorV1(state: ReserveHuntModeStateV1, rules: ReserveHuntRulesV1, won = state.outcome?.won === true): number {
  let honor = state.hunters.reduce((sum, h) => sum + h.honor - h.downs * rules.score.hunterDown, 0)
    - state.entries.filter(entry => entry.status === "echappee").length * rules.score.escaped;
  if (won) honor += Math.floor(Math.max(0, state.durationSeconds - state.time) / 60) * rules.score.minuteLeft;
  return Math.max(0, Math.round(honor));
}

/** Honneur encore à portée : trophées déjà pris, plus ceux des proies libres ou abattues (au prix simple). */
export function reserveHuntReachableV1(state: ReserveHuntModeStateV1): number {
  return state.taken + state.entries.filter(entry => entry.status === "libre" || entry.status === "abattue").reduce((sum, entry) => sum + entry.value, 0);
}

function nearestHunter(state: ReserveHuntModeStateV1, unit: IslesModeUnitV1, common: IslesModeCommonRulesV1, sight: number): IslesModeHunterV1 | null {
  let best: IslesModeHunterV1 | null = null, bestDistance = Infinity;
  for (const hunter of state.hunters) {
    const d = islesModeDistanceV1(unit, hunter);
    if (islesModePerceivesV1(unit, sight, hunter, common.hunter) && d < bestDistance) { best = hunter; bestDistance = d; }
  }
  return best;
}

/** Avance la partie de `dt` secondes. Un coup vise l'identifiant d'une proie ; pendant l'avance, les coups sont
 * refusés (événement `head-start-held`). Tenir l'action près d'une proie abattue prend son trophée. */
export function stepReserveHuntModeV1(state: ReserveHuntModeStateV1, input: IslesModeInputV1, dt: number, world: IslesModeWorldV1,
  rules: ReserveHuntRulesV1, common: IslesModeCommonRulesV1): void {
  if (state.outcome || !(dt > 0) || !Number.isFinite(dt)) return;
  const strikes = beginIslesModeStepV1(state, input, dt);
  const entryOf = (id: string) => state.entries.find(entry => entry.id === id);

  if (state.phase === "lacher") {
    state.headStart = Math.max(0, state.headStart - dt);
    if (strikes.length) state.events.push({type: "head-start-held", by: strikes[0].hunter.id, value: state.headStart});
    if (state.headStart === 0) { state.phase = "chasse"; state.events.push({type: "hunt-begins"}); islesModeSayV1(state, "L'avance est écoulée : la chasse est ouverte.", common.logLines); }
  } else {
    for (const strike of strikes) {
      const unit = state.units.find(item => item.id === strike.targetId && item.alive), entry = unit && entryOf(unit.id);
      if (!unit || !entry) continue;
      const close = islesModeDistanceV1(strike.hunter, unit) <= rules.cleanKillMeters;
      // L'honneur vient du trophée, pas du coup : la mise à mort ne crédite rien.
      if (!hurtIslesModeUnitV1(state, unit, strike.damage, strike.hunter, false)) continue;
      entry.status = "abattue"; entry.clean = close; entry.by = strike.hunter.id; unit.wait = 0;
      islesModeSayV1(state, strike.hunter.name + " abat " + unit.label + (close ? ", proprement" : "") + ". Reste à prendre le trophée.", common.logLines);
    }
  }

  // Trophées : tenir l'action près du corps.
  for (const unit of state.units) {
    const entry = entryOf(unit.id);
    if (unit.alive || !entry || entry.status !== "abattue") continue;
    const taker = state.hunters.find(h => islesModeInteractsV1(h, input) && islesModeDistanceV1(h, unit) <= rules.trophyRadius);
    if (!taker) continue;
    unit.wait += dt;
    if (unit.wait < rules.trophySeconds) continue;
    const value = Math.round(entry.value * (entry.clean ? rules.cleanKillFactor : 1));
    entry.status = "trophee"; entry.by = taker.id; unit.keep = false; taker.honor += value; state.taken += value;
    state.events.push({type: "trophy", id: unit.id, by: taker.id, x: unit.x, z: unit.z, value});
    islesModeSayV1(state, taker.name + " prend le trophée : " + unit.label + " (" + state.taken + " sur " + state.quota + ").", common.logLines);
  }

  // Proies.
  const exits = islesModeSitesV1(world, "exit"), hunting = state.phase === "chasse", elapsed = state.time;
  const never = () => false, anyHunter = () => true;
  for (const unit of state.units) {
    if (!unit.alive) continue;
    const entry = entryOf(unit.id);
    if (!entry) continue;
    const broken = unit.tag === "embusque" && unit.health <= unit.maxHealth * rules.fleeHealthShare;
    const flees = unit.tag === "fuit" || broken;
    if (!flees) {
      // Embuscade : attend qu'on entre dans sa vue. Traque : va au chasseur d'où qu'il soit, une fois la chasse ouverte.
      if (engageIslesModeUnitV1(state, unit, dt, world, common.hunter, never, anyHunter)) continue;
      if (unit.tag === "traque" && hunting) {
        const quarry = state.hunters.filter(islesModeHunterActiveV1).sort((a, b) => islesModeDistanceV1(a, unit) - islesModeDistanceV1(b, unit) || (a.id < b.id ? -1 : 1))[0];
        if (quarry) moveIslesModeTowardV1(unit, quarry, unit.speed, dt, world);
      }
      continue;
    }
    // Fuite : frappe qui la serre, s'écarte du chasseur vu, puis gagne une sortie.
    unit.cooldown = Math.max(0, unit.cooldown - dt);
    const seen = nearestHunter(state, unit, common, unit.sight);
    if (seen && islesModeDistanceV1(seen, unit) <= unit.reach && unit.cooldown <= 0) { unit.cooldown = unit.period; hurtIslesModeHunterV1(state, seen, unit.damage, common.hunter, unit.label); }
    const leaving = exits.length > 0 && (broken || elapsed >= rules.escapeAfterSeconds);
    if (leaving) {
      const exit = exits.slice().sort((a, b) => islesModeDistanceV1(a, unit) - islesModeDistanceV1(b, unit) || (a.id < b.id ? -1 : 1))[0];
      if (moveIslesModeTowardV1(unit, exit, unit.speed, dt, world) <= rules.exitRadius) {
        unit.alive = false; unit.keep = false; entry.status = "echappee";
        state.events.push({type: "prey-escaped", id: unit.id, x: unit.x, z: unit.z});
        islesModeSayV1(state, unit.label + " quitte l'île par " + exit.name + " : proie perdue.", common.logLines);
      }
    } else if (seen) {
      const d = Math.max(1e-6, islesModeDistanceV1(seen, unit));
      moveIslesModeTowardV1(unit, {x: unit.x + (unit.x - seen.x) / d * 20, z: unit.z + (unit.z - seen.z) / d * 20}, unit.speed, dt, world);
    }
  }
  sweepIslesModeUnitsV1(state);

  // Fins de partie.
  const alpha = state.entries.find(entry => entry.alpha);
  const finish = (won: boolean, kind: string, text: string) => { state.phase = "termine"; endIslesModeV1(state, won, kind, text, reserveHuntHonorV1(state, rules, won)); };
  if (alpha?.status === "trophee" && state.taken >= state.quota) finish(true, "piece-maitresse", "La pièce maîtresse et le quota sont rapportés : la Réserve salue la chasse.");
  else if (islesModeAllOutV1(state)) finish(false, "chasseurs-tombes", "Tous les chasseurs sont tombés : les proies gardent l'île.");
  else if (alpha?.status === "echappee") finish(false, "piece-echappee", "La pièce maîtresse a quitté l'île : la chasse est manquée.");
  else if (reserveHuntReachableV1(state) < state.quota) finish(false, "quota-hors-atteinte", "Trop de proies se sont échappées : le quota ne peut plus être atteint.");
  else if (state.time >= state.durationSeconds) finish(false, "temps-ecoule", "Le temps de la Réserve est écoulé : le lot n'est pas rapporté.");
}

/** Ce que le HUD affiche : phase, avance restante, quota, proies libres, temps restant. */
export function reserveHuntHudV1(state: ReserveHuntModeStateV1): {phase: string; headStart: number; quota: string; free: number; alpha: string; remaining: number; objective: string} {
  const alpha = state.entries.find(entry => entry.alpha), down = state.entries.some(entry => entry.status === "abattue");
  return {phase: state.phase, headStart: Math.ceil(state.headStart), quota: state.taken + " / " + state.quota, free: state.entries.filter(entry => entry.status === "libre").length,
    alpha: alpha?.status ?? "libre", remaining: Math.max(0, Math.ceil(state.durationSeconds - state.time)),
    objective: state.phase === "lacher" ? "Laisser aux proies leur avance" : state.phase === "termine" ? "Chasse close" : down ? "Prendre le trophée de la proie abattue" : "Rapporter la pièce maîtresse et le quota"};
}

/** Texte de sauvegarde de la partie. */
export const serializeReserveHuntModeV1 = (state: ReserveHuntModeStateV1): string => serializeIslesModeV1(state);

/** Relit une sauvegarde ; null si le texte n'est pas une partie de Reserve Hunt valide. */
export const restoreReserveHuntModeV1 = (text: string): ReserveHuntModeStateV1 | null =>
  restoreIslesModeV1<ReserveHuntModeStateV1>(text, MODE, ["phase", "lot", "entries", "quota", "taken", "headStart", "durationSeconds"]);
