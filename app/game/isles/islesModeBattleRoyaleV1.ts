/** The Isles V1 · BR Mode, « Bataille royale » (notes de la Bible, ISLES_ARCHIPEL_ZONES section 19.1 : « bataille
 * royale avec des survivants, des équipes de Yautja et des hordes ; le vaisseau dépose selon le chemin d'apparition » ;
 * fiche ISLES_MODES_NOTES_20261213 section 4).
 * Le vaisseau du clan traverse l'île sur une ligne tirée par la graine ; chaque équipe saute où elle veut le long de
 * ce chemin. Un anneau se resserre par paliers ; à chaque palier des hordes entrent sur l'île. Des survivants armés
 * tiennent leurs positions. La dernière équipe de Yautja debout gagne. C'est le seul de ces modes où des chasseurs
 * s'affrontent (MODE_THE_ISLES section 13.1 : pas de combat entre joueurs « sauf dans les modes qui le prévoient ») :
 * une seule vie, pas de tir sur son équipe.
 * Règles pures : même graine et mêmes entrées, même partie. Valeurs dans islesNoteModesV1.json (`battleRoyale`). */
import {beginIslesModeStepV1, createIslesModeBaseV1, endIslesModeV1, engageIslesModeUnitV1, hurtIslesModeHunterV1, hurtIslesModeUnitV1, islesModeDifficultyV1,
  islesModeDistanceV1, islesModeHunterActiveV1, islesModePerceivesV1, islesModePickV1, islesModeRandomV1, islesModeSayV1, islesModeSitesV1, islesModeSpotV1,
  moveIslesModeTowardV1, restoreIslesModeV1, serializeIslesModeV1, spawnIslesModeUnitV1, sweepIslesModeUnitsV1,
  type IslesModeBaseStateV1, type IslesModeCommonRulesV1, type IslesModeHunterSeatV1, type IslesModeHunterV1, type IslesModeInputV1, type IslesModePointV1,
  type IslesModeUnitRulesV1, type IslesModeUnitV1, type IslesModeWorldV1} from "./islesModeCommonV1";

/** Un palier de l'anneau : attente, durée du resserrement, rayon visé (part du rayon de départ), dégâts hors anneau. */
export interface BattleRoyaleStageRulesV1 { waitSeconds: number; shrinkSeconds: number; radiusFactor: number; damageFactor: number }

/** Section `battleRoyale` du fichier de données. */
export interface BattleRoyaleRulesV1 {
  teams: {count: number; size: number; names: string[]};
  /** `margin` : part de l'île laissée entre le bord et le chemin ; `dropSpread` : écart entre équipiers au sol. */
  ship: {speed: number; margin: number; dropSpread: number};
  ring: {damagePerSecond: number; stages: BattleRoyaleStageRulesV1[]};
  survivors: {groups: number; size: number; leash: number; spread: number};
  hordes: {perStage: number; size: number; spread: number};
  units: {survivor: IslesModeUnitRulesV1; horde: IslesModeUnitRulesV1};
  score: {hunterKill: number; win: number; placeStep: number};
}

/** Réglages d'une partie. `hunters` : les chasseurs joués, avec leur équipe (`team`) ; les équipes manquantes sont
 * menées par le jeu. `playerTeam` : l'équipe dont l'issue décide de la victoire (par défaut celle du premier inscrit).
 * `endWhenPlayerOut` : arrêter dès que cette équipe est éliminée (solo) ; faux en salle, où la partie va au bout. */
export interface BattleRoyaleSettingsV1 {
  difficulty?: string; hunters: IslesModeHunterSeatV1[];
  teamCount?: number; teamSize?: number; playerTeam?: string; endWhenPlayerOut?: boolean;
}

/** Une équipe. `dropT` : où elle saute le long du chemin (0 à 1). `place` : rang final, 0 tant qu'elle est en lice. */
export interface BattleRoyaleTeamV1 { id: string; name: string; ai: boolean; dropT: number; dropped: boolean; place: number }

export type BattleRoyalePhaseV1 = "largage" | "chasse" | "termine";

/** État d'une partie de BR Mode. */
export interface BattleRoyaleStateV1 extends IslesModeBaseStateV1 {
  mode: "battle-royale";
  phase: BattleRoyalePhaseV1;
  playerTeam: string; endWhenPlayerOut: boolean;
  teams: BattleRoyaleTeamV1[];
  /** Chemin du vaisseau et avancée (0 à 1). */
  ship: {fromX: number; fromZ: number; toX: number; toZ: number; t: number};
  /** Anneau : centre, rayon, palier en cours (-1 avant le premier), temps écoulé dans le palier. */
  ring: {x: number; z: number; radius: number; startRadius: number; fromRadius: number; stage: number; timer: number};
}

