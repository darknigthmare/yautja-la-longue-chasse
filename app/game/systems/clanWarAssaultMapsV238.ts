import { CLAN_WAR_VARIANT_ATLAS_V120 } from "./clanWarVariantAtlasV120";
import type { WarRulesV6 } from "./clanWarBibleV6";
import type { WarAssaultV115, WarMissionActorV115 } from "./clanWarOperationsV115";

/** V120 specifies situations, not coordinates. The V238/V239 explicit graphs
 * are authored exercise balance, never 300 finished maps. Existing geometry
 * and the archive version stay stable when another source contract is added. */
export const WAR_ASSAULT_SCENARIOS_V238 = ["CW120-A-OR-003", "CW120-A-OR-024", "CW120-A-OR-009", "CW120-A-OR-015", "CW120-A-OR-001", "CW120-A-OR-002", "CW120-A-OR-018", "CW120-A-OR-004", "CW120-A-OR-005", "CW120-A-OR-006", "CW120-A-OR-010", "CW120-A-OR-019", "CW120-A-OR-020"] as const;
export type WarAssaultScenarioIdV238 = typeof WAR_ASSAULT_SCENARIOS_V238[number];
export type WarAssaultLayoutIdV238 = "CW120-A-OR-003" | "CW120-A-OR-024" | "CW120-A-OR-009" | "CW120-A-OR-015" | "CW120-A-OR-001" | "CW120-A-OR-002" | "CW120-A-OR-018" | "CW120-A-OR-004" | "CW120-A-OR-005" | "CW120-A-OR-006" | "CW120-A-OR-010" | "CW120-A-OR-020";
export interface WarAssaultPositionV238 { edgeId: string; offset: number }
export interface WarAssaultPointV238 { x: number; height: number }
export interface WarAssaultNodeV238 extends WarAssaultPointV238 {
  id: string; name: string; kind: "entry" | "rival" | "cover" | "passage" | "post";
  integrity: number; radius: number;
}
export interface WarAssaultEdgeV238 {
  id: string; from: string; to: string; name: string;
  kind: "ground" | "ramp" | "bridge" | "tunnel";
  speed: number; maxPc: number; blockedBy?: string;
  closedByV241?: string; clearedByV243?: string; opensAtV241?: number; exclusiveHeavyV241?: true;
  crossingGateV242?: true; salinePassageV243?: true;
}
export interface WarAssaultPostV238 {
  id: string; name: string; nodeId: string; kind: "lock" | "occupy" | "battery" | "barrier" | "repair";
  requires?: string; work: number; hp: number; optional?: boolean; recoveryUsable?: boolean;
  unitIdsV240?: readonly string[];
  manualByV240?: string;
  fire?: { unitId: string; every: number; damage: number };
}
export interface WarAssaultLayoutV238 {
  id: WarAssaultLayoutIdV238; name: string; sourceLayout: string;
  nodes: WarAssaultNodeV238[]; edges: WarAssaultEdgeV238[];
  screens: { id: string; x: number; height: number; width: number; rise: number; disabledBy?: string; whenCollapsed?: true; enabledByV241?: string; crossingGateV242?: true }[];
  posts: WarAssaultPostV238[]; limit: number;
  clockedV239?: true;
  instability?: { edgeId: string; warningAt: number; collapseAt: number; securedBy: string; kindV242?: "ice" };
  powerFailureAtV240?: number;
  signalV240?: { warningAt: number; deadlineAt: number; silencedBy: readonly string[] };
  cargoV241?: { proofNodeId: string; guardNodeId: string; sourceNodes: readonly string[] };
  interdictV241?: { opensAt: number; deadlineAt: number; gatePosts: readonly string[] };
  liaisonV242?: { garrisonNodeId: string; contactPostId: string; emitPostId: string; receivePostId: string; signalDelay: number };
  crossingV242?: { openPostId: string; maintenancePostId: string; duration: number };
  diversionV243?: { lureNodeId: string; guardNodeId: string; lookoutNodeId: string; lurePostId: string; disablePostId: string; patrolLeavesAt: number };
  salineRainV243?: { startsAt: number; endsAt: number };
  arsenalV243?: { inspectPostId: string; cutPostId: string; depotPostId: string; guardPostId: string; distributionAt: number; blastRadius: number; blastDamage: number };
  briefing?: string;
}
export interface WarAssaultCargoLotV241 {
  id: string; phase: "waiting" | "carried" | "returned" | "lost";
  position: WarAssaultPositionV238; carrierTeamId: string | null;
  returnedByTeamId: string | null; lostWithTeamId: string | null;
  proofProgress: number; checkedAtElapsed: number | null;
}
export interface WarAssaultCargoStateV241 { lots: WarAssaultCargoLotV241[] }
export interface WarAssaultInterdictStateV241 {
  observed: { rivalId: string; observerTeamId: string; elapsed: number } | null;
  closedAtElapsed: number | null;
}
/** Original local guard, independently owned. Its members never enter the player roster. */
export interface WarAssaultLiaisonStateV242 {
  garrisonId: "or015-local-guet"; unitId: "W3-U05"; memberIds: string[]; hp: number;
  contactedAtElapsed: number | null; contactedByTeamId: string | null;
  emittedAtElapsed: number | null; receivedAtElapsed: number | null; receivedByTeamId: string | null;
}
export interface WarAssaultCrossingStateV242 {
  openedAtElapsed: number | null; closedAtElapsed: number | null;
  requiredTeamIds: string[]; musteredTeamIds: string[];
}
export interface WarAssaultDiversionStateV243 {
  patrolId: string | null; patrolUnitId: string | null;
  placedAtElapsed: number | null; placedByTeamId: string | null;
  noticedAtElapsed: number | null; noticedFrom: WarAssaultPositionV238 | null;
  displacedAtElapsed: number | null;
  observedDisplacement: { observerTeamId: string; rivalId: string; elapsed: number; position: WarAssaultPositionV238 } | null;
  exposedAtElapsed: number | null;
}
export interface WarAssaultArsenalStateV243 {
  inspectedAtElapsed: number | null; inspectedByTeamId: string | null;
  distributionStoppedAtElapsed: number | null; cutByTeamId: string | null;
  guardedAtElapsed: number | null; guardedByTeamId: string | null;
  explodedAtElapsed: number | null;
}
export interface WarAssaultStrandedFormationV238 {
  id: string; originMissionId: string; territoryId: string; layoutId: WarAssaultLayoutIdV238;
  actor: WarMissionActorV115; carriedPatientId: string | null;
  specialSpent: boolean; medicalSpent: boolean; skill: "lock" | "rupture" | "net" | null;
}
export interface WarAssaultStrandedSiteV238 {
  territoryId: string; layoutId: WarAssaultLayoutIdV238; originMissionId: string;
  posts: WarAssaultMapStateV238["posts"]; covers: { id: string; integrity: number }[];
  elapsedV239?: number;
  signalV240?: { silencedAt: number | null };
  cargoV241?: WarAssaultCargoStateV241;
  interdictV241?: WarAssaultInterdictStateV241;
  liaisonV242?: WarAssaultLiaisonStateV242;
  crossingV242?: WarAssaultCrossingStateV242;
  diversionV243?: WarAssaultDiversionStateV243;
  arsenalV243?: WarAssaultArsenalStateV243;
}
export interface WarAssaultMapStateV238 {
  version: 238; scenarioId: WarAssaultScenarioIdV238; layoutId: WarAssaultLayoutIdV238;
  posts: { id: string; hp: number; progress: number; done: boolean }[];
  orders: Record<string, { nodeId: string; issuedAtTick: number; cargoIdV241?: string }>;
  work: Record<string, { postId: string; startedAtTick: number; position: WarAssaultPositionV238 }>;
  shotUntil: Record<string, number>; isolatedTeamIds: string[];
  origins: WarAssaultStrandedFormationV238[]; recoveredTeamIds: string[];
  objectiveDone: boolean;
  elapsedV239?: number;
  signalV240?: { silencedAt: number | null };
  cargoV241?: WarAssaultCargoStateV241;
  interdictV241?: WarAssaultInterdictStateV241;
  liaisonV242?: WarAssaultLiaisonStateV242;
  crossingV242?: WarAssaultCrossingStateV242;
  diversionV243?: WarAssaultDiversionStateV243;
  arsenalV243?: WarAssaultArsenalStateV243;
}
export interface WarAssaultMapEventV238 {
  kind: "work" | "interrupted" | "post-done" | "post-hit" | "rendezvous" | "post-shot" | "path-warning" | "path-collapse" | "path-restored" | "cargo-picked" | "cargo-dropped" | "cargo-checked" | "cargo-work" | "cargo-lost" | "reserve-observed" | "secondary-opened" | "gates-closed" | "garrison-contact" | "link-emitted" | "link-received" | "crossing-opened" | "crossing-closed" | "false-trail-laid" | "patrol-displacement-observed" | "lure-exposed" | "arsenal-inspected" | "distribution-stopped" | "arsenal-guarded" | "arsenal-explosion";
  actorId?: string; postId?: string; targetTeamId?: string; amount?: number; edgeId?: string; cargoId?: string;
}
const node = (id: string, name: string, x: number, height: number, kind: WarAssaultNodeV238["kind"], integrity = 0): WarAssaultNodeV238 =>
  ({ id, name, x, height, kind, integrity, radius: kind === "post" ? 3 : 4 });
