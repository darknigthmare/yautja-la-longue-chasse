import { canUseHuntFixedPostV1, type HuntFirstPersonModeV1 } from "./huntFirstPersonV1.ts";
import { huntAuthoredObjectiveAvailableV1, huntAuthoredSiteInReachV1,
  huntAuthoredSiteThreatenedV1, type HuntAuthoredSiteV1, type HuntAuthoredObjectiveV1, type HuntAuthoredRuntimeV1 } from "../systems/huntAuthoredObjectivesV1.ts";
import type { HuntCustomLevelV1 } from "../systems/huntCustomLevelV1.ts";
import type { HuntEscortStateV1 } from "../systems/huntCustomRuntimeV1.ts";
import type { BossMechanicState } from "../systems/huntSystems.ts";

/** This director reads the running hunt. Only the host can validate an objective,
 * move a convoy, admit a kill, persist a checkpoint or distribute a reward. */
interface Body { x: number; width: number }
interface Contact extends Body { y: number; height: number; id: string; alive: boolean; active: boolean }
interface EncounterWorld {
  world: { missionId: string };
  customLevel: HuntCustomLevelV1 | null;
  /** Native predation and relay pursuit run their own rules and body. */
  badBloodNativeV3?: unknown;
  enforcerPursuitV5?: unknown;
  customRuntimeV1?: { escort: HuntEscortStateV1 | null };
  authoredRuntimeV1?: HuntAuthoredRuntimeV1;
  completedObjectives: ReadonlySet<string>;
  elapsed: number;
  phase: string;
  paused: boolean;
  player: Body & Parameters<typeof canUseHuntFixedPostV1>[0] & { facing: -1 | 1; y: number; height: number };
  enemies: readonly (Contact & { archetype: string })[];
  boss: Contact & { health: number; maxHealth: number };
  bossMechanics: BossMechanicState;
}

const authoredDuels = [
  { objective: "AME-A-M08-step-04", id: "court-duel", title: "Duel du Champion à vue nue" },
  { objective: "AME-P-M10-step-03", id: "ash-duel", title: "Duel du Prétendant de cendre" },
  { objective: "AME-P-M05-step-04", id: "tunnel-duel", title: "Le Maître des tunnels" },
  { objective: "AME-A-M03-step-04", id: "quarry-duel", title: "L’Assaillant de la carrière" },
  { objective: "AME-A-M09-step-04", id: "regent-duel", title: "Le Régent de la fosse" },
] as const;
type DuelId = typeof authoredDuels[number]["id"] | "forge-duel" | "alpha-duel";

export interface HuntFpsOfferV1 {
  id: "corniche-patrol" | "towpath-relay" | "archive-relay" | "site-watch" | "brood-watch" | DuelId | typeof traversals[number]["id"];
  site?: string;
  pendingSites?: number;
  goal?: string;
  stage: "watch" | "traverse" | "patrol" | "beacon" | "traces" | "relay" | "escort" | "swarm" | "approach" | "duel";
  title: string;
  mode: "mobile" | "fixed";
  progress: string;
  blocked?: string;
  relay?: number;
  wave?: string;
  targets?: readonly string[];
}

export interface HuntFpsSessionV1 extends HuntFpsOfferV1 {
  origin: HuntFirstPersonModeV1;
  startedAt: number;
  called?: boolean;
}

const HOLD_SECONDS = 12;
const center = (body: Body) => body.x + body.width / 2;
const inHunt = (game: EncounterWorld) => game.player.health > 0 && (game.phase === "tracking" || game.phase === "target");
const postBlock = (game: EncounterWorld) => canUseHuntFixedPostV1(game.player) ? undefined : "Arrête-toi sur un appui stable.";
const waves = [
  { key: "scouts", title: "Affût des éclaireurs", prefix: /^descente-eclaireurs-\d+$/ },
  { key: "brood", title: "Affût du couvain", prefix: /^descente-(?:couvain|garde)-\d+$/ },
  { key: "rearguard", title: "Affût de l’arrière-garde", prefix: /^descente-arriere-garde-\d+$/ },
];

function broodOffer(game: EncounterWorld, held: ReadonlySet<string>): HuntFpsOfferV1 | null {
  for (const wave of waves) {
    if (held.has(wave.key)) continue;
    const contacts = game.enemies.filter(actor => wave.prefix.test(actor.id) &&
      (actor.archetype === "xeno-drone" || actor.archetype === "xeno-praetorian") && actor.alive);
    // Delayed members belong to the same group, but cannot open the post.
    if (!contacts.some(actor => {
      const ahead = (center(actor) - center(game.player)) * game.player.facing;
      return actor.active && ahead > 0 && ahead <= 620;
    })) continue;
    return { id: "brood-watch", stage: "swarm", title: wave.title, mode: "fixed", wave: wave.key,
      progress: `Ton cri attire la vague. Tiens ${HOLD_SECONDS} s ou élimine le groupe.`,
      targets: contacts.map(actor => actor.id), blocked: postBlock(game) };
  }
  return null;
}

