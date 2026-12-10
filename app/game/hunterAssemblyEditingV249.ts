/** Existing cosmetic assembly settings. These editors never grant inventory,
 * gameplay equipment or permissions and preserve authored IDs on untouched items.
 */
import {
  BACKPACK_MODELS_V188, BELT_COMPAT_V188, BELT_ITEM_KINDS_V188,
  type BeltItemKindV188, type BeltMountV188, type HunterAssembliesV188,
} from "./hunterAssembliesV188";

function uniqueItemId(prefix: string, ids: readonly string[]): string {
  let suffix = 1;
  while (ids.includes(`${prefix}-${suffix}`)) suffix++;
  return `${prefix}-${suffix}`;
}

export function setBackpackItemV249(
  assemblies: HunterAssembliesV188 | undefined, compartmentId: string, index: number, kind: string,
): HunterAssembliesV188 | undefined {
  const pack = assemblies?.backpack;
  const compartment = BACKPACK_MODELS_V188.find(model => model.id === pack?.modelId)
    ?.compartments.find(part => part.id === compartmentId);
  if (!pack || !compartment || !Number.isInteger(index) || index < 0 || index >= compartment.capacity) return assemblies;
  const items = pack.contents[compartmentId] ?? [];
  if (index > items.length || kind && !compartment.accepts.includes(kind)) return assemblies;
  if ((!kind && !items[index]) || items[index]?.kind === kind) return assemblies;
  const next = [...items];
  if (!kind) next.splice(index, 1);
  else next[index] = {
    kind, itemId: uniqueItemId(`display-${compartmentId}-${kind}`, Object.values(pack.contents).flatMap(values => values.map(item => item.itemId))),
  };
  const contents = { ...pack.contents };
  if (next.length) contents[compartmentId] = next;
  else delete contents[compartmentId];
  return { ...assemblies, backpack: { ...pack, contents } };
}

/** Editing one of the two supported slots never erases its neighbour. */
export function setBeltItemV249(
  assemblies: HunterAssembliesV188 | undefined, mount: BeltMountV188, index: number, kind: string,
): HunterAssembliesV188 | undefined {
  if (!Number.isInteger(index) || index < 0 || index > 1) return assemblies;
  if (kind && (!(BELT_ITEM_KINDS_V188 as readonly string[]).includes(kind)
    || !BELT_COMPAT_V188[kind as BeltItemKindV188].includes(mount))) return assemblies;
  const all = assemblies?.belt?.items ?? [];
  const atMount = all.filter(item => item.mount === mount);
  if (index > atMount.length || (!kind && !atMount[index]) || atMount[index]?.kind === kind) return assemblies;
  const current = atMount[index];
  const replacement = kind ? {
    ...current, mount, kind: kind as BeltItemKindV188,
    itemId: uniqueItemId(`display-${mount}-${kind}`, all.map(item => item.itemId)),
  } : null;
  const items = current ? all.flatMap(item => item === current ? replacement ? [replacement] : [] : [item])
    : replacement ? [...all, replacement] : all;
  return { ...assemblies, belt: { beltId: assemblies?.belt?.beltId ?? "standard", items, colors: assemblies?.belt?.colors } };
}
