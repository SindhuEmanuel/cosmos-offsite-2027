// ---------------------------------------------------------------------------
// Mock backend for the COSMOS app.
// Everything the UI needs goes through the functions exported here, so this
// file can later be replaced by calls to a real API + database + WebSocket
// without touching the screens. Until then data lives in localStorage on the
// device (and syncs live between browser tabs via the "storage" event).
// ---------------------------------------------------------------------------
import { useSyncExternalStore } from 'react';
import { tursoConfigured } from './turso';
import * as sync from './sync';
export { getStatus as syncStatus, subscribeStatus } from './sync';

const KEY = 'cosmos-offsite-2027-v5';
const SESSION_KEY = 'cosmos-session-v1';
// Organiser password: set VITE_ADMIN_PASSWORD in .env.production (falls back to a dev default).
const ADMIN_PASSWORD = (import.meta.env.VITE_ADMIN_PASSWORD || 'admin123').trim();
export const TEAM_IDS = [1, 2, 3, 4];
// Guild identity: banner colour + emblem, shared by the wheel, leaderboard and kingdom screens.
export const GUILD_META = {
  1: { color: '#b3202f', dark: '#6e0f1a', emblem: '🐅', name: 'The Cholas', motto: 'Tigers of the Kaveri', hero: 'Raja Raja Chola I', seat: 'Thanjavur' },
  2: { color: '#2456a8', dark: '#12306b', emblem: '🐟', name: 'The Pandyas', motto: 'Lords of Madurai · Twin Fish', hero: 'Maaravarman Sundara Pandyan', seat: 'Madurai' },
  3: { color: '#1f7a45', dark: '#0f4a28', emblem: '🏹', name: 'The Cheras', motto: 'Lords of the Western Ghats · Bow', hero: 'Cheran Senguttuvan', seat: 'Vanchi' },
  4: { color: '#6b3a9c', dark: '#3d1f61', emblem: '🐂', name: 'The Pallavas', motto: 'Builders of Mamallapuram · Nandi', hero: 'Narasimhavarman I (Mamalla)', seat: 'Kanchipuram' },
};
// Honorifics from Tamil history. Kingdoms: Rajadhiraja (king of kings), Chakravarthi (emperor),
// Vendhar (crowned king), Mannan (king). Warriors: great Chola rulers.
export const RANK_TITLES = [
  { title: 'Rajadhiraja', meaning: 'King of Kings' },
  { title: 'Chakravarthi', meaning: 'Emperor' },
  { title: 'Vendhar', meaning: 'Crowned King' },
  { title: 'Mannan', meaning: 'King' },
];
export const WARRIOR_TITLES = ['Raja Raja', 'Rajendra', 'Karikala'];
// Kingdom leadership titles (Tamil: Maharaja and Thalapathy). Captain = Maharaja, vice captain = Thalapathy.
export const ROLE_META = {
  maharaja: { label: 'Maharaja', short: 'Captain', icon: '👑' },
  thalapathy: { label: 'Thalapathy', short: 'Vice captain', icon: '⚔️' },
};

const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
const H = 3600000, D = 24 * H;

// ---- seed data -------------------------------------------------------------
const ACTIVITY_LIBRARY =
  'Selfie with your kingdom|photo|g|20,XOXO Showdown|xo|i|15,Leader Selfie Pose|photo|i|10,Tic-Tac-Toe: Beat the Bot|xo|i|15,Kingdom Spirit Photo|photo|g|25,Name 3 Leadership Qualities|text|i|10,Kingdom Motto Challenge|text|g|20,Selfie at Your Desk|photo|i|10,XOXO Champion|xo|i|20,Coffee Break Selfie|photo|g|15,Pitch Your Idea in 1 Line|text|i|10,Group Jump Selfie|photo|g|25,XOXO Win Streak|xo|i|25,Thank a Colleague|text|i|10,Wacky Hat Selfie|photo|i|10,Kingdom Name Creation|text|g|15,Mentor Moment Selfie|photo|g|20,XOXO Quick Match|xo|i|10,Biggest Win This Week|text|i|10,Kingdom Cheer Photo|photo|g|20,Smile Challenge Selfie|photo|i|10,XOXO Master|xo|i|30,Value Statement|text|i|10,Walk & Talk Selfie|photo|g|15,Leadership Quote|text|i|10,Infosys Blue Outfit Selfie|photo|i|10,Kingdom Strategy Plan|text|g|25,XOXO Final Boss|xo|i|30,Celebration Selfie|photo|g|20,Feedback Hero|text|i|15';

