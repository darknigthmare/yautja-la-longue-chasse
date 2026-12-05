import { validWarAssaultDiversionV243, warAssaultDiversionRescueMonotoneV243, warAssaultPostIssueV243 } from "./clanWarAssaultDiversionV243";
import { validWarAssaultLiaisonV242, warAssaultLiaisonRescueMonotoneV242, warAssaultPostIssueV242 } from "./clanWarAssaultLiaisonV242";
import { validWarAssaultLogisticsV241, warAssaultCargoPendingV241, warAssaultLogisticsRescueMonotoneV241, warAssaultPostIssueV241 } from "./clanWarAssaultLogisticsV241";
import { estimateWarTeamV6, warTeamExperienceV6, type WarRulesV6, type WarTeamStateV6 } from "./clanWarBibleV6";
import type { WarMissionActorV115, WarOperationsStateV115, WarPlayableMissionV115 } from "./clanWarOperationsV115";
import { warAssaultLayoutV238, warAssaultPointV238, validWarAssaultPositionV238, warAssaultScenarioV238, warAssaultPostPoweredV240,
  type WarAssaultMapStateV238, type WarAssaultStrandedFormationV238, type WarAssaultStrandedSiteV238,
} from "./clanWarAssaultMapsV238";
import { warAssaultObjectivesDoneV238, warAssaultContractFailureV240 } from "./clanWarAssaultMissionsV238";
const object = (value: unknown): value is Record<string, unknown> => !!value && typeof value === "object" && !Array.isArray(value);
const id = (value: unknown): value is string => typeof value === "string" && /^[a-zA-Z0-9:_-]{1,250}$/.test(value);
const clamp = (n: number, min: number, max: number) => Math.max(min, Math.min(max, n));
const same = (a: unknown, b: unknown) => JSON.stringify(a) === JSON.stringify(b);

/** A stranded group keeps its ORIGINAL issued readiness. The later report's
 * fatigue/XP must not retroactively shrink HP or refresh its equipment. */
