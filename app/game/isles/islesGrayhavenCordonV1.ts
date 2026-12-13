/**
 * The Isles V1 · the six sabotages of the cordon of ARGOS, one for each stage (docs/campagne/MODE_THE_ISLES_20261121.md,
 * section 14.1; docs/campagne/ISLES_FICHES_MISSIONS_20261122.md, section 4.5; decision of 13 December 2026: « un par étape
 * du cordon (6) »). Data: app/game/data/islesGrayhavenCordonV1.json; no value of play lives in this code.
 *
 * Built over islesCordonV1 without changing it: the rules of the cordon are returned with the new sabotage points joined
 * and the gate of their stage completed, so every function of islesCordonV1 (the stage, the points open, the hold of G,
 * the props, the text of the next gate) works on the six as it does on the first two. Each sabotage stands on an island of
 * its own stage, hence already open, and opens the next stage. Three kinds: `existing` (already in islesCordonV1.json),
 * `sabotage` (a new point, G held) and `mission` (done by a mission: the radar of Ember, the radars of Ironhook). The sixth
 * opens nothing: with it the cordon has fallen for good.
 *
 * Pure. A stage already open in a profile stays open (islesCordonV1 keeps it).
 */
import type {IslesCordonProgressV1, IslesCordonRulesV1, IslesCordonSabotageV1, IslesCordonSaveV1} from "./islesCordonV1";

export type IslesGrayhavenCordonEntryV1 = {stage: number; id: string} & (
  | {how: "existing"}
  | {how: "sabotage"; sabotage: IslesCordonSabotageV1}
  | {how: "mission"; mission: string; label: string; island: string; zone: string; done: string});

export interface IslesGrayhavenCordonRulesV1 {
  /** The six, in the order of the stages. */
  list: IslesGrayhavenCordonEntryV1[];
  /** Stage → the sabotage its gate asks besides what islesCordonV1.json already asks. */
  gates: Record<string, {sabotage: string}>;
  fallen: {flag: string; success: string; text: string};
  text: {progress: string; next: string};
}

/** The rules of the cordon with the six sabotages: the new points joined to `sabotages`, their gates completed. The rules
 * given are not changed; given twice, the result is the same. */
export function islesGrayhavenCordonRulesV1(cordon: IslesCordonRulesV1, extra: IslesGrayhavenCordonRulesV1): IslesCordonRulesV1 {
  const sabotages = {...cordon.sabotages};
  for (const entry of extra.list) if (entry.how === "sabotage" && !sabotages[entry.id]) sabotages[entry.id] = entry.sabotage;
  const stages = cordon.stages.map(stage => {
    const gate = extra.gates[String(stage.stage)];
    return gate && sabotages[gate.sabotage] ? {...stage, opens: {...stage.opens, sabotage: gate.sabotage}} : stage;
  });
  return {...cordon, stages, sabotages};
}

/** The ids of the sabotages done: those kept in the profile, and those a finished mission did. */
export function islesGrayhavenCordonDoneV1(extra: IslesGrayhavenCordonRulesV1, saved: readonly string[], missions: Readonly<Record<string, "done">>): string[] {
  const done = saved.slice();
  for (const entry of extra.list) if (entry.how === "mission" && missions[entry.mission] === "done" && !done.includes(entry.id)) done.push(entry.id);
  return done;
}

/** The progress islesCordonStageV1 reads, with the sabotages done by missions counted. */
export function islesGrayhavenCordonProgressV1(extra: IslesGrayhavenCordonRulesV1, progress: IslesCordonProgressV1): IslesCordonProgressV1 {
  const base: IslesCordonSaveV1 = progress.cordon ?? {stage: 1, sabotages: [], flags: []};
  return {...progress, cordon: {...base, sabotages: islesGrayhavenCordonDoneV1(extra, base.sabotages, progress.missions)}};
}

/** One line of the six, for the map and the journal. */
export interface IslesGrayhavenCordonViewV1 {
  stage: number; id: string; how: IslesGrayhavenCordonEntryV1["how"]; label: string; island: string; zone: string; done: boolean;
  /** The mission that does it, for the `mission` kind. */
  mission?: string;
  /** Its island is open at the stage reached: it can be done now. */
  open: boolean;
}

/** The six sabotages in order, with what is done and what can be done at the stage reached. `cordon`: the rules with the
 * six (islesGrayhavenCordonRulesV1). An entry whose point is unknown to the rules is left out. */
export function islesGrayhavenCordonListV1(cordon: IslesCordonRulesV1, extra: IslesGrayhavenCordonRulesV1, stage: number, done: readonly string[]): IslesGrayhavenCordonViewV1[] {
  const out: IslesGrayhavenCordonViewV1[] = [];
  for (const entry of [...extra.list].sort((a, b) => a.stage - b.stage)) {
    const at = entry.how === "mission" ? entry : cordon.sabotages[entry.id];
    if (!at) continue;
    out.push({stage: entry.stage, id: entry.id, how: entry.how, label: at.label, island: at.island, zone: at.zone, done: done.includes(entry.id),
      ...(entry.how === "mission" ? {mission: entry.mission} : {}), open: entry.stage <= stage});
  }
  return out;
}

/** Whether the cordon has fallen for good: the six are done. */
export function islesGrayhavenCordonFallenV1(extra: IslesGrayhavenCordonRulesV1, done: readonly string[]): boolean {
  return extra.list.length > 0 && extra.list.every(entry => done.includes(entry.id));
}

/** What a mission just finished did to the cordon: the line of the log of its sabotage, and the fall of the cordon when it
 * was the last of the six. Null when the mission does no sabotage, or it was already counted in `before`. */
export function islesGrayhavenCordonMissionDoneV1(extra: IslesGrayhavenCordonRulesV1, mission: string, before: readonly string[]):
  {id: string; text: string; fallen: {flag: string; success: string; text: string} | null} | null {
  const entry = extra.list.find(item => item.how === "mission" && item.mission === mission);
  if (!entry || entry.how !== "mission" || before.includes(entry.id)) return null;
  return {id: entry.id, text: entry.done, fallen: islesGrayhavenCordonFallenV1(extra, [...before, entry.id]) ? extra.fallen : null};
}

/** The line of the HUD: how many of the six are done, and the next one that can be done (its island by `island`). */
export function islesGrayhavenCordonTextV1(cordon: IslesCordonRulesV1, extra: IslesGrayhavenCordonRulesV1, stage: number, done: readonly string[],
  island: (id: string) => string = id => id): string {
  const list = islesGrayhavenCordonListV1(cordon, extra, stage, done), count = list.filter(item => item.done).length;
  const head = extra.text.progress.replace("{n}", String(count)).replace("{total}", String(list.length));
  if (islesGrayhavenCordonFallenV1(extra, done)) return head + " — " + extra.fallen.text;
  const next = list.find(item => !item.done && item.open);
  return next ? head + " — " + extra.text.next.replace("{label}", next.label).replace("{island}", island(next.island)) : head;
}