const LIVE_ACTIVITIES = ['Kingdom Spirit Photo', 'Name 3 Leadership Qualities', 'Tic-Tac-Toe: Beat the Bot', 'Leadership Quote'];

function seed() {
  const now = Date.now();
  const tasks = [
    {
      id: 't1', code: 'Task 1', title: 'Complete the survey', type: 'survey', mode: 'Individual',
      desc: 'Share your pre-offsite leadership readiness. Takes about a minute.',
      points: 100, speedBonus: true, approval: false, status: 'live', core: true, closesAt: now + 5 * D,
      config: {},
    },
    {
      id: 't2', code: 'Task 2', title: 'Raise your travel request', type: 'confirm', mode: 'Individual',
      desc: 'Raise your travel request in the travel portal, then confirm it here with the request number.',
      points: 100, speedBonus: true, approval: false, status: 'live', core: true, closesAt: now + 7 * D,
      config: { fields: [{ key: 'ref', label: 'Travel request number', placeholder: 'e.g. TR-2027-04512' }] },
    },
    {
      id: 't3', code: 'Task 3', title: 'Block your ticket', type: 'confirm', mode: 'Individual',
      desc: 'Once your ticket is blocked, confirm the booking reference here.',
      points: 100, speedBonus: true, approval: false, status: 'live', core: true, closesAt: now + 9 * D,
      config: {
        fields: [
          { key: 'modeOfTravel', label: 'Mode of travel', options: ['Flight', 'Train', 'Road'] },
          { key: 'ref', label: 'PNR / booking reference', placeholder: 'e.g. 6XK9PL' },
        ],
      },
    },
    {
      id: 't4', code: 'Task 4', title: 'Spin the wheel to join a kingdom', type: 'spin', mode: 'Individual',
      desc: 'One spin places you in one of the four great Tamil kingdoms — Chola, Pandya, Chera or Pallava. Only one spin allowed.',
      points: 50, speedBonus: false, approval: false, status: 'live', core: true, closesAt: null, config: {},
    },
    ...ACTIVITY_LIBRARY.split(',').map((row, i) => {
      const [title, type, mode, pts] = row.split('|');
      return {
        id: 'a' + (i + 1), code: 'Task 5', title, type, mode: mode === 'g' ? 'Group' : 'Individual',
        desc: type === 'photo' ? 'Upload a photo for this challenge. The organisers review it before points are added.'
          : type === 'xo' ? 'Beat the bot at Tic-Tac-Toe to complete this challenge.'
          : 'Write a short answer. The organisers review it before points are added.',
        points: Number(pts), speedBonus: true, approval: type !== 'xo',
        status: LIVE_ACTIVITIES.includes(title) ? 'live' : 'draft', core: false, closesAt: null, config: {},
      };
    }),
  ];

  // Launch data: only the two built-in accounts. Everything else comes from real use.
  const users = [
    { id: 'admin', name: 'Cosmos Admin', email: 'admin@infosys.com', empId: 'ADMIN', nick: 'Admin', avatar: '🏛️', username: 'admin', password: ADMIN_PASSWORD, role: 'admin', teamRole: '', team: null, adjust: 0, createdAt: now, lastSeen: 0, verified: true },
    { id: 'u-demo', name: 'Demo Leader', email: 'demo.leader@infosys.com', empId: '1045829', nick: 'Demo', avatar: '👑', username: 'demo', password: 'demo', role: 'user', teamRole: '', team: null, adjust: 0, createdAt: now, lastSeen: 0, verified: true },
  ];

  const events = [];
  const messages = { 1: [], 2: [], 3: [], 4: [] };
  const feed = [
    { id: uid(), kind: 'info', text: 'The gates are open — registrations for COSMOS Offsite 2027 have begun.', at: now },
  ];

  return {
    v: 1,
    settings: {
      eventName: 'COSMOS Offsite 2027',
      tagline: 'Rise · Engage · Conquer',
      announcement: 'Hail, warriors! The glory of Kalinga awaits. Complete your missions, gather Glory for your kingdom and march on the Kalinga Fort — the swiftest earn a royal bonus.',
      emailDomain: 'infosys.com',
      teamsRevealed: true,
      unitName: 'Glory',
      fortName: 'Kalinga Fort',
      fortGoal: 2000,
      teamNames: { 1: 'The Cholas', 2: 'The Pandyas', 3: 'The Cheras', 4: 'The Pallavas' },
      eventEnd: new Date('2027-03-31T18:00:00').getTime(),
      speedTiers: [{ upTo: 10, pts: 50 }, { upTo: 25, pts: 30 }, { upTo: 50, pts: 15 }],
    },
    users, tasks, submissions: [], events, messages, feed, files: [], likes: {},
  };
}

