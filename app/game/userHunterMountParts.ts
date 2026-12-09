import manifest from "./data/userHunterMountParts.json";

/** Source-space studies only: these parts never equip the hunter or activate a mounted rig. */
export interface UserHunterMountPart {
  readonly id: string;
  readonly variantId: string;
  readonly role: string;
  readonly kind: "complete-study" | "body" | "equipment";
  readonly name: string;
  readonly src: string;
  readonly width: number;
  readonly height: number;
  readonly pivot: { readonly x: number; readonly y: number };
  readonly pivotKind: "ground-contact" | "attachment-study";
  readonly artStatus: "generated-unvalidated";
  readonly fidelityNote: string;
}

const object = (value: unknown): value is Record<string, unknown> => !!value && typeof value === "object" && !Array.isArray(value);
const identifier = (value: unknown): value is string => typeof value === "string" && /^[a-z0-9][a-z0-9-]*$/.test(value);
const text = (value: unknown): value is string => typeof value === "string" && !!value.trim();
const finite = (value: unknown): value is number => typeof value === "number" && Number.isFinite(value);

/** Reject broken identities/geometry instead of showing another creature's fallback part. */
export function compileUserHunterMountParts(raw: unknown): readonly UserHunterMountPart[] {
  if (!object(raw) || raw.schemaVersion !== 1 || raw.playableMountedRig !== false || !Array.isArray(raw.parts)) return [];
  const occurrences = new Map<string, number>();
  for (const value of raw.parts) if (object(value) && identifier(value.id)) {
    occurrences.set(value.id, (occurrences.get(value.id) ?? 0) + 1);
  }
  const parts: UserHunterMountPart[] = [];
  for (const value of raw.parts) {
    if (!object(value) || !identifier(value.id) || occurrences.get(value.id) !== 1
      || !identifier(value.variantId) || !identifier(value.role) || value.id !== `${value.variantId}-${value.role}`
      || !["complete-study", "body", "equipment"].includes(String(value.kind))
      || value.src !== `/assets/user-variants/${value.variantId}/mount-parts/${value.role}.png`
      || !text(value.name) || !text(value.fidelityNote) || value.artStatus !== "generated-unvalidated"
      || !finite(value.width) || !Number.isInteger(value.width) || value.width < 1
      || !finite(value.height) || !Number.isInteger(value.height) || value.height < 1
      || !object(value.pivot) || !finite(value.pivot.x) || !finite(value.pivot.y)
      || value.pivot.x < 0 || value.pivot.y < 0 || value.pivot.x >= value.width || value.pivot.y >= value.height
      || value.pivotKind !== (value.kind === "equipment" ? "attachment-study" : "ground-contact")) continue;
    parts.push(Object.freeze({ ...value, pivot: Object.freeze({ ...value.pivot }) }) as unknown as UserHunterMountPart);
  }
  return Object.freeze(parts);
}

export const USER_HUNTER_MOUNT_PARTS = compileUserHunterMountParts(manifest);

export function userHunterMountParts(variantId: unknown, parts = USER_HUNTER_MOUNT_PARTS): readonly UserHunterMountPart[] {
  return typeof variantId === "string" ? parts.filter(part => part.variantId === variantId) : [];
}
