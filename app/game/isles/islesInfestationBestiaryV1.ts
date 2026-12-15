/**
 * The Isles · mode « Infestation » · the cards of the bestiary and the skulls of the trophy room (decision of the owner, 13 December
 * 2026, chantier 3, answer 45): one card per form met (its generated French name, a short text, what it inherited from its host) and
 * one skull per form. This module only writes the cards and describes the skulls from the forms of islesInfestationDnaV1.ts; what the
 * hunter has met, and the tiers that reveal a card, are kept by islesInfestationRewardsV1.ts, whose catalogue these cards fill
 * (`islesInfestationBestiaryCatalogV1`). Pure and deterministic. Texts: app/game/data/islesInfestationDnaV1.json.
 */
import {
  ISLES_INFESTATION_DNA_CONTEXT_V1, islesInfestationDnaFormsV1,
  type IslesInfestationDnaContextV1, type IslesInfestationDnaFormV1, type IslesInfestationDnaRulesV1,
} from "./islesInfestationDnaV1";
import type {IslesInfestationSkullShapeV1} from "./islesInfestationDnaShapeV1";

/** One line of what a form inherited: « Déplacement » → « course, saut (4,4 m) ». */
export interface IslesInfestationBestiaryTraitV1 { id: string; label: string; value: string }

/** The card of a form, or of a standard body of the cycle. */
export interface IslesInfestationBestiaryCardV1 {
  /** Id of the form (`adn-loup`) or of the standard body (`std-oeuf`). */
  formId: string; kind: "adn" | "standard";
  name: string; text: string; traits: IslesInfestationBestiaryTraitV1[];
  rarity: string; boss: boolean;
  /** False until the form is met: the name and the text are then those of an unknown form, without traits. */
  unlocked: boolean;
}

/** The skull of a form: what the trophy room shows and what its mesh needs. */
export interface IslesInfestationSkullV1 extends IslesInfestationSkullShapeV1 {
  /** `crane-` + the id of the form. */
  id: string; formId: string; label: string; honor: number;
  rank: {id: string; label: string};
}

/** The card of a form as islesInfestationRewardsV1.ts reads it (`InfestationFormCardV1`): its tiers reveal the fields one by one. */
export interface IslesInfestationCatalogCardV1 { formId: string; label: string; host: string; movement: string; attacks: string; senses: string; group: string; weakness: string }

const french = (value: number) => String(value).replace(".", ",");
const list = (items: string[]) => items.join(", ");

function lines(form: IslesInfestationDnaFormV1, rules: IslesInfestationDnaRulesV1) {
  const moves = list(form.moves.map(move => move.distance !== undefined ? `${move.label} (${french(move.distance)} m)` : `${move.label} (${french(move.speed ?? 0)} m/s)`));
  const attacks = list(form.attacks.map(attack => attack.label));
  const senses = list(form.senses.map(sense => sense.label));
  const [least, most] = form.group.size, group = form.group.label + (most > 1 ? (least === most ? ` (${most})` : ` (${least} à ${most})`) : "");
  const features = list(form.features.map(feature => rules.bestiary.features[feature] ?? feature));
  const w = rules.bestiary.weakness, weakness = [form.boss ? w.boss : w.byActivity[form.activity.id] ?? "", form.waterOnly ? w.waterOnly : ""].filter(Boolean).join(" ");
  return {moves, attacks, senses, group, features, weakness};
}

/** The card of a form born of a host. `unlocked` false gives the card of an unknown form. */
export function islesInfestationBestiaryCardV1(form: IslesInfestationDnaFormV1, unlocked = true,
  rules: IslesInfestationDnaRulesV1 = ISLES_INFESTATION_DNA_CONTEXT_V1.rules): IslesInfestationBestiaryCardV1 {
  const b = rules.bestiary;
  if (!unlocked) return {formId: form.id, kind: "adn", name: b.lockedName, text: b.lockedText, traits: [], rarity: form.rarity, boss: form.boss, unlocked: false};
  const l = lines(form, rules), label = (id: string) => b.traitLabels[id] ?? id;
  const traits: IslesInfestationBestiaryTraitV1[] = [
    ...(l.features ? [{id: "features", label: label("features"), value: l.features}] : []),
    {id: "moves", label: label("moves"), value: l.moves}, {id: "attacks", label: label("attacks"), value: l.attacks},
    {id: "senses", label: label("senses"), value: l.senses}, {id: "activity", label: label("activity"), value: form.activity.label},
    {id: "group", label: label("group"), value: l.group}, {id: "behavior", label: label("behavior"), value: form.behavior.label},
  ];
  const text = [b.intro.replace("{host}", form.epithet), rules.plans[form.plan]?.text ?? ""].filter(Boolean).join(" ");
  return {formId: form.id, kind: "adn", name: form.name, text, traits, rarity: form.rarity, boss: form.boss, unlocked: true};
}

