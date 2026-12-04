import type { WarRulesV6 } from "./clanWarBibleV6";
import type { WarAssaultV115, WarPlayableMissionV115 } from "./clanWarOperationsV115";
import { planWarAssaultWavesV140 } from "./clanWarOpenBacklogV140";
import {warAssaultLayoutV238,warAssaultMapActorVisibleV238,warAssaultTerrainStatusV239,warAssaultGalleryCollapsedV239} from "./clanWarAssaultMapsV238";

/** These expose the existing exercise clock and costs; they are not new campaign rules. */
export const WAR_ASSAULT_TICK_MS_V235 = 700;
export const WAR_ASSAULT_LIMIT_V235 = 95;
export const warAssaultDeploymentCostV235 = (commandPoints: number) => Math.max(8, Math.min(72, commandPoints * 8));
export const warAssaultWaveLimitV235 = (terrainDefense: number) => Math.min(9, 6 + Math.floor(Math.max(0, terrainDefense) / 12));
export const warAssaultApIncomeV235 = (arena: WarAssaultV115) => 9 + ((arena.apLevel ?? 1) - 1) * 4;
export const warAssaultApCapacityV235 = (arena: WarAssaultV115) => 100 + ((arena.apLevel ?? 1) - 1) * 35;

/** A new squad starts at x=5. Hold it in reserve until its physical arrival lane is free. */
export function warAssaultArrivalClearV235(arena: WarAssaultV115): boolean {
  return !arena.actors.some(actor => actor.hp > 0 && actor.x <= 6.5);
}

/** Read the same finite source plan and admission floor used by the simulation.
 * A delayed wave keeps its original identity; legacy waves before the floor do
 * not reappear in the forecast. Reaching the final wave is not a victory. */
export function warAssaultBriefV235(mission: WarPlayableMissionV115, rules: WarRulesV6) {
  const arena = mission.assault;
  if (mission.mode !== "assault" || !arena) return null;
  const site = rules.territories.find(territory => territory.id === mission.targetId);
  if (!site) return null;
  const issued = arena.spawnedWaves ?? [];
  const issuedIds = new Set(issued.map(wave => wave.id));
  const admissionFloor = arena.reinforcementsSinceTick ?? mission.tick + 1;
  const slots = Math.max(0, warAssaultWaveLimitV235(site.terrainDefense) - (arena.wavesIssued ?? 0));
  const remaining = planWarAssaultWavesV140(mission.targetId, rules)
    .filter(wave => !issuedIds.has(wave.id) && wave.turn >= admissionFloor)
    .sort((a, b) => a.turn - b.turn || a.id.localeCompare(b.id)).slice(0, slots);
  const next = remaining[0] ?? null;
  const rivals = arena.actors.filter(actor => actor.side === "rival" && actor.hp > 0&&warAssaultMapActorVisibleV238(arena,actor,rules));
  const allies = arena.actors.filter(actor => actor.side === "ally" && actor.hp > 0);
  const waveEntranceBlocked = rivals.length >= 7 || arena.actors.some(actor => actor.hp > 0 && actor.x >= 95);
  const map=warAssaultLayoutV238(arena.mapV238?.layoutId);
  const exchangesRemaining = Math.max(0, (map?.limit??WAR_ASSAULT_LIMIT_V235) - mission.tick);
  const nearestThreat = rivals.length ? Math.min(...rivals.map(actor => actor.x)) : null;
  const unstable = !!arena.mapV238 && !!map?.instability && !arena.mapV238.posts.find(post=>post.id===map.instability!.securedBy)?.done;
  const collapseSoon = unstable && (arena.mapV238!.elapsedV239 ?? 0) >= map!.instability!.warningAt;
  const collapsed = !!arena.mapV238 && warAssaultGalleryCollapsedV239(arena.mapV238);
  const urgency = arena.ownBase <= 20 || (nearestThreat !== null && nearestThreat <= 18) || exchangesRemaining <= 15 || collapsed
    ? "critical" : arena.ownBase <= 40 || (nearestThreat !== null && nearestThreat <= 35) || exchangesRemaining <= 30
      || collapseSoon ? "warning" : "steady";
  const alert = arena.mapV238?.objectiveDone?"Objectifs réalisés. Ramenez physiquement les formations et les blessés avant l’échéance.":arena.ownBase <= 20 ? "Bastion critique : protégez la ligne arrière."
    : nearestThreat !== null && nearestThreat <= 18 ? "Une formation adverse menace le bastion."
      : collapseSoon ? warAssaultTerrainStatusV239(arena.mapV238!)!
        : exchangesRemaining <= 15 ? map?"Derniers échanges : réalisez le contrat et rejoignez la sortie. Les personnes restées ici ne rentrent pas automatiquement.":"Derniers échanges : le bastion adverse doit tomber avant la fin du mandat."
        : arena.ownBase <= 40 ? "Le bastion est endommagé : une défense proche peut le protéger."
          : !allies.length && !arena.launched.length ? "Déployez une formation ou préparez vos renforts avant le premier contact."
            : !allies.length ? "Aucune formation sur la ligne. Vérifiez vos réserves et les possibilités de repli."
              : map?arena.mapV238?.scenarioId==="CW120-A-OR-019"?"Rejoignez les groupes isolés et évacuez les blessés par leurs passages réels.":"Rejoignez les postes par les rampes et réalisez leurs interventions dans l’ordre.":!remaining.length ? "Aucun autre renfort prévu. Poursuivez l’assaut contre le bastion adverse."
                : "Préservez vos formations et ouvrez un passage vers le bastion adverse.";
  return {
    exchangesRemaining, urgency, alert, nearestThreat,
    allies: allies.length, rivals: rivals.length,
    apIncome: warAssaultApIncomeV235(arena), apCapacity: warAssaultApCapacityV235(arena),
    queued: arena.deploymentQueue ?? [], arrivalClear: warAssaultArrivalClearV235(arena),
    waves: {
      issued: issued.length, total: issued.length + remaining.length,
      legacyIssued: Math.max(0, (arena.wavesIssued ?? 0) - issued.length),
      next, remaining, entranceBlocked: waveEntranceBlocked,
      untilNext: next ? Math.max(1, next.turn - mission.tick) : null,
      waiting: !!next && next.turn <= mission.tick + 1 && waveEntranceBlocked,
    },
  };
}

/** One scope for keyboard control. Native controls keep their own Space/Enter behavior. */
export function warAssaultKeyboardV235(input: {
  key: string; repeat?: boolean; editing?: boolean; blocked?: boolean;
  ctrlKey?: boolean; altKey?: boolean; metaKey?: boolean; isComposing?: boolean;
  paused: boolean;
}): "pause" | "step" | 0 | 1 | 2 | 3 | null {
  if (input.blocked || input.editing || input.repeat || input.isComposing || input.ctrlKey || input.altKey || input.metaKey) return null;
  if (input.key === " ") return "pause";
  if (input.key.toLowerCase() === "n" && input.paused) return "step";
  return /^[1-4]$/.test(input.key) ? Number(input.key) - 1 as 0 | 1 | 2 | 3 : null;
}
