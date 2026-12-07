import { useState } from 'react';
import { Download, Search } from 'lucide-react';
import { Avatar, Badge, Button, Card, Field, Modal, useToast } from '../../components/ui';
import { adjustPoints, individualRanking, teamLabel, useDb } from '../../api/store';
import { downloadCsv, fmt, timeAgo } from '../../lib/utils';

export default function People() {
  const db = useDb();
  const toast = useToast();
  const [q, setQ] = useState('');
  const [adj, setAdj] = useState(null);
  const [delta, setDelta] = useState('');
  const [reason, setReason] = useState('');
  const all = individualRanking(db);
  const list = all.filter(u => `${u.name} ${u.email} ${u.empId} ${u.nick}`.toLowerCase().includes(q.toLowerCase()));

  const exportCsv = () => downloadCsv('cosmos-participants.csv', [
    ['Rank', 'Name', 'Nickname', 'Email', 'Employee ID', 'Team', 'Glory', 'Registered'],
    ...all.map((u, i) => [i + 1, u.name, u.nick, u.email, u.empId, u.team ? teamLabel(db, u.team) : '', u.points, new Date(u.createdAt).toISOString()]),
  ]);

  const apply = () => {
    const n = Number(delta);
    if (!n || !reason.trim()) return toast('Enter a non-zero amount and a reason', 'error');
    adjustPoints(adj.id, n, reason.trim());
    toast(`${n > 0 ? '+' : ''}${n} Glory applied to ${adj.nick}`);
    setAdj(null); setDelta(''); setReason('');
  };

  return (
    <div className="stack">
      <div className="page-head"><h1>Participants</h1><p>{all.length} registered participants.</p></div>
      <div className="toolbar">
        <label className="search"><Search size={18} className="muted" /><input value={q} onChange={e => setQ(e.target.value)} placeholder="Search name, email or employee ID" aria-label="Search participants" /></label>
        <Button variant="secondary" icon={Download} onClick={exportCsv}>Export CSV</Button>
      </div>
      <Card className="card-flush">
        <div className="table-wrap" style={{ margin: 0, padding: 0 }}>
          <table className="table">
            <thead><tr><th>#</th><th>Participant</th><th>Emp ID</th><th>Team</th><th>Glory</th><th>Last seen</th><th></th></tr></thead>
            <tbody>
              {list.map(u => (
                <tr key={u.id}>
                  <td>{all.indexOf(u) + 1}</td>
                  <td><div className="row"><Avatar user={u} size={34} /><div><b>{u.name}</b><div className="tiny muted">{u.email}</div></div></div></td>
                  <td>{u.empId}</td>
                  <td>{u.team ? <Badge tone="blue">{teamLabel(db, u.team)}</Badge> : <Badge>None</Badge>}</td>
                  <td><b>{fmt(u.points)}</b></td>
                  <td className="small muted">{u.lastSeen ? timeAgo(u.lastSeen) : 'Never'}</td>
                  <td><Button size="sm" variant="secondary" onClick={() => setAdj(u)}>Adjust</Button></td>
                </tr>
              ))}
              {list.length === 0 && <tr><td colSpan={7} className="center muted" style={{ padding: 28 }}>No one matches “{q}”.</td></tr>}
            </tbody>
          </table>
        </div>
      </Card>

      {adj && (
        <Modal title={`Adjust Glory · ${adj.nick}`} onClose={() => setAdj(null)}
          footer={<><Button variant="ghost" onClick={() => setAdj(null)}>Cancel</Button><Button onClick={apply}>Apply</Button></>}>
          <div className="form">
            <p className="muted small">Current total: <b>{fmt(adj.points)}</b> Glory. Use a negative number to remove some.</p>
            <Field label="Glory to add / remove" htmlFor="ad"><input id="ad" type="number" value={delta} onChange={e => setDelta(e.target.value)} placeholder="e.g. 25 or -10" /></Field>
            <Field label="Reason" htmlFor="ar"><input id="ar" value={reason} maxLength={100} onChange={e => setReason(e.target.value)} placeholder="e.g. Bonus for helping organisers" /></Field>
          </div>
        </Modal>
      )}
    </div>
  );
}