const MODE = "battle-royale" as const;

/** Position du vaisseau quand il a parcouru la part `t` de son chemin. */
export function battleRoyaleShipAtV1(state: BattleRoyaleStateV1, t = state.ship.t): IslesModePointV1 {
  const k = Math.min(1, Math.max(0, t));
  return {x: state.ship.fromX + (state.ship.toX - state.ship.fromX) * k, z: state.ship.fromZ + (state.ship.toZ - state.ship.fromZ) * k};
}

/** Crée une partie : chemin du vaisseau, équipes (jouées et menées par le jeu), survivants, anneau grand ouvert. */
export function createBattleRoyaleV1(world: IslesModeWorldV1, rules: BattleRoyaleRulesV1, common: IslesModeCommonRulesV1, seed: number,
  settings: BattleRoyaleSettingsV1): BattleRoyaleStateV1 {
  const size = Math.max(1, Math.floor(settings.teamSize ?? rules.teams.size)), count = Math.max(2, Math.floor(settings.teamCount ?? rules.teams.count));
  const played = settings.hunters.map((seat, index) => ({...seat, team: seat.team ?? "equipe-" + (1 + Math.floor(index / size)), ai: false}));
  const teamIds = [...new Set(played.map(seat => seat.team))];
  for (let i = 1; teamIds.length < count; i++) if (!teamIds.includes("equipe-" + i)) teamIds.push("equipe-" + i);
  const seats: IslesModeHunterSeatV1[] = [...played];
  for (const id of teamIds) if (!played.some(seat => seat.team === id)) for (let i = 0; i < size; i++) seats.push({id: id + "-ia" + (i + 1), name: "Chasseur rival", x: 0, z: 0, team: id, ai: true});
  const base = createIslesModeBaseV1(MODE, seed, common, settings.difficulty, seats, 1);
  const difficulty = islesModeDifficultyV1(common, settings.difficulty).rules, b = world.bounds;
  const width = b.maxX - b.minX, depth = b.maxZ - b.minZ, cx = (b.minX + b.maxX) / 2, cz = (b.minZ + b.maxZ) / 2;
  // Le chemin passe par le cœur de l'île, sous un angle tiré au sort, et s'arrête à `margin` du bord.
  const angle = islesModeRandomV1(base) * Math.PI * 2, half = Math.min(width, depth) * (0.5 - rules.ship.margin);
  const names = islesModePickV1(rules.teams.names, teamIds.length, base);
  const state: BattleRoyaleStateV1 = {...base, mode: MODE, phase: "largage", playerTeam: settings.playerTeam ?? played[0]?.team ?? teamIds[0], endWhenPlayerOut: settings.endWhenPlayerOut !== false,
    teams: teamIds.map((id, index) => ({id, name: names[index] ?? "Équipe " + (index + 1), ai: !played.some(seat => seat.team === id), dropT: 0, dropped: false, place: 0})),
    ship: {fromX: cx - Math.cos(angle) * half, fromZ: cz - Math.sin(angle) * half, toX: cx + Math.cos(angle) * half, toZ: cz + Math.sin(angle) * half, t: 0},
    ring: {x: cx, z: cz, radius: 0, startRadius: 0, fromRadius: 0, stage: -1, timer: 0}};
  // Les équipes du jeu choisissent leur point de saut ; les équipes jouées sautent à mi-chemin si elles ne choisissent pas.
  for (const team of state.teams) team.dropT = team.ai ? 0.08 + islesModeRandomV1(state) * 0.84 : 0.5;
  const centre = islesModeSpotV1(world, state, {x: cx, z: cz}, Math.min(width, depth) * 0.2);
  state.ring.x = centre.x; state.ring.z = centre.z;
  state.ring.radius = state.ring.startRadius = state.ring.fromRadius = Math.max(...[[b.minX, b.minZ], [b.maxX, b.minZ], [b.minX, b.maxZ], [b.maxX, b.maxZ]].map(([x, z]) => Math.hypot(x - centre.x, z - centre.z)));
  for (const hunter of state.hunters) {
    hunter.aboard = true; hunter.x = state.ship.fromX; hunter.z = state.ship.fromZ;
    if (hunter.ai) { hunter.maxHealth = hunter.health = Math.round(hunter.health * difficulty.enemyHealth); }
  }
  const camps = islesModePickV1([...islesModeSitesV1(world, "cache"), ...islesModeSitesV1(world, "settlement")], rules.survivors.groups, state).map(site => ({x: site.x, z: site.z}));
  while (camps.length < rules.survivors.groups) camps.push(islesModeSpotV1(world, state));
  camps.forEach((camp, index) => {
    for (let i = 0; i < rules.survivors.size; i++) spawnIslesModeUnitV1(state, "survivor", "survivants", rules.units.survivor, islesModeSpotV1(world, state, camp, rules.survivors.spread),
      {health: difficulty.enemyHealth, damage: difficulty.enemyDamage}, {homeX: camp.x, homeZ: camp.z, leash: rules.survivors.leash, tag: "camp-" + index});
  });
  islesModeSayV1(state, "Le vaisseau du clan survole l'île. " + state.teams.length + " équipes à bord : la dernière debout gagne.", common.logLines);
  return state;
}

