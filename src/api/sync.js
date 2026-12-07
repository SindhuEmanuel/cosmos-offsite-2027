// Keeps the in-memory store and the shared Turso database in step.
// store.js stays synchronous; this module pushes changed rows after each
// mutation and pulls rows changed by other phones every few seconds.
import * as T from './turso';

const ARRAYS = ['users', 'tasks', 'submissions', 'events', 'feed', 'files'];
const KV_KEYS = ['settings', 'likes'];
const POLL_MS = 4000;
const CHUNK = 60;

let last = {};            // table -> Map(id -> json) as known by the database
let since = {};           // table -> highest seq pulled
let connected = false;
let queue = Promise.resolve();
let pollTimer = null;

// ---- status (for a small "live / offline" pill) ----
let status = T.tursoConfigured() ? 'connecting' : 'local';
const subs = new Set();
const setStatus = s => { if (s !== status) { status = s; subs.forEach(f => f()); } };
export const subscribeStatus = f => { subs.add(f); return () => subs.delete(f); };
export const getStatus = () => status;

// ---- state <-> rows ----
function rowsOf(state) {
  const out = {};
  for (const t of ARRAYS) out[t] = (state[t] || []).map(x => [x.id, JSON.stringify(x)]);
  out.messages = Object.entries(state.messages || {}).flatMap(([team, list]) => list.map(m => [m.id, JSON.stringify({ ...m, team: Number(team) })]));
  out.kv = KV_KEYS.map(k => [k, JSON.stringify(state[k] ?? {})]);
  return out;
}

function setItem(state, t, id, item) {
  if (t === 'kv') { if (item && KV_KEYS.includes(id)) state[id] = item; return; }
  if (t === 'messages') {
    for (const list of Object.values(state.messages)) { const i = list.findIndex(m => m.id === id); if (i >= 0) list.splice(i, 1); }
    if (item) { const { team, ...m } = item; (state.messages[team] = state.messages[team] || []).push(m); }
    return;
  }
  const arr = state[t]; const i = arr.findIndex(x => x.id === id);
  if (item) { if (i >= 0) arr[i] = item; else arr.push(item); } else if (i >= 0) arr.splice(i, 1);
}

function localJson(state, t, id) {
  if (t === 'kv') return KV_KEYS.includes(id) ? JSON.stringify(state[id] ?? {}) : null;
  if (t === 'messages') {
    for (const [team, list] of Object.entries(state.messages)) { const m = list.find(x => x.id === id); if (m) return JSON.stringify({ ...m, team: Number(team) }); }
    return null;
  }
  const x = state[t].find(y => y.id === id);
  return x ? JSON.stringify(x) : null;
}

function tidy(state) {
  state.users.sort((a, b) => a.createdAt - b.createdAt);
  state.submissions.sort((a, b) => a.at - b.at);
  state.events.sort((a, b) => a.at - b.at);
  state.feed.sort((a, b) => b.at - a.at);
  state.files.sort((a, b) => b.at - a.at);
  for (const list of Object.values(state.messages)) list.sort((a, b) => a.at - b.at);
}

// Apply pulled rows onto `state` (mutates). Rows with unsent local edits are skipped.
function applyRows(state, rows) {
  let changed = false;
  for (const t of T.TABLES) {
    const known = (last[t] = last[t] || new Map());
    for (const r of rows[t] || []) {
      if (t === 'kv' && r.id === 'seeded') continue;
      const mine = localJson(state, t, r.id);
      // an untouched empty default ({}) for a setting we've never seen is NOT a local edit
      const untouchedDefault = t === 'kv' && mine === '{}' && !known.has(r.id);
      const dirty = !untouchedDefault && mine !== (known.get(r.id) ?? null);
      if (dirty) continue;                       // our push will overwrite it
      if (r.deleted) { if (mine !== null) { setItem(state, t, r.id, null); changed = true; } known.delete(r.id); }
      else { if (mine !== r.json) { setItem(state, t, r.id, JSON.parse(r.json)); changed = true; } known.set(r.id, r.json); }
    }
  }
  if (changed) tidy(state);
  return changed;
}

// ---- push ----
function diff(state) {
  const stmts = []; const apply = [];
  const rows = rowsOf(state);
  for (const t of T.TABLES) {
    const known = last[t] || new Map();
    const now = new Map(rows[t]);
    for (const [id, json] of now) if (known.get(id) !== json && !(t === 'kv' && json === '{}' && !known.has(id))) { stmts.push(T.upsertSql(t, id, json)); apply.push(() => (last[t] = last[t] || new Map()).set(id, json)); }
    if (t !== 'kv') for (const id of known.keys()) if (!now.has(id)) { stmts.push(T.deleteSql(t, id)); apply.push(() => last[t].delete(id)); }
  }
  return { stmts, apply };
}

export function push(getState) {
  if (!connected) return Promise.resolve();
  queue = queue.then(async () => {
    const { stmts, apply } = diff(getState());
    if (!stmts.length) return;
    for (let i = 0; i < stmts.length; i += CHUNK) await T.run(stmts.slice(i, i + CHUNK));
    apply.forEach(f => f());
    setStatus('live');
  }).catch(e => { console.warn('Sync push failed, will retry', e); setStatus('offline'); });
  return queue;
}

// ---- connect + poll ----
// Returns the shared state (seeding the database if this is its very first use).
export async function connect(localState, makeSeed) {
  await T.ensureSchema();
  last = {}; since = {};
  const iAmFirst = await T.claimSeed();
  if (iAmFirst) {
    const seeded = makeSeed();
    connected = true;
    const { stmts, apply } = diff(seeded);
    for (let i = 0; i < stmts.length; i += CHUNK) await T.run(stmts.slice(i, i + CHUNK));
    apply.forEach(f => f());
    const p = await T.pull(since); since = p.since;
    setStatus('live');
    return seeded;
  }
  const { rows, since: s } = await T.pull({});
  since = s;
  const state = { v: 1, settings: {}, users: [], tasks: [], submissions: [], events: [], messages: {}, feed: [], files: [], likes: {} };
  applyRows(state, rows);
  // fill any settings the shared copy is missing (e.g. a damaged or older row) from the defaults
  state.settings = { ...makeSeed().settings, ...(state.settings || {}) };
  if (!state.users.length) {                       // first phone crashed before finishing the seed
    const seeded = makeSeed(); connected = true; last = {};
    const d = diff(seeded);
    for (let i = 0; i < d.stmts.length; i += CHUNK) await T.run(d.stmts.slice(i, i + CHUNK));
    d.apply.forEach(f => f()); setStatus('live');
    return seeded;
  }
  connected = true;
  setStatus('live');
  return state;
}

// Starts polling. onChange(applyFn) is called with a function that applies remote rows to a state clone.
export function startPolling(getState, onNewState, reconnect) {
  if (pollTimer) return;
  const tick = async () => {
    if (document.hidden) return;
    try {
      if (!connected) { const s = await reconnect(); if (s) onNewState(s); return; }
      await queue;
      const { rows, since: s } = await T.pull(since);
      const any = T.TABLES.some(t => rows[t].length);
      since = s;
      if (any) {
        const next = structuredClone(getState());
        if (applyRows(next, rows)) onNewState(next);
      }
      setStatus('live');
    } catch (e) { setStatus('offline'); }
  };
  pollTimer = setInterval(tick, POLL_MS);
  document.addEventListener('visibilitychange', () => { if (!document.hidden) tick(); });
}
export const markDisconnected = () => { connected = false; };