/** The card of a standard body of the cycle (`oeuf`, `parasite`, `larve`, `ouvrier`, `guerrier`, `reine`, `semeur`, `capsule`), or null. */
export function islesInfestationStandardCardV1(kind: string, unlocked = true, rules: IslesInfestationDnaRulesV1 = ISLES_INFESTATION_DNA_CONTEXT_V1.rules): IslesInfestationBestiaryCardV1 | null {
  const spec = Object.hasOwn(rules.standard, kind) ? rules.standard[kind] : null;
  if (!spec) return null;
  const base = {formId: "std-" + kind, kind: "standard" as const, rarity: rules.rarity.common, boss: false};
  return unlocked ? {...base, name: spec.label, text: spec.text, traits: [{id: "role", label: "Rôle", value: spec.role}], unlocked: true}
    : {...base, name: rules.bestiary.lockedName, text: rules.bestiary.lockedText, traits: [], unlocked: false};
}

/** The whole bestiary: the standard bodies, then one card per form of the archipelago; a card is unlocked when its id is in `met`. */
export function islesInfestationBestiaryV1(met: Iterable<string>, context: IslesInfestationDnaContextV1 = ISLES_INFESTATION_DNA_CONTEXT_V1): {cards: IslesInfestationBestiaryCardV1[]; unlocked: number; total: number} {
  const seen = new Set(met), cards: IslesInfestationBestiaryCardV1[] = [];
  for (const kind of Object.keys(context.rules.standard)) { const card = islesInfestationStandardCardV1(kind, seen.has("std-" + kind), context.rules); if (card) cards.push(card); }
  for (const form of islesInfestationDnaFormsV1(context)) cards.push(islesInfestationBestiaryCardV1(form, seen.has(form.id), context.rules));
  return {cards, unlocked: cards.filter(card => card.unlocked).length, total: cards.length};
}

/** The catalogue of the forms for `infestationBestiaryViewV1` of islesInfestationRewardsV1.ts (one card per form born of a host). */
export function islesInfestationBestiaryCatalogV1(context: IslesInfestationDnaContextV1 = ISLES_INFESTATION_DNA_CONTEXT_V1): IslesInfestationCatalogCardV1[] {
  return islesInfestationDnaFormsV1(context).map(form => {
    const l = lines(form, context.rules);
    return {formId: form.id, label: form.name, host: form.hostLabel, movement: l.moves, attacks: l.attacks, senses: l.senses + " ; " + form.activity.label, group: l.group + " ; " + form.behavior.label, weakness: l.weakness};
  });
}

/** The skull of a form: its shape (from the body plan), its length (the head of the form), the stumps of its crown, what the host left
 * on it, its honour and its rank. One skull per form in the trophy room. */
export function islesInfestationSkullOfV1(form: IslesInfestationDnaFormV1, rules: IslesInfestationDnaRulesV1 = ISLES_INFESTATION_DNA_CONTEXT_V1.rules): IslesInfestationSkullV1 {
  const s = rules.skull, plan = rules.plans[form.plan];
  let rank = s.ranks[0] ?? {id: "commun", label: "crâne", minHonor: 0};
  for (const candidate of s.ranks) if (form.honor >= candidate.minHonor && candidate.minHonor >= rank.minHonor) rank = candidate;
  return {
    id: "crane-" + form.id, formId: form.id, label: rules.names.skull.replace("{name}", form.name), honor: form.honor, rank: {id: rank.id, label: rank.label},
    shape: plan?.skull ?? "court", lengthMeters: Math.round(form.length * (form.body.head ?? 0.2) * s.headFactor * 100) / 100, crown: form.crown,
    features: form.features.filter(feature => s.features.includes(feature)),
  };
}

/** The name of a form killed, by the id the ledger keeps (`adn-…` for a form born of a host, `standard:<body>` for a body of the
 * cycle); its id when it is unknown. For the trophies of the close of the rite (islesInfestationRiteV1). */
export function islesInfestationFormLabelOfV1(context: IslesInfestationDnaContextV1 = ISLES_INFESTATION_DNA_CONTEXT_V1): (formId: string) => string {
  const names = new Map(islesInfestationDnaFormsV1(context).map(form => [form.id, form.name] as const));
  return formId => {
    if (names.has(formId)) return names.get(formId)!;
    const kind = formId.startsWith("standard:") ? formId.slice("standard:".length) : "";
    return kind && Object.hasOwn(context.rules.standard, kind) ? context.rules.standard[kind].label : formId;
  };
}
