/** The Isles V1 · Infection Control, « Contrôle de l'infection » (notes de la Bible, ISLES_ARCHIPEL_ZONES section 19.1 :
 * « trouver l'infestation et combattre la reine » ; fiche ISLES_MODES_NOTES_20261213 section 2).
 * Un contrat de groupe contre UNE ruche déjà installée et cachée dans un abri de l'île. Trois temps : pister la ruche
 * d'abri en abri, nettoyer ses nids, abattre la reine. La ruche envoie des ravisseurs chercher des hôtes ; chaque hôte
 * ramené grossit le couvain, et un couvain plein essaime : contrat perdu. Ce mode ne sème pas d'œufs et ne suit pas
 * l'ADN des hôtes : c'est le mode « Infestation » (modules islesInfestation*) qui le fait.
 * Les hôtes sont un compte abstrait : la scène choisit qui est pris, jamais un enfant.
 * Règles pures : même graine et mêmes entrées, même partie. Valeurs dans islesNoteModesV1.json (`infectionControl`). */
import {beginIslesModeStepV1, createIslesModeBaseV1, endIslesModeV1, engageIslesModeUnitV1, hurtIslesModeHunterV1, hurtIslesModeUnitV1, islesModeAllOutV1, islesModeDifficultyV1,
  islesModeDistanceV1, islesModeHealthScaleV1, islesModeHunterActiveV1, islesModeInteractsV1, islesModePickV1, islesModeRandomV1, islesModeSayV1, islesModeSitesV1,
  islesModeSpotV1, moveIslesModeTowardV1, restoreIslesModeV1, serializeIslesModeV1, spawnIslesModeUnitV1, sweepIslesModeUnitsV1,
  type IslesModeBaseStateV1, type IslesModeCommonRulesV1, type IslesModeHunterSeatV1, type IslesModeInputV1, type IslesModePointV1,
  type IslesModeUnitRulesV1, type IslesModeWorldV1} from "./islesModeCommonV1";

/** Section `infectionControl` du fichier de données. */
export interface InfectionControlRulesV1 {
  durationSeconds: number;
  /** Abris à fouiller ; la ruche est dans l'un d'eux. */
  candidateShelters: number;
  searchRadius: number; searchSeconds: number;
  /** Distance entre l'entrée de l'abri et la chambre de la reine, au cœur de la ruche. */
  hiveDepthMeters: number;
  /** Seuils de l'indice laissé par un abri vide : traces fraîches, anciennes, aucune. */
  clue: {nearMeters: number; farMeters: number};
  nests: {count: number; ringMeters: number; health: number; guards: number; guardLeash: number; honor: number};
  queen: {wakesAfterNests: number; chamberRadius: number; leash: number; rageBelow: number; rageDamage: number};
  raids: {firstAtSeconds: number; everySeconds: number; size: number; hostSeconds: number; arriveMeters: number; fallbackMeters: number};
  /** Hôtes ramenés à partir desquels la ruche essaime. */
  swarmAtBrood: number;
  castes: {guard: IslesModeUnitRulesV1; raider: IslesModeUnitRulesV1; queen: IslesModeUnitRulesV1};
  score: {hostSaved: number; minuteLeft: number; hunterDown: number; purgeBonus: number};
}

/** Réglages d'une partie. */
export interface InfectionControlSettingsV1 { difficulty?: string; hunters: IslesModeHunterSeatV1[]; durationSeconds?: number }

export type InfectionControlPhaseV1 = "pistage" | "nettoyage" | "reine" | "termine";

/** Un abri candidat. `clue` est vide tant qu'il n'a pas été fouillé. */
export interface InfectionControlShelterV1 { id: string; name: string; x: number; z: number; hive: boolean; searched: boolean; progress: number; clue: string }

/** Un nid de la ruche ; les chasseurs le frappent par son identifiant. */
export interface InfectionControlNestV1 { id: string; x: number; z: number; health: number; alive: boolean }

