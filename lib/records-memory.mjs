/** Durable-record semantics for the SDK author host; production persists in host IndexedDB. */
export function createMemoryRecords() {
  const buckets = new Map(); let clock = 0;
  const id = value => { if (typeof value !== 'string' || !/^(?!__)[a-zA-Z0-9][a-zA-Z0-9._-]{0,63}$/u.test(value)) throw Error('record-key-invalid'); return value; };
  return {
    async get(bucket, key) { return structuredClone(buckets.get(id(bucket))?.get(id(key)) ?? null); },
    async list(bucket, { limit, before = Number.MAX_SAFE_INTEGER }) {
      if (!Number.isSafeInteger(limit) || limit < 1 || limit > 50) throw Error('record-limit-invalid');
      const rows = [...(buckets.get(id(bucket)) ?? [])].filter(([, value]) => value.revision < before).sort((a, b) => b[1].revision - a[1].revision);
      const items = rows.slice(0, limit).map(([key, { summary, revision }]) => ({ key, summary: structuredClone(summary), revision }));
      return { items, nextCursor: rows.length > limit ? items.at(-1).revision : null };
    },
    async set(bucket, key, value, summary, limits, expectedRevision) {
      id(bucket); id(key); const rows = buckets.get(bucket) ?? new Map(); const old = rows.get(key);
      if (expectedRevision !== undefined && expectedRevision !== (old?.revision ?? null)) throw Error('record-conflict');
      for (const field of ['maxEntries', 'maxBytes']) if (!Number.isSafeInteger(limits[field]) || limits[field] < 1) throw Error('record-limit-invalid');
      if (value === undefined) throw Error('record-value-invalid');
      const size = row => new TextEncoder().encode(JSON.stringify({ value: row.value, summary: row.summary ?? null })).byteLength;
      if (new TextEncoder().encode(JSON.stringify(summary ?? null)).byteLength > 2048) throw Error('record-summary-too-large');
      const next = { value, summary: summary ?? null, revision: clock + 1 };
      if (rows.size + (old ? 0 : 1) > limits.maxEntries || [...rows.values()].reduce((sum, row) => sum + size(row), 0) + size(next) - (old ? size(old) : 0) > limits.maxBytes) throw Error('record-storage-full');
      clock++; rows.set(key, structuredClone(next)); buckets.set(bucket, rows); return { revision: clock };
    },
    async remove(bucket, key, expectedRevision) {
      const rows = buckets.get(id(bucket)); const old = rows?.get(id(key));
      if (expectedRevision !== undefined && expectedRevision !== (old?.revision ?? null)) throw Error('record-conflict');
      rows?.delete(key); return null;
    },
  };
}
