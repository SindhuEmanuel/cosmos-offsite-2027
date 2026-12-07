import { useRef, useState } from 'react';
import { FileText, Megaphone, Trash2, Upload } from 'lucide-react';
import { Button, Card, Empty, Field, useToast } from '../../components/ui';
import { addFile, postAnnouncement, removeFile, resetAll, useDb } from '../../api/store';
import { dateTime } from '../../lib/utils';

const MAX_KB = 700;

export default function Uploads() {
  const db = useDb();
  const toast = useToast();
  const ref = useRef(null);
  const [ann, setAnn] = useState(db.settings.announcement);

  const pick = e => {
    const file = e.target.files[0];
    e.target.value = '';
    if (!file) return;
    if (file.size > MAX_KB * 1024) return toast(`File is too large for this demo (max ${MAX_KB} KB)`, 'error');
    const reader = new FileReader();
    reader.onload = () => {
      try { addFile({ name: file.name, size: Math.max(1, Math.round(file.size / 1024)), type: file.type, data: reader.result }); toast('File added'); }
      catch (err) { toast(err.message, 'error'); }
    };
    reader.readAsDataURL(file);
  };

  return (
    <div className="stack" style={{ maxWidth: 820 }}>
      <div className="page-head"><h1>Uploads & announcements</h1><p>Share files and post a message that appears on every participant’s home screen.</p></div>

      <Card title="Announcement" action={<Megaphone size={20} className="muted" />}>
        <div className="form">
          <Field htmlFor="an"><textarea id="an" value={ann} maxLength={300} onChange={e => setAnn(e.target.value)} /></Field>
          <div><Button onClick={() => { postAnnouncement(ann.trim()); toast('Announcement posted'); }} disabled={!ann.trim()}>Post announcement</Button></div>
        </div>
      </Card>

      <Card title="Resources" subtitle="Agendas, travel guides and other files" action={<Button icon={Upload} onClick={() => ref.current.click()}>Upload file</Button>}>
        <input ref={ref} type="file" hidden onChange={pick} />
        {db.files.length === 0 ? <Empty icon={FileText} title="No files yet">Upload a file to share it with participants.</Empty> : (
          <div className="list">
            {db.files.map(f => (
              <div className="list-row" key={f.id}>
                <span className="feed-icon tone-blue"><FileText size={18} /></span>
                <div className="grow"><a href={f.data} download={f.name} className="strong truncate" style={{ display: 'block' }}>{f.name}</a>
                  <span className="tiny muted">{f.size} KB · {dateTime(f.at)}</span></div>
                <button className="icon-btn" aria-label={`Remove ${f.name}`} onClick={() => { removeFile(f.id); toast('File removed'); }}><Trash2 size={17} /></button>
              </div>
            ))}
          </div>
        )}
        <p className="tiny muted mt-12">Demo build stores files on this device. A production backend would use cloud file storage.</p>
      </Card>

      <Card title="Demo data">
        <p className="small muted">Restore the original sample participants, tasks and scores. This cannot be undone.</p>
        <div className="mt-12"><Button variant="danger" onClick={() => { if (confirm('Reset all demo data?')) { resetAll(); location.hash = '#/admin/login'; } }}>Reset demo data</Button></div>
      </Card>
    </div>
  );
}