/** Fixe le point de saut d'une équipe (0 : début du chemin, 1 : fin). Sans effet une fois l'équipe au sol.
 * Renvoie vrai si le choix est pris. */
export function chooseBattleRoyaleDropV1(state: BattleRoyaleStateV1, teamId: string, t: number): boolean {
  const team = state.teams.find(item => item.id === teamId);
  if (!team || team.dropped || !Number.isFinite(t)) return false;
  team.dropT = Math.min(1, Math.max(state.ship.t, t));
  return true;
}

/** Statut d'une équipe : en lice, éliminée ou victorieuse. */
export function battleRoyaleTeamStatusV1(state: BattleRoyaleStateV1, teamId: string): "en-lice" | "eliminee" | "victorieuse" | null {
  const team = state.teams.find(item => item.id === teamId);
  if (!team) return null;
  return team.place === 0 ? "en-lice" : team.place === 1 ? "victorieuse" : "eliminee";
}

/** Honneur d'une équipe : prises de ses chasseurs, prime de rang, prime de victoire. */
export function battleRoyaleTeamHonorV1(state: BattleRoyaleStateV1, rules: BattleRoyaleRulesV1, teamId: string): number {
  const team = state.teams.find(item => item.id === teamId);
  if (!team) return 0;
  const taken = state.hunters.filter(h => h.team === teamId).reduce((sum, h) => sum + h.honor, 0);
  const rank = team.place > 0 ? (state.teams.length - team.place) * rules.score.placeStep : 0;
  return Math.round(taken + rank + (team.place === 1 ? rules.score.win : 0));
}

function drop(state: BattleRoyaleStateV1, team: BattleRoyaleTeamV1, world: IslesModeWorldV1, rules: BattleRoyaleRulesV1, common: IslesModeCommonRulesV1): void {
  const under = battleRoyaleShipAtV1(state);
  team.dropped = true; team.dropT = state.ship.t;
  for (const hunter of state.hunters) {
    if (hunter.team !== team.id) continue;
    const at = islesModeSpotV1(world, state, under, rules.ship.dropSpread);
    hunter.aboard = false; hunter.x = at.x; hunter.z = at.z;
    // La scène doit poser le chasseur joué ici : sa position d'entrée fait foi dès le pas suivant.
    state.events.push({type: "drop", id: hunter.id, by: team.id, x: at.x, z: at.z});
  }
  islesModeSayV1(state, team.name + " saute du vaisseau.", common.logLines);
}

function hit(state: BattleRoyaleStateV1, rules: BattleRoyaleRulesV1, common: IslesModeCommonRulesV1, by: IslesModeHunterV1, targetId: string, damage: number): void {
  const unit = state.units.find(item => item.id === targetId && item.alive);
  if (unit) { hurtIslesModeUnitV1(state, unit, damage, by); return; }
  const rival = state.hunters.find(item => item.id === targetId);
  if (!rival || rival.team === by.team || !islesModeHunterActiveV1(rival)) return;
  if (hurtIslesModeHunterV1(state, rival, damage, common.hunter, "abattu par " + by.name)) { by.kills++; by.honor += rules.score.hunterKill; }
}

/** Avance la partie de `dt` secondes. Un coup vise l'identifiant d'une unité (survivant, créature de horde) ou d'un
 * chasseur d'une autre équipe. Pendant le largage, tenir l'action fait sauter son équipe tout de suite. */
