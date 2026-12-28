import { createMemoryRecords } from './records-memory.mjs';
import { createMemoryRecordCache } from './cache-memory.mjs';
/** Author preview only. Directory selection is canceled because it has no native file grant. */
export function createMemoryFileStorage(storage) {
  return { get: async key => structuredClone(storage.get(key) ?? null), set: async (key, value) => { storage.set(key, structuredClone(value)); return null; },
    remove: async key => { storage.delete(key); return null; }, records: createMemoryRecords(), cache: createMemoryRecordCache(),
    locations: { get: async () => ({ data: { directory: '(author preview)', file: '', ready: true }, cache: { directory: '(author preview)', file: '', ready: true } }),
      choose: async () => ({ canceled: true }) } };
}