/** État d'une partie d'Infection Control. */
export interface InfectionControlStateV1 extends IslesModeBaseStateV1 {
  mode: "infection-control";
  phase: InfectionControlPhaseV1;
  durationSeconds: number;
  shelters: InfectionControlShelterV1[];
  hive: {x: number; z: number; found: boolean; brood: number; nestsDestroyed: number};
  nests: InfectionControlNestV1[];
  queenId: string | null; queenEnraged: boolean;
  raidTimer: number; raidsSent: number; hostsTaken: number; hostsSaved: number;
}

const MODE = "infection-control" as const;
const RAID_OUT = 0, RAID_TAKING = 1, RAID_BACK = 2;

function compass(from: IslesModePointV1, to: IslesModePointV1): string {
  const dx = to.x - from.x, dz = to.z - from.z;
  // Sur les cartes des Îles, z grandit vers le sud.
  const ns = dz < 0 ? "nord" : "sud", ew = dx > 0 ? "est" : "ouest";
  if (Math.abs(dx) > 2 * Math.abs(dz)) return "à l'" + ew;
  if (Math.abs(dz) > 2 * Math.abs(dx)) return "au " + ns;
  return "au " + ns + "-" + ew;
}

/** Crée une partie. La ruche, ses nids et ses gardes sont placés par la graine ; la reine dort jusqu'au réveil. */
export function createInfectionControlV1(world: IslesModeWorldV1, rules: InfectionControlRulesV1, common: IslesModeCommonRulesV1, seed: number,
  settings: InfectionControlSettingsV1): InfectionControlStateV1 {
  const base = createIslesModeBaseV1(MODE, seed, common, settings.difficulty, settings.hunters);
  const difficulty = islesModeDifficultyV1(common, settings.difficulty).rules;
  const scale = {health: islesModeHealthScaleV1(common, difficulty, base.hunters.length), damage: difficulty.enemyDamage};
  const sites = islesModePickV1(islesModeSitesV1(world, "shelter"), rules.candidateShelters, base);
  const shelters: InfectionControlShelterV1[] = sites.map(site => ({id: site.id, name: site.name, x: site.x, z: site.z, hive: false, searched: false, progress: 0, clue: ""}));
  while (shelters.length < Math.max(2, rules.candidateShelters)) {
    const spot = islesModeSpotV1(world, base);
    shelters.push({id: "abri-" + base.nextId++, name: "un abri sans nom", x: spot.x, z: spot.z, hive: false, searched: false, progress: 0, clue: ""});
  }
  const den = shelters[Math.floor(islesModeRandomV1(base) * shelters.length)];
  den.hive = true;
  // La chambre de la reine est au fond de l'abri, pas à son entrée : trouver la ruche ne la réveille pas.
  const heart = islesModeSpotV1(world, base, {x: den.x + Math.cos(islesModeRandomV1(base) * Math.PI * 2) * rules.hiveDepthMeters, z: den.z}, rules.hiveDepthMeters / 4);
  const state: InfectionControlStateV1 = {...base, mode: MODE, phase: "pistage", durationSeconds: settings.durationSeconds ?? rules.durationSeconds, shelters,
    hive: {x: heart.x, z: heart.z, found: false, brood: 0, nestsDestroyed: 0}, nests: [], queenId: null, queenEnraged: false,
    raidTimer: rules.raids.firstAtSeconds, raidsSent: 0, hostsTaken: 0, hostsSaved: 0};
  for (let i = 0; i < rules.nests.count; i++) {
    const angle = (i / rules.nests.count) * Math.PI * 2, at = {x: heart.x + Math.cos(angle) * rules.nests.ringMeters, z: heart.z + Math.sin(angle) * rules.nests.ringMeters};
    const nest: InfectionControlNestV1 = {id: "nid-" + state.nextId++, x: at.x, z: at.z, health: Math.round(rules.nests.health * scale.health), alive: true};
    state.nests.push(nest);
    for (let g = 0; g < rules.nests.guards; g++) spawnIslesModeUnitV1(state, "guard", "ruche", rules.castes.guard, islesModeSpotV1(world, state, at, 4), scale,
      {homeX: at.x, homeZ: at.z, leash: rules.nests.guardLeash, tag: nest.id});
  }
  islesModeSayV1(state, "Contrat du clan : une ruche se cache sur l'île. Fouille les abris, trouve-la, abats sa reine.", common.logLines);
  return state;
}

