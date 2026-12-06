/** Storage ownership for the standalone RTS. Campaign ownership remains in
 * its own stores. Raw checkpoints are never rewritten during inspection. */
export interface RtsCheckpointStorageV238 {
  readonly length: number;
  key(index: number): string | null;
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
}
export type RtsCheckpointLockV238 = <T>(name: string, work: () => T) => Promise<T>;
export type RtsCheckpointIssueV238 = "none" | "occupied" | "invalid" | "conflict" | "unavailable" | "no-lock" | "superseded";
export interface RtsCheckpointSlotV238 { key: string; raw: string }
export interface RtsCheckpointViewV238 {
  slot: RtsCheckpointSlotV238 | null;
  readable: boolean;
  canWrite: boolean;
  automatic: boolean;
  issue: RtsCheckpointIssueV238;
}
export interface RtsCheckpointWriteV238 {
  saved: boolean; issue: RtsCheckpointIssueV238; archivedKey?: string;
}

/** An exclusive browser lock serializes cooperating tabs. The raw comparison
 * additionally rejects a tab that has not loaded the current checkpoint.
 * Without a lock, export remains available but local writes are disabled. */
export function createRtsCheckpointStoreV238<T>(options: {
  storage: RtsCheckpointStorageV238;
  key: string;
  previousKeys: readonly string[];
  decode: (raw: string) => T | null;
  lock?: RtsCheckpointLockV238;
  archiveId: () => string;
}) {
  const { storage, key, decode, lock } = options;
  const archivePrefix = `${key}.archive.`;
  const archivePrefixes = [...new Set([key, ...options.previousKeys])].map(candidate => `${candidate}.archive.`);
  let expectedPrimary: string | null = null;
  let expectedSource: RtsCheckpointSlotV238 | null = null;
  let armed = false, generation = 0;
  let issue: RtsCheckpointIssueV238 = "none";
  const decoded = (raw: string): T | null => { try { return decode(raw); } catch { return null; } };
  function latest(): RtsCheckpointSlotV238 | null {
    for (const candidate of [key, ...options.previousKeys]) {
      const raw = storage.getItem(candidate);
      if (raw !== null) return { key: candidate, raw };
    }
    return null;
  }
  function matches() {
    return storage.getItem(key) === expectedPrimary &&
      (expectedPrimary !== null || (expectedSource ? storage.getItem(expectedSource.key) === expectedSource.raw : latest() === null));
  }
  function begin() {
    generation++;
    try {
      expectedPrimary = storage.getItem(key); expectedSource = latest();
      armed = expectedSource === null;
      issue = !expectedSource ? "none" : decoded(expectedSource.raw) === null ? "invalid" : "occupied";
    } catch { armed = false; issue = "unavailable"; }
  }
  function inspect(): RtsCheckpointViewV238 {
    try {
      const slot = latest();
      const readable = !!slot && decoded(slot.raw) !== null;
      if (!matches()) { armed = false; issue = "conflict"; }
      else if (slot && !readable && issue !== "conflict") { armed = false; issue = "invalid"; }
      return { slot, readable, canWrite: !!lock, automatic: armed && !!lock, issue: !lock && issue === "none" ? "no-lock" : issue };
    } catch { armed = false; issue = "unavailable"; return { slot: null, readable: false, canWrite: false, automatic: false, issue }; }
  }
  function resume(): T | null {
    generation++;
    try {
      const primary = storage.getItem(key), slot = latest();
      const value = slot ? decoded(slot.raw) : null;
      if (value === null) { armed = false; issue = slot ? "invalid" : "none"; return null; }
      // Re-read after decoding; a change observed while loading must not be
      // accepted as the baseline for the state that was just decoded.
      if (storage.getItem(key) !== primary || storage.getItem(slot!.key) !== slot!.raw) {
        armed = false; issue = "conflict"; return null;
      }
      expectedPrimary = primary; expectedSource = slot; armed = true; issue = "none";
      return value;
    } catch { armed = false; issue = "unavailable"; return null; }
  }
  async function write(raw: string, replace = false): Promise<RtsCheckpointWriteV238> {
    if (decoded(raw) === null) return { saved: false, issue: "invalid" };
    if (!lock) { issue = "no-lock"; return { saved: false, issue }; }
    const requestedGeneration = generation;
    try {
      return await lock(`yautja-checkpoint:${key}`, () => {
        if (generation !== requestedGeneration) return { saved: false, issue: "superseded" } as RtsCheckpointWriteV238;
        if (!replace && !matches()) { armed = false; issue = "conflict"; return { saved: false, issue }; }
        if (!replace && !armed) return { saved: false, issue: issue === "none" ? "occupied" : issue };
        let archivedKey: string | undefined;
        const current = storage.getItem(key);
        if (replace && current !== null && current !== raw) {
          const suffix = options.archiveId();
          if (!/^[\w.-]{1,120}$/.test(suffix)) throw new Error("Invalid archive identity");
          archivedKey = archivePrefix + suffix;
          const previousArchive = storage.getItem(archivedKey);
          if (previousArchive !== null && previousArchive !== current) throw new Error("Archive collision");
          storage.setItem(archivedKey, current);
          if (storage.getItem(archivedKey) !== current) throw new Error("Archive could not be verified");
        }
        // Prior legacy slots are untouched. For replacement, the current slot
        // has already been archived byte-for-byte before this write occurs.
        storage.setItem(key, raw);
        if (storage.getItem(key) !== raw) { armed = false; issue = "conflict"; return { saved: false, issue, archivedKey }; }
        expectedPrimary = raw; expectedSource = { key, raw }; armed = true; issue = "none";
        return { saved: true, issue, archivedKey };
      });
    } catch { armed = false; issue = "unavailable"; return { saved: false, issue }; }
  }
  function archives(): RtsCheckpointSlotV238[] {
    const items: RtsCheckpointSlotV238[] = [];
    try {
      for (let index = 0; index < storage.length; index++) {
        const candidate = storage.key(index);
        if (!candidate || !archivePrefixes.some(prefix => candidate.startsWith(prefix))) continue;
        const raw = storage.getItem(candidate);
        if (raw !== null) items.push({ key: candidate, raw });
      }
    } catch { /* Export any entries already read; never remove a checkpoint. */ }
    return items.sort((a, b) => b.key.split(".archive.").at(-1)!.localeCompare(a.key.split(".archive.").at(-1)!) || b.key.localeCompare(a.key));
  }
  begin();
  return { inspect, resume, write, archives, startNew: begin };
}