function validHistoricalProfile(actor: WarMissionActorV115, team: WarTeamStateV6, rules: WarRulesV6): boolean {
  const saved = actor.assaultReadinessV237, unit = rules.units.find(item => item.id === team.unitId);
  const fit = team.members.filter(member => member.status === "fit" && member.assignmentId === team.id).map(member => member.id);
  if (!saved || saved.version !== 237 || !unit || !Array.isArray(saved.memberIds) || !same(saved.memberIds, fit) ||
    !Number.isFinite(saved.xp) || saved.xp < 0 || saved.xp > warTeamExperienceV6(team) ||
    !Number.isInteger(saved.fatigue) || saved.fatigue < 0 || saved.fatigue > team.fatigue) return false;
  const estimate = estimateWarTeamV6({ unitId: team.unitId, xp: saved.xp, fatigue: saved.fatigue, deployableMembers: fit.length,
    availableRav: unit.upkeepRav, frontNeedRav: unit.upkeepRav, terrainBonus: 0, nextObjectiveXp: 0 }, rules);
  return estimate.valid && saved.attack === estimate.attack && saved.defense === estimate.defense &&
    saved.maxHp === clamp(Math.round(saved.defense / 2) + fit.length * 2, 1, 45) && saved.damage === clamp(Math.ceil(saved.attack / 3), 1, 15) &&
    actor.hp > 0 && actor.hp <= saved.maxHp;
}
function validPosts(value: unknown, layoutId: unknown): value is WarAssaultMapStateV238["posts"] {
  const map = warAssaultLayoutV238(layoutId);
  if (!map || !Array.isArray(value) || value.length !== map.posts.length || new Set(value.map(item => item?.id)).size !== value.length) return false;
  return value.every(post => {
    if (!object(post)) return false;
    const source = map.posts.find(item => item.id === post.id);
    return !!source && Number.isInteger(post.hp) && Number(post.hp) >= 0 && Number(post.hp) <= source.hp &&
      Number.isInteger(post.progress) && Number(post.progress) >= 0 && Number(post.progress) <= source.work &&
      post.done === (source.hp > 0 ? post.hp === 0 : post.progress === source.work) &&
      (!source.requires || post.progress === 0 && post.hp === source.hp || value.some(item => item.id === source.requires && item.done));
  });
}
function validSignalV240(value: unknown, layoutId: unknown, elapsed: number | undefined, posts: WarAssaultMapStateV238["posts"]): boolean {
  const signal = warAssaultLayoutV238(layoutId)?.signalV240;
  if (!signal) return value === undefined;
  if (!object(value)) return false;
  const stopped = signal.silencedBy.every(id => posts.some(post => post.id === id && post.done));
  return stopped ? Number.isSafeInteger(value.silencedAt) && Number(value.silencedAt) > 0 && Number(value.silencedAt) <= elapsed!
    : value.silencedAt === null;
}
export function validWarStrandedAssaultV238(state: WarOperationsStateV115, rules: WarRulesV6): boolean {
  const records = state.strandedFormationsV238 ?? [], sites = state.strandedAssaultSitesV238 ?? [];
  if (!Array.isArray(records) || records.length > 16 || !Array.isArray(sites) || sites.length > 64 ||
    new Set(records.map(item => item?.actor?.teamId)).size !== records.length ||
    new Set(sites.map(item => `${item?.territoryId}:${item?.layoutId}`)).size !== sites.length) return false;
  if (!sites.every(site => {
    const map = warAssaultLayoutV238(site?.layoutId);
    if (!map || !rules.territories.some(item => item.id === site.territoryId) || !id(site.originMissionId) || !validPosts(site.posts, map.id) ||
      (map.clockedV239 ? !Number.isSafeInteger(site.elapsedV239) || site.elapsedV239! < 0 : site.elapsedV239 !== undefined) ||
      !validSignalV240(site.signalV240, map.id, site.elapsedV239, site.posts) || !validWarAssaultLogisticsV241(site, state, rules) || !validWarAssaultLiaisonV242(site, state, rules) || !validWarAssaultDiversionV243(site, state, rules)) return false;
    const covers = map.nodes.filter(node => node.integrity > 0);
    return Array.isArray(site.covers) && site.covers.length === covers.length && new Set(site.covers.map(item => item?.id)).size === covers.length &&
      site.covers.every(cover => !!cover && covers.some(node => node.id === cover.id && Number.isInteger(cover.integrity) && cover.integrity >= 0 && cover.integrity <= node.integrity)) &&
      (warAssaultCargoPendingV241(site.cargoV241) || records.some(record => record?.territoryId === site.territoryId && record?.layoutId === site.layoutId) ||
        (state.strandedPatientsV237 ?? []).some(patient => patient.territoryId === site.territoryId && patient.layoutIdV238 === site.layoutId));
  })) return false;
  return records.every(record => {
    if (!record || !id(record.originMissionId) || !record.actor || record.id !== `stranded:${record.originMissionId}:${record.actor.teamId}`) return false;
    const actor = record.actor, map = warAssaultLayoutV238(record.layoutId), team = state.teams.find(item => item.id === actor.teamId);
    if (!map || !team || actor.id !== team.id || actor.side !== "ally" || actor.unitId !== team.unitId ||
      !validWarAssaultPositionV238(map, actor.assaultPositionV238) || !Number.isFinite(actor.x) ||
      Math.abs(actor.x - warAssaultPointV238(map, actor.assaultPositionV238).x) > .00001 || !validHistoricalProfile(actor, team, rules) ||
      !sites.some(site => site.territoryId === record.territoryId && site.layoutId === record.layoutId) ||
      typeof record.specialSpent !== "boolean" || typeof record.medicalSpent !== "boolean" || record.medicalSpent && actor.unitId !== "W3-U18") return false;
    if (record.skill !== null && ({ "W3-U07": "lock", "W3-U14": "rupture", "W3-U15": "net" } as Record<string, string>)[actor.unitId] !== record.skill) return false;
    if (actor.assaultCloak && (!Number.isInteger(actor.assaultCloak.energy) || actor.assaultCloak.energy < 0 || actor.assaultCloak.energy > 5 ||
      typeof actor.assaultCloak.active !== "boolean" || actor.assaultCloak.active && actor.assaultCloak.energy === 0)) return false;
    if (record.carriedPatientId !== null) {
      const patient = state.strandedPatientsV237?.find(item => item.id === record.carriedPatientId);
      if (actor.unitId !== "W3-U17" || !patient || patient.strandedCarrierTeamIdV238 !== actor.teamId || patient.layoutIdV238 !== map.id ||
        patient.territoryId !== record.territoryId || !same(patient.positionV238, actor.assaultPositionV238)) return false;
    }
    return true;
  });
}
export function validRecoveredAssaultActorV238(actor: WarMissionActorV115, state: WarOperationsStateV115, rules: WarRulesV6): boolean {
  const field = state.active?.assault?.mapV238;
  if (!field || !Array.isArray(field.origins)) return false;
  const origin = field.origins.find(item => item?.actor?.teamId === actor.teamId), team = state.teams.find(item => item.id === actor.teamId);
  return !!origin && !!team && actor.id === origin.actor.id && actor.unitId === origin.actor.unitId &&
    same(actor.assaultReadinessV237, origin.actor.assaultReadinessV237) && validHistoricalProfile(actor, team, rules);
}
export function validWarAssaultMapV238(value: unknown, state: WarOperationsStateV115, mission: WarPlayableMissionV115, rules: WarRulesV6): value is WarAssaultMapStateV238 {
  if (!object(value) || value.version !== 238 || typeof value.scenarioId !== "string" || !warAssaultScenarioV238(value.scenarioId)) return false;
  const map = warAssaultLayoutV238(value.layoutId), arena = mission.assault!;
  if (!map || !arena.supportV237 || arena.tacticsV236?.layoutIdV238 !== map.id || !validPosts(value.posts, map.id) ||
    value.scenarioId !== "CW120-A-OR-019" && value.scenarioId !== map.id || typeof value.objectiveDone !== "boolean") return false;
  const field = value as unknown as WarAssaultMapStateV238;
  const savedSite = field.scenarioId === "CW120-A-OR-019" ? state.strandedAssaultSitesV238?.find(site => site.territoryId === mission.targetId && site.layoutId === map.id) : undefined;
  if (map.clockedV239 ? !Number.isSafeInteger(field.elapsedV239) || field.elapsedV239 !== (savedSite?.elapsedV239 ?? 0) + mission.tick : field.elapsedV239 !== undefined) return false;
  if (!validWarAssaultDiversionV243(field, state, rules, { ...arena, mapV238: field }) || !validWarAssaultLiaisonV242(field, state, rules, { ...arena, mapV238: field }) || !validWarAssaultLogisticsV241(field, state, rules, { ...arena, mapV238: field }) || !validSignalV240(field.signalV240, map.id, field.elapsedV239, field.posts) || warAssaultContractFailureV240({ ...arena, mapV238: field })) return false;
  if (!Array.isArray(field.origins) || field.origins.length > 3 || new Set(field.origins.map(item => item?.id)).size !== field.origins.length ||
    field.origins.some(origin => !origin || !state.strandedFormationsV238?.some(record => same(record, origin)) ||
      origin.territoryId !== mission.targetId || origin.layoutId !== map.id || !mission.teamIds.includes(origin.actor.teamId!) || !arena.launched.includes(origin.actor.teamId!))) return false;
  const originIds = field.origins.map(origin => origin.actor.teamId!);
  if (value.scenarioId !== "CW120-A-OR-019" && originIds.length) return false;
  const list = (items: unknown): items is string[] => Array.isArray(items) && items.length <= 4 && new Set(items).size === items.length && items.every(item => typeof item === "string" && originIds.includes(item));
  if (!list(field.isolatedTeamIds) || !list(field.recoveredTeamIds) || field.isolatedTeamIds.some(teamId => field.recoveredTeamIds.includes(teamId) ||
    !arena.actors.some(actor => actor.teamId === teamId && actor.side === "ally" && actor.hp > 0))) return false;
  if(field.recoveredTeamIds.length&&!arena.launched.some(teamId=>!originIds.includes(teamId)))return false;
  // Every deployed identity has exactly one physical outcome. In particular,
  // removing an imported actor cannot release its persistent field record.
  if(arena.launched.some(teamId=>Number(arena.actors.some(actor=>actor.side==="ally"&&actor.teamId===teamId&&actor.hp>0))+
    Number(arena.fallen.includes(teamId))+Number((arena.extractedIds??[]).includes(teamId))!==1))return false;
  if(field.origins.some(origin=>{
    const teamId=origin.actor.teamId!,actor=arena.actors.find(actor=>actor.side==="ally"&&actor.teamId===teamId&&actor.hp>0),alive=!!actor;
    const recovered=field.recoveredTeamIds.includes(teamId),isolated=field.isolatedTeamIds.includes(teamId),use=arena.tacticsV236!.skillUses[teamId];
    const carried=origin.carriedPatientId?arena.supportV237!.patients.find(patient=>patient.id===origin.carriedPatientId):undefined;
    if(isolated&&actor&&(!same(actor.assaultPositionV238,origin.actor.assaultPositionV238)||actor.hp>origin.actor.hp||
      origin.actor.assaultCloak&&(!actor.assaultCloak||actor.assaultCloak.energy>origin.actor.assaultCloak.energy||actor.assaultCloak.active&&!origin.actor.assaultCloak.active)||
      origin.carriedPatientId&&(!carried||carried.phase!=="carried"||carried.carrierTeamId!==teamId||arena.supportV237!.rescueOrders[teamId]!==carried.id)))return true;
    return alive&&Number(recovered)+Number(isolated)!==1||(arena.extractedIds??[]).includes(teamId)&&!recovered||
      origin.specialSpent&&!arena.usedSpecials?.includes(teamId)||origin.medicalSpent&&(!arena.supportV237!.medicalUsedIds.includes(teamId)||!!arena.supportV237!.medicalOrders[teamId])||
      !!origin.skill&&(!use||use.kind!==origin.skill||use.issuedAtTick!==0||arena.tacticsV236!.lockedUntil[teamId]!==undefined||arena.tacticsV236!.recoveringUntil[teamId]!==undefined);
  }))return false;
  if (arena.actors.some(actor => !validWarAssaultPositionV238(map, actor.assaultPositionV238) ||
    Math.abs(actor.x - warAssaultPointV238(map, actor.assaultPositionV238!).x) > .00001)) return false;
  const active = (teamId: string) => arena.actors.some(actor => actor.teamId === teamId && actor.side === "ally" && actor.hp > 0);
  if (!object(field.orders) || Object.keys(field.orders).length > 4 || Object.entries(field.orders).some(([teamId, order]) =>
    !active(teamId) || field.isolatedTeamIds.includes(teamId) || !object(order) || !map.nodes.some(node => node.id === order.nodeId) ||
    (order.cargoIdV241 !== undefined && (typeof order.cargoIdV241 !== "string" || !field.cargoV241?.lots.some(lot => lot.id === order.cargoIdV241))) || !Number.isInteger(order.issuedAtTick) || Number(order.issuedAtTick) < 0 || Number(order.issuedAtTick) > mission.tick)) return false;
  if (!object(field.work) || Object.keys(field.work).length > 4 || new Set(Object.values(field.work).map(order => order?.postId)).size !== Object.keys(field.work).length ||
    Object.entries(field.work).some(([teamId, order]) => !active(teamId) || field.isolatedTeamIds.includes(teamId) || !object(order) ||
      !map.posts.some(post => post.id === order.postId && post.hp === 0 && (field.scenarioId !== "CW120-A-OR-019" || post.recoveryUsable) &&
        (!post.unitIdsV240 || arena.actors.some(actor => actor.teamId === teamId && post.unitIdsV240!.includes(actor.unitId))) && warAssaultPostPoweredV240(field, post)) ||
      field.posts.some(post => post.id === order.postId && post.done) ||
      warAssaultPostIssueV241(field, String(order.postId)) !== null || warAssaultPostIssueV242(field, String(order.postId), arena) !== null || warAssaultPostIssueV243(field, String(order.postId)) !== null || !validWarAssaultPositionV238(map, order.position) || !Number.isInteger(order.startedAtTick) || Number(order.startedAtTick) < 0 || Number(order.startedAtTick) > mission.tick ||
      !!arena.supportV237!.medicalOrders[teamId] || !!arena.supportV237!.rescueOrders[teamId])) return false;
  if (!object(field.shotUntil) || Object.keys(field.shotUntil).length > 4 || Object.entries(field.shotUntil).some(([teamId, until]) =>
    !active(teamId) || !Number.isInteger(until) || Number(until) <= mission.tick || Number(until) > mission.tick + 1)) return false;
  if (field.scenarioId === "CW120-A-OR-019") {
    const site = savedSite;
    if (map.signalV240 && (!site?.signalV240 || site.signalV240.silencedAt !== null && field.signalV240?.silencedAt !== site.signalV240.silencedAt ||
      site.signalV240.silencedAt === null && field.signalV240?.silencedAt != null && field.signalV240.silencedAt < site.elapsedV239!)) return false;
    // V238 sites stay frozen. V239 explicitly allows paid physical clearance
    // during rescue, with monotone work/destruction; neither restoration nor
    // another sortie may reset an obstruction or its field clock.
    if (!site || !warAssaultDiversionRescueMonotoneV243(field, site) || !warAssaultLiaisonRescueMonotoneV242(field, site) || !warAssaultLogisticsRescueMonotoneV241(field, site) || field.posts.some(post => {
      const old = site.posts.find(item => item.id === post.id)!, source = map.posts.find(item => item.id === post.id)!;
      return source.recoveryUsable ? post.hp > old.hp || post.progress < old.progress || old.done && !post.done : !same(post, old);
    }) || !map.posts.some(post => post.recoveryUsable) && (Object.keys(field.work).length || Object.keys(field.shotUntil).length) ||
      arena.tacticsV236!.covers.some(cover => cover.integrity > (site.covers.find(item => item.id === cover.id)?.integrity ?? -1))) return false;
    const oldPatients=(state.strandedPatientsV237??[]).filter(patient=>patient.territoryId===mission.targetId&&patient.layoutIdV238===map.id&&(!patient.strandedCarrierTeamIdV238||originIds.includes(patient.strandedCarrierTeamIdV238)));
    if(!field.origins.length&&!oldPatients.length&&!warAssaultCargoPendingV241(site.cargoV241)||oldPatients.some(patient=>!arena.supportV237!.patients.some(item=>item.id===patient.id)))return false;
    if(arena.supportV237!.patients.some(patient=>{const old=state.strandedPatientsV237?.find(item=>item.id===patient.id);return old?.strandedCarrierTeamIdV238&&!originIds.includes(old.strandedCarrierTeamIdV238);}))return false;
  }
  const pc = mission.teamIds.reduce((total, teamId) => total + (rules.units.find(unit => unit.id === state.teams.find(team => team.id === teamId)?.unitId)?.commandPoints ?? 99), 0);
  return mission.teamIds.length <= 4 && pc <= rules.parameters.pc_cap_1 && field.objectiveDone === warAssaultObjectivesDoneV238({ ...arena, mapV238: field });
}
/** Settlement records the field, never an imagined return. A surviving actor
 * stays unavailable with its issued HP, identity, cloak and carried patient. */