/** Honneur du groupe à cet instant : prises de chacun, moins les chutes ; à la victoire s'ajoutent le temps restant
 * et la prime de ruche purgée (tous les nids détruits). */
export function infectionControlHonorV1(state: InfectionControlStateV1, rules: InfectionControlRulesV1, won = state.outcome?.won === true): number {
  let honor = state.hunters.reduce((sum, h) => sum + h.honor - h.downs * rules.score.hunterDown, 0);
  if (won) {
    honor += Math.floor(Math.max(0, state.durationSeconds - state.time) / 60) * rules.score.minuteLeft;
    if (state.nests.every(nest => !nest.alive)) honor += rules.score.purgeBonus;
  }
  return Math.max(0, Math.round(honor));
}

function reveal(state: InfectionControlStateV1, common: IslesModeCommonRulesV1, how: string): void {
  if (state.hive.found) return;
  state.hive.found = true;
  if (state.phase === "pistage") state.phase = "nettoyage";
  state.events.push({type: "hive-found", x: state.hive.x, z: state.hive.z});
  islesModeSayV1(state, how + " Détruis les nids : la reine sortira.", common.logLines);
}

function wakeQueen(state: InfectionControlStateV1, rules: InfectionControlRulesV1, common: IslesModeCommonRulesV1): void {
  if (state.queenId) return;
  const difficulty = islesModeDifficultyV1(common, state.difficulty).rules;
  const queen = spawnIslesModeUnitV1(state, "queen", "ruche", rules.castes.queen, {x: state.hive.x, z: state.hive.z},
    {health: islesModeHealthScaleV1(common, difficulty, state.hunters.length), damage: difficulty.enemyDamage}, {leash: rules.queen.leash, tag: "reine"});
  state.queenId = queen.id;
  state.phase = "reine";
  // Les gardes encore en vie quittent leur nid pour la défendre.
  for (const unit of state.units) if (unit.kind === "guard" && unit.alive) { unit.homeX = state.hive.x; unit.homeZ = state.hive.z; unit.leash = rules.queen.leash; }
  state.events.push({type: "queen-awake", id: queen.id, x: queen.x, z: queen.z});
  islesModeSayV1(state, "La reine se détache du couvain et sort. Abats-la.", common.logLines);
}

/** Avance la partie de `dt` secondes. `input` : position et coups des chasseurs joués (voir IslesModeHunterInputV1).
 * Un coup vise l'identifiant d'une unité ou d'un nid. */
