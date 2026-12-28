/** Author/test cache port. Production uses the host's transactional IndexedDB store. */
export function createMemoryRecordCache() {
  const buckets = new Map();
  const checked = value => {
    if (typeof value !== 'string' || !/^(?!__)[a-zA-Z0-9][a-zA-Z0-9._-]{0,63}$/u.test(value)) throw Error('cache-key-invalid');
    return value;
  };
  return {
    async get(bucket, key) {
      const rows = buckets.get(checked(bucket)); const row = rows?.get(checked(key));
      if (!row || row.expiresAt <= Date.now()) return null;
      rows.delete(key); rows.set(key, row); return structuredClone(row.value);
    },
    async set(bucket, key, value, limits) {
      checked(bucket); checked(key);
      for (const name of ['maxEntries', 'maxBytes', 'expiresAt']) if (!Number.isSafeInteger(limits[name]) || limits[name] < 1) throw Error('cache-limit-invalid');
      const serialized = JSON.stringify(value); if (serialized === undefined) throw Error('cache-value-invalid');
      const bytes = new TextEncoder().encode(serialized).byteLength;
      const rows = buckets.get(bucket) ?? new Map(); const previous = rows.get(key);
      if (bytes > limits.maxBytes || limits.expiresAt <= Date.now() || limits.ifAbsent && previous?.expiresAt > Date.now()) return false;
      rows.delete(key); rows.set(key, { value: JSON.parse(serialized), bytes, expiresAt: limits.expiresAt });
      for (const [id, row] of rows) if (row.expiresAt <= Date.now()) rows.delete(id);
      let total = [...rows.values()].reduce((sum, row) => sum + row.bytes, 0);
      while (rows.size > limits.maxEntries || total > limits.maxBytes) { const id = rows.keys().next().value; total -= rows.get(id).bytes; rows.delete(id); }
      buckets.set(bucket, rows); return true;
    },
    async remove(bucket, key) { buckets.get(checked(bucket))?.delete(checked(key)); return null; },
  };
}
