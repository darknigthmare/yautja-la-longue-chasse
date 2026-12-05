import { createWarAssaultDiversionV243, createWarAssaultArsenalV243, warAssaultPostIssueV243, warAssaultObjectivesV243, warAssaultFailureV243, stepWarAssaultDiversionV243 } from "./clanWarAssaultDiversionV243";
import { createWarAssaultLiaisonV242, warAssaultPostIssueV242, warAssaultFailureV242, warAssaultObjectivesV242, stepWarAssaultLiaisonV242 } from "./clanWarAssaultLiaisonV242";
import { createWarAssaultCargoV241, warAssaultCargoPendingV241, warAssaultCarriedCargoV241, warAssaultPostIssueV241,
  warAssaultLogisticsFailureV241, stepWarAssaultLogisticsV241, extractWarAssaultCargoV241 } from "./clanWarAssaultLogisticsV241";
import { DEFAULT_WAR_RULES_V6, type WarRulesV6 } from "./clanWarBibleV6";
import type { WarAssaultV115, WarMissionActorV115, WarOperationsStateV115, WarOperationsUpdateV115 } from "./clanWarOperationsV115";
import { warAssaultActorDamageV237 } from "./clanWarAssaultReadinessV237";
import type { WarAssaultContactPolicyV236 } from "./clanWarAssaultContactV141";
import { warAssaultRouteV238 } from "./clanWarAssaultNavigationV238";
import { warAssaultActorPointV238, warAssaultDistanceV238, warAssaultLayoutV238, warAssaultLineOfSightV238,
  warAssaultNodePositionV238, warAssaultPointV238, warAssaultScenarioV238, warAssaultTargetableV238, warAssaultGalleryCollapsedV239, warAssaultPostPoweredV240,
  type WarAssaultLayoutIdV238, type WarAssaultMapStateV238, type WarAssaultMapEventV238, type WarAssaultScenarioIdV238,
} from "./clanWarAssaultMapsV238";
const fail = (state: WarOperationsStateV115, message: string): WarOperationsUpdateV115 => ({ state, accepted: false, message });
const okay = (state: WarOperationsStateV115, message: string): WarOperationsUpdateV115 => ({ state, accepted: true, message });
const live = (arena: WarAssaultV115, id: string) => arena.actors.find(actor => actor.side === "ally" && actor.teamId === id && actor.hp > 0);
export function warAssaultRecoveryLayoutV238(state: WarOperationsStateV115, targetId: string, preferred?: string): WarAssaultLayoutIdV238 | null {
  return state.strandedAssaultSitesV238?.find(site => site.territoryId === targetId && (!preferred || site.layoutId === preferred))?.layoutId ?? null;
}
export function warAssaultScenarioIssueV238(state: WarOperationsStateV115, targetId: string, teamIds: readonly string[], scenarioId: string,
  rules: WarRulesV6, recoveryLayoutId?: string, recoveryTeamIds?:readonly string[]): string | null {
  if (!warAssaultScenarioV238(scenarioId)) return "Ce contrat ne fait pas partie des raccords de terrain déclarés.";
  const intendedLayout = scenarioId === "CW120-A-OR-019" ? warAssaultRecoveryLayoutV238(state, targetId, recoveryLayoutId) : scenarioId;
  if (warAssaultLayoutV238(intendedLayout)?.liaisonV242 && !rules.units.some(unit => unit.id === "W3-U05"))
    return "Le rôle source U05 manque : le guet local ne peut pas être créé ni repris sans sa population et ses capacités source.";
  if (scenarioId !== "CW120-A-OR-019") {
    if (warAssaultLayoutV238(scenarioId)?.diversionV243 && !teamIds.some(id => state.teams.some(team => team.id === id && team.unitId === "W3-U01")))
      return "La piste artificielle exige un pisteur U01 réellement affecté. Aucun éclaireur supplémentaire n’est créé sur le terrain.";
    if (warAssaultLayoutV238(scenarioId)?.arsenalV243 && !teamIds.some(id => state.teams.some(team => team.id === id && ["W3-U01", "W3-U05"].includes(team.unitId))))
      return "L’inspection du raccord demande un pisteur U01 ou un guetteur U05 réellement affecté.";
    if (warAssaultLayoutV238(scenarioId)?.cargoV241 && teamIds.filter(id => state.teams.some(team => team.id === id && team.unitId === "W3-U19" && team.members.filter(member => member.status === "fit").length >= 2)).length < 2)
      return "Le portage exige deux formations U19 réelles, avec au moins deux membres aptes chacune. Prévoyez aussi une escorte pour tenir le palier.";
    if (warAssaultLayoutV238(scenarioId)?.liaisonV242 && !teamIds.some(id => state.teams.some(team => team.id === id && ["W3-U01", "W3-U05", "W3-U28"].includes(team.unitId))))
      return "La liaison demande un pisteur U01, un guetteur U05 ou un messager U28 réellement affecté pour joindre les guetteurs locaux.";
    const needsArtisan = warAssaultLayoutV238(scenarioId)?.posts.some(post => !post.optional && post.unitIdsV240?.length === 1 && post.unitIdsV240[0] === "W3-U20");
    if (needsArtisan && !teamIds.some(id => state.teams.some(team => team.id === id && team.unitId === "W3-U20" && team.members.some(member => member.status === "fit"))))
      return "Ce contrat exige une équipe réelle d’artisans U20 dans le détachement. Aucun opérateur n’apparaît sur place.";
    return state.strandedAssaultSitesV238?.some(site => site.territoryId === targetId && site.layoutId === scenarioId)
      ? "Des personnes restent sur ce terrain. Préparez leur récupération avant de recommencer cet exercice." : null;
  }
  const layoutId = warAssaultRecoveryLayoutV238(state, targetId, recoveryLayoutId);
  if (!layoutId) return "Aucun terrain V238 avec personnes localisées ici. Les blessés des anciennes archives gardent leur exercice linéaire.";
  const allFormations = (state.strandedFormationsV238 ?? []).filter(item => item.territoryId === targetId && item.layoutId === layoutId);
  if(recoveryTeamIds!==undefined&&(!Array.isArray(recoveryTeamIds)||new Set(recoveryTeamIds).size!==recoveryTeamIds.length||recoveryTeamIds.some(id=>!allFormations.some(item=>item.actor.teamId===id))))return "Le lot doit contenir seulement des formations distinctes réellement localisées sur ce terrain.";
  const formations=allFormations.filter(item=>recoveryTeamIds===undefined||recoveryTeamIds.includes(item.actor.teamId!));
  const patients = (state.strandedPatientsV237 ?? []).filter(item => item.territoryId === targetId && item.layoutIdV238 === layoutId&&(!item.strandedCarrierTeamIdV238||formations.some(origin=>origin.actor.teamId===item.strandedCarrierTeamIdV238)));
  const cargo = state.strandedAssaultSitesV238?.find(site => site.territoryId === targetId && site.layoutId === layoutId)?.cargoV241;
  if (!formations.length && !patients.length && !warAssaultCargoPendingV241(cargo)) return "Choisissez au moins une formation à rejoindre ; aucun patient libre n’appartient à ce lot.";
  const allIds = [...teamIds, ...formations.map(item => item.actor.teamId!)];
  const pc = allIds.reduce((total, id) => total + (rules.units.find(unit => unit.id === state.teams.find(team => team.id === id)?.unitId)?.commandPoints ?? 99), 0);
  if (new Set(allIds).size !== allIds.length || allIds.length > 4 || pc > rules.parameters.pc_cap_1)
    return "Le détachement et les formations déjà sur place doivent tenir ensemble dans quatre groupes et le plafond PC réel.";
  if (warAssaultCargoPendingV241(cargo) && !allIds.some(id => state.teams.some(team => team.id === id && team.unitId === "W3-U19"))) return "Des charges restent sur ce terrain : affectez une formation U19 existante pour leur récupération.";
  if (patients.length && !allIds.some(id => state.teams.some(team => team.id === id && team.unitId === "W3-U17" && team.members.filter(member => member.status === "fit").length >= 2)))
    return "Ces blessés exigent une vraie équipe U17 avec deux porteurs aptes, au départ ou déjà sur place.";
  return null;
}
export function createWarAssaultMapV238(state: WarOperationsStateV115, targetId: string, scenarioId: WarAssaultScenarioIdV238, recoveryLayoutId?: string,recoveryTeamIds?:readonly string[], rules: WarRulesV6 = DEFAULT_WAR_RULES_V6, teamIds: readonly string[] = []): WarAssaultMapStateV238 {
  const layoutId = (scenarioId === "CW120-A-OR-019" ? warAssaultRecoveryLayoutV238(state, targetId, recoveryLayoutId)! : scenarioId) as WarAssaultLayoutIdV238;
  const map = warAssaultLayoutV238(layoutId)!;
  const site = scenarioId === "CW120-A-OR-019" ? state.strandedAssaultSitesV238?.find(item => item.territoryId === targetId && item.layoutId === layoutId) : undefined;
  const origins = scenarioId === "CW120-A-OR-019" ? (state.strandedFormationsV238 ?? []).filter(item => item.territoryId === targetId && item.layoutId === layoutId&&(recoveryTeamIds===undefined||recoveryTeamIds.includes(item.actor.teamId!))) : [];
  const liaisonV242 = map.liaisonV242 ? site?.liaisonV242 ? structuredClone(site.liaisonV242) : createWarAssaultLiaisonV242(rules) : null;
  return { version: 238, scenarioId, layoutId,
    posts: site ? site.posts.map(post => ({ ...post })) : map.posts.map(post => ({ id: post.id, hp: post.hp, progress: 0, done: false })),
    orders: {}, work: {}, shotUntil: {}, isolatedTeamIds: origins.map(item => item.actor.teamId!), origins,
    recoveredTeamIds: [], objectiveDone: false, ...(map.clockedV239 ? { elapsedV239: site?.elapsedV239 ?? 0 } : {}),
    ...(map.signalV240 ? { signalV240: { silencedAt: site?.signalV240?.silencedAt ?? null } } : {}),
    ...(map.cargoV241 ? { cargoV241: site?.cargoV241 ? structuredClone(site.cargoV241) : createWarAssaultCargoV241(layoutId)! } : {}),
    ...(map.interdictV241 ? { interdictV241: site?.interdictV241 ? structuredClone(site.interdictV241) : { observed: null, closedAtElapsed: null } } : {}),
    ...(liaisonV242 ? { liaisonV242 } : {}),
    ...(map.diversionV243 ? { diversionV243: site?.diversionV243 ? structuredClone(site.diversionV243) : createWarAssaultDiversionV243() } : {}),
    ...(map.arsenalV243 ? { arsenalV243: site?.arsenalV243 ? structuredClone(site.arsenalV243) : createWarAssaultArsenalV243() } : {}),
    ...(map.crossingV242 ? { crossingV242: site?.crossingV242 ? structuredClone(site.crossingV242) : { openedAtElapsed: null, closedAtElapsed: null, requiredTeamIds: [...teamIds], musteredTeamIds: [] } } : {}) };
}
function commandIssue(arena: WarAssaultV115, teamId: string): string | null {
  if (arena.mapV238!.isolatedTeamIds.includes(teamId)) return "Cette formation est localisée mais isolée : rejoignez-la avant de lui transmettre un nouvel ordre.";
  if (arena.supportV237?.rescueOrders[teamId] || arena.supportV237?.medicalOrders[teamId]) return "Interrompez la prise en charge avant de réaffecter la formation.";
  if (arena.supportV237?.retreatRequestedAtTick != null) return "Le retour général conserve ses trajets et son coût d’extraction.";
  if (arena.mapV238!.work[teamId]) return "Interrompez l’intervention sur le poste avant de changer d’ordre.";
  return null;
}
export function commandWarAssaultNavigateV238(state: WarOperationsStateV115, teamId: string, nodeId: string, rules: WarRulesV6): WarOperationsUpdateV115 {
  return commandWarAssaultMapOrderV238(state, teamId, nodeId === "entry" ? "retreat" : "position", rules, nodeId);
}
export function commandWarAssaultMapOrderV238(state: WarOperationsStateV115, teamId: string, kind: "position" | "hold" | "push" | "retreat", rules: WarRulesV6, nodeId?: string): WarOperationsUpdateV115 {
  const mission = state.active, arena = mission?.assault, field = arena?.mapV238;
  if (state.sourceSha !== rules.metadata.sha256 || mission?.mode !== "assault" || !arena || !field || !arena.tacticsV236) return fail(state, "Aucun terrain V238 actif.");
  if(!["position","hold","push","retreat"].includes(kind))return fail(state,"Ordre de déplacement inconnu.");
  const actor = live(arena, teamId); if (!actor || !mission.teamIds.includes(teamId)) return fail(state, "La formation doit être présente et vivante.");
  const issue = commandIssue(arena, teamId); if (issue) return fail(state, issue);
  const map = warAssaultLayoutV238(field.layoutId)!, targetId = kind === "retreat" ? "entry" : kind === "push" ? "rival" : nodeId;
  const target = map.nodes.find(node => node.id === targetId);
  if (kind !== "hold" && !target) return fail(state, "Cette destination n’appartient pas au terrain chargé.");
  if (kind === "position" && (target!.kind === "entry" || target!.kind === "rival"))
    return commandWarAssaultMapOrderV238(state, teamId, target!.kind === "entry" ? "retreat" : "push", rules);
  const route = kind === "hold" ? null : warAssaultRouteV238(field, actor, warAssaultNodePositionV238(map, target!.id), rules);
  if (kind !== "hold" && !route) return fail(state, "Aucun trajet praticable : vérifiez le verrou et le gabarit PC des passages.");
  const old = arena.tacticsV236.orders[teamId];
  if (old?.kind === kind && (kind === "hold" || kind !== "position" || field.orders[teamId]?.nodeId === targetId) || !old && kind === "push")
    return fail(state, "La formation suit déjà cet ordre ; aucun AP supplémentaire n’est dépensé.");
  const cost = kind === "retreat" ? 8 : 4;
  if (arena.ap < cost) return fail(state, `Cette réorientation exige ${cost} AP.`);
  const orders = { ...field.orders }; if (kind === "position") orders[teamId] = { nodeId: target!.id, issuedAtTick: mission.tick }; else delete orders[teamId];
  const order = { kind, targetX: kind === "hold" ? actor.x : kind === "retreat" ? 12 : kind === "push" ? 94 : target!.x,
    issuedAtTick: mission.tick, ...(kind === "position" ? { positionId: target!.id } : {}) };
  return okay({ ...state, active: { ...mission, assault: { ...arena, ap: arena.ap - cost,
    mapV238: { ...field, orders }, tacticsV236: { ...arena.tacticsV236, orders: { ...arena.tacticsV236.orders, [teamId]: order } } } } },
    `${kind === "hold" ? "Position tenue" : kind === "retreat" ? "Retour vers la sortie réelle" : target!.name} · ${cost} AP. Les rampes, passages et formations présents déterminent le trajet.`);
}
export function commandWarAssaultCargoApproachV241(state: WarOperationsStateV115, teamId: string, cargoId: string, rules: WarRulesV6): WarOperationsUpdateV115 {
  const mission = state.active, arena = mission?.assault, field = arena?.mapV238, lot = field?.cargoV241?.lots.find(item => item.id === cargoId);
  if (state.sourceSha !== rules.metadata.sha256 || mission?.mode !== "assault" || !arena?.tacticsV236 || !field || !lot || lot.phase !== "waiting") return fail(state, "Aucune charge libre à rejoindre sur ce terrain.");
  const actor = live(arena, teamId); if (!actor || actor.unitId !== "W3-U19") return fail(state, "Choisissez une formation de porteurs U19 présente.");
  const issue = commandIssue(arena, teamId); if (issue) return fail(state, issue);
  if (warAssaultCarriedCargoV241(arena, teamId)) return fail(state, "Déposez le lot actuel avant d’en rejoindre un autre.");
  if (field.orders[teamId]?.cargoIdV241 === cargoId) return fail(state, "Cette formation rejoint déjà ce lot.");
  if (!warAssaultRouteV238(field, actor, lot.position, rules)) return fail(state, "Aucun trajet praticable vers la position conservée de cette charge.");
  if (arena.ap < 4) return fail(state, "Rejoindre la charge exige 4 AP de coordination.");
  return okay({ ...state, active: { ...mission, assault: { ...arena, ap: arena.ap - 4,
    tacticsV236: { ...arena.tacticsV236, orders: { ...arena.tacticsV236.orders, [teamId]: { kind: "position", targetX: warAssaultLayoutV238(field.layoutId)!.nodes.find(node => node.id === "approach")!.x, issuedAtTick: mission.tick, positionId: "approach" } } },
    mapV238: { ...field, orders: { ...field.orders, [teamId]: { nodeId: "approach", issuedAtTick: mission.tick, cargoIdV241: cargoId } } } } } }, "La formation rejoint la position réelle du lot. La prise de charge reste un ordre au contact.");
}
export function commandWarAssaultPostV238(state: WarOperationsStateV115, teamId: string, postId: string, rules: WarRulesV6): WarOperationsUpdateV115 {
  const mission = state.active, arena = mission?.assault, field = arena?.mapV238;
  if (state.sourceSha !== rules.metadata.sha256 || mission?.mode !== "assault" || !arena || !field) return fail(state, "Aucun contrat de terrain actif.");
  const actor = live(arena, teamId); if (!actor) return fail(state, "La formation doit être sur le terrain.");
  const issue = commandIssue(arena, teamId); if (issue) return fail(state, issue);
  if (warAssaultCarriedCargoV241(arena, teamId)) return fail(state, "Déposez la charge à sa position réelle avant d’intervenir sur une porte.");
  const contractIssue = warAssaultPostIssueV241(field, postId) ?? warAssaultPostIssueV242(field, postId, arena) ?? warAssaultPostIssueV243(field, postId); if (contractIssue) return fail(state, contractIssue);
  const map = warAssaultLayoutV238(field.layoutId)!, post = map.posts.find(item => item.id === postId), saved = field.posts.find(item => item.id === postId);
  if (!post || !saved || saved.done) return fail(state, "Ce dispositif n’attend plus d’intervention.");
  if (post.unitIdsV240 && !post.unitIdsV240.includes(actor.unitId)) return fail(state, "Cette intervention exige l’un des rôles indiqués sur le poste, réellement affecté au détachement.");
  if (!warAssaultPostPoweredV240(field, post)) return fail(state, "La panne coupe le réglage motorisé. Raccordez d’abord la commande mécanique de secours dans la fosse.");
  if (field.scenarioId === "CW120-A-OR-019" && !post.recoveryUsable) return fail(state, "Ce mandat vise le retour des personnes localisées ; ce poste historique n’a pas d’intervention de secours.");
  if (post.requires && !field.posts.some(item => item.id === post.requires && item.done)) return fail(state, "Réalisez d’abord l’étape précédente du contrat.");
  if (actor.assaultCloak?.active) return fail(state, "Révélez la formation avant d’intervenir sur ce poste.");
  const position = warAssaultNodePositionV238(map, post.nodeId), point = warAssaultPointV238(map, position);
  const target: WarMissionActorV115 = { id: post.id, teamId: null, unitId: "", side: "rival", x: point.x, hp: saved.hp, assaultPositionV238: position };
  const distance = warAssaultDistanceV238(actor, target, map.id);
  if (post.hp > 0) {
    const range = Math.max(5, Math.min(22, (rules.units.find(unit => unit.id === actor.unitId)?.range ?? 1) * 2 + 3));
    if (distance > range || !warAssaultLineOfSightV238(arena, actor, target)) return fail(state, "L’ouvrage doit être à portée réelle avec une ligne de tir dégagée.");
    if (!warAssaultTargetableV238(arena,actor,target,rules))
      return fail(state, "Un défenseur encore présent doit être traité avant de viser le relais derrière lui.");
    if ((field.shotUntil[teamId] ?? -1) > mission.tick||(arena.tacticsV236?.recoveringUntil[teamId]??-1)>mission.tick) return fail(state, "Attendez la cadence suivante et la fin du refroidissement avant un autre tir sur le relais.");
    if (arena.ap < 12) return fail(state, "Le tir dirigé sur le relais exige 12 AP.");
    const damage = Math.min(saved.hp, Math.max(1, warAssaultActorDamageV237(actor, rules)));
    const posts = field.posts.map(item => item.id === postId ? { ...item, hp: item.hp - damage, done: item.hp <= damage } : item);
    const mapV238 = { ...field, posts, shotUntil: { ...field.shotUntil, [teamId]: mission.tick + 1 } };
    mapV238.objectiveDone = warAssaultObjectivesDoneV238({ ...arena, mapV238 });
    const active = { ...mission, assault: { ...arena, ap: arena.ap - 12, mapV238,
      supportV237: { ...arena.supportV237!, threatTeamIds: [...new Set([...arena.supportV237!.threatTeamIds, teamId])] } } };
    return { ...okay({ ...state, active }, `Tir réel : ${damage} PV retirés à l’ouvrage pour 12 AP. Le retour reste à réaliser.`),
      assaultStep: { field: active, shots: [], defeated: [], mapEventsV238: [{ kind: "post-hit", actorId: actor.id, postId, amount: damage }] } };
  }
  if (distance > 2 || !warAssaultLineOfSightV238(arena, actor, target)) return fail(state, "La formation doit rejoindre physiquement le dispositif.");
  if (Object.values(field.work).some(order => order.postId === postId)) return fail(state, "Une autre formation intervient déjà sur ce poste.");
  if (arena.ap < 4) return fail(state, "L’intervention exige 4 AP de coordination.");
  return okay({ ...state, active: { ...mission, assault: { ...arena, ap: arena.ap - 4,
    mapV238: { ...field, work: { ...field.work, [teamId]: { postId, startedAtTick: mission.tick, position: { ...actor.assaultPositionV238! } } } } } } },
    `${post.name} : restez au contact pendant ${post.work - saved.progress} échange(s). Les tirs cessent ; mouvement, impact ou contestation interrompent le travail.`);
}
export function cancelWarAssaultPostV238(state: WarOperationsStateV115, teamId: string, rules: WarRulesV6): WarOperationsUpdateV115 {
  const mission = state.active, arena = mission?.assault, field = arena?.mapV238;
  if (state.sourceSha !== rules.metadata.sha256 || mission?.mode !== "assault" || !arena || !field?.work[teamId]) return fail(state, "Aucune intervention sur un poste à interrompre.");
  const work = { ...field.work }; delete work[teamId];
  return okay({ ...state, active: { ...mission, assault: { ...arena, mapV238: { ...field, work } } } }, "Intervention interrompue ; les AP engagés restent consommés et les étapes matérielles achevées sont conservées.");
}
export function commandWarAssaultRendezvousV238(state: WarOperationsStateV115, teamId: string, isolatedId: string, rules: WarRulesV6): WarOperationsUpdateV115 {
  const mission = state.active, arena = mission?.assault, field = arena?.mapV238;
  if (state.sourceSha !== rules.metadata.sha256 || mission?.mode !== "assault" || !arena || !field) return fail(state, "Aucun groupe isolé à rejoindre sur ce terrain.");
  const actor = live(arena, teamId), target = live(arena, isolatedId);
  if (!actor || !target || !field.isolatedTeamIds.includes(isolatedId) || field.isolatedTeamIds.includes(teamId)) return fail(state, "Une formation libre doit rejoindre un groupe réellement isolé.");
  const issue = commandIssue(arena, teamId); if (issue) return fail(state, issue);
  if (actor.assaultCloak?.active || warAssaultDistanceV238(actor, target, field.layoutId) > 3 || !warAssaultLineOfSightV238(arena, actor, target))
    return fail(state, "Rejoignez le groupe à trois unités par un passage praticable et révélez-vous.");
  if (arena.ap < 4) return fail(state, "Le rendez-vous et la reprise de commandement coûtent 4 AP.");
  const active = { ...mission, assault: { ...arena, ap: arena.ap - 4, mapV238: { ...field,
    isolatedTeamIds: field.isolatedTeamIds.filter(id => id !== isolatedId), recoveredTeamIds: [...field.recoveredTeamIds, isolatedId] } } };
  return { ...okay({ ...state, active }, "Rendez-vous confirmé avec les mêmes personnes et le même équipement. Le groupe peut maintenant recevoir son ordre de retour."),
    assaultStep: { field: active, shots: [], defeated: [], mapEventsV238: [{ kind: "rendezvous", actorId: actor.id, targetTeamId: isolatedId }] } };
}
export function warAssaultObjectivesDoneV238(arena: WarAssaultV115): boolean {
  const field = arena.mapV238; if (!field) return false;
  if (field.scenarioId === "CW120-A-OR-019") return (arena.supportV237?.patients ?? []).every(patient => patient.phase === "evacuated") &&
    field.origins.every(origin => (arena.extractedIds ?? []).includes(origin.actor.teamId!)) && !warAssaultCargoPendingV241(field.cargoV241);
  if (warAssaultContractFailureV240(arena)) return false;
  const objectiveV243 = warAssaultObjectivesV243(arena); if (objectiveV243 !== null) return objectiveV243;
  const objectiveV242 = warAssaultObjectivesV242(arena); if (objectiveV242 !== null) return objectiveV242;
  if (field.cargoV241) return field.cargoV241.lots.every(lot => lot.phase === "returned" && lot.checkedAtElapsed !== null);
  if (field.interdictV241 && (!field.interdictV241.observed || field.interdictV241.closedAtElapsed === null)) return false;
  return warAssaultLayoutV238(field.layoutId)!.posts.filter(post => !post.optional).every(post => field.posts.find(saved => saved.id === post.id)?.done);
}
/** A transmitted signal is a real contract failure, separate from a base
 * loss or generic time limit. Rescue sorties do not restart the old mandate. */
