import type { SaveGame } from "../types";

/** Native save validation returns fresh nested objects. A programme-only write
 * must not restart an admitted HuntCanvas whose dependencies are unchanged.
 * Share a field only when its confirmed value is exactly the same JSON value;
 * normalization changes and a replacement campaign always keep the saved value. */
export function retainUnchangedSaveReferencesV276(previous: SaveGame, confirmed: SaveGame): SaveGame {
  if (previous.createdAt !== confirmed.createdAt) return confirmed;
  const shared = { ...confirmed };
  for (const key of Object.keys(confirmed) as (keyof SaveGame)[]) {
    const before = previous[key], after = confirmed[key];
    if (before && after && typeof before === "object" && typeof after === "object" &&
        JSON.stringify(before) === JSON.stringify(after)) Object.assign(shared, { [key]: before });
  }
  return shared;
}