// ---- store plumbing --------------------------------------------------------
function load() {
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) {
      const cached = JSON.parse(raw);
      if (!cached.settings || !cached.settings.speedTiers) cached.settings = { ...seed().settings, ...(cached.settings || {}) };
      return cached;
    }
  } catch { /* fall through */ }
  return seed();
}

let state = load();
let sessionId = localStorage.getItem(SESSION_KEY) || null;
const listeners = new Set();
const emit = () => listeners.forEach(l => l());

function save() {
  try {
    localStorage.setItem(KEY, JSON.stringify(state));
    return true;
  } catch {
    return false;
  }
}

function mutate(fn) {
  const next = structuredClone(state);
  const result = fn(next);
  const prev = state;
  state = next;
  if (!save()) {
    state = prev;
    throw new Error('Device storage is full. Ask an admin to remove old photos or files.');
  }
  emit();
  sync.push(() => state);
  return result;
}

// live sync across browser tabs (stand-in for the WebSocket in the design)
if (typeof window !== 'undefined') {
  window.addEventListener('storage', e => {
    if (e.key === KEY && e.newValue) { state = JSON.parse(e.newValue); emit(); }
  });
}

// Connect to the shared Turso database (if configured) before the first render.
export async function initStore() {
  if (!tursoConfigured()) return;
  const adopt = next => { state = next; save(); emit(); };
  const connectNow = async () => { const s = await sync.connect(state, seed); return s; };
  try { adopt(await connectNow()); sync.push(() => state); } catch (e) { console.warn('Shared database unreachable, running from local cache', e); }
  sync.startPolling(() => state, adopt, async () => { try { return await connectNow(); } catch { return null; } });
}

const subscribe = l => { listeners.add(l); return () => listeners.delete(l); };
const snapshot = () => state;
export function useDb() { return useSyncExternalStore(subscribe, snapshot); }
export const getDb = () => state;

const sessSubs = new Set();
export function useSessionUser() {
  const db = useDb();
  useSyncExternalStore(l => { sessSubs.add(l); return () => sessSubs.delete(l); }, () => sessionId);
  return db.users.find(u => u.id === sessionId) || null;
}
function setSession(id) {
  sessionId = id;
  if (id) localStorage.setItem(SESSION_KEY, id); else localStorage.removeItem(SESSION_KEY);
  sessSubs.forEach(l => l());
}

// ---- telemetry -------------------------------------------------------------
function track(db, userId, type, meta = {}) {
  db.events.push({ id: uid(), userId, type, at: Date.now(), meta });
  if (db.events.length > 3000) db.events.splice(0, db.events.length - 3000);
}
function feedPush(db, item) {
  db.feed.unshift({ id: uid(), at: Date.now(), ...item });
  if (db.feed.length > 300) db.feed.length = 300;
}
export function heartbeat(page) {
  if (!sessionId) return;
  mutate(db => {
    const u = db.users.find(x => x.id === sessionId);
    if (!u) return;
    u.lastSeen = Date.now();
    if (page) track(db, u.id, 'view', { page });
  });
}

