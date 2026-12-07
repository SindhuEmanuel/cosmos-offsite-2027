import { useState } from 'react';
import { Pencil, Plus, Trash2 } from 'lucide-react';
import { Badge, Button, Card, Field, Modal, Tabs, useToast } from '../../components/ui';
import { TYPE_META } from '../../components/taskUi';
import { completionCount, deleteTask, saveTask, setTaskStatus, useDb } from '../../api/store';
import { dateTime } from '../../lib/utils';

const toLocal = t => (t ? new Date(t - new Date(t).getTimezoneOffset() * 60000).toISOString().slice(0, 16) : '');

export default function TaskBuilder() {
  const db = useDb();
  const toast = useToast();
  const [tab, setTab] = useState('live');
  const [edit, setEdit] = useState(null);
  const list = db.tasks.filter(t => (tab === 'live' ? t.status === 'live' : tab === 'draft' ? t.status === 'draft' : t.status === 'closed'));

  const remove = t => {
    if (!confirm(`Delete “${t.title}”? Existing submissions keep their Glory.`)) return;
    deleteTask(t.id);
    toast('Task deleted');
  };

  return (
    <div className="stack">
      <div className="between wrap">
        <div className="page-head" style={{ marginBottom: 0 }}><h1>Task builder</h1><p>Create, schedule and publish activities. Live tasks appear instantly for participants.</p></div>
        <Button icon={Plus} onClick={() => setEdit({})}>New activity</Button>
      </div>
      <Tabs value={tab} onChange={setTab} items={[
        { value: 'live', label: `Live (${db.tasks.filter(t => t.status === 'live').length})` },
        { value: 'draft', label: `Drafts (${db.tasks.filter(t => t.status === 'draft').length})` },
        { value: 'closed', label: 'Closed' },
      ]} />
      <Card className="card-flush">
        <div className="table-wrap" style={{ margin: 0, padding: 0 }}>
          <table className="table">
            <thead><tr><th>Task</th><th>Type</th><th>Glory</th><th>Done</th><th>Closes</th><th></th></tr></thead>
            <tbody>
              {list.map(t => (
                <tr key={t.id}>
                  <td><b>{t.title}</b><div className="tiny muted">{t.code} · {t.mode}{t.core ? ' · essential' : ''}</div></td>
                  <td>{TYPE_META[t.type]?.label}</td>
                  <td>{t.points}{t.speedBonus ? <Badge tone="amber"> bonus</Badge> : null}</td>
                  <td>{completionCount(db, t.id)}</td>
                  <td>{t.closesAt ? dateTime(t.closesAt) : '—'}</td>
                  <td>
                    <div className="row" style={{ justifyContent: 'flex-end' }}>
                      {t.status !== 'live'
                        ? <Button size="sm" onClick={() => { setTaskStatus(t.id, 'live'); toast('Published'); }}>Publish</Button>
                        : <Button size="sm" variant="secondary" onClick={() => { setTaskStatus(t.id, 'closed'); toast('Closed'); }}>Close</Button>}
                      {!t.core && <button className="icon-btn" aria-label={`Edit ${t.title}`} onClick={() => setEdit(t)}><Pencil size={17} /></button>}
                      {!t.core && <button className="icon-btn" aria-label={`Delete ${t.title}`} onClick={() => remove(t)}><Trash2 size={17} /></button>}
                    </div>
                  </td>
                </tr>
              ))}
              {list.length === 0 && <tr><td colSpan={6} className="center muted" style={{ padding: 28 }}>No tasks in this list.</td></tr>}
            </tbody>
          </table>
        </div>
      </Card>
      {edit && <TaskForm task={edit} onClose={() => setEdit(null)} />}
    </div>
  );
}

