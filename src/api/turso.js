// ---------------------------------------------------------------------------
// Turso (cloud SQLite) sync for the COSMOS app.
// Talks to Turso over its HTTP API (Hrana "pipeline"), so there is no native
// plugin and it works the same in the browser, Android and iOS.
//
// Every collection is a table (id, json, seq, deleted). `seq` is a database-wide
// increasing counter, so each phone only downloads rows that changed since the
// last time it asked. Config comes from VITE_TURSO_URL / VITE_TURSO_TOKEN.
// With no config the app simply keeps working on local storage.
// ---------------------------------------------------------------------------

const RAW_URL = (import.meta.env.VITE_TURSO_URL || '').trim();
const TOKEN = (import.meta.env.VITE_TURSO_TOKEN || '').trim();
const ENDPOINT = RAW_URL ? RAW_URL.replace(/^libsql:\/\//, 'https://').replace(/\/+$/, '') + '/v2/pipeline' : '';

export const tursoConfigured = () => Boolean(ENDPOINT && TOKEN);

// logical collection -> table
export const TABLES = ['users', 'tasks', 'submissions', 'events', 'messages', 'feed', 'files', 'kv'];

const arg = v => {
  if (v === null || v === undefined) return { type: 'null' };
  if (typeof v === 'number') return { type: 'integer', value: String(Math.trunc(v)) };
  return { type: 'text', value: String(v) };
};
const cell = c => (c && c.type !== 'null' ? c.value : null);

// Run statements in order on one connection. Returns an array of row-objects arrays.
export async function run(stmts, { timeout = 15000 } = {}) {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), timeout);
  try {
    const res = await fetch(ENDPOINT, {
      method: 'POST',
      headers: { Authorization: `Bearer ${TOKEN}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        requests: [
          ...stmts.map(s => ({ type: 'execute', stmt: { sql: s.sql, args: (s.args || []).map(arg) } })),
          { type: 'close' },
        ],
      }),
      signal: ctrl.signal,
    });
    if (!res.ok) throw new Error(`Turso HTTP ${res.status}`);
    const body = await res.json();
    return stmts.map((_, i) => {
      const r = body.results[i];
      if (!r || r.type !== 'ok') throw new Error(r?.error?.message || 'Turso query failed');
      const { cols, rows, affected_row_count: affected } = r.response.result;
      const out = rows.map(row => Object.fromEntries(row.map((c, j) => [cols[j].name, cell(c)])));
      out.affected = affected;
      return out;
    });
  } finally { clearTimeout(timer); }
}

export async function ensureSchema() {
  const stmts = [];
  for (const t of TABLES) {
    stmts.push({ sql: `CREATE TABLE IF NOT EXISTS ${t} (id TEXT PRIMARY KEY, json TEXT NOT NULL, seq INTEGER NOT NULL DEFAULT 0, deleted INTEGER NOT NULL DEFAULT 0)` });
    stmts.push({ sql: `CREATE INDEX IF NOT EXISTS ${t}_seq ON ${t} (seq)` });
  }
  await run(stmts);
}

const NEXT = t => `(SELECT COALESCE(MAX(seq), 0) + 1 FROM ${t})`;
export const upsertSql = (t, id, json) => ({
  sql: `INSERT INTO ${t} (id, json, seq, deleted) VALUES (?, ?, ${NEXT(t)}, 0) ON CONFLICT(id) DO UPDATE SET json = excluded.json, seq = ${NEXT(t)}, deleted = 0`,
  args: [id, json],
});
export const deleteSql = (t, id) => ({ sql: `UPDATE ${t} SET deleted = 1, seq = ${NEXT(t)} WHERE id = ?`, args: [id] });

// Atomic "am I the first?" marker so only one phone seeds the demo data.
export async function claimSeed() {
  const [r] = await run([{ sql: "INSERT OR IGNORE INTO kv (id, json, seq, deleted) VALUES ('seeded', ?, 1, 0)", args: [JSON.stringify({ at: Date.now() })] }]);
  return r.affected === 1;
}

// Fetch every row changed after `since[t]`. Returns { rows: {t: [{id,json,deleted,seq}]}, since }.
export async function pull(since) {
  const results = await run(TABLES.map(t => ({
    sql: `SELECT id, json, seq, deleted FROM ${t} WHERE seq > ? ORDER BY seq`, args: [since[t] || 0],
  })));
  const rows = {}; const next = { ...since };
  TABLES.forEach((t, i) => {
    rows[t] = results[i].map(r => ({ id: r.id, json: r.json, deleted: Number(r.deleted) === 1 }));
    for (const r of results[i]) next[t] = Math.max(next[t] || 0, Number(r.seq));
  });
  return { rows, since: next };
}