// ---- derived data ----------------------------------------------------------
export function speedBonusFor(db, rank) {
  const tier = db.settings.speedTiers.find(t => rank <= t.upTo);
  return tier ? tier.pts : 0;
}
export function userPoints(db, userId) {
  const u = db.users.find(x => x.id === userId);
  const earned = db.submissions
    .filter(s => s.userId === userId && s.status === 'approved')
    .reduce((a, s) => a + s.points + s.bonus, 0);
  return earned + (u?.adjust || 0);
}
export function participants(db) { return db.users.filter(u => u.role === 'user'); }
export function individualRanking(db) {
  return participants(db)
    .map(u => ({ ...u, points: userPoints(db, u.id) }))
    .sort((a, b) => b.points - a.points || a.createdAt - b.createdAt);
}
export function teamLabel(db, id) {
  if (!id) return 'Not assigned';
  return db.settings.teamsRevealed ? db.settings.teamNames[id] : `Kingdom ${id}`;
}
export function teamRanking(db) {
  const ranked = individualRanking(db);
  const goal = Math.max(1, db.settings.fortGoal || 1);
  return TEAM_IDS.map(id => {
    const members = ranked.filter(u => u.team === id);
    const points = members.reduce((a, m) => a + m.points, 0);
    return {
      id, name: teamLabel(db, id), members, points, goal,
      progress: Math.min(1, points / goal), conquered: points >= goal,
      maharaja: members.find(m => m.teamRole === 'maharaja') || null,
      thalapathy: members.find(m => m.teamRole === 'thalapathy') || null,
    };
  }).sort((a, b) => b.points - a.points).map((t, i) => ({ ...t, rankTitle: RANK_TITLES[i] }));
}
export function submissionFor(db, userId, taskId) {
  // latest non-rejected submission wins; a rejected one can be retried
  const mine = db.submissions.filter(s => s.userId === userId && s.taskId === taskId);
  return mine.find(s => s.status !== 'rejected') || mine[mine.length - 1] || null;
}
export function taskState(db, userId, task) {
  const sub = submissionFor(db, userId, task.id);
  if (sub?.status === 'approved') return 'done';
  if (sub?.status === 'pending') return 'review';
  if (task.closesAt && Date.now() > task.closesAt) return 'closed';
  if (sub?.status === 'rejected') return 'retry';
  return 'open';
}
export function completionCount(db, taskId) {
  return db.submissions.filter(s => s.taskId === taskId && s.status !== 'rejected').length;
}
export function nameOf(db, userId) { return db.users.find(u => u.id === userId)?.name || 'Someone'; }
export function userById(db, userId) { return db.users.find(u => u.id === userId); }

