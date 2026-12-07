import { Link } from 'react-router-dom';
import { Activity, CheckSquare, Download, Image as ImageIcon, LogIn, Users, UserCheck } from 'lucide-react';
import { Avatar, Button, Card, Stat } from '../../components/ui';
import { completionCount, participants, storageUsedKb, teamLabel, teamRanking, useDb } from '../../api/store';
import ShareResults from '../../components/ShareResults';
import { downloadCsv, fmt, timeAgo } from '../../lib/utils';

const DAY = 86400000;
const ONLINE_MS = 5 * 60000;

export default function Overview() {
  const db = useDb();
  const now = Date.now();
  const people = participants(db);
  const online = people.filter(u => now - u.lastSeen < ONLINE_MS);
  const pending = db.submissions.filter(s => s.status === 'pending').length;
  const teams = teamRanking(db);
  const live = db.tasks.filter(t => t.status === 'live');
  const spins = db.events.filter(e => e.type === 'spin').length;
  const photos = db.submissions.filter(s => s.data?.photo).length;
  const unassigned = people.filter(u => !u.team).length;

  // logins for the last 7 days
  const days = Array.from({ length: 7 }, (_, i) => {
    const start = new Date(now - (6 - i) * DAY); start.setHours(0, 0, 0, 0);
    const end = start.getTime() + DAY;
    const users = new Set(db.events.filter(e => e.type === 'login' && e.at >= start.getTime() && e.at < end).map(e => e.userId));
    return { label: start.toLocaleDateString([], { weekday: 'short' }), n: users.size };
  });
  const maxDay = Math.max(1, ...days.map(d => d.n));

  const screens = {};
  db.events.filter(e => e.type === 'view').forEach(e => { screens[e.meta.page] = (screens[e.meta.page] || 0) + 1; });
  const topScreens = Object.entries(screens).sort((a, b) => b[1] - a[1]).slice(0, 5);
  const maxScreen = Math.max(1, ...topScreens.map(s => s[1]));

  const exportCsv = () => {
    downloadCsv('cosmos-telemetry.csv', [
      ['Name', 'Email', 'Employee ID', 'Team', 'Registered', 'Last seen', 'Logins', 'Tasks submitted'],
      ...people.map(u => [
        u.name, u.email, u.empId, u.team ? teamLabel(db, u.team) : '', new Date(u.createdAt).toISOString(),
        u.lastSeen ? new Date(u.lastSeen).toISOString() : '',
        db.events.filter(e => e.userId === u.id && e.type === 'login').length,
        db.submissions.filter(s => s.userId === u.id).length,
      ]),
    ]);
  };

  return (
    <div className="stack">
      <div className="between wrap">
        <div className="page-head" style={{ marginBottom: 0 }}>
          <h1>Overview</h1>
          <p>Live view of registrations, usage and task completion.</p>
        </div>
        <Button variant="secondary" icon={Download} onClick={exportCsv}>Export CSV</Button>
      </div>

      <ShareResults />

      {pending > 0 && (
        <div className="notice">
          <CheckSquare size={20} />
          <div className="grow"><b>{pending} submission{pending > 1 ? 's' : ''} waiting for review</b></div>
          <Link to="/admin/approvals"><Button size="sm">Review now</Button></Link>
        </div>
      )}

      <div className="grid-stats">
        <Stat label="Registered" value={people.length} sub={`${unassigned} not in a kingdom`} icon={Users} />
        <Stat label="Online now" value={online.length} sub="Active in last 5 min" icon={UserCheck} tone="green" />
        <Stat label="Logins (7 days)" value={days.reduce((a, d) => a + d.n, 0)} sub="Unique users per day" icon={LogIn} />
        <Stat label="Photos uploaded" value={photos} sub={`${fmt(storageUsedKb())} KB used on device`} icon={ImageIcon} tone="amber" />
      </div>

      <div className="grid-2 wide-left">
        <Card title="Daily active users" subtitle="Unique participants who signed in">
          <div className="cols" role="img" aria-label="Daily active users, last 7 days">
            {days.map((d, i) => (
              <div className="col" key={i}>
                <b>{d.n}</b>
                <div className="col-bar" style={{ height: (d.n / maxDay) * 100 + '%' }} />
                <small>{d.label}</small>
              </div>
            ))}
          </div>
        </Card>
        <Card title="Online now" subtitle={`${online.length} participant${online.length === 1 ? '' : 's'}`}>
          <div className="list">
            {online.slice(0, 6).map(u => (
              <div key={u.id} className="list-row"><Avatar user={u} size={34} /><div className="grow small"><b>{u.name}</b><div className="tiny muted">{u.team ? teamLabel(db, u.team) : 'No team'}</div></div><span className="dot dot-green" /></div>
            ))}
            {online.length === 0 && <p className="muted small">No one is online right now.</p>}
          </div>
        </Card>
      </div>

      <div className="grid-2">
        <Card title="Task completion" subtitle={`${people.length} participants`}>
          <div className="bars">
            {live.map(t => {
              const done = db.submissions.filter(s => s.taskId === t.id && s.status === 'approved').length;
              const wait = db.submissions.filter(s => s.taskId === t.id && s.status === 'pending').length;
              return (
                <div className="bar-row" key={t.id}>
                  <span className="truncate" title={t.title}>{t.code}: {t.title}</span>
                  <div className="bar-track">
                    <div className="bar-fill" style={{ width: (done / Math.max(1, people.length)) * 100 + '%' }} />
                    <div className="bar-fill pending" style={{ width: (wait / Math.max(1, people.length)) * 100 + '%' }} />
                  </div>
                  <b>{Math.round(((done) / Math.max(1, people.length)) * 100)}%</b>
                </div>
              );
            })}
          </div>
          <div className="tiny muted mt-12">Crimson = approved · Amber = awaiting review</div>
        </Card>

        <Card title="Kingdoms" subtitle={`${spins} wheel spins logged`}>
          <div className="bars">
            {teams.map(t => (
              <div className="bar-row" key={t.id} style={{ gridTemplateColumns: '70px 1fr 70px' }}>
                <span>{teamLabel(db, t.id)}</span>
                <div className="bar-track"><div className="bar-fill" style={{ width: (t.members.length / Math.max(1, people.length - unassigned)) * 100 + '%' }} /></div>
                <b>{t.members.length} · {fmt(t.points)}</b>
              </div>
            ))}
          </div>
          <div className="tiny muted mt-12">Members · total Glory</div>
        </Card>
      </div>

      <div className="grid-2">
        <Card title="Most used screens" action={<Activity size={18} className="muted" />}>
          <div className="bars">
            {topScreens.length === 0 && <p className="muted small">Usage data appears once participants start using the app.</p>}
            {topScreens.map(([p, n]) => (
              <div className="bar-row" key={p}>
                <span className="truncate">{p === '/' ? 'Home' : p.replace('/', '')}</span>
                <div className="bar-track"><div className="bar-fill" style={{ width: (n / maxScreen) * 100 + '%' }} /></div>
                <b>{n}</b>
              </div>
            ))}
          </div>
        </Card>
        <Card title="Recent activity">
          <div className="list">
            {db.feed.slice(0, 5).map(f => (
              <div className="list-row" key={f.id}><div className="grow small">{f.text}<div className="tiny muted">{timeAgo(f.at)}</div></div></div>
            ))}
          </div>
        </Card>
      </div>
    </div>
  );
}