function TaskForm({ task, onClose }) {
  const toast = useToast();
  const isNew = !task.id;
  const [f, setF] = useState({
    title: task.title || '', desc: task.desc || '', type: task.type || 'photo', mode: task.mode || 'Individual',
    points: task.points ?? 20, speedBonus: task.speedBonus ?? true, status: task.status || 'draft', closesAt: toLocal(task.closesAt),
  });
  const [err, setErr] = useState({});
  const set = (k, v) => { setF(x => ({ ...x, [k]: v })); setErr(e => ({ ...e, [k]: undefined })); };

  const submit = e => {
    e.preventDefault();
    const errs = {};
    if (!f.title.trim()) errs.title = 'Give the activity a title';
    if (!(Number(f.points) > 0)) errs.points = 'Reward must be greater than 0';
    setErr(errs);
    if (Object.keys(errs).length) return;
    saveTask({
      ...(task.id ? { id: task.id } : {}),
      title: f.title.trim(), type: f.type, mode: f.mode, points: Number(f.points), speedBonus: f.speedBonus,
      status: f.status, closesAt: f.closesAt ? new Date(f.closesAt).getTime() : null,
      desc: f.desc.trim() || (f.type === 'photo' ? 'Upload a photo for this challenge.' : f.type === 'xo' ? 'Beat the bot at Tic-Tac-Toe.' : 'Write a short answer.'),
      approval: f.type !== 'xo',
    });
    toast(isNew ? 'Activity created' : 'Changes saved');
    onClose();
  };

  return (
    <Modal title={isNew ? 'New activity' : 'Edit activity'} onClose={onClose}
      footer={<><Button variant="ghost" onClick={onClose}>Cancel</Button><Button onClick={submit}>{isNew ? 'Create' : 'Save'}</Button></>}>
      <form className="form" onSubmit={submit} noValidate>
        <Field label="Title" htmlFor="tt" error={err.title}><input id="tt" value={f.title} maxLength={70} onChange={e => set('title', e.target.value)} placeholder="e.g. Kingdom Spirit Photo" /></Field>
        <Field label="Instructions" htmlFor="td"><textarea id="td" value={f.desc} maxLength={300} onChange={e => set('desc', e.target.value)} placeholder="What should participants do?" /></Field>
        <Field label="Type">
          <div className="choice-row">{[['photo', 'Photo'], ['text', 'Written answer'], ['xo', 'Tic-Tac-Toe']].map(([v, l]) =>
            <button type="button" key={v} className={`choice ${f.type === v ? 'on' : ''}`} onClick={() => set('type', v)}>{l}</button>)}</div>
        </Field>
        <Field label="Mode">
          <div className="choice-row">{['Individual', 'Group'].map(v => <button type="button" key={v} className={`choice ${f.mode === v ? 'on' : ''}`} onClick={() => set('mode', v)}>{v}</button>)}</div>
        </Field>
        <Field label="Base Glory" htmlFor="tp" error={err.points}><input id="tp" type="number" min="1" value={f.points} onChange={e => set('points', e.target.value)} /></Field>
        <Field label="Closes at (optional)" htmlFor="tc"><input id="tc" type="datetime-local" value={f.closesAt} onChange={e => set('closesAt', e.target.value)} /></Field>
        <div className="setting-row" style={{ padding: 0, border: 0 }}>
          <div><b>Fastest-filler bonus</b><div className="small muted">Early finishers earn extra Glory</div></div>
          <button type="button" className={`switch ${f.speedBonus ? 'on' : ''}`} role="switch" aria-checked={f.speedBonus} aria-label="Fastest-filler bonus" onClick={() => set('speedBonus', !f.speedBonus)} />
        </div>
        <Field label="Status">
          <div className="choice-row">{[['draft', 'Save as draft'], ['live', 'Publish now']].map(([v, l]) =>
            <button type="button" key={v} className={`choice ${f.status === v ? 'on' : ''}`} onClick={() => set('status', v)}>{l}</button>)}</div>
        </Field>
      </form>
    </Modal>
  );
}
