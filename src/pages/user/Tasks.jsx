import { useState } from 'react';
import { ListChecks } from 'lucide-react';
import { Empty, Tabs } from '../../components/ui';
import { TaskRow } from '../../components/taskUi';
import { taskState, useDb, useSessionUser } from '../../api/store';

export default function Tasks() {
  const db = useDb();
  const me = useSessionUser();
  const [tab, setTab] = useState('todo');
  const live = db.tasks.filter(t => t.status === 'live');
  const st = t => taskState(db, me.id, t);
  const todo = live.filter(t => ['open', 'retry'].includes(st(t)));
  const waiting = live.filter(t => st(t) === 'review');
  const done = live.filter(t => st(t) === 'done');
  const closed = live.filter(t => st(t) === 'closed');

  const view = tab === 'todo' ? todo : tab === 'done' ? [...waiting, ...done] : closed;
  const core = view.filter(t => t.core);
  const extra = view.filter(t => !t.core);

  return (
    <div className="stack">
      <div className="page-head">
        <h1>Royal missions</h1>
        <p>Complete missions early — the swiftest earn a royal bonus of Glory.</p>
      </div>
      <Tabs value={tab} onChange={setTab} items={[
        { value: 'todo', label: `To do (${todo.length})` },
        { value: 'done', label: `Done (${done.length + waiting.length})` },
        ...(closed.length ? [{ value: 'closed', label: `Closed (${closed.length})` }] : []),
      ]} />

      {view.length === 0 && (
        <Empty icon={ListChecks} title={tab === 'todo' ? 'You’re all caught up' : 'Nothing here yet'}>
          {tab === 'todo' ? 'New activities appear here as soon as the organisers release them.' : 'Completed tasks will show up here.'}
        </Empty>
      )}

      {core.length > 0 && (<div><div className="section-label">Royal decrees</div><div className="timeline">{core.map(t => <TaskRow key={t.id} db={db} me={me} task={t} />)}</div></div>)}
      {extra.length > 0 && (<div><div className="section-label">Campaigns</div><div className="stack-sm">{extra.map(t => <TaskRow key={t.id} db={db} me={me} task={t} />)}</div></div>)}
    </div>
  );
}