function duel(game: EncounterWorld, id: DuelId, title: string): HuntFpsOfferV1 | null {
  const boss = game.boss;
  if (!boss.active || !boss.alive || boss.health <= 0 || game.phase !== "target") return null;
  const ahead = (center(boss) - center(game.player)) * game.player.facing;
  const near = Math.abs(ahead) <= 480;
  return { id, title, mode: "mobile", stage: near ? "duel" : "approach",
    progress: ahead < 0 ? "Adversaire dans ton dos · demi-tour" : near
      ? `Duel · vitalité adverse ${Math.ceil(100 * boss.health / boss.maxHealth)} %`
      : "Rejoins le cercle du duel." };
}

// Short traversals end on a native objective receipt. These are branches
// of the authored level. A checkpoint in the middle may resume any step.
const traversals = [
  { key: "AME-P-M02", id: "workshop-entry", title: "Les deux accès du cirque", steps: ["scan", "reach", "interact"] },
  { key: "AME-P-M07", id: "statue-search", title: "Les traces du reliquaire", steps: ["scan", "scan"] },
  { key: "AME-P-M08", id: "forge-supply", title: "Les relais de la forge", steps: ["scan", "interact"] },
  { key: "AME-P-M09", id: "court-path", title: "Les trois voies de la cour", steps: ["reach"] },
  { key: "AME-A-M01", id: "prison-relay", title: "Le relais d’entrave", steps: ["scan", "scan", "interact"] },
  { key: "AME-A-M05", id: "cage-escape", title: "Les sorties des cages", steps: ["scan", "interact"] },
] as const;
const posts = new Set(["AME-P-M07-step-06", "AME-P-M09-step-05", "AME-A-M01-step-04", "AME-A-M02-step-02",
  "AME-A-M04-step-03", "AME-A-M05-step-05", "AME-A-M06-step-05", "AME-A-M07-step-02", "AME-A-M07-step-05"]);

function routeOffer(game: EncounterWorld, key: string, objective: HuntAuthoredObjectiveV1,
  runtime: HuntAuthoredRuntimeV1): HuntFpsOfferV1 | null {
  const post = posts.has(objective.id) && objective.action === "hold";
  const path = traversals.find(route => route.key === key &&
    route.steps.some((step, i) => objective.action === step && objective.id === key + "-step-0" + (i + 1)));
  if ((!post && !path) || !objective.id.startsWith(key + "-step-")) return null;
  const { player } = game;
  const pending = objective.sites.filter(site => !runtime.completedSiteIds.includes(site.id));
  const metric = (s: HuntAuthoredSiteV1) => Math.hypot(s.x - center(player), s.y - player.y - player.height);
  const next = pending.find(s => huntAuthoredSiteInReachV1(s, player)) ?? pending.sort((a, b) => metric(a) - metric(b))[0];
  if (!next) return null;
  const atSite = player.grounded && huntAuthoredSiteInReachV1(next, player);
  const count = objective.sites.length;
  const step = count > 1 ? `${count - pending.length}/${count} · ` : "";
  const direction = (next.x - center(player)) * player.facing < -next.radius ? "Demi-tour"
    : next.y < player.y + player.height - 68 ? "Monte au palier"
    : next.y > player.y + player.height + 68 ? "Rejoins le niveau inférieur" : "Avance jusqu’au repère";
  const site = next.id;
  if (post) {
    const radius = objective.clearRadius;
    const threats = atSite && radius ? game.enemies.filter(actor => huntAuthoredSiteThreatenedV1(next, radius, [actor])) : [];
    const behind = threats.some(enemy => (center(enemy) - center(player)) * player.facing < 0);
    const stable = atSite && !postBlock(game) && !behind;
    const remaining = Math.max(0, Math.ceil((next.holdSeconds ?? 5) - (runtime.heldSeconds[site] ?? 0)));
    const hint = !atSite ? direction : behind ? "Menace derrière toi · demi-tour" : threats.length ? "Dégage le poste"
      : stable ? `Tiens encore ${remaining} s` : "Immobilise-toi sur l’appui";
    return { id: "site-watch", stage: stable ? "watch" : "approach", mode: stable ? "fixed" : "mobile",
      title: objective.label, progress: step + hint, site, pendingSites: pending.length, goal: objective.id };
  }
  if (!path) return null;
  const hint = objective.sitePolicy === "any" ? "Choisis le sol, le premier ou le second palier"
    : !atSite ? direction : objective.action === "scan" ? "Observe le repère"
    : objective.action === "interact" ? "Actionne le dispositif" : "Rejoins le poste";
  return { id: path.id, title: path.title, stage: "traverse", mode: "mobile", site, pendingSites: pending.length,
    goal: path.key + "-step-0" + path.steps.length, progress: step + hint };
}