export function stepBattleRoyaleV1(state: BattleRoyaleStateV1, input: IslesModeInputV1, dt: number, world: IslesModeWorldV1,
  rules: BattleRoyaleRulesV1, common: IslesModeCommonRulesV1): void {
  if (state.outcome || !(dt > 0) || !Number.isFinite(dt)) return;
  const strikes = beginIslesModeStepV1(state, input, dt);
  const difficulty = islesModeDifficultyV1(common, state.difficulty).rules, bot = common.hunter.bot;

  // Largage : le vaisseau avance, les équipes sautent à leur point ou sur ordre.
  if (state.phase === "largage") {
    const length = Math.hypot(state.ship.toX - state.ship.fromX, state.ship.toZ - state.ship.fromZ);
    state.ship.t = Math.min(1, state.ship.t + (length > 0 ? rules.ship.speed * dt / length : 1));
    const under = battleRoyaleShipAtV1(state);
    for (const team of state.teams) {
      if (team.dropped) continue;
      const jumps = state.hunters.some(h => h.team === team.id && !h.ai && input[h.id]?.interact === true);
      if (jumps || state.ship.t >= team.dropT) drop(state, team, world, rules, common);
    }
    for (const hunter of state.hunters) if (hunter.aboard) { hunter.x = under.x; hunter.z = under.z; }
    if (state.teams.every(team => team.dropped)) {
      state.phase = "chasse";
      state.events.push({type: "hunt-begins", x: state.ring.x, z: state.ring.z, value: state.ring.radius});
      islesModeSayV1(state, "Toutes les équipes sont au sol. L'anneau va se resserrer.", common.logLines);
    }
  }

  for (const strike of strikes) hit(state, rules, common, strike.hunter, strike.targetId, strike.damage);

  // Anneau : attente, puis resserrement ; chaque palier fait entrer des hordes.
  if (state.phase === "chasse") {
    const ring = state.ring;
    if (ring.stage < 0) { ring.stage = 0; ring.timer = 0; ring.fromRadius = ring.radius; }
    const stage = rules.ring.stages[Math.min(ring.stage, rules.ring.stages.length - 1)];
    const before = ring.timer;
    ring.timer += dt;
    if (before < stage.waitSeconds && ring.timer >= stage.waitSeconds && ring.stage < rules.ring.stages.length) {
      state.events.push({type: "ring-shrinks", value: ring.startRadius * stage.radiusFactor, x: ring.x, z: ring.z});
      islesModeSayV1(state, "L'anneau se resserre (palier " + (ring.stage + 1) + " sur " + rules.ring.stages.length + ") : des hordes entrent sur l'île.", common.logLines);
      for (let h = 0; h < rules.hordes.perStage; h++) {
        const at = islesModeSpotV1(world, state, ring, ring.startRadius * stage.radiusFactor + rules.hordes.spread);
        for (let i = 0; i < rules.hordes.size; i++) spawnIslesModeUnitV1(state, "horde", "horde", rules.units.horde, islesModeSpotV1(world, state, at, rules.hordes.spread),
          {health: difficulty.enemyHealth, damage: difficulty.enemyDamage}, {tag: "horde-" + ring.stage + "-" + h});
      }
    }
    if (ring.stage < rules.ring.stages.length && ring.timer > stage.waitSeconds) {
      const k = stage.shrinkSeconds > 0 ? Math.min(1, (ring.timer - stage.waitSeconds) / stage.shrinkSeconds) : 1;
      ring.radius = ring.fromRadius + (ring.startRadius * stage.radiusFactor - ring.fromRadius) * k;
      if (k >= 1) { ring.stage++; ring.timer = 0; ring.fromRadius = ring.radius; }
    }
    const burn = rules.ring.damagePerSecond * stage.damageFactor * dt;
    for (const hunter of state.hunters) if (islesModeHunterActiveV1(hunter) && islesModeDistanceV1(hunter, ring) > ring.radius) hurtIslesModeHunterV1(state, hunter, burn, common.hunter, "pris hors de l'anneau");
    for (const unit of state.units) if (unit.alive && islesModeDistanceV1(unit, ring) > ring.radius) hurtIslesModeUnitV1(state, unit, burn);
  }

  // Chasseurs menés par le jeu.
  for (const hunter of state.hunters) {
    if (!hunter.ai || !islesModeHunterActiveV1(hunter)) continue;
    let target: IslesModeHunterV1 | IslesModeUnitV1 | null = null, best = Infinity;
    for (const rival of state.hunters) {
      if (rival.team === hunter.team || !islesModePerceivesV1(hunter, bot.sight, rival, common.hunter)) continue;
      const d = islesModeDistanceV1(hunter, rival);
      if (d < best) { best = d; target = rival; }
    }
    for (const unit of state.units) {
      const d = islesModeDistanceV1(hunter, unit);
      if (unit.alive && d <= bot.sight && d < best) { best = d; target = unit; }
    }
    const outside = islesModeDistanceV1(hunter, state.ring) > state.ring.radius * 0.7;
    // Sans adversaire en vue, il reste à l'affût ; l'anneau seul le fait bouger, et passe avant une poursuite.
    if (!target || (outside && best > bot.reach)) { if (outside) moveIslesModeTowardV1(hunter, state.ring, bot.speed, dt, world); continue; }
    if (best > bot.reach) best = moveIslesModeTowardV1(hunter, target, bot.speed, dt, world);
    if (best <= bot.reach && hunter.cooldown <= 0) { hunter.cooldown = bot.period; hit(state, rules, common, hunter, target.id, bot.damage * difficulty.enemyDamage); }
  }

  // Survivants et hordes.
  const anyHunter = () => true;
  for (const unit of state.units) {
    if (!unit.alive) continue;
    const foes = unit.team === "horde" ? (other: IslesModeUnitV1) => other.team === "survivants" : (other: IslesModeUnitV1) => other.team === "horde";
    if (engageIslesModeUnitV1(state, unit, dt, world, common.hunter, foes, anyHunter)) continue;
    // Sans proie : la horde suit l'anneau, le survivant rentre à son camp tant qu'il est dans l'anneau.
    const inside = islesModeDistanceV1({x: unit.homeX, z: unit.homeZ}, state.ring) <= state.ring.radius;
    moveIslesModeTowardV1(unit, unit.team === "horde" || !inside ? state.ring : {x: unit.homeX, z: unit.homeZ}, unit.speed, dt, world);
  }
  sweepIslesModeUnitsV1(state);

  // Éliminations : les équipes tombées au même pas sont classées par honneur.
  const standing = () => state.teams.filter(team => team.place === 0);
  const fallen = standing().filter(team => state.hunters.filter(h => h.team === team.id).every(h => h.out))
    .sort((a, b) => battleRoyaleTeamHonorV1(state, rules, a.id) - battleRoyaleTeamHonorV1(state, rules, b.id) || (a.id < b.id ? 1 : -1));
  for (const team of fallen) {
    team.place = standing().length;
    state.events.push({type: "team-out", id: team.id, value: team.place});
    islesModeSayV1(state, team.name + " est éliminée (rang " + team.place + " sur " + state.teams.length + ").", common.logLines);
  }
  const left = standing();
  if (left.length === 1) left[0].place = 1;
  const mine = state.teams.find(team => team.id === state.playerTeam);
  if (left.length <= 1) {
    const winner = state.teams.find(team => team.place === 1);
    state.phase = "termine";
    const won = winner?.id === state.playerTeam;
    endIslesModeV1(state, won, won ? "derniere-equipe" : "equipe-eliminee",
      won ? (winner?.name ?? "Ton équipe") + " est la dernière debout : l'île est à elle." : (winner?.name ?? "Une autre équipe") + " garde l'île. Ton équipe finit au rang " + (mine?.place ?? state.teams.length) + ".",
      battleRoyaleTeamHonorV1(state, rules, state.playerTeam));
  } else if (state.endWhenPlayerOut && mine && mine.place > 1) {
    state.phase = "termine";
    endIslesModeV1(state, false, "equipe-eliminee", "Ton équipe est éliminée au rang " + mine.place + " sur " + state.teams.length + ".", battleRoyaleTeamHonorV1(state, rules, state.playerTeam));
  }
}

