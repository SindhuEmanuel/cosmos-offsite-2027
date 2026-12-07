import { useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { Camera, LogOut } from 'lucide-react';
import { Avatar, Button, Card, Field, useToast } from '../../components/ui';
import { individualRanking, logout, teamLabel, updateProfile, useDb, useSessionUser, userPoints } from '../../api/store';
import { compressImage, fmt } from '../../lib/utils';

import { AVATARS } from '../../lib/avatars';

export default function Profile() {
  const db = useDb();
  const me = useSessionUser();
  const nav = useNavigate();
  const toast = useToast();
  const fileRef = useRef(null);
  const rank = individualRanking(db).findIndex(u => u.id === me.id) + 1;

  const pick = async e => {
    try { updateProfile(me.id, { avatar: await compressImage(e.target.files[0], 240, 0.8) }); toast('Photo updated'); }
    catch (err) { toast(err.message, 'error'); }
    e.target.value = '';
  };

  return (
    <div className="stack" style={{ maxWidth: 560, margin: '0 auto' }}>
      <Card>
        <div className="row" style={{ gap: 16 }}>
          <Avatar user={me} size={72} />
          <div className="grow">
            <h2>{me.name}</h2>
            <div className="muted small">“{me.nick}” · {teamLabel(db, me.team)}</div>
            <div className="small mt-8"><b>{fmt(userPoints(db, me.id))}</b> {db.settings.unitName} · rank <b>#{rank}</b></div>
          </div>
        </div>
      </Card>

      <Card title="Avatar">
        <div className="avatar-grid">
          <button type="button" onClick={() => fileRef.current.click()} aria-label="Upload a photo"><Camera size={22} color="#e3b455" /></button>
          {AVATARS.map(a => (
            <button key={a} type="button" className={me.avatar === a ? 'on' : ''} onClick={() => updateProfile(me.id, { avatar: a })} aria-label={`Avatar ${a}`}><Avatar user={{ avatar: a }} size={44} /></button>
          ))}
        </div>
        <input ref={fileRef} type="file" accept="image/*" hidden onChange={pick} />
      </Card>

      <Card title="Account">
        <div className="stack-sm">
          <Field label="Nickname"><input value={me.nick} maxLength={20} onChange={e => updateProfile(me.id, { nick: e.target.value })} /></Field>
          <div className="small muted">Email: {me.email}{me.empId && <><br />Employee ID: {me.empId}</>}<br />Username: {me.username}</div>
        </div>
      </Card>

      <Button variant="danger" size="lg" block icon={LogOut} onClick={() => { logout(); nav('/login', { replace: true }); }}>Sign out</Button>
    </div>
  );
}
