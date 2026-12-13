import content from '../data/badBloodContentV1.json';

/**
 * Bad Blood content: looks, parts and arsenal models that belong to those who
 * broke the code. Bad Blood enemies wear them freely. The player may only use
 * them after the clan has declared them Bad Blood. The reserved ids and the
 * declaration that opens them are data in `badBloodContentV1.json`.
 */
const variantIds: ReadonlySet<string> = new Set(content.variantIds);
const arsenalEntryIds: ReadonlySet<string> = new Set(content.arsenalEntryIds);

/** Minimal appearance shape this rule reads; the save's full appearance satisfies it. */
export interface BadBloodAppearanceV1 {
  userVariant?: { variantId: string; partOverrides: Partial<Record<string, string | null>> };
  producedArsenalSelections?: Partial<Record<string, string>>;
}

/** True when the justice declaration makes the player a Bad Blood. */
export function badBloodContentAllowedV1(declaration: unknown): boolean {
  return declaration === content.playerDeclaration;
}
/** True for a complete look reserved for Bad Bloods. */
export function isBadBloodVariantV1(variantId: unknown): boolean {
  return typeof variantId === 'string' && variantIds.has(variantId);
}
/** True for a single part cut from a reserved look, whatever body it is mounted on. */
export function isBadBloodPartV1(part: { readonly variantId: string }): boolean {
  return variantIds.has(part.variantId);
}
/** True for an arsenal model reserved for Bad Bloods. */
export function isBadBloodArsenalEntryV1(entryId: unknown): boolean {
  return typeof entryId === 'string' && arsenalEntryIds.has(entryId);
}

/**
 * Returns the appearance a player of this standing may wear. A Bad Blood keeps
 * everything. Anyone else loses a reserved look, reserved parts mounted on
 * another body and reserved arsenal models; the rest is returned untouched.
 * `partOwner` gives the look a part was cut from, and `clearVariant` is the
 * catalogue's own way of returning to the hunter's usual settings.
 */
export function reserveBadBloodContentV1<T extends BadBloodAppearanceV1>(
  appearance: T, declaration: unknown,
  partOwner: (partId: string) => string | undefined,
  clearVariant: (appearance: T) => T,
): T {
  if (badBloodContentAllowedV1(declaration)) return appearance;
  let next = appearance;
  const selected = next.userVariant;
  if (selected && isBadBloodVariantV1(selected.variantId)) next = clearVariant(next);
  else if (selected) {
    const kept = Object.entries(selected.partOverrides).filter(([, partId]) =>
      typeof partId !== 'string' || !isBadBloodVariantV1(partOwner(partId)));
    if (kept.length !== Object.keys(selected.partOverrides).length)
      next = { ...next, userVariant: { ...selected, partOverrides: Object.fromEntries(kept) } };
  }
  const models = next.producedArsenalSelections;
  if (models && Object.values(models).some(isBadBloodArsenalEntryV1)) {
    const kept = Object.fromEntries(Object.entries(models).filter(([, id]) => !isBadBloodArsenalEntryV1(id)));
    const rest = { ...next };
    if (Object.keys(kept).length) rest.producedArsenalSelections = kept;
    else delete rest.producedArsenalSelections;
    next = rest;
  }
  return next;
}