/** Ce que le HUD affiche : équipes en lice, anneau, palier, rang de l'équipe suivie. */
export function battleRoyaleHudV1(state: BattleRoyaleStateV1, rules: BattleRoyaleRulesV1): {phase: string; teamsLeft: number; ringRadius: number; stage: string; place: number; objective: string} {
  const mine = state.teams.find(team => team.id === state.playerTeam);
  return {phase: state.phase, teamsLeft: state.teams.filter(team => team.place === 0 || team.place === 1).length, ringRadius: Math.round(state.ring.radius),
    stage: Math.min(Math.max(0, state.ring.stage) + 1, rules.ring.stages.length) + " / " + rules.ring.stages.length, place: mine?.place ?? 0,
    objective: state.phase === "largage" ? "Choisir où sauter le long du chemin du vaisseau" : state.phase === "chasse" ? "Rester dans l'anneau ; être la dernière équipe debout" : "Bataille close"};
}

/** Texte de sauvegarde de la partie. */
export const serializeBattleRoyaleV1 = (state: BattleRoyaleStateV1): string => serializeIslesModeV1(state);

/** Relit une sauvegarde ; null si le texte n'est pas une partie de BR Mode valide. */
export const restoreBattleRoyaleV1 = (text: string): BattleRoyaleStateV1 | null =>
  restoreIslesModeV1<BattleRoyaleStateV1>(text, MODE, ["phase", "teams", "ship", "ring", "playerTeam"]);