export function warAssaultContractFailureV240(arena: WarAssaultV115): string | null {
  const diversionFailure = warAssaultFailureV243(arena); if (diversionFailure) return diversionFailure;
  const missionFailure = warAssaultFailureV242(arena); if (missionFailure) return missionFailure;
  const logisticsFailure = warAssaultLogisticsFailureV241(arena); if (logisticsFailure) return logisticsFailure;
  const field = arena.mapV238, signal = warAssaultLayoutV238(field?.layoutId)?.signalV240;
  if (!field || field.scenarioId === "CW120-A-OR-019" || !signal || (field.elapsedV239 ?? 0) < signal.deadlineAt) return null;
  const silencedAt = field.signalV240?.silencedAt;
  return silencedAt != null && silencedAt < signal.deadlineAt ? null : "Le guet a transmis son alarme avant l’isolement de ses deux circuits. Les personnes restées sur place gardent leur position et leur matériel pour un secours.";
}
/** A source-described military battery is a finite post, not a free rival
 * formation. Its authored cadence uses the SAME preserved field clock and
 * the source U14 range, with a four-damage authored installation. Only visible targets receive hits;
 * cover, brace and protective transfers consume their normal budgets. */
export function fireWarAssaultPostsV239(before: WarAssaultV115, moved: readonly WarMissionActorV115[], tick: number,
  rules: WarRulesV6, damageFor: WarAssaultContactPolicyV236["damageFor"]) {
  const field = before.mapV238!, map = warAssaultLayoutV238(field.layoutId)!;
  const shots: { attackerId: string; targetId: string; damage: number }[] = [], events: WarAssaultMapEventV238[] = [];
  const harm = new Map<string, number>(), elapsed = (field.elapsedV239 ?? 0) + 1;
  for (const post of map.posts.filter(post => post.fire).sort((a, b) => a.id.localeCompare(b.id))) {
    const saved = field.posts.find(item => item.id === post.id)!, fire = post.fire!;
    if (saved.done || elapsed % fire.every !== 0) continue;
    const position = warAssaultNodePositionV238(map, post.nodeId), point = warAssaultPointV238(map, position);
    const source: WarMissionActorV115 = { id: post.id, teamId: null, unitId: fire.unitId, side: "rival", x: point.x, hp: saved.hp, assaultPositionV238: position };
    const range = Math.max(5, Math.min(22, (rules.units.find(unit => unit.id === fire.unitId)?.range ?? 1) * 2 + 3));
    const target = before.actors.filter(actor => actor.side === "ally" && actor.hp > 0 && warAssaultDistanceV238(source, actor, map.id) <= range && warAssaultTargetableV238(before, source, actor, rules))
      .sort((a, b) => warAssaultDistanceV238(source, a, map.id) - warAssaultDistanceV238(source, b, map.id) || a.id.localeCompare(b.id))[0];
    if (!target) continue;
    const brace = target.teamId && (before.bracedUntil?.[target.teamId] ?? 0) > tick ? 1 : 0;
    const damage = damageFor(source, target, Math.max(1, fire.damage - brace));
    const order = target.teamId ? before.interposeOrders?.[target.teamId] : undefined;
    const guardian = order && order.expiresAtTick >= tick && damage >= 2 ? before.actors.find(actor => actor.side === "ally" && actor.teamId === order.guardianTeamId &&
      actor.id !== target.id && actor.hp > 0 && actor.x <= target.x && warAssaultDistanceV238(target, actor, map.id) <= 6 && warAssaultTargetableV238(before, actor, target, rules)) : undefined;
    const absorbed = guardian && (moved.find(actor => actor.id === guardian.id)?.hp ?? 0) - (harm.get(guardian.id) ?? 0) >= 1 ? 1 : 0;
    for (const [victim, dealt] of [[target, damage - absorbed], ...(guardian && absorbed ? [[guardian, absorbed]] : [])] as [WarMissionActorV115, number][]) {
      harm.set(victim.id, (harm.get(victim.id) ?? 0) + dealt);
      shots.push({ attackerId: source.id, targetId: victim.id, damage: dealt });
      events.push({ kind: "post-shot", actorId: source.id, postId: post.id, targetTeamId: victim.teamId!, amount: dealt });
    }
  }
  return { actors: moved.map(actor => ({ ...actor, hp: Math.max(0, actor.hp - (harm.get(actor.id) ?? 0)) })), shots, events };
}
export function stepWarAssaultMissionV238(before: WarAssaultV115, after: WarAssaultV115, shots: readonly { targetId: string; damage: number }[], tick: number, rules: WarRulesV6, fallenActors: readonly WarMissionActorV115[] = []) {
  const field = after.mapV238!, map = warAssaultLayoutV238(field.layoutId)!, work = { ...field.work }, posts = field.posts.map(post => ({ ...post }));
  const events: WarAssaultMapEventV238[] = [];
  for (const [id, order] of Object.entries(work)) {
    const actor = live(after, id), prior = live(before, id), post = map.posts.find(item => item.id === order.postId)!;
    const node = map.nodes.find(item => item.id === post.nodeId)!;
    const start = warAssaultPointV238(map, order.position);
    const here = actor && warAssaultActorPointV238(actor, map.id), previous = prior && warAssaultActorPointV238(prior, map.id);
    const contested = after.actors.some(enemy => enemy.side === "rival" && enemy.hp > 0 && Math.hypot(warAssaultActorPointV238(enemy, map.id).x - node.x, warAssaultActorPointV238(enemy, map.id).height - node.height) <= 3);
    const interrupted = !actor || !here || !previous || actor.assaultCloak?.active ||
      !!warAssaultPostIssueV242(field, post.id, after) || !!warAssaultPostIssueV243(field, post.id) ||
      post.unitIdsV240 && !post.unitIdsV240.includes(actor.unitId) || !warAssaultPostPoweredV240(field, post, (field.elapsedV239 ?? 0) + 1) ||
      Math.hypot(here.x - start.x, here.height - start.height) > .001 || Math.hypot(previous.x - start.x, previous.height - start.height) > .001 ||
      Math.hypot(here.x - node.x, here.height - node.height) > 2 || contested || shots.some(shot => shot.targetId === actor.id && shot.damage > 0);
    if (interrupted) { delete work[id]; events.push({ kind: "interrupted", actorId: id, postId: order.postId }); continue; }
    const saved = posts.find(item => item.id === order.postId)!; saved.progress = Math.min(post.work, saved.progress + 1); saved.done = saved.progress === post.work;
    events.push({ kind: saved.done ? "post-done" : "work", actorId: actor.id, postId: order.postId, amount: 1 });
    if (saved.done) delete work[id];
  }
  const liveIds = new Set(after.actors.filter(actor => actor.side === "ally" && actor.hp > 0).map(actor => actor.teamId!));
  const next = { ...field, posts, work, ...(map.clockedV239 ? { elapsedV239: field.elapsedV239! + 1 } : {}),
    orders: Object.fromEntries(Object.entries(field.orders).filter(([id]) => liveIds.has(id))),
    isolatedTeamIds: field.isolatedTeamIds.filter(id => liveIds.has(id)),
    shotUntil: Object.fromEntries(Object.entries(field.shotUntil).filter(([id, until]) => liveIds.has(id) && until > tick)) };
  if (map.signalV240 && next.signalV240?.silencedAt === null && map.signalV240.silencedBy.every(id => posts.some(post => post.id === id && post.done)))
    next.signalV240 = { silencedAt: next.elapsedV239! };
  const hazard = map.instability;
  if (hazard) {
    const wasClosed = warAssaultGalleryCollapsedV239(field), closed = warAssaultGalleryCollapsedV239(next);
    if (!wasClosed && closed) events.push({ kind: "path-collapse", edgeId: hazard.edgeId, postId: hazard.securedBy });
    else if (wasClosed && !closed) events.push({ kind: "path-restored", edgeId: hazard.edgeId, postId: hazard.securedBy });
    else if (next.elapsedV239 === hazard.warningAt && !next.posts.find(post => post.id === hazard.securedBy)?.done)
      events.push({ kind: "path-warning", edgeId: hazard.edgeId, postId: hazard.securedBy });
  }
  const logistics = stepWarAssaultLogisticsV241(before, after, next, fallenActors, rules);
  const liaison = stepWarAssaultLiaisonV242(before, after, logistics.field, events);
  const diversion = stepWarAssaultDiversionV243(before, after, liaison.field, events, rules, fallenActors);
  diversion.field.objectiveDone = warAssaultObjectivesDoneV238({ ...after, mapV238: diversion.field });
  return { map: diversion.field, events: [...events, ...logistics.events, ...liaison.events, ...diversion.events] };
}
export function extractWarAssaultMapV238(arena: WarAssaultV115, teamId: string): WarAssaultMapStateV238 | undefined {
  const field = arena.mapV238; if (!field) return undefined;
  const orders = { ...field.orders }, work = { ...field.work }, shotUntil = { ...field.shotUntil };
  delete orders[teamId]; delete work[teamId]; delete shotUntil[teamId];
  return { ...field, orders, work, shotUntil, ...(field.cargoV241 ? { cargoV241: extractWarAssaultCargoV241(arena, teamId) } : {}), isolatedTeamIds: field.isolatedTeamIds.filter(id => id !== teamId) };
}
