import type {WorldHead, WorldRecord} from './worldMemory';

/** Where worlds sleep. Each one is a separate row, read only on arrival: a thousand visited worlds cost
 * no more to load than one. Its own database: the slots of the expedition and the campaign never share it. */
export type WorldShelf = {
  read(id: string): Promise<unknown>;
  write(id: string, record: WorldRecord, head: WorldHead): Promise<void>;
  heads(): Promise<WorldHead[]>;
};
const DATABASE = 'yautja.spee.mondes';

async function run<T>(mode: IDBTransactionMode, work: (tx: IDBTransaction) => IDBRequest<T>): Promise<T> {
  const db = await new Promise<IDBDatabase>((resolve, reject) => {
    const request = indexedDB.open(DATABASE, 1);
    request.onupgradeneeded = () => { request.result.createObjectStore('worlds'); request.result.createObjectStore('heads'); };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
    request.onblocked = () => reject(new Error('blocked'));
  });
  try {
    return await new Promise<T>((resolve, reject) => {
      const tx = db.transaction(['worlds', 'heads'], mode), request = work(tx);
      tx.oncomplete = () => resolve(request.result);
      tx.onabort = () => reject(tx.error);
    });
  } finally { db.close(); }
}

export function browserShelf(): WorldShelf | null {
  if (typeof indexedDB === 'undefined') return null;
  return {
    read: id => run('readonly', tx => tx.objectStore('worlds').get(id)),
    // One transaction: the log of the hunter never names a world whose record was not written.
    write: async (id, record, head) => { await run('readwrite', tx => { tx.objectStore('worlds').put(record, id); return tx.objectStore('heads').put(head, id); }); },
    heads: () => run('readonly', tx => tx.objectStore('heads').getAll()),
  };
}
/** The same shelf without a browser. */
export function memoryShelf(rows = new Map<string, {record: unknown; head: WorldHead}>()): WorldShelf {
  return {
    read: async id => structuredClone(rows.get(id)?.record),
    write: async (id, record, head) => { rows.set(id, structuredClone({record, head})); },
    heads: async () => [...rows.values()].map(r => structuredClone(r.head)),
  };
}