// ---- auth ------------------------------------------------------------------
export function validateRegistration(db, f) {
  const errors = {};
  if (!f.name?.trim()) errors.name = 'Enter your full name';
  const email = f.email?.trim().toLowerCase() || '';
  if (!email) errors.email = 'Enter your email ID';
  else if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) errors.email = 'Enter a valid email ID';
  else if (db.users.some(u => (u.email || '').toLowerCase() === email)) errors.email = 'This email is already registered — sign in instead';
  // Employee ID is optional; when given it must be well-formed and unique
  const emp = f.empId?.trim() || '';
  if (emp) {
    if (!/^[A-Za-z0-9-]{4,12}$/.test(emp)) errors.empId = 'Employee ID should be 4–12 letters or digits';
    else if (db.users.some(u => (u.empId || '').toLowerCase() === emp.toLowerCase())) errors.empId = 'This employee ID is already registered';
  }
  return errors;
}
export function validateAccount(db, f) {
  const errors = {};
  if (!f.nick?.trim()) errors.nick = 'Choose a nickname';
  const un = f.username?.trim().toLowerCase() || '';
  if (!un) errors.username = 'Choose a username';
  else if (!/^[a-z0-9._]{3,20}$/.test(un)) errors.username = '3–20 characters: letters, numbers, . or _';
  else if (db.users.some(u => u.username === un)) errors.username = 'This username is taken';
  if (!f.password || f.password.length < 6) errors.password = 'Use at least 6 characters';
  if (!f.avatar) errors.avatar = 'Pick an avatar or upload a photo';
  return errors;
}
export function register(f) {
  const u = mutate(db => {
    const u = {
      id: 'u-' + uid(), name: f.name.trim(), email: f.email.trim().toLowerCase(), empId: (f.empId || '').trim(),
      nick: f.nick.trim(), avatar: f.avatar, username: f.username.trim().toLowerCase(), password: f.password,
      role: 'user', teamRole: '', team: null, adjust: 0, createdAt: Date.now(), lastSeen: Date.now(), verified: true,
    };
    db.users.push(u);
    track(db, u.id, 'register');
    track(db, u.id, 'login');
    feedPush(db, { kind: 'join', userId: u.id, text: 'joined COSMOS Offsite 2027' });
    return u;
  });
  setSession(u.id);
  return u;
}
export function checkCredentials(username, password) {
  const u = state.users.find(x => x.username === username.trim().toLowerCase() && x.password === password);
  return u || null;
}
export function startSession(userId) {
  mutate(db => {
    const u = db.users.find(x => x.id === userId);
    u.lastSeen = Date.now();
    track(db, userId, 'login', { role: u.role });
  });
  setSession(userId);
}
export function logout() {
  if (sessionId) mutate(db => { track(db, sessionId, 'logout'); });
  setSession(null);
}

// ---- participant actions ---------------------------------------------------
export function submitTask(userId, taskId, data) {
  return mutate(db => {
    const task = db.tasks.find(t => t.id === taskId);
    const user = db.users.find(u => u.id === userId);
    if (!task || task.status !== 'live') throw new Error('This task is not open right now.');
    if (task.closesAt && Date.now() > task.closesAt) throw new Error('This task has closed.');
    const existing = submissionFor(db, userId, taskId);
    if (existing && existing.status !== 'rejected') throw new Error('You have already submitted this task.');
    const rank = completionCount(db, taskId) + 1;
    const bonus = task.speedBonus ? speedBonusFor(db, rank) : 0;
    const sub = {
      id: uid(), taskId, userId, data, at: Date.now(), rank, bonus, points: task.points,
      status: task.approval ? 'pending' : 'approved', team: user.team,
    };
    db.submissions.push(sub);
    track(db, userId, 'submit', { taskId });
    if (!task.approval) feedPush(db, { kind: 'task', userId, text: `completed ${task.code} — ${task.title}` });
    return sub;
  });
}

export function spinForTeam(userId) {
  // balanced assignment: pick randomly among the kingdoms with the fewest members
  return mutate(db => {
    const user = db.users.find(u => u.id === userId);
    if (user.team) throw new Error('You have already spun the wheel.');
    const task = db.tasks.find(t => t.type === 'spin');
    const counts = TEAM_IDS.map(id => ({ id, n: db.users.filter(u => u.role === 'user' && u.team === id).length }));
    const min = Math.min(...counts.map(c => c.n));
    const pool = counts.filter(c => c.n === min);
    const team = pool[Math.floor(Math.random() * pool.length)].id;
    user.team = team;
    db.submissions.push({
      id: uid(), taskId: task.id, userId, data: { team }, at: Date.now(), rank: completionCount(db, task.id) + 1,
      bonus: 0, points: task.points, status: 'approved', team,
    });
    track(db, userId, 'spin', { team });
    feedPush(db, { kind: 'task', userId, text: 'joined a kingdom via the wheel' });
    return team;
  });
}

export function sendMessage(userId, text) {
  mutate(db => {
    const u = db.users.find(x => x.id === userId);
    if (!u.team) throw new Error('Join a kingdom first.');
    db.messages[u.team] = db.messages[u.team] || [];
    db.messages[u.team].push({ id: uid(), userId, text: text.trim().slice(0, 500), at: Date.now() });
    track(db, userId, 'chat');
  });
}