export function settleWarAssaultRegistryV238(state: WarOperationsStateV115, mission: WarPlayableMissionV115, patients: WarOperationsStateV115["strandedPatientsV237"]) {
  const arena = mission.assault!, field = arena.mapV238!;
  const outside = (state.strandedFormationsV238 ?? []).filter(record => !field.origins.some(origin=>origin.id===record.id));
  const survivors: WarAssaultStrandedFormationV238[] = arena.actors.filter(actor => actor.side === "ally" && actor.hp > 0).map(actor => {
    const old = field.origins.find(origin => origin.actor.teamId === actor.teamId), originMissionId = old?.originMissionId ?? mission.id;
    const carried = arena.supportV237?.patients.find(patient => patient.phase === "carried" && patient.carrierTeamId === actor.teamId);
    return { id: old?.id ?? `stranded:${originMissionId}:${actor.teamId}`, originMissionId, territoryId: mission.targetId,
      layoutId: field.layoutId, actor: { ...actor, assaultPositionV238: { ...actor.assaultPositionV238! } }, carriedPatientId: carried?.id ?? null,
      specialSpent: !!arena.usedSpecials?.includes(actor.teamId!), medicalSpent: !!arena.supportV237?.medicalUsedIds.includes(actor.teamId!),
      skill: arena.tacticsV236?.skillUses[actor.teamId!]?.kind ?? null };
  });
  const outsideSites = (state.strandedAssaultSitesV238 ?? []).filter(site => !(site.territoryId === mission.targetId && site.layoutId === field.layoutId));
  const pendingPatients = patients?.some(patient => patient.territoryId === mission.targetId && patient.layoutIdV238 === field.layoutId);
  const site: WarAssaultStrandedSiteV238 = { territoryId: mission.targetId, layoutId: field.layoutId, originMissionId: mission.id,
    posts: field.posts.map(post => ({ ...post })), covers: arena.tacticsV236!.covers.map(cover => ({ ...cover })),
    ...(field.elapsedV239 !== undefined ? { elapsedV239: field.elapsedV239 } : {}),
    ...(field.signalV240 ? { signalV240: { ...field.signalV240 } } : {}),
    ...(field.cargoV241 ? { cargoV241: structuredClone(field.cargoV241) } : {}),
    ...(field.interdictV241 ? { interdictV241: structuredClone(field.interdictV241) } : {}),
    ...(field.liaisonV242 ? { liaisonV242: structuredClone(field.liaisonV242) } : {}),
    ...(field.crossingV242 ? { crossingV242: structuredClone(field.crossingV242) } : {}),
    ...(field.diversionV243 ? { diversionV243: structuredClone(field.diversionV243) } : {}),
    ...(field.arsenalV243 ? { arsenalV243: structuredClone(field.arsenalV243) } : {}) };
  const outsideFormations=outside.some(record=>record.territoryId===mission.targetId&&record.layoutId===field.layoutId);
  return { formations: [...outside, ...survivors], sites: [...outsideSites, ...(survivors.length || pendingPatients||outsideFormations || warAssaultCargoPendingV241(field.cargoV241) ? [site] : [])], survivors };
}