const edge = (id: string, from: string, to: string, name: string, kind: WarAssaultEdgeV238["kind"] = "ground", speed = 1, maxPc = 12, blockedBy?: string): WarAssaultEdgeV238 =>
  ({ id, from, to, name, kind, speed, maxPc, ...(blockedBy ? { blockedBy } : {}) });
const source = (id: string) => CLAN_WAR_VARIANT_ATLAS_V120.find(item => item.id === id)!;
const layouts: Record<WarAssaultLayoutIdV238, WarAssaultLayoutV238> = {
  "CW120-A-OR-003": {
    id: "CW120-A-OR-003", name: "Îlots du faux passage et guet détourné", sourceLayout: source("CW120-A-OR-003").environment.layout,
    limit: 240, clockedV239: true,
    diversionV243: { lureNodeId: "decoy", guardNodeId: "watch", lookoutNodeId: "lookout", lurePostId: "lay-trail", disablePostId: "silence-watch", patrolLeavesAt: 38 },
    instability: { edgeId: "flood-crossing", warningAt: 60, collapseAt: 76, securedBy: "brace-islet" },
    briefing: "Ce détachement doit détourner les éclaireurs qui gardent le passage. U01 prépare une piste hors de leur vue ; un observateur doit constater leur déplacement avant la neutralisation du guet. Une équipe perdue compromet le mandat. La crue ferme le passage inférieur ; le haut des îlots conserve une autre route.",
    nodes: [node("entry", "Retour du détachement", 6, 0, "entry"), node("approach", "Berge occidentale", 18, 0, "cover", 14),
      node("observer", "Contrebas d’observation", 33, -13, "cover", 12), node("decoy", "Sol du faux passage", 49, -8, "post"),
      node("upper-west", "Îlot occidental", 32, 18, "cover", 12), node("upper-east", "Îlot du guet", 63, 23, "cover", 10),
      node("watch", "Poste de guet", 72, 12, "post"), node("lookout", "Ronde de la faille", 66, -1, "passage"),
      node("rear", "Accès oriental", 84, 5, "cover", 10), node("rival", "Entrée de la patrouille", 95, 4, "rival")],
    edges: [edge("entry-bank", "entry", "approach", "Berge du retour"), edge("bank-low", "approach", "observer", "Descente derrière l’îlot", "ramp"),
      edge("false-trail-access", "observer", "decoy", "Approche basse du faux passage"), edge("flood-crossing", "decoy", "lookout", "Passage exposé à la crue", "bridge", .8, 4),
      edge("bank-upper", "approach", "upper-west", "Montée occidentale", "ramp"), edge("islet-spine", "upper-west", "upper-east", "Crête des îlots", "bridge", .85, 6),
      edge("watch-upper", "upper-east", "watch", "Descente au guet", "ramp"), edge("watch-round", "watch", "lookout", "Ronde entre le guet et la faille", "ramp"),
      edge("watch-rear", "watch", "rear", "Rampe orientale", "ramp"), edge("rear-entry", "rear", "rival", "Entrée orientale")],
    screens: [{ id: "islet-mass", x: 37, height: -1, width: 14, rise: 19 }],
    posts: [{ id: "lay-trail", name: "Préparer une piste artificielle", nodeId: "decoy", kind: "repair", work: 3, hp: 0, unitIdsV240: ["W3-U01"] },
      { id: "silence-watch", name: "Mettre le guet hors service après constat", nodeId: "watch", kind: "lock", work: 3, hp: 0, requires: "lay-trail", unitIdsV240: ["W3-U01", "W3-U05", "W3-U20"] },
      { id: "brace-islet", name: "Caler le passage après la crue", nodeId: "decoy", kind: "repair", work: 4, hp: 0, optional: true, recoveryUsable: true, unitIdsV240: ["W3-U20"] }],
  },
  "CW120-A-OR-024": {
    id: "CW120-A-OR-024", name: "Arsenal des îles de sel et chenal de vie", sourceLayout: source("CW120-A-OR-024").environment.layout,
    limit: 260, clockedV239: true, salineRainV243: { startsAt: 34, endsAt: 58 },
    arsenalV243: { inspectPostId: "inspect-rack", cutPostId: "cut-distribution", depotPostId: "depot-core", guardPostId: "watch-arsenal", distributionAt: 52, blastRadius: 12, blastDamage: 6 },
    briefing: "Le clan demande de surveiller ce dépôt militaire et d’en couper la distribution. Les caisses ne deviennent pas du butin : provenance, propriétaire et armes restent non identifiés. U01 relève le raccord, U20 ferme la distribution au contact avant le créneau de sortie annoncé à l’échange 52. Cette sortie n’amène que la garnison déjà affectée au dépôt. La pluie salée submerge le chenal inférieur entre les échanges 34 et 58 ; la voie supérieure reste praticable. Détruire le dépôt condamnerait le chenal de vie et mettrait les personnes proches en danger.",
    nodes: [node("entry", "Retour par le chenal", 6, 0, "entry"), node("approach", "Îlot d’approche", 18, 0, "cover", 14),
      node("survey", "Épaulement d’inspection", 33, 10, "cover", 16), node("service", "Râtelier verrouillé", 50, 10, "post"),
      node("distribution", "Commande de distribution", 66, 10, "post"), node("guard", "Surveillance du dépôt", 78, 4, "cover", 14),
      node("life-west", "Chenal de vie occidental", 31, -10, "passage"), node("life-east", "Chenal de vie oriental", 70, -10, "passage"),
      node("rear", "Entrée du dépôt", 86, 0, "cover", 8), node("rival", "Réserve militaire", 95, 0, "rival")],
    edges: [edge("entry-bank", "entry", "approach", "Berge du retour"), edge("survey-ramp", "approach", "survey", "Accès d’inspection", "ramp"),
      edge("rack-walk", "survey", "service", "Dalle du râtelier"), edge("feed-walk", "service", "distribution", "Passerelle de distribution", "bridge", .85, 6),
      edge("guard-ramp", "distribution", "guard", "Rampe de surveillance", "ramp"), edge("guard-rear", "guard", "rear", "Accès des réserves", "ramp"), edge("rear-entry", "rear", "rival", "Entrée orientale"),
      edge("life-descent", "approach", "life-west", "Descente au chenal de vie", "ramp"),
      { ...edge("life-crossing", "life-west", "life-east", "Chenal de vie", "bridge", .8, 4), closedByV241: "depot-core", clearedByV243: "clear-life-ruins", salinePassageV243: true },
      edge("life-return", "life-east", "rear", "Sortie du chenal", "ramp")],
    screens: [{ id: "salt-mass", x: 38, height: -7, width: 10, rise: 11 }, { id: "arsenal-rubble", x: 48, height: -13, width: 5, rise: 8, enabledByV241: "depot-core", disabledBy: "clear-life-ruins" }],
    posts: [{ id: "inspect-rack", name: "Examiner le raccord sans prélever d’arme", nodeId: "service", kind: "repair", work: 3, hp: 0, unitIdsV240: ["W3-U01", "W3-U05"] },
      { id: "cut-distribution", name: "Couper la distribution mécanique", nodeId: "distribution", kind: "lock", work: 4, hp: 0, requires: "inspect-rack", unitIdsV240: ["W3-U20"] },
      { id: "watch-arsenal", name: "Confirmer la surveillance du dépôt", nodeId: "guard", kind: "occupy", work: 4, hp: 0, requires: "cut-distribution" },
      { id: "depot-core", name: "Dépôt sensible · destruction compromet le chenal", nodeId: "service", kind: "battery", work: 0, hp: 18, optional: true },
      { id: "clear-life-ruins", name: "Dégager le chenal condamné pour les secours", nodeId: "life-west", kind: "repair", work: 5, hp: 0, optional: true, recoveryUsable: true, requires: "depot-core", unitIdsV240: ["W3-U20"] }],
  },
  "CW120-A-OR-015": {
    id: "CW120-A-OR-015", name: "Guet du cratère et liaison de retour", sourceLayout: source("CW120-A-OR-015").environment.layout,
    limit: 230, clockedV239: true,
    liaisonV242: { garrisonNodeId: "garrison", contactPostId: "contact-guet", emitPostId: "restore-link", receivePostId: "receive-link", signalDelay: 3 },
    instability: { edgeId: "frost-bridge", warningAt: 30, collapseAt: 45, securedBy: "clear-frost", kindV242: "ice" },
    briefing: "Le mandat local demande de joindre les guetteurs, remettre leur liaison en état puis en recevoir le message au relais occidental. La garnison défend son poste selon sa propre vue ; elle ne rejoint pas votre effectif. La passerelle gèle à l’échange 45 si elle n’est pas dégagée ; le tunnel annulaire reste praticable. Revenez avec votre détachement après la réception.",
    nodes: [node("entry", "Poste extérieur de retour", 6, 0, "entry"), node("approach", "Abri occidental", 22, 0, "cover", 16),
      node("receiver", "Relais de réception occidental", 24, 10, "post", 14), node("west-bank", "Appui de la passerelle", 37, 16, "post", 12),
      node("guet", "Raccord du guet", 59, 16, "post", 16), node("garrison", "Guetteurs locaux autonomes", 62, 24, "post", 20),
      node("guard", "Écran oriental du guet", 72, 10, "cover", 18), node("rear", "Sortie du cratère", 86, 0, "cover", 12),
      node("rival", "Arrivée visible des réserves", 95, 0, "rival"), node("lower-west", "Bouche occidentale du tunnel", 32, -12, "cover", 14),
      node("lower-middle", "Fond du tunnel annulaire", 52, -18, "cover", 12), node("lower-east", "Bouche orientale du tunnel", 71, -12, "passage", 12)],
    edges: [edge("entry-road", "entry", "approach", "Approche du cratère"), edge("receiver-ramp", "approach", "receiver", "Accès au relais", "ramp", .9),
      edge("west-ramp", "receiver", "west-bank", "Montée de la passerelle", "ramp", .85, 6), edge("frost-bridge", "west-bank", "guet", "Passerelle exposée au gel · 3 PC", "bridge", .9, 3),
      edge("guet-spur", "guet", "garrison", "Accès aux guetteurs", "ramp", .9, 6), edge("guard-ramp", "guet", "guard", "Descente de couverture", "ramp", .9),
      edge("rear-road", "guard", "rear", "Pente orientale", "ramp", .9), edge("rival-road", "rear", "rival", "Arrivée de la réserve"),
      edge("tunnel-descent", "approach", "lower-west", "Descente au tunnel · 6 PC", "ramp", .9, 6), edge("tunnel-west", "lower-west", "lower-middle", "Arc occidental · 6 PC", "tunnel", .95, 6),
      edge("tunnel-east", "lower-middle", "lower-east", "Arc oriental · 6 PC", "tunnel", .95, 6), edge("tunnel-ascent", "lower-east", "guet", "Remontée du guet · 6 PC", "ramp", .85, 6)],
    screens: [{ id: "crater-core", x: 38, height: -8, width: 18, rise: 14 }, { id: "guet-baffle", x: 66, height: 18, width: 3, rise: 9 }],
    posts: [{ id: "contact-guet", name: "Joindre les guetteurs sans les enrôler", nodeId: "garrison", kind: "occupy", work: 2, hp: 0, unitIdsV240: ["W3-U01", "W3-U05", "W3-U28"] },
      { id: "restore-link", name: "Rétablir la liaison du guet", nodeId: "guet", kind: "repair", work: 3, hp: 0, requires: "contact-guet", unitIdsV240: ["W3-U20"] },
      { id: "receive-link", name: "Recevoir et confirmer le message au relais", nodeId: "receiver", kind: "occupy", work: 2, hp: 0, requires: "restore-link" },
      { id: "clear-frost", name: "Dégager et armer les appuis antigel", nodeId: "west-bank", kind: "repair", work: 3, hp: 0, optional: true, recoveryUsable: true, unitIdsV240: ["W3-U20"] }],
  },
  "CW120-A-OR-009": {
    id: "CW120-A-OR-009", name: "Bassin des filtres et dernière fenêtre", sourceLayout: source("CW120-A-OR-009").environment.layout,
    limit: 240, clockedV239: true, crossingV242: { openPostId: "open-window", maintenancePostId: "open-maintenance-exit", duration: 54 },
    briefing: "Rejoignez le poste des filtres, puis ouvrez une seule fenêtre de retour de 54 échanges. Chaque formation affectée doit être passée au poste des survivants avant l’ouverture et revenir vivante avant la fermeture. La grille ne se réarme pas. Un secours ultérieur pourra ouvrir la maintenance manuelle sans réinitialiser cette fenêtre ni transformer l’ancien échec en victoire.",
    nodes: [node("entry", "Poste extérieur de retour", 6, 0, "entry"), node("approach", "Sas du bassin", 22, 0, "cover", 16),
      node("west-gate", "Grille de retour occidentale", 30, 0, "passage", 14), node("east-gate", "Grille de retour orientale", 44, 0, "passage", 14),
      node("filters", "Commande de la fenêtre", 62, 0, "post", 20), node("survivors", "Point de regroupement des survivants", 62, 12, "passage", 20),
      node("guard", "Couvert des filtres", 75, 0, "cover", 18), node("rear", "Passage oriental", 86, 0, "cover", 10), node("rival", "Arrivée des réserves", 95, 0, "rival"),
      node("upper-west", "Arrivée supérieure", 30, 16, "cover", 12), node("upper-east", "Galerie d’accès", 47, 16, "cover", 14),
      node("manual", "Commande manuelle de secours", 27, -12, "post", 14), node("lower-east", "Retour de maintenance", 51, -12, "cover", 14)],
    edges: [edge("entry-road", "entry", "approach", "Approche du bassin"), edge("west-gate-road", "approach", "west-gate", "Approche de la grille"),
      { ...edge("return-grid", "west-gate", "east-gate", "Grille de la fenêtre unique", "ground", 1), crossingGateV242: true },
      edge("filter-road", "east-gate", "filters", "Route des filtres"), edge("survivor-ramp", "filters", "survivors", "Accès au point de regroupement", "ramp", .9),
      edge("guard-road", "filters", "guard", "Ligne de couverture"), edge("rear-road", "guard", "rear", "Passage oriental"), edge("rival-road", "rear", "rival", "Réserves visibles"),
      { ...edge("upper-ascent", "approach", "upper-west", "Accès supérieur avant ouverture", "ramp", .9, 6), closedByV241: "open-window" },
      edge("upper-gallery", "upper-west", "upper-east", "Galerie initiale · 6 PC", "bridge", .95, 6), edge("upper-descent", "upper-east", "survivors", "Descente des survivants", "ramp", .9, 6),
      edge("maintenance-descent", "approach", "manual", "Accès mécanique de secours", "ramp", .85),
      edge("maintenance-exit", "manual", "lower-east", "Maintenance manuelle · 6 PC", "tunnel", .9, 6, "open-maintenance-exit"), edge("maintenance-ascent", "lower-east", "filters", "Remontée de secours", "ramp", .85, 6)],
    screens: [{ id: "filter-mass", x: 39, height: 3, width: 13, rise: 7 }, { id: "return-grid-screen", x: 36, height: -2, width: 2, rise: 9, crossingGateV242: true }],
    posts: [{ id: "open-window", name: "Ouvrir la dernière fenêtre de retour", nodeId: "filters", kind: "lock", work: 3, hp: 0 },
      { id: "open-maintenance-exit", name: "Forcer la maintenance après fermeture", nodeId: "manual", kind: "repair", work: 4, hp: 0, optional: true, recoveryUsable: true, unitIdsV240: ["W3-U20"] }],
  },
  "CW120-A-OR-002": {
    id: "CW120-A-OR-002", name: "Deux portes du rivage dentelé", sourceLayout: source("CW120-A-OR-002").environment.layout,
    limit: 200, clockedV239: true, interdictV241: { opensAt: 28, deadlineAt: 76, gatePosts: ["main-gate", "secondary-gate"] },
    briefing: "Observez la réserve réellement sortie du bord adverse, puis condamnez les deux portes. La porte haute s’ouvre à l’échange 28 ; les deux doivent être fermées avant l’échange 76. Les groupes déjà entrés restent présents. Le chemin de berge demeure ouvert pour le retour.",
    nodes: [node("entry", "Goulet de retour", 6, 0, "entry"), node("approach", "Abri de berge", 24, 0, "cover", 14),
      node("lower", "Dent rocheuse", 42, -8, "cover", 16), node("junction", "Carrefour des portes", 60, 0, "cover", 16),
      node("main-gate", "Commande de la porte basse", 72, 0, "post", 14), node("rear", "Seuil adverse", 86, 0, "cover", 10),
      node("rival", "Sortie visible de la réserve", 95, 0, "rival"), node("upper-west", "Montée du guet", 34, 15, "cover", 12),
      node("secondary", "Commande de la seconde porte", 64, 15, "post", 16), node("upper-east", "Seuil de la porte haute", 84, 15, "cover", 10),
      node("rival-upper", "Sortie haute des réserves", 95, 15, "passage")],
    edges: [edge("entry-road", "entry", "approach", "Approche du goulet"), edge("bank-descent", "approach", "lower", "Berge basse", "ramp", .9),
      edge("bank-return", "lower", "junction", "Retour de berge", "ramp", .85), edge("main-approach", "junction", "main-gate", "Accès à la commande"),
      { ...edge("main-door", "main-gate", "rear", "Porte basse à condamner"), closedByV241: "main-gate" }, edge("rival-road", "rear", "rival", "Réserve visible"),
      edge("west-ramp", "approach", "upper-west", "Montée du guet · 6 PC", "ramp", .85, 6), edge("upper-bank", "upper-west", "secondary", "Berge haute · 6 PC", "bridge", .9, 6),
      edge("junction-ramp", "junction", "secondary", "Liaison des deux commandes", "ramp", .85, 6),
      { ...edge("secondary-door", "secondary", "upper-east", "Porte haute à condamner", "bridge", .9, 6), opensAtV241: 28, closedByV241: "secondary-gate" },
      edge("upper-rival", "upper-east", "rival-upper", "Approche de la seconde réserve", "bridge", .9, 6)],
    screens: [{ id: "bank-rock", x: 43, height: 2, width: 10, rise: 6 },
      { id: "closed-main-gate", x: 78, height: -2, width: 2, rise: 9, enabledByV241: "main-gate" },
      { id: "closed-secondary-gate", x: 75, height: 13, width: 2, rise: 9, enabledByV241: "secondary-gate" }],
    posts: [{ id: "main-gate", name: "Condamner la porte basse après observation", nodeId: "main-gate", kind: "lock", work: 3, hp: 0, recoveryUsable: true },
      { id: "secondary-gate", name: "Bloquer la seconde sortie", nodeId: "secondary", kind: "lock", work: 4, hp: 0, recoveryUsable: true }],
  },
  "CW120-A-OR-018": {
    id: "CW120-A-OR-018", name: "Méandres du portage et ponton unique", sourceLayout: source("CW120-A-OR-018").environment.layout,
    limit: 240, clockedV239: true, cargoV241: { proofNodeId: "proof", guardNodeId: "guard", sourceNodes: ["cargo-west", "cargo-east"] },
    briefing: "Deux formations U19 prennent chacune un lot identifié. Le ponton admet un seul groupe chargé à la fois ; le détour inférieur est réservé à 2 PC. Chaque charge doit atteindre le palier pendant qu’une escorte libre tient le poste avancé, puis revenir au goulet. Déposer garde la charge ici ; perdre son porteur avec la charge fait échouer le mandat.",
    nodes: [node("entry", "Goulet de retour", 6, 0, "entry"), node("approach", "Abri des caissons", 22, 0, "cover", 18),
      node("cargo-west", "Premier caisson identifié", 24, -10, "passage", 12), node("cargo-east", "Second caisson identifié", 30, -10, "passage", 12),
      node("upper-west", "Entrée du ponton", 34, 12, "cover", 14), node("upper-east", "Sortie du ponton", 58, 12, "cover", 14),
      node("proof", "Palier de contrôle des charges", 64, 0, "passage", 18), node("guard", "Écran de l’escorte", 74, 0, "cover", 20),
      node("rear", "Retour des méandres", 85, 0, "cover", 10), node("rival", "Réserve adverse", 95, 0, "rival"),
      node("lower", "Détour léger dans le calcaire", 44, -15, "cover", 12)],
    edges: [edge("entry-road", "entry", "approach", "Approche des caissons"), edge("cargo-descent", "approach", "cargo-west", "Accès aux caissons", "ramp", .85, 6),
      edge("cargo-line", "cargo-west", "cargo-east", "Allée des charges", "ground", 1, 6), edge("cargo-west-ramp", "cargo-west", "upper-west", "Rampe de sortie du premier caisson", "ramp", .95, 6), edge("cargo-return", "cargo-east", "upper-west", "Rampe de portage", "ramp", .8, 6),
      edge("upper-ascent", "approach", "upper-west", "Montée du ponton", "ramp", .85, 6),
      { ...edge("cargo-pontoon", "upper-west", "upper-east", "Ponton · un seul groupe lourd", "bridge", .85, 6), exclusiveHeavyV241: true },
      edge("proof-descent", "upper-east", "proof", "Descente au palier", "ramp", .85, 6), edge("guard-road", "proof", "guard", "Approche protégée"),
      edge("rear-road", "guard", "rear", "Méandre oriental"), edge("rival-road", "rear", "rival", "Arrivée visible des réserves"),
      edge("light-descent", "approach", "lower", "Détour des éclaireurs · 2 PC", "ramp", .8, 2), edge("light-return", "lower", "proof", "Retour léger · 2 PC", "ramp", .8, 2)],
    screens: [{ id: "calcareous-mass", x: 39, height: -8, width: 15, rise: 12 }],
    posts: [],
  },
  "CW120-A-OR-001": {
    id: "CW120-A-OR-001", name: "Anneau du rempart et batterie active", sourceLayout: source("CW120-A-OR-001").environment.layout,
    limit: 180, clockedV239: true,
    briefing: "Trois accès : brèche militaire à ouvrir, passerelle supérieure à réparer, détour bas limité à 3 PC. La batterie tire selon sa portée et sa ligne de vue tous les trois échanges. Neutralisez l’ouvrage et la batterie, puis revenez par la brèche alliée.",
    nodes: [node("entry", "Brèche de retour", 6, 0, "entry"), node("approach", "Abri de reconnaissance", 22, 0, "cover", 14),
      node("breach", "Pied du rempart", 44, 0, "post"), node("courtyard", "Cour militaire", 68, 0, "cover", 12),
      node("upper-west", "Ancrage de la passerelle brisée", 32, 18, "passage", 12), node("upper-east", "Balcon de contournement", 68, 18, "cover", 8),
      node("battery", "Batterie de défense", 78, 10, "post", 10), node("rear", "Sortie orientale", 86, 0, "cover", 8),
      node("rival", "Arrivée des réserves adverses", 95, 0, "rival"), node("lower-west", "Descente latérale", 32, -12, "cover", 12),
      node("lower-east", "Retour du passage bas", 68, -12, "cover", 12)],
    edges: [edge("entry-road", "entry", "approach", "Approche dégagée"), edge("front-road", "approach", "breach", "Approche du rempart"),
      edge("breach-lane", "breach", "courtyard", "Voie militaire sous le rempart", "ground", 1, 12, "breastwork"),
      edge("west-ramp", "approach", "upper-west", "Rampe de la passerelle · 6 PC", "ramp", .75, 6),
      edge("broken-span", "upper-west", "upper-east", "Passerelle brisée à rétablir", "bridge", .8, 6, "repair-span"),
      edge("upper-battery", "upper-east", "battery", "Approche supérieure de la batterie", "ramp", .8, 6),
      edge("battery-ramp", "courtyard", "battery", "Rampe militaire", "ramp", .8), edge("battery-east", "battery", "rear", "Descente orientale", "ramp", .7),
      edge("courtyard-road", "courtyard", "rear", "Couloir de retour"), edge("rival-road", "rear", "rival", "Porte des réserves"),
      edge("lower-descent", "approach", "lower-west", "Descente légère · 3 PC", "ramp", .8, 3),
      edge("lower-gallery", "lower-west", "lower-east", "Galerie de contournement · 3 PC", "tunnel", .9, 3),
      edge("lower-ascent", "lower-east", "courtyard", "Remontée légère", "ramp", .7, 3)],
    screens: [{ id: "breastwork-screen", x: 46, height: -2, width: 4, rise: 10, disabledBy: "breastwork" },
      { id: "gallery-roof", x: 36, height: -7, width: 23, rise: 4 }],
    posts: [{ id: "breastwork", name: "Ouvrir une brèche dans le rempart", nodeId: "breach", kind: "barrier", work: 0, hp: 18, recoveryUsable: true },
      { id: "defense-battery", name: "Neutraliser la batterie de défense", nodeId: "battery", kind: "battery", work: 0, hp: 18,
        fire: { unitId: "W3-U14", every: 3, damage: 4 }, recoveryUsable: true },
      { id: "repair-span", name: "Rétablir la passerelle supérieure", nodeId: "upper-west", kind: "repair", work: 4, hp: 0, optional: true, recoveryUsable: true }],
  },
  "CW120-A-OR-004": {
    id: "CW120-A-OR-004", name: "Terrasses du double verrou", sourceLayout: source("CW120-A-OR-004").environment.layout, limit: 165,
    nodes: [node("entry", "Brèche de retour", 6, 0, "entry"), node("approach", "Abri inférieur", 22, 0, "cover", 12),
      node("lower", "Galerie de contournement", 44, 0, "cover", 14), node("threshold", "Seuil de la rampe est", 66, 0, "passage", 16),
      node("rear", "Sortie du contournement", 86, 0, "cover", 10), node("rival", "Porte des réserves adverses", 95, 0, "rival"),
      node("lock-first", "Premier verrou · terrasse basse", 34, 14, "post", 14),
      node("lock-second", "Second verrou · terrasse haute", 66, 22, "post", 16), node("upper-east", "Balcon oriental", 82, 12, "cover", 12)],
    edges: [edge("entry-road", "entry", "approach", "Approche dégagée"), edge("lower-west", "approach", "lower", "Détour inférieur"),
      edge("lower-gallery", "lower", "threshold", "Galerie sous les terrasses", "tunnel", .8), edge("lower-east", "threshold", "rear", "Chemin de retour"),
      edge("rival-road", "rear", "rival", "Arrivée visible des réserves"), edge("west-ramp", "approach", "lock-first", "Rampe légère · 3 PC maximum", "ramp", .7, 3),
      edge("upper-span", "lock-first", "lock-second", "Passerelle verrouillée", "bridge", .85, 6, "first-lock"),
      edge("east-ramp", "threshold", "upper-east", "Rampe de contournement", "ramp", .65),
      edge("upper-return", "upper-east", "lock-second", "Corniche du second verrou", "bridge", .8, 6),
      edge("rear-ramp", "upper-east", "rear", "Descente arrière", "ramp", .7)],
    screens: [{ id: "terrace-mass", x: 43, height: 3, width: 18, rise: 9 }],
    posts: [{ id: "first-lock", name: "Rétracter le premier verrou", nodeId: "lock-first", kind: "lock", work: 3, hp: 0 },
      { id: "second-lock", name: "Neutraliser le second verrou", nodeId: "lock-second", kind: "lock", requires: "first-lock", work: 3, hp: 0 }],
  },
  "CW120-A-OR-010": {
    id: "CW120-A-OR-010", name: "Deux versants et batterie haute", sourceLayout: source("CW120-A-OR-010").environment.layout, limit: 150,
    nodes: [node("entry", "Brèche de retour", 6, 0, "entry"), node("approach", "Versant occidental", 24, 0, "cover", 10),
      node("lower", "Rive couverte", 42, 0, "cover", 18), node("ford", "Détour du bassin", 56, -10, "passage", 10),
      node("rear", "Versant oriental", 82, 0, "cover", 12), node("rival", "Passage des réserves adverses", 95, 0, "rival"),
      node("threshold", "Crête d’observation", 40, 18, "passage", 14), node("battery", "Relais de la batterie haute", 64, 22, "post", 18),
      node("upper-east", "Rampe orientale", 82, 14, "cover", 10)],
    edges: [edge("entry-road", "entry", "approach", "Approche dégagée"), edge("west-bank", "approach", "lower", "Rive basse"),
      edge("ford-west", "lower", "ford", "Descente du bassin", "ramp", .65), edge("ford-east", "ford", "rear", "Détour humide", "ground", .6),
      edge("rival-road", "rear", "rival", "Pente d’arrivée"), edge("west-ramp", "approach", "threshold", "Montée de crête · 3 PC maximum", "ramp", .6, 3),
      edge("ridge", "threshold", "battery", "Passage supérieur exposé", "bridge", .9, 6),
      edge("east-ridge", "battery", "upper-east", "Contre-crête", "bridge", .85), edge("east-ramp", "upper-east", "rear", "Grande rampe orientale", "ramp", .7)],
    screens: [{ id: "ridge-mass", x: 46, height: 3, width: 23, rise: 12 }],
    posts: [{ id: "occupy-ridge", name: "Occuper la crête", nodeId: "threshold", kind: "occupy", work: 2, hp: 0 },
      { id: "high-battery", name: "Neutraliser le relais de tir", nodeId: "battery", kind: "battery", requires: "occupy-ridge", work: 0, hp: 18 }],
  },
  "CW120-A-OR-006": {
    id: "CW120-A-OR-006", name: "Pontons et galerie de sortie", sourceLayout: source("CW120-A-OR-006").environment.layout,
    limit: 180, clockedV239: true, instability: { edgeId: "secondary-gallery", warningAt: 24, collapseAt: 42, securedBy: "shore-gallery" },
    briefing: "Les pontons hauts admettent 3 PC ; la galerie basse admet 6 PC mais se ferme à l’échange de terrain 42. Étayez-la depuis l’entrée basse, ou ouvrez le blocage militaire à l’autre bout pour libérer la route durable de 12 PC. Le terrain garde son horloge lors d’une sortie de secours.",
    nodes: [node("entry", "Goulet d’extraction", 6, 0, "entry"), node("approach", "Rive occidentale", 24, 0, "cover", 12),
      node("lock", "Commande du blocage militaire", 72, 0, "post", 12), node("rear", "Redoute orientale", 86, 0, "cover", 12),
      node("rival", "Arrivée des réserves adverses", 95, 0, "rival"), node("upper-west", "Accès aux pontons", 34, 18, "passage", 12),
      node("upper-middle", "Ponton central", 52, 18, "cover", 8), node("upper-east", "Ponton oriental", 72, 18, "cover", 8),
      node("lower-west", "Étais et déblaiement de galerie", 32, -12, "post", 10), node("lower-east", "Sortie de la galerie secondaire", 68, -12, "cover", 10)],
    edges: [edge("entry-road", "entry", "approach", "Approche du goulet"),
      edge("sealed-gallery", "approach", "lock", "Voie militaire durable · 12 PC", "ground", 1, 12, "military-lock"),
      edge("upper-ascent", "approach", "upper-west", "Montée vers les pontons · 3 PC", "ramp", .65, 3),
      edge("west-pontoon", "upper-west", "upper-middle", "Ponton occidental · 3 PC", "bridge", .75, 3),
      edge("east-pontoon", "upper-middle", "upper-east", "Ponton oriental · 3 PC", "bridge", .75, 3),
      edge("upper-descent", "upper-east", "lock", "Descente au verrou · 3 PC", "ramp", .7, 3),
      edge("lower-descent", "approach", "lower-west", "Descente secondaire · 6 PC", "ramp", .75, 6),
      edge("secondary-gallery", "lower-west", "lower-east", "Galerie instable · 6 PC", "tunnel", .95, 6),
      edge("lower-ascent", "lower-east", "lock", "Remontée de galerie · 6 PC", "ramp", .75, 6),
      edge("east-road", "lock", "rear", "Route de la redoute"), edge("rival-road", "rear", "rival", "Arrivée visible des réserves")],
    screens: [{ id: "military-screen", x: 50, height: -2, width: 5, rise: 10, disabledBy: "military-lock" },
      { id: "gallery-roof", x: 38, height: -7, width: 24, rise: 4 },
      { id: "gallery-collapse", x: 48, height: -15, width: 5, rise: 8, whenCollapsed: true }],
    posts: [{ id: "military-lock", name: "Lever le blocage de la voie militaire", nodeId: "lock", kind: "lock", work: 4, hp: 0, recoveryUsable: true },
      { id: "shore-gallery", name: "Étayer et dégager la galerie basse", nodeId: "lower-west", kind: "repair", work: 5, hp: 0, optional: true, recoveryUsable: true }],
  },
  "CW120-A-OR-005": {
    id: "CW120-A-OR-005", name: "Chambres du guet et réserve de signal", sourceLayout: source("CW120-A-OR-005").environment.layout,
    limit: 180, clockedV239: true, signalV240: { warningAt: 50, deadlineAt: 70, silencedBy: ["main-emitter", "reserve-cell"] },
    briefing: "Le guet possède un émetteur et une réserve locale indépendante. Une équipe U20 doit isoler les deux avant l’échange de terrain 70, puis revenir. Couper un seul circuit laisse l’alarme active. Le tunnel léger évite les chambres hautes ; la dérivation de maintenance ouvre un retour plus large.",
    nodes: [node("entry", "Sas de retour", 6, 0, "entry"), node("approach", "Chambre occidentale", 22, 0, "cover", 14),
      node("maintenance", "Commande de maintenance", 30, -12, "post", 14), node("lower-east", "Chambre basse orientale", 68, -12, "cover", 14),
      node("junction", "Chambre des deux circuits", 48, 0, "cover", 16), node("relay", "Émetteur principal", 58, 12, "post", 16),
      node("reserve", "Réserve de signal indépendante", 76, 4, "post", 16), node("rear", "Sas des réserves adverses", 86, 0, "cover", 10),
      node("rival", "Arrivée visible des réserves", 95, 0, "rival")],
    edges: [edge("entry-road", "entry", "approach", "Approche du sas"), edge("chamber-west", "approach", "junction", "Première chambre"),
      edge("relay-ascent", "junction", "relay", "Montée vers l’émetteur", "ramp", .8, 6),
      edge("signal-balcony", "relay", "reserve", "Balcon des circuits · 6 PC", "bridge", .9, 6),
      edge("reserve-ramp", "reserve", "rear", "Descente vers le sas", "ramp", .8), edge("rival-road", "rear", "rival", "Arrivée des renforts"),
      edge("lower-descent", "approach", "maintenance", "Accès à la maintenance", "ramp", .8, 6),
      edge("service-tunnel", "maintenance", "lower-east", "Tunnel léger · 3 PC", "tunnel", .85, 3),
      edge("service-ascent", "lower-east", "reserve", "Retour de maintenance", "ramp", .8, 6),
      edge("maintenance-gate", "junction", "rear", "Dérivation mécanique · 12 PC", "tunnel", .9, 12, "open-maintenance")],
    screens: [{ id: "lower-chamber-roof", x: 34, height: -7, width: 28, rise: 4 },
      { id: "maintenance-screen", x: 62, height: -2, width: 4, rise: 9, disabledBy: "open-maintenance" }],
    posts: [{ id: "main-emitter", name: "Isoler l’émetteur principal", nodeId: "relay", kind: "lock", work: 3, hp: 0, unitIdsV240: ["W3-U20"], recoveryUsable: true },
      { id: "reserve-cell", name: "Déconnecter la réserve de signal", nodeId: "reserve", kind: "lock", work: 4, hp: 0, unitIdsV240: ["W3-U20"], recoveryUsable: true },
      { id: "open-maintenance", name: "Ouvrir la dérivation de retour", nodeId: "maintenance", kind: "lock", work: 3, hp: 0, optional: true, recoveryUsable: true }],
  },
  "CW120-A-OR-020": {
    id: "CW120-A-OR-020", name: "Balcons de réparation et fosse centrale", sourceLayout: source("CW120-A-OR-020").environment.layout,
    limit: 190, clockedV239: true, powerFailureAtV240: 26,
    briefing: "Protégez vos artisans U20 jusqu’à la restauration de la porte en deux étapes. La panne à l’échange de terrain 26 interrompt le réglage motorisé ; le mécanisme manuel reste accessible par la fosse. La batterie couvre le balcon haut. La porte restaurée ouvre un passage de 12 PC ; l’artisan et son escorte doivent ensuite revenir.",
    nodes: [node("entry", "Brèche de retour", 6, 0, "entry"), node("approach", "Abri occidental", 22, 0, "cover", 14),
      node("workshop", "Plateforme des artisans", 42, 14, "post", 18), node("gate", "Porte à restaurer", 58, 14, "post", 18),
      node("upper-east", "Balcon militaire", 74, 14, "cover", 14), node("battery", "Batterie de couverture", 78, 4, "post", 12),
      node("rear", "Redoute orientale", 86, 0, "cover", 10), node("rival", "Arrivée visible des réserves", 95, 0, "rival"),
      node("manual", "Mécanisme de secours dans la fosse", 38, -12, "post", 14), node("lower-east", "Rampe de sortie de fosse", 68, -12, "cover", 14)],
    edges: [edge("entry-road", "entry", "approach", "Approche couverte"), edge("workshop-ramp", "approach", "workshop", "Montée des artisans · 6 PC", "ramp", .8, 6),
      edge("workshop-balcony", "workshop", "gate", "Plateforme de réparation", "bridge", .9, 6),
      edge("restored-door", "gate", "upper-east", "Porte restaurée · 12 PC", "bridge", 1, 12, "door-drive"),
      edge("east-descent", "upper-east", "rear", "Descente du balcon", "ramp", .8, 6),
      edge("battery-approach", "upper-east", "battery", "Approche de batterie", "ramp", .8, 6), edge("battery-rear", "battery", "rear", "Sortie de batterie", "ramp", .8),
      edge("rival-road", "rear", "rival", "Arrivée des réserves"), edge("pit-descent", "approach", "manual", "Descente dans la fosse · 6 PC", "ramp", .75, 6),
      edge("pit-service", "manual", "lower-east", "Chemin de secours en contrebas · 6 PC", "tunnel", .85, 6),
      edge("pit-return", "lower-east", "rear", "Rampe orientale de la fosse", "ramp", .75, 6)],
    screens: [{ id: "pit-roof", x: 43, height: -7, width: 19, rise: 4 },
      { id: "workshop-cover", x: 45, height: 7, width: 5, rise: 5 }],
    posts: [{ id: "door-frame", name: "Réparer le bâti de la porte · étape 1", nodeId: "workshop", kind: "repair", work: 3, hp: 0, unitIdsV240: ["W3-U20"], recoveryUsable: true },
      { id: "door-drive", name: "Régler et ouvrir la porte · étape 2", nodeId: "gate", kind: "repair", requires: "door-frame", work: 4, hp: 0,
        unitIdsV240: ["W3-U20"], manualByV240: "manual-drive", recoveryUsable: true },
      { id: "manual-drive", name: "Raccorder la commande mécanique de secours", nodeId: "manual", kind: "repair", work: 3, hp: 0, optional: true, unitIdsV240: ["W3-U20"], recoveryUsable: true },
      { id: "siege-battery", name: "Neutraliser la batterie du balcon", nodeId: "battery", kind: "battery", work: 0, hp: 18, optional: true,
        fire: { unitId: "W3-U14", every: 3, damage: 4 }, recoveryUsable: true }],
  },
};
export function warAssaultLayoutV238(id: unknown): WarAssaultLayoutV238 | null {
  return typeof id === "string" && Object.hasOwn(layouts, id) ? layouts[id as WarAssaultLayoutIdV238] : null;
}
export function warAssaultScenarioV238(id: string) {
  return WAR_ASSAULT_SCENARIOS_V238.includes(id as WarAssaultScenarioIdV238) ? source(id) : null;
}
export function warAssaultEdgeLengthV238(map: WarAssaultLayoutV238, path: WarAssaultEdgeV238): number {
  const a = map.nodes.find(item => item.id === path.from)!, b = map.nodes.find(item => item.id === path.to)!;
  return Math.hypot(a.x - b.x, a.height - b.height);
}
export function warAssaultNodePositionV238(map: WarAssaultLayoutV238, nodeId: string): WarAssaultPositionV238 {
  const path = map.edges.find(item => item.from === nodeId || item.to === nodeId)!;
  return { edgeId: path.id, offset: path.from === nodeId ? 0 : warAssaultEdgeLengthV238(map, path) };
}
export function warAssaultPointV238(map: WarAssaultLayoutV238, position: WarAssaultPositionV238): WarAssaultPointV238 {
  const path = map.edges.find(item => item.id === position.edgeId)!;
  const a = map.nodes.find(item => item.id === path.from)!, b = map.nodes.find(item => item.id === path.to)!;
  const t = position.offset / warAssaultEdgeLengthV238(map, path);
  return { x: a.x + (b.x - a.x) * t, height: a.height + (b.height - a.height) * t };
}
export function validWarAssaultPositionV238(map: WarAssaultLayoutV238, value: unknown): value is WarAssaultPositionV238 {
  if (!value || typeof value !== "object" || Array.isArray(value)) return false;
  const p = value as WarAssaultPositionV238, path = map.edges.find(item => item.id === p.edgeId);
  return !!path && Number.isFinite(p.offset) && p.offset >= 0 && p.offset <= warAssaultEdgeLengthV238(map, path) + 1e-8;
}
export function warAssaultActorPointV238(actor: Pick<WarMissionActorV115, "x" | "assaultPositionV238">, layoutId?: string): WarAssaultPointV238 {
  const map = warAssaultLayoutV238(layoutId);
  return map && actor.assaultPositionV238 ? warAssaultPointV238(map, actor.assaultPositionV238) : { x: actor.x, height: 0 };
}
export function warAssaultDistanceV238(a: Pick<WarMissionActorV115, "x" | "assaultPositionV238">, b: Pick<WarMissionActorV115, "x" | "assaultPositionV238">, layoutId?: string): number {
  const p = warAssaultActorPointV238(a, layoutId), q = warAssaultActorPointV238(b, layoutId);
  return Math.hypot(p.x - q.x, p.height - q.height);
}
function intersects(p: WarAssaultPointV238, q: WarAssaultPointV238, box: WarAssaultLayoutV238["screens"][number]): boolean {
  let lo = 0, hi = 1;
  for (const [start, delta, min, max] of [[p.x, q.x - p.x, box.x, box.x + box.width], [p.height, q.height - p.height, box.height, box.height + box.rise]]) {
    if (Math.abs(delta) < 1e-9) { if (start < min || start > max) return false; continue; }
    const t1 = (min - start) / delta, t2 = (max - start) / delta;
    lo = Math.max(lo, Math.min(t1, t2)); hi = Math.min(hi, Math.max(t1, t2));
    if (lo > hi) return false;
  }
  return hi > .001 && lo < .999;
}
export function warAssaultLineOfSightV238(arena: WarAssaultV115, a: WarMissionActorV115, b: WarMissionActorV115): boolean {
  const map = warAssaultLayoutV238(arena.mapV238?.layoutId);
  return !map || !map.screens.some(box => warAssaultScreenActiveV239(arena.mapV238!, box) && intersects(warAssaultActorPointV238(a, map.id), warAssaultActorPointV238(b, map.id), box));
}
export function warAssaultVisibleV238(arena: WarAssaultV115, observer: WarMissionActorV115, target: WarMissionActorV115, rules: WarRulesV6): boolean {
  const distance = warAssaultDistanceV238(observer, target, arena.mapV238?.layoutId);
  if (target.assaultCloak?.active && distance > (observer.unitId === "W3-U04" ? 7 : 2)) return false;
  if (!arena.mapV238) return true;
  const vision = Math.max(22, Math.min(38, 18 + (rules.units.find(unit => unit.id === observer.unitId)?.range ?? 1) * 2));
  return distance <= vision && warAssaultLineOfSightV238(arena, observer, target);
}
export function warAssaultTargetableV238(arena: WarAssaultV115, observer: WarMissionActorV115, target: WarMissionActorV115, rules: WarRulesV6): boolean {
  if (!warAssaultVisibleV238(arena, observer, target, rules)) return false;
  if (!arena.mapV238) return !arena.actors.some(other => other.side !== observer.side && other.hp > 0 && other.id !== target.id && Math.abs(other.x - observer.x) < Math.abs(target.x - observer.x));
  const a = warAssaultActorPointV238(observer, arena.mapV238.layoutId), b = warAssaultActorPointV238(target, arena.mapV238.layoutId);
  const dx = b.x - a.x, dy = b.height - a.height, length2 = dx * dx + dy * dy;
  return !arena.actors.some(other => {
    if (other.side === observer.side || other.hp <= 0 || other.id === target.id || length2 < 1e-6) return false;
    const p = warAssaultActorPointV238(other, arena.mapV238!.layoutId), t = ((p.x - a.x) * dx + (p.height - a.height) * dy) / length2;
    return t > 0 && t < 1 && Math.hypot(p.x - a.x - t * dx, p.height - a.height - t * dy) < .75;
  });
}
export function warAssaultMapActorVisibleV238(arena: WarAssaultV115, actor: WarMissionActorV115, rules: WarRulesV6): boolean {
  return actor.side === "ally" || !arena.mapV238 || arena.actors.some(ally => ally.side === "ally" && ally.hp > 0 && warAssaultVisibleV238(arena, ally, actor, rules));
}
export function warAssaultEdgeOpenV238(mapState: WarAssaultMapStateV238, path: WarAssaultEdgeV238, actor: WarMissionActorV115, rules: WarRulesV6): boolean {
  const pc = (rules.units.find(unit => unit.id === actor.unitId)?.commandPoints ?? 99) + (mapState.cargoV241?.lots.some(lot => lot.phase === "carried" && lot.carrierTeamId === actor.teamId) ? 2 : 0);
  return pc <= path.maxPc && !warAssaultEdgeBlockedV239(mapState, path);
}
export function warAssaultScreenActiveV239(field: WarAssaultMapStateV238, screen: WarAssaultLayoutV238["screens"][number]): boolean {
  return (!screen.crossingGateV242 || !warAssaultCrossingOpenV242(field)) && (!screen.enabledByV241 || field.posts.some(post => post.id === screen.enabledByV241 && post.done)) && (!screen.disabledBy || !field.posts.some(post => post.id === screen.disabledBy && post.done)) && (!screen.whenCollapsed || warAssaultGalleryCollapsedV239(field));
}
export function warAssaultGalleryCollapsedV239(field: WarAssaultMapStateV238): boolean {
  const hazard = warAssaultLayoutV238(field.layoutId)?.instability;
  return !!hazard && (field.elapsedV239 ?? 0) >= hazard.collapseAt && !field.posts.some(post => post.id === hazard.securedBy && post.done);
}
export function warAssaultEdgeBlockedV239(field: WarAssaultMapStateV238, path: WarAssaultEdgeV238): boolean {
  return !!path.salinePassageV243 && warAssaultSalineRainV243(field) || !!path.crossingGateV242 && !warAssaultCrossingOpenV242(field) || !!path.closedByV241 && field.posts.some(post => post.id === path.closedByV241 && post.done) && !field.posts.some(post => post.id === path.clearedByV243 && post.done) || path.opensAtV241 !== undefined && (field.elapsedV239 ?? 0) < path.opensAtV241 || !!path.blockedBy && !field.posts.some(post => post.id === path.blockedBy && post.done) ||
    warAssaultLayoutV238(field.layoutId)?.instability?.edgeId === path.id && warAssaultGalleryCollapsedV239(field);
}
export function warAssaultSalineRainV243(field: WarAssaultMapStateV238): boolean {
  const rain = warAssaultLayoutV238(field.layoutId)?.salineRainV243, elapsed = field.elapsedV239 ?? 0;
  return !!rain && elapsed >= rain.startsAt && elapsed < rain.endsAt;
}
export function warAssaultCrossingOpenV242(field: WarAssaultMapStateV238): boolean {
  const config = warAssaultLayoutV238(field.layoutId)?.crossingV242, window = field.crossingV242;
  return !!config && !!window && window.openedAtElapsed !== null && window.closedAtElapsed === null &&
    (field.elapsedV239 ?? 0) < window.openedAtElapsed + config.duration;
}
export function warAssaultTerrainStatusV239(field: WarAssaultMapStateV238): string | null {
  const map = warAssaultLayoutV238(field.layoutId), hazard = map?.instability;
  if (map?.diversionV243 && field.diversionV243) {
    const saved = field.diversionV243, observed = saved.observedDisplacement;
    const flood = field.posts.some(post => post.id === "brace-islet" && post.done) ? "Appuis assurés. "
      : warAssaultGalleryCollapsedV239(field) ? "Crue : passage bas fermé ; rejoignez le guet par les îlots supérieurs. " : "Le passage bas est exposé à la crue ; les îlots supérieurs offrent un autre accès. ";
    if (observed) return flood + `Patrouille vue à l’écart à l’échange ${observed.elapsed} par ${observed.observerTeamId}. Ce constat daté ne donne pas sa position actuelle ; vous pouvez intervenir au guet.`;
    return flood + (saved.placedAtElapsed !== null ? `Fausse piste posée à l’échange ${saved.placedAtElapsed}. Aucun déplacement adverse encore constaté par le détachement.`
      : "Posez la fausse piste à couvert, puis observez la patrouille depuis un passage visible. Sa réaction hors de vue reste inconnue.");
  }
  if (map?.arsenalV243 && field.arsenalV243) {
    const saved = field.arsenalV243;
    if (warAssaultSalineRainV243(field) && saved.explodedAtElapsed === null) return "Pluie salée : le chenal inférieur est submergé jusqu’à l’échange 58. L’accès supérieur reste praticable ; une formation déjà engagée peut se replier de son côté.";
    if (saved.explodedAtElapsed !== null) return field.posts.some(post => post.id === "clear-life-ruins" && post.done)
      ? "Chenal dégagé pour les secours. Le dépôt demeure détruit et l’ancien mandat reste un échec."
      : "Dépôt détruit, chenal de vie condamné. U20 peut déblayer ce passage lors du secours ; l’accès supérieur subsiste.";
    if (saved.guardedAtElapsed !== null) return `Surveillance confirmée à l’échange ${saved.guardedAtElapsed}. La distribution est coupée ; ramenez le détachement. Aucune arme n’a été prélevée.`;
    if (saved.distributionStoppedAtElapsed !== null) return `Distribution coupée au contact à l’échange ${saved.distributionStoppedAtElapsed}. Les adversaires déjà entrés restent présents. Confirmez la surveillance du dépôt.`;
    return saved.inspectedAtElapsed !== null ? "Raccord de distribution inspecté. Les armes demeurent verrouillées, leur propriétaire et leur provenance inconnus ; U20 peut fermer la vanne."
      : "Râtelier à examiner au contact. Ni les armes ni leur provenance ne sont identifiées ; elles ne sont pas utilisables.";
  }
  if (map?.liaisonV242 && field.liaisonV242) {
    const link = field.liaisonV242;
    const frost = field.posts.some(post => post.id === "clear-frost" && post.done) ? "Appuis antigel armés. "
      : warAssaultGalleryCollapsedV239(field) ? "Passerelle gelée : empruntez le tunnel annulaire ou dégagez ses appuis. "
        : `Gel de la passerelle dans ${Math.max(0, 45 - (field.elapsedV239 ?? 0))} échange(s). `;
    if (link.hp <= 0) return frost + "Guetteurs locaux hors de combat. Leur groupe n’est ni remplacé ni ajouté au détachement.";
    if (link.receivedAtElapsed !== null) return frost + `Liaison reçue au relais à l’échange ${link.receivedAtElapsed}. La garnison reste autonome ; ramenez votre détachement.`;
    if (link.emittedAtElapsed !== null) return frost + ((field.elapsedV239 ?? 0) < link.emittedAtElapsed + map.liaisonV242.signalDelay
      ? `Message émis, propagation vers le relais : ${link.emittedAtElapsed + map.liaisonV242.signalDelay - (field.elapsedV239 ?? 0)} échange(s).`
      : "Message disponible au relais occidental ; une formation doit le recevoir au contact pendant deux échanges.");
    return frost + (link.contactedAtElapsed !== null ? "Contact local confirmé ; rétablissez le raccord avec l’artisan U20." : "Rejoignez physiquement les guetteurs avec un pisteur U01, un guetteur U05 ou un messager U28. Le silence du relais ne renseigne pas leur état actuel.");
  }
  if (map?.crossingV242 && field.crossingV242) {
    const window = field.crossingV242;
    if (window.closedAtElapsed !== null) return `Fenêtre fermée à l’échange ${window.closedAtElapsed}. La maintenance manuelle reste un accès de secours ; l’ancien compte à rebours ne redémarre pas.`;
    if (window.openedAtElapsed === null) return `Regroupement confirmé : ${window.musteredTeamIds.length}/${window.requiredTeamIds.length} formations. La commande des filtres ouvre une fenêtre unique de ${map.crossingV242.duration} échanges.`;
    return `FENÊTRE DE RETOUR : ${Math.max(0, window.openedAtElapsed + map.crossingV242.duration - (field.elapsedV239 ?? 0))} échange(s). La galerie initiale est fermée ; traversez la grille et extrayez chaque formation.`;
  }
  if (map?.cargoV241 && field.cargoV241) {
    const lots = field.cargoV241.lots;
    return `Charges : ${lots.filter(lot => lot.phase === "returned").length}/${lots.length} revenues · ${lots.filter(lot => lot.checkedAtElapsed !== null).length}/${lots.length} contrôlées au palier. Le ponton admet un seul groupe chargé ; l’escorte doit tenir le poste avancé pendant le contrôle.`;
  }
  if (map?.interdictV241 && field.interdictV241) {
    const saved = field.interdictV241, clock = field.elapsedV239 ?? 0;
    if (saved.closedAtElapsed !== null) return `Deux portes fermées à l’échange ${saved.closedAtElapsed}. Les adversaires déjà entrés restent présents ; revenez par la berge.`;
    return `${saved.observed ? "Réserve observée" : "Observez la réserve sortie du bord adverse"} · ${clock < map.interdictV241.opensAt ? `porte haute dans ${map.interdictV241.opensAt - clock} échange(s)` : "porte haute ouverte"} · ${Math.max(0, map.interdictV241.deadlineAt - clock)} échange(s) pour bloquer les sorties.`;
  }
  if (map?.signalV240) {
    const silencedAt = field.signalV240?.silencedAt, clock = field.elapsedV239 ?? 0;
    if (silencedAt != null && silencedAt < map.signalV240.deadlineAt)
      return `Deux circuits isolés à l’échange ${silencedAt} : alarme arrêtée. Le retour physique reste à réaliser.`;
    if (clock >= map.signalV240.deadlineAt)
      return "L’alarme a été transmise. Le mandat de guet a échoué ; un secours ultérieur conserve les personnes et l’état des circuits.";
    const remaining = map.signalV240.silencedBy.filter(id => !field.posts.some(post => post.id === id && post.done)).length;
    return `${clock >= map.signalV240.warningAt ? "ALARME IMMINENTE" : "Guet alimenté"} · ${map.signalV240.deadlineAt - clock} échange(s) avant transmission · ${remaining} circuit(s) encore actif(s). L’émetteur seul ne suffit pas.`;
  }
  if (map?.powerFailureAtV240 !== undefined) {
    if (field.posts.some(post => post.id === "door-drive" && post.done)) return "Porte restaurée : le passage haut est ouvert. Ramenez les artisans et leur escorte.";
    if ((field.elapsedV239 ?? 0) < map.powerFailureAtV240)
      return `Alimentation instable · panne dans ${map.powerFailureAtV240 - (field.elapsedV239 ?? 0)} échange(s). Le circuit mécanique dans la fosse permet de poursuivre la réparation.`;
    return field.posts.some(post => post.id === "manual-drive" && post.done)
      ? "Alimentation coupée ; commande mécanique raccordée. L’artisan peut achever la deuxième étape au balcon."
      : "PANNE ÉLECTRIQUE · réglage motorisé arrêté. Rejoignez le mécanisme de la fosse avec une équipe U20 ; le bâti déjà réparé est conservé.";
  }
  if (!hazard) return null;
  if (field.posts.some(post => post.id === hazard.securedBy && post.done)) return "Galerie étayée et dégagée : le passage bas reste praticable dans les deux sens.";
  if (warAssaultGalleryCollapsedV239(field)) return "Galerie effondrée : les personnes engagées restent à leur position. Une équipe peut la rouvrir par cinq échanges d’intervention à l’entrée basse ; aucun retour n’est inventé.";
  return `${(field.elapsedV239 ?? 0) >= hazard.warningAt ? "ÉBOULEMENT IMMINENT" : "Galerie instable"} · ${hazard.collapseAt - (field.elapsedV239 ?? 0)} échange(s) avant fermeture. Étayez l’entrée basse ou ouvrez la voie militaire de retour.`;
}
/** Work is still paid and physically performed. This predicate only chooses
 * whether a powered tool can run with the actual field clock and bypass. */
export function warAssaultPostPoweredV240(field: WarAssaultMapStateV238, post: WarAssaultPostV238, elapsed = field.elapsedV239 ?? 0): boolean {
  const failureAt = warAssaultLayoutV238(field.layoutId)?.powerFailureAtV240;
  return !post.manualByV240 || failureAt === undefined || elapsed < failureAt ||
    field.posts.some(item => item.id === post.manualByV240 && item.done);
}
export function warAssaultAtExitV238(arena: WarAssaultV115, actor: WarMissionActorV115): boolean {
  if (!arena.mapV238) return actor.x <= 18;
  const map = warAssaultLayoutV238(arena.mapV238.layoutId)!, p = warAssaultActorPointV238(actor, map.id), end = map.nodes.find(item => item.id === "entry")!;
  return Math.hypot(p.x - end.x, p.height - end.height) <= 3 && !arena.mapV238.isolatedTeamIds.includes(actor.teamId ?? "");
}