function relayOffer(game: EncounterWorld): HuntFpsOfferV1 | null {
  const convoy = game.customLevel?.escort?.convoy, escort = game.customRuntimeV1?.escort;
  if (!convoy || escort?.phase !== "convoy" || escort.integrity <= 0) return null;
  // Only a relay already opened by the hunter can be held. Otherwise locking
  // movement would also prevent the convoy from ever reaching that relay.
  const relay = convoy.checkpoints.findIndex((x, i) => i > escort.convoyStage &&
    escort.frontierX >= x && Math.abs(center(game.player) - x) <= 210);
  const archives = game.customLevel?.authoredScene?.missionKey === "AME-P-M06";
  return { id: archives ? "archive-relay" : "towpath-relay", title: archives ? "Convoi des archives" : "Guet du chemin de halage", mode: "fixed", stage: "relay", relay,
    blocked: relay < 0 ? "Franchis un relais puis arrête-toi à proximité." : postBlock(game),
    progress: "Couvre le chargement jusqu’au relais puis reprends l’escorte en mouvement." };
}

/** Only the next uncleared relay. A finished leg cannot leave a marker in
 * front of the player after the mission has moved on. */
export function huntFpsRelayMarkerV1(game: EncounterWorld) {
  const scene = game.customLevel?.authoredScene, convoy = game.customLevel?.escort?.convoy;
  const escort = game.customRuntimeV1?.escort;
  if (!inHunt(game) || (scene?.missionKey !== "AME-P-M04" && scene?.missionKey !== "AME-P-M06") || !scene.escortStartsAfter ||
    !game.completedObjectives.has(scene.escortStartsAfter) || !convoy || escort?.phase !== "convoy") return null;
  const index = convoy.checkpoints.findIndex((x, i) => i > 0 && x > escort.frontierX);
  if (index < 1) return null;
  return { x: convoy.checkpoints[index], label: `Relais ${index}/${convoy.checkpoints.length - 1} · affût` };
}

/** Also called while paused. Re-evaluate the exact world on acceptance. */
export function huntFpsOfferV1(game: EncounterWorld, held: ReadonlySet<string>): HuntFpsOfferV1 | null {
  if (!inHunt(game) || game.badBloodNativeV3 || game.enforcerPursuitV5) return null;
  const level = game.customLevel;
  if (!level) return game.bossMechanics.missionId === "volcano-bad-blood" && game.bossMechanics.purgeSeconds === null
    ? duel(game, "forge-duel", "Duel de la forge") : null;
  if (game.world.missionId === "ice-cryostalker" && /^queen-descent-action-[0-9a-f]+(?:-r\d+)?$/.test(level.id))
    return broodOffer(game, held) ?? duel(game, "alpha-duel", "L’Alpha du troisième palier");
  const scene = level.authoredScene;
  if (!scene || !game.authoredRuntimeV1) return null;
  const objective = scene.objectives.find(step => huntAuthoredObjectiveAvailableV1(step, game.completedObjectives));
  if (!objective) return null;
  switch (objective.id) {
    case "AME-P-M01-step-01": {
      const actors = objective.targetActorIds.map(id => game.enemies.find(enemy => enemy.id === id));
      if (!actors.length || actors.some(actor => !actor?.active) || !actors.some(actor => actor?.alive)) return null;
      return { id: "corniche-patrol", stage: "patrol", title: "Traque sur la corniche", mode: "mobile",
        progress: `Patrouille · ${actors.filter(actor => !actor?.alive).length}/${actors.length} adversaires vaincus` };
    }
    case "AME-P-M01-step-02":
    case "AME-P-M01-step-03": {
      const scan = objective.action === "scan";
      const pending = objective.sites.filter(site => !game.authoredRuntimeV1!.completedSiteIds.includes(site.id));
      const next = pending[0];
      if (!next) return null;
      const hint = huntAuthoredSiteInReachV1(next, game.player) ? (scan ? "Observe la trace" : "Coupe le leurre")
        : (next.x - center(game.player)) * game.player.facing < -next.radius ? "Demi-tour"
        : next.y < game.player.y + game.player.height - 68 ? "Rejoins la corniche" : "Avance jusqu’au repère";
      return { id: "corniche-patrol", stage: scan ? "traces" : "beacon", title: "Traque sur la corniche", mode: "mobile",
        progress: `${scan ? `Traces ${objective.sites.length - pending.length}/${objective.sites.length}` : "Borne"} · ${hint}` };
    }
    case "AME-P-M04-step-04":
    case "AME-P-M06-step-02": return relayOffer(game);
    default: {
      const match = authoredDuels.find(d => d.objective === objective.id);
      if (!match) return routeOffer(game, scene.missionKey, objective, game.authoredRuntimeV1);
      if (!objective.targetActorIds.includes(game.boss.id)) return null;
      return duel(game, match.id, match.title);
    }
  }
}

