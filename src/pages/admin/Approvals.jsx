import { useState } from 'react';
import { Check, CheckSquare, X } from 'lucide-react';
import { Avatar, Badge, Button, Card, Empty, Modal, Tabs, useToast } from '../../components/ui';
import { reviewSubmission, teamLabel, useDb, userById } from '../../api/store';
import { timeAgo } from '../../lib/utils';

export default function Approvals() {
  const db = useDb();
  const toast = useToast();
  const [tab, setTab] = useState('pending');
  const [zoom, setZoom] = useState(null);
  const list = db.submissions.filter(s => s.status === tab).sort((a, b) => (tab === 'pending' ? a.at - b.at : b.at - a.at));
  const counts = k => db.submissions.filter(s => s.status === k).length;

  const act = (s, ok) => {
    reviewSubmission(s.id, ok);
    toast(ok ? 'Approved — Glory added' : 'Rejected — participant can retry');
  };

  return (
    <div className="stack">
      <div className="page-head"><h1>Approvals</h1><p>Review photos and written answers. Approving adds Glory instantly.</p></div>
      <Tabs value={tab} onChange={setTab} items={[
        { value: 'pending', label: `Pending (${counts('pending')})` },
        { value: 'approved', label: 'Approved' },
        { value: 'rejected', label: 'Rejected' },
      ]} />
      {list.length === 0 && <Card><Empty icon={CheckSquare} title={tab === 'pending' ? 'Nothing to review' : 'No entries'}>{tab === 'pending' ? 'New submissions will appear here.' : ''}</Empty></Card>}
      <div className="grid-2">
        {list.map(s => {
          const t = db.tasks.find(x => x.id === s.taskId);
          const u = userById(db, s.userId);
          return (
            <div className="review-card" key={s.id}>
              <div className="between">
                <div className="row"><Avatar user={u} size={38} /><div><b>{u?.name}</b><div className="tiny muted">{timeAgo(s.at)} · {s.team ? teamLabel(db, s.team) : '—'}</div></div></div>
                <Badge tone="blue">+{s.points}{s.bonus ? ` +${s.bonus}` : ''}</Badge>
              </div>
              <div><div className="tiny muted strong">{t?.code}</div><b>{t?.title}</b></div>
              {s.data?.photo && <img className="review-photo" src={s.data.photo} alt="Submitted" onClick={() => setZoom(s.data.photo)} />}
              {s.data?.caption && <p className="small">“{s.data.caption}”</p>}
              {s.data?.text && <p className="notice" style={{ color: 'inherit', background: '#f6f8fb', border: '1px solid #e2e8f0' }}>{s.data.text}</p>}
              {tab === 'pending' ? (
                <div className="row"><Button variant="success" icon={Check} className="grow" onClick={() => act(s, true)}>Approve</Button>
                  <Button variant="danger" icon={X} className="grow" onClick={() => act(s, false)}>Reject</Button></div>
              ) : (
                <Button variant="ghost" size="sm" onClick={() => act(s, tab !== 'approved')}>{tab === 'approved' ? 'Reject instead' : 'Approve instead'}</Button>
              )}
            </div>
          );
        })}
      </div>
      {zoom && <Modal title="Photo" onClose={() => setZoom(null)} wide><img className="photo-preview" src={zoom} alt="Submission" /></Modal>}
    </div>
  );
}