export function stepInfectionControlV1(state: InfectionControlStateV1, input: IslesModeInputV1, dt: number, world: IslesModeWorldV1,
  rules: InfectionControlRulesV1, common: IslesModeCommonRulesV1): void {
  if (state.outcome || !(dt > 0) || !Number.isFinite(dt)) return;
  const strikes = beginIslesModeStepV1(state, input, dt);

  // Coups des chasseurs : unités, puis nids.
  for (const strike of strikes) {
    const unit = state.units.find(item => item.id === strike.targetId && item.alive);
    if (unit) {
      if (hurtIslesModeUnitV1(state, unit, strike.damage, strike.hunter)) {
        if (unit.kind === "raider" && unit.stage === RAID_BACK) {
          state.hostsSaved++; strike.hunter.honor += rules.score.hostSaved;
          state.events.push({type: "host-saved", by: strike.hunter.id, x: unit.x, z: unit.z});
          islesModeSayV1(state, strike.hunter.name + " abat un ravisseur chargé : l'hôte est délivré.", common.logLines);
        }
      } else if (unit.kind === "queen" && !state.queenEnraged && unit.health <= unit.maxHealth * rules.queen.rageBelow) {
        state.queenEnraged = true; unit.damage *= rules.queen.rageDamage;
        state.events.push({type: "queen-rage", id: unit.id, x: unit.x, z: unit.z});
        islesModeSayV1(state, "La reine, blessée, entre en fureur.", common.logLines);
      }
      continue;
    }
    const nest = state.nests.find(item => item.id === strike.targetId && item.alive);
    if (!nest) continue;
    nest.health = Math.max(0, nest.health - strike.damage);
    if (!state.hive.found) reveal(state, common, strike.hunter.name + " frappe un nid : la ruche est là.");
    if (nest.health > 0) continue;
    nest.alive = false; state.hive.nestsDestroyed++; strike.hunter.honor += rules.nests.honor;
    state.events.push({type: "nest-destroyed", id: nest.id, by: strike.hunter.id, x: nest.x, z: nest.z});
    islesModeSayV1(state, strike.hunter.name + " détruit un nid (" + state.hive.nestsDestroyed + " sur " + state.nests.length + ").", common.logLines);
  }

  // Pistage : fouiller un abri en tenant l'action à côté.
  for (const shelter of state.shelters) {
    if (shelter.searched) continue;
    const searcher = state.hunters.find(h => islesModeInteractsV1(h, input) && islesModeDistanceV1(h, shelter) <= rules.searchRadius);
    if (!searcher) continue;
    shelter.progress += dt;
    if (shelter.progress < rules.searchSeconds) continue;
    shelter.searched = true;
    if (shelter.hive) { shelter.clue = "la ruche"; reveal(state, common, searcher.name + " trouve la ruche dans " + shelter.name + "."); continue; }
    const far = islesModeDistanceV1(shelter, state.hive);
    shelter.clue = (far <= rules.clue.nearMeters ? "traces fraîches" : far <= rules.clue.farMeters ? "traces anciennes" : "aucune trace") + ", " + compass(shelter, state.hive);
    state.events.push({type: "clue", id: shelter.id, by: searcher.id, x: shelter.x, z: shelter.z, text: shelter.clue});
    islesModeSayV1(state, searcher.name + " fouille " + shelter.name + " : " + shelter.clue + ".", common.logLines);
  }
  // Tomber sur la chambre de la reine révèle la ruche et la réveille.
  const intruder = state.hunters.find(h => islesModeHunterActiveV1(h) && islesModeDistanceV1(h, state.hive) <= rules.queen.chamberRadius);
  if (intruder && !state.hive.found) reveal(state, common, intruder.name + " entre dans la ruche.");
  if (!state.queenId && (intruder || state.hive.nestsDestroyed >= Math.min(rules.queen.wakesAfterNests, state.nests.length))) wakeQueen(state, rules, common);

  // Raids : la ruche envoie des ravisseurs chercher des hôtes.
  state.raidTimer -= dt;
  if (state.raidTimer <= 0) {
    state.raidTimer += rules.raids.everySeconds;
    const places = islesModeSitesV1(world, "settlement");
    const goal: IslesModePointV1 = places.length ? places[state.raidsSent % places.length] : islesModeSpotV1(world, state, state.hive, rules.raids.fallbackMeters);
    const difficulty = islesModeDifficultyV1(common, state.difficulty).rules;
    for (let i = 0; i < rules.raids.size; i++) spawnIslesModeUnitV1(state, "raider", "ruche", rules.castes.raider, islesModeSpotV1(world, state, state.hive, 5),
      {health: islesModeHealthScaleV1(common, difficulty, state.hunters.length), damage: difficulty.enemyDamage}, {goalX: goal.x, goalZ: goal.z, stage: RAID_OUT, tag: "raid-" + state.raidsSent});
    state.raidsSent++;
    state.events.push({type: "raid", x: goal.x, z: goal.z});
    islesModeSayV1(state, "Des ravisseurs quittent la ruche pour chercher des hôtes.", common.logLines);
  }

  // Unités.
  const never = () => false, anyHunter = () => true;
  for (const unit of state.units) {
    if (!unit.alive) continue;
    if (unit.kind !== "raider") {
      if (!engageIslesModeUnitV1(state, unit, dt, world, common.hunter, never, anyHunter)) moveIslesModeTowardV1(unit, {x: unit.homeX, z: unit.homeZ}, unit.speed, dt, world);
      continue;
    }
    // Un ravisseur ne se détourne pas : il frappe ce qui lui barre la route.
    unit.cooldown = Math.max(0, unit.cooldown - dt);
    const blocker = state.hunters.find(h => islesModeHunterActiveV1(h) && islesModeDistanceV1(h, unit) <= unit.reach);
    if (blocker && unit.cooldown <= 0) { unit.cooldown = unit.period; hurtIslesModeHunterV1(state, blocker, unit.damage, common.hunter, unit.label); }
    if (unit.stage === RAID_OUT) {
      if (moveIslesModeTowardV1(unit, {x: unit.goalX, z: unit.goalZ}, unit.speed, dt, world) <= rules.raids.arriveMeters) { unit.stage = RAID_TAKING; unit.wait = rules.raids.hostSeconds; }
    } else if (unit.stage === RAID_TAKING) {
      unit.wait -= dt;
      if (unit.wait <= 0) { unit.stage = RAID_BACK; state.hostsTaken++; state.events.push({type: "host-taken", id: unit.id, x: unit.x, z: unit.z}); }
    } else if (moveIslesModeTowardV1(unit, state.hive, unit.speed, dt, world) <= rules.raids.arriveMeters) {
      unit.alive = false; state.hive.brood++;
      state.events.push({type: "brood", value: state.hive.brood, x: state.hive.x, z: state.hive.z});
      islesModeSayV1(state, "Un hôte est ramené à la ruche : le couvain grossit (" + state.hive.brood + " sur " + rules.swarmAtBrood + ").", common.logLines);
    }
  }
  sweepIslesModeUnitsV1(state);

  // Fins de partie.
  const queenAlive = state.queenId !== null && state.units.some(unit => unit.id === state.queenId);
  if (state.queenId && !queenAlive) {
    state.phase = "termine";
    endIslesModeV1(state, true, "reine-abattue", "La reine est morte : la ruche s'éteint. Contrat rempli.", infectionControlHonorV1(state, rules, true));
  } else if (islesModeAllOutV1(state)) {
    state.phase = "termine";
    endIslesModeV1(state, false, "chasseurs-tombes", "Tous les chasseurs sont tombés : la ruche garde l'île.", infectionControlHonorV1(state, rules, false));
  } else if (state.hive.brood >= rules.swarmAtBrood) {
    state.phase = "termine";
    endIslesModeV1(state, false, "essaimage", "Le couvain est plein : la ruche essaime. Contrat perdu.", infectionControlHonorV1(state, rules, false));
  } else if (state.time >= state.durationSeconds) {
    state.phase = "termine";
    endIslesModeV1(state, false, "temps-ecoule", "Le délai du contrat est passé : la reine vit encore.", infectionControlHonorV1(state, rules, false));
  }
}

