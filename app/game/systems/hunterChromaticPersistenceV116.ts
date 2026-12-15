/**
 * V116: owner-bound, durable chromatic change. Rendering reads only an approved
 * save; the caller must update React state AFTER this operation confirms.
 */
import { normalizeHunterChromaticsV113, maskOriginForCustomizationV135,
  maskChromaticsForAppearanceV131,type HunterChromaticsV113 } from "../hunterChromaticsV113.ts";
import type { HunterAppearance, SaveGame } from "../types";
import type { SaveWriteFailure, SaveWriteResult, SaveWriteReconciliation } from "../save";

/** Keep a migrated mask primary in step with its shell pigment. An explicitly
 * different primary, secondary and engraving colours remain independent.
 */
export function applyBiomaskPigmentV116(
  appearance: HunterAppearance,
  chromatics: HunterChromaticsV113,
): HunterAppearance {
  const previous = normalizeHunterChromaticsV113(appearance.chromaticsV113).maskHex;
  const biomask = appearance.piecesV146?.biomask;
  const piecesV146 = previous && previous !== chromatics.maskHex && biomask?.primary === previous
    ? { ...appearance.piecesV146, biomask: { ...biomask, primary: chromatics.maskHex } }
    : appearance.piecesV146;
  // Origin is owner metadata, not a removable pigment. A neighbouring Forge
  // draft may already have preserved it while this chromatic draft still has
  // the old null default. Mask geometry and material gates remain unchanged.
  const maskOriginId = chromatics.maskOriginId ?? maskOriginForCustomizationV135(appearance);
  const combined = maskOriginId === chromatics.maskOriginId ? chromatics : { ...chromatics, maskOriginId };
  return { ...appearance, chromaticsV113: combined, piecesV146 };
}

export type HunterChromaticCommitV116 =
  | { readonly ok: true; readonly save: SaveGame; readonly recovered: boolean }
  | { readonly ok: false; readonly failure: SaveWriteFailure };

export function commitHunterChromaticsV116(input: {
  current: SaveGame;
  expectedOwnerCreatedAt: string;
  draft: HunterChromaticsV113;
  write: (next: SaveGame) => SaveWriteResult;
  reconcile: (attempt: SaveWriteResult, owner: string) => SaveWriteReconciliation;
}): HunterChromaticCommitV116 {
  const { current, expectedOwnerCreatedAt, draft, write, reconcile } = input;
  const refuse = (failure: SaveWriteFailure): HunterChromaticCommitV116 => ({ ok: false, failure });
  if (current.createdAt !== expectedOwnerCreatedAt) return refuse("save-conflict");
  const approved = normalizeHunterChromaticsV113(draft);
  // The caller may change colors, but cannot grant an Alpha/Samurai-only
  // biomask by forging draft.maskOriginId. Use the last durable owner record.
  approved.maskOriginId = maskOriginForCustomizationV135(current.appearance);
  // Validate class-restricted biomask material against CURRENT durable
  // owner and mask geometry, not a user-modified draft identity.
  // Contextual typing keeps "custom" a valid HunterPresetId instead of
  // widening the object literal to an arbitrary string (TS2322 in V137 CI).
  const candidateAppearance: SaveGame["appearance"] = {
    ...applyBiomaskPigmentV116(current.appearance, approved), presetId: "custom",
  };
  const safe=maskChromaticsForAppearanceV131(candidateAppearance);
  const next: SaveGame = {
    ...current,
    appearance:{...candidateAppearance,chromaticsV113:safe},
  };
  let attempt: SaveWriteResult;
  try { attempt = write(next); }
  catch { return refuse("write-failed"); }
  if (!attempt?.save || attempt.save.createdAt !== expectedOwnerCreatedAt) return refuse("save-conflict");
  if (attempt.persisted && !attempt.failure) return { ok: true, save: attempt.save, recovered: false };
  if (attempt.failure !== "write-failed") return refuse(attempt.failure ?? "write-failed");
  // Readback might fail after setItem succeeded. Only the existing receipt of
  // these exact bytes and owner can confirm an ambiguous original write.
  try {
    const recovered = reconcile(attempt, expectedOwnerCreatedAt);
    if (recovered.status === "confirmed" && recovered.save.createdAt === expectedOwnerCreatedAt)
      return { ok: true, save: recovered.save, recovered: true };
    return refuse(recovered.status === "refused" ? recovered.failure : "write-failed");
  } catch { return refuse("read-failed"); }
}
