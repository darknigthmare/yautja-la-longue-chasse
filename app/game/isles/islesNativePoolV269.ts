/** Bounded asynchronous native-painter ownership. A superseded or departed hunter can
 * finish decoding, but can never publish that obsolete painter back into the scene. */
export interface IslesDisposableNativeV269 { dispose(): void }

export function createIslesNativePoolV269<T extends IslesDisposableNativeV269>(limit: number) {
  // Nine admitted partner/peer painters plus the owner's one physical mask.
  const maximum = Math.max(1, Math.min(10, Math.floor(limit)));
  type Entry = {key: string; load: () => Promise<T>; value?: T; loading: boolean; failed: boolean};
  const entries = new Map<string, Entry>();
  let running = 0, closed = false, disposedCount = 0, completedCount = 0;
  const release = (value: T) => { value.dispose(); disposedCount++; };
  const pump = () => {
    if (closed) return;
    for (const [id, entry] of entries) {
      if (running >= maximum) break;
      if (entry.value || entry.loading || entry.failed) continue;
      entry.loading = true; running++;
      const key = entry.key, load = entry.load;
      void Promise.resolve().then(load).then(value => {
        completedCount++;
        if (closed || entries.get(id) !== entry || entry.key !== key) release(value);
        else entry.value = value;
      }, () => {
        if (entries.get(id) === entry && entry.key === key) entry.failed = true;
      }).finally(() => { entry.loading = false; running--; pump(); });
    }
  };
  return {
    ensure(id: string, key: string, load: () => Promise<T>): T | null {
      if (closed) return null;
      let entry = entries.get(id);
      if (!entry) {
        if (entries.size >= maximum) return null;
        entry = {key, load, loading: false, failed: false}; entries.set(id, entry);
      } else if (entry.key !== key) {
        if (entry.value) release(entry.value);
        entry.value = undefined; entry.key = key; entry.load = load; entry.failed = false;
      }
      pump();
      return entry.value ?? null;
    },
    remove(id: string) {
      const entry = entries.get(id);
      if (entry?.value) release(entry.value);
      entries.delete(id);
    },
    stats() { return {slots: entries.size, ready: [...entries.values()].filter(entry => !!entry.value).length,
      running, failed: [...entries.values()].filter(entry => entry.failed).length, maximum, completedCount, disposedCount}; },
    dispose() {
      if (closed) return;
      closed = true;
      for (const entry of entries.values()) if (entry.value) release(entry.value);
      entries.clear();
    },
  };
}