export function startHuntFpsEncounterV1(game: EncounterWorld, held: ReadonlySet<string>,
  origin: HuntFirstPersonModeV1, expected: HuntFpsOfferV1): HuntFpsSessionV1 | null {
  const offer = huntFpsOfferV1(game, held);
  if (!game.paused || !offer || offer.blocked || offer.id !== expected.id || offer.wave !== expected.wave ||
      offer.site !== expected.site || offer.pendingSites !== expected.pendingSites ||
      offer.goal !== expected.goal || offer.relay !== expected.relay || offer.stage !== expected.stage) return null;
  return { ...offer, origin, startedAt: game.elapsed };
}

/** A missing member or forced displacement interrupts the watch. The timer
 * follows simulated time only. The caller emits the cry on the first live tick. */
export function stepHuntFpsEncounterV1(game: EncounterWorld, session: HuntFpsSessionV1,
  held: ReadonlySet<string>, mode: HuntFirstPersonModeV1): HuntFpsSessionV1 | "complete" | "interrupted" {
  if (mode !== session.mode || game.player.health <= 0 || game.elapsed < session.startedAt) return "interrupted";
  if (game.paused) return session;
  // A final watch and the extraction can be acknowledged on the same tick.
  if (session.goal && (inHunt(game) || game.phase === "extraction") && game.completedObjectives.has(session.goal)) return "complete";
  if (!inHunt(game)) return "interrupted";
  if (session.id === "brood-watch") {
    const group = session.targets?.map(id => game.enemies.find(enemy => enemy.id === id));
    if (!group?.length || group.some(enemy => !enemy)) return "interrupted";
    const remaining = Math.ceil(HOLD_SECONDS - (game.elapsed - session.startedAt));
    const alive = group.filter(enemy => enemy?.alive).length;
    if (remaining <= 0 || alive === 0) return "complete";
    return { ...session, called: true, progress: `Tenir · ${remaining} s · ${alive} en vie` };
  }
  if (session.id === "towpath-relay" || session.id === "archive-relay") {
    const escort = game.customRuntimeV1?.escort, convoy = game.customLevel?.escort?.convoy, index = session.relay;
    if (!convoy || !escort || index === undefined || escort.phase === "failed" || escort.integrity <= 0) return "interrupted";
    if (escort.phase === "complete") return "complete";
    // A threat that has slipped behind the post must not lock the player
    // facing the wrong way. Return control of the turn, never rotate the body.
    const behind = escort.convoyThreats > 0 && game.enemies.some(enemy => enemy.active && enemy.alive &&
      Math.abs(center(enemy) - escort.convoyX) <= convoy.exposureRange &&
      (center(enemy) - center(game.player)) * game.player.facing < 0);
    const moving = session.stage === "escort" || behind || (escort.convoyStage >= index && escort.convoyThreats === 0);
    const action = behind ? "Convoi menacé · demi-tour" : escort.convoyThreats > 0 ? "Convoi menacé"
      : moving ? "Ouvre la voie" : `Couvre le relais ${index}`;
    return { ...session, stage: moving ? "escort" : "relay", mode: moving ? "mobile" : "fixed",
      progress: `${action} · intégrité ${Math.ceil(100 * escort.integrity / convoy.integrity)} %` };
  }
  const offer = huntFpsOfferV1(game, held);
  if (offer?.id === session.id) return { ...session, ...offer };
  const last = session.id === "corniche-patrol" ? "AME-P-M01-step-03"
    : session.id === "forge-duel" ? "defeat-bad-blood" : session.id === "alpha-duel" ? "defeat-cryostalker"
    : authoredDuels.find(d => d.id === session.id)?.objective;
  return last && game.completedObjectives.has(last) ? "complete" : "interrupted";
}