export function toggleLike(userId, subId) {
  mutate(db => {
    const arr = db.likes[subId] || (db.likes[subId] = []);
    const i = arr.indexOf(userId);
    if (i >= 0) arr.splice(i, 1); else arr.push(userId);
  });
}

export function updateProfile(userId, patch) {
  mutate(db => { Object.assign(db.users.find(u => u.id === userId), patch); });
}

// ---- admin actions ---------------------------------------------------------
export function reviewSubmission(subId, approve) {
  mutate(db => {
    const s = db.submissions.find(x => x.id === subId);
    s.status = approve ? 'approved' : 'rejected';
    s.reviewedAt = Date.now();
    const task = db.tasks.find(t => t.id === s.taskId);
    if (approve) {
      feedPush(db, { kind: s.data?.photo ? 'photo' : 'task', userId: s.userId, subId: s.id, text: `completed ${task.code} — ${task.title}` });
    }
  });
}
export function saveTask(task) {
  mutate(db => {
    const i = db.tasks.findIndex(t => t.id === task.id);
    if (i >= 0) db.tasks[i] = { ...db.tasks[i], ...task };
    else {
      db.tasks.push({ id: 'a' + uid(), code: 'Task 5', core: false, config: {}, ...task });
      if (task.status === 'live') feedPush(db, { kind: 'info', text: `New activity: ${task.title}` });
    }
  });
}
export function setTaskStatus(taskId, status) {
  mutate(db => {
    const t = db.tasks.find(x => x.id === taskId);
    const wasLive = t.status === 'live';
    t.status = status;
    if (status === 'live' && !wasLive && !t.core) feedPush(db, { kind: 'info', text: `New activity: ${t.title}` });
  });
}
export function deleteTask(taskId) { mutate(db => { db.tasks = db.tasks.filter(t => t.id !== taskId); }); }
export function saveSettings(patch) { mutate(db => { db.settings = { ...db.settings, ...patch }; }); }
export function setUserTeam(userId, team) {
  mutate(db => {
    const u = db.users.find(x => x.id === userId);
    if (u.team !== (team || null)) u.teamRole = '';
    u.team = team || null;
  });
}
// Make someone their kingdom's Maharaja (captain) or Thalapathy (vice captain). One of each per kingdom.
export function setTeamRole(userId, role) {
  mutate(db => {
    const u = db.users.find(x => x.id === userId);
    if (role && !u.team) throw new Error('Place this person in a kingdom first.');
    if (role) {
      db.users.forEach(o => { if (o.team === u.team && o.teamRole === role && o.id !== u.id) o.teamRole = ''; });
      // someone holding the other title must give it up
    }
    u.teamRole = role || '';
    if (role) feedPush(db, { kind: 'info', text: `${u.name} was named ${ROLE_META[role].label} of ${teamLabel(db, u.team)}` });
  });
}
export function adjustPoints(userId, delta, reason) {
  mutate(db => {
    const u = db.users.find(x => x.id === userId);
    u.adjust = (u.adjust || 0) + delta;
    track(db, 'admin', 'adjust', { userId, delta, reason });
  });
}
export function addFile(file) {
  mutate(db => {
    db.files.unshift({ id: uid(), at: Date.now(), ...file });
    feedPush(db, { kind: 'info', text: `New resource shared: ${file.name}` });
  });
}
export function removeFile(id) { mutate(db => { db.files = db.files.filter(f => f.id !== id); }); }
export function postAnnouncement(text) {
  mutate(db => {
    db.settings.announcement = text;
    feedPush(db, { kind: 'info', text: 'Announcement: ' + text });
  });
}
export function resetAll() {
  state = seed();
  save();
  setSession(null);
  emit();
  sync.push(() => state);
}
export function storageUsedKb() {
  try { return Math.round((localStorage.getItem(KEY) || '').length / 1024); } catch { return 0; }
}
