import type {IslesBossesRulesV1, IslesBossPointV1} from "./islesBossV1";
import type {IslesBossSpoilKindV1, IslesBossSpoilV1, IslesProfileV1, IslesTrophyV1} from "./islesSaveV1";
import {recordIslesKillV1, recordIslesRelicV1, type IslesTrophyStateV1} from "./islesTrophyV1.ts";

const prizes = {
  kost: {mission: "I-MP-07", boss: "kost", inside: "halcyon-manor", place: "Salle des trophées · Halcyon Cay"},
  "hale-mask": {mission: "I-MP-08", boss: "hale", inside: null, place: "Glacier de Frost Isle"},
} as const;

const kinds = Object.keys(prizes) as IslesBossSpoilKindV1[];
const bodyId = (kind: IslesBossSpoilKindV1) => "boss:" + kind;

export function rememberIslesBossSpoilV1(profile: IslesProfileV1, kind: IslesBossSpoilKindV1, at: IslesBossPointV1): boolean {
  if (profile.bossSpoils?.some(spoil => spoil.kind === kind) || profile.trophies.some(trophy => trophy.kind === kind)) return false;
  const {x, y, z} = at;
  profile.bossSpoils = [...(profile.bossSpoils ?? []), {kind, x, y, z, inside: prizes[kind].inside}];
  return true;
}

/** An older mission receipt locates its unclaimed prize at the original arena landmark. */
export function restoreIslesBossSpoilsV1(
  profile: IslesProfileV1, locate: (mission: string, boss: string) => IslesBossPointV1 | null,
): boolean {
  let changed = false;
  for (const kind of kinds) {
    const {mission, boss} = prizes[kind];
    if (profile.missions[mission] !== "done" || (kind === "hale-mask" && !profile.codex.includes("L’arme rendue"))) continue;
    if (profile.bossSpoils?.some(spoil => spoil.kind === kind) || profile.trophies.some(trophy => trophy.kind === kind)) continue;
    const at = locate(mission, boss);
    if (at) changed = rememberIslesBossSpoilV1(profile, kind, at) || changed;
  }
  return changed;
}

export function registerIslesBossSpoilKillsV1(
  profile: IslesProfileV1, trophies: IslesTrophyStateV1, rules: IslesBossesRulesV1,
): IslesTrophyStateV1 {
  let next = trophies;
  for (const spoil of profile.bossSpoils ?? []) {
    const def = rules.bosses[prizes[spoil.kind].boss];
    const trophy = spoil.kind === "kost" ? def?.defeat?.trophy : def?.choice?.reward.trophies.find(item => item.kind === spoil.kind);
    // Kost is a worthy kill; Hale's mask is a relic of the hunter's people taken back, kept without honour.
    if (trophy) next = (spoil.kind === "kost" ? recordIslesKillV1 : recordIslesRelicV1)(next, bodyId(spoil.kind), {...trophy, place: prizes[spoil.kind].place});
  }
  return next;
}

export function visibleIslesBossSpoilsV1(
  profile: IslesProfileV1, hunter: IslesBossPointV1, inside: string | null,
): (IslesBossSpoilV1 & {id: string})[] {
  return (profile.bossSpoils ?? [])
    .filter(spoil => spoil.inside === inside && Math.abs(spoil.y - hunter.y) <= 2 && Math.hypot(spoil.x - hunter.x, spoil.z - hunter.z) < 12)
    .map(spoil => ({...spoil, id: bodyId(spoil.kind)}));
}

export function openExpiredIslesBossSpoilsV1(
  profile: IslesProfileV1, before: IslesTrophyStateV1, after: IslesTrophyStateV1, time: number,
): IslesTrophyStateV1 {
  const dropped = before.drops.filter(drop => drop.until <= time).flatMap(drop => drop.trophies);
  if (!dropped.length) return after;
  const returned = (profile.bossSpoils ?? []).filter(spoil => dropped.some(trophy => isPrizeTrophy(spoil.kind, trophy)));
  if (!returned.length) return after;
  return {...after, taken: after.taken.filter(id => !returned.some(spoil => id === bodyId(spoil.kind)))};
}

export function clearDeliveredIslesBossSpoilsV1(profile: IslesProfileV1, delivered: IslesTrophyV1[]): void {
  if (!profile.bossSpoils?.length) return;
  profile.bossSpoils = profile.bossSpoils.filter(spoil => !delivered.some(trophy => isPrizeTrophy(spoil.kind, trophy)));
}

function isPrizeTrophy(kind: IslesBossSpoilKindV1, trophy: IslesTrophyV1): boolean {
  return trophy.kind === kind && trophy.id.startsWith("archipel-" + bodyId(kind) + "-");
}