/** Ce que le HUD affiche : phase en clair, temps restant, couvain, nids. */
export function infectionControlHudV1(state: InfectionControlStateV1, rules: InfectionControlRulesV1): {phase: string; remaining: number; brood: string; nests: string; objective: string} {
  const left = state.nests.filter(nest => nest.alive).length;
  const objective = state.phase === "pistage" ? "Fouiller les abris pour trouver la ruche" : state.phase === "nettoyage" ? "Détruire les nids" : state.phase === "reine" ? "Abattre la reine" : "Contrat clos";
  return {phase: state.phase, remaining: Math.max(0, Math.ceil(state.durationSeconds - state.time)), brood: state.hive.brood + " / " + rules.swarmAtBrood,
    nests: (state.nests.length - left) + " / " + state.nests.length, objective};
}

/** Texte de sauvegarde de la partie. */
export const serializeInfectionControlV1 = (state: InfectionControlStateV1): string => serializeIslesModeV1(state);

/** Relit une sauvegarde ; null si le texte n'est pas une partie d'Infection Control valide. */
export const restoreInfectionControlV1 = (text: string): InfectionControlStateV1 | null =>
  restoreIslesModeV1<InfectionControlStateV1>(text, MODE, ["phase", "shelters", "hive", "nests", "raidTimer", "durationSeconds"]);
