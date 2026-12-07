import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { Send, Users } from 'lucide-react';
import { Avatar, Badge, Button, Card, Empty, RoleBadge, Tabs, useToast } from '../../components/ui';
import { individualRanking, sendMessage, teamLabel, teamRanking, useDb, useSessionUser, userById } from '../../api/store';
import { GUILD_META } from '../../api/store';
import { clockTime, fmt } from '../../lib/utils';

export default function Team() {
  const db = useDb();
  const me = useSessionUser();
  const [tab, setTab] = useState('chat');

  if (!me.team) {
    return (
      <div className="stack">
        <div className="page-head"><h1>Team</h1></div>
        <Card>
          <Empty icon={Users} title="You haven’t joined a kingdom yet">
            Complete Task 4 — spin the wheel — to join the Cholas, Pandyas, Cheras or Pallavas.
          </Empty>
          <div className="center"><Link to="/tasks/t4"><Button size="lg">Go to the wheel</Button></Link></div>
        </Card>
      </div>
    );
  }

  const teams = teamRanking(db);
  const pos = teams.findIndex(t => t.id === me.team) + 1;
  const mine = teams[pos - 1];
  const members = individualRanking(db).filter(u => u.team === me.team);

  return (
    <div className="stack">
      <Card className="team-banner crown-banner">
        <div className="row" style={{ gap: 16 }}>
          <span className="team-badge">{GUILD_META[me.team].emblem}</span>
          <div className="grow">
            <div className="muted small strong">YOUR KINGDOM</div>
            <h1>{teamLabel(db, me.team)}</h1>
            <div className="small muted">{members.length} members · rank #{pos} of 4</div>
          </div>
        </div>
        <div className="grid-2 mt-16" style={{ gap: 8 }}>
          {[['maharaja', mine.maharaja], ['thalapathy', mine.thalapathy]].map(([role, u]) => (
            <div className="lead-chip" key={role}>
              {u ? <Avatar user={u} size={36} /> : <span className="avatar" style={{ width: 36, height: 36 }}>?</span>}
              <div className="grow"><RoleBadge role={role} /><div className="small truncate">{u ? (u.id === me.id ? 'You' : u.name) : 'Not yet named'}</div></div>
            </div>
          ))}
        </div>
        <div className="mt-16 between small"><span className="muted">{db.settings.unitName} gathered</span><b>{fmt(mine.points)}</b></div>
        <div className="progress mt-8" style={{ background: 'rgba(255,255,255,.2)' }}><span style={{ width: mine.progress * 100 + '%', background: '#ffd98a' }} /></div>
        <div className="tiny muted mt-8">{mine.conquered ? `Your kingdom has captured ${db.settings.fortName}!` : `${fmt(Math.max(0, mine.goal - mine.points))} ${db.settings.unitName} to capture ${db.settings.fortName}`}</div>
      </Card>

      <Tabs value={tab} onChange={setTab} items={[{ value: 'chat', label: 'Group chat' }, { value: 'members', label: 'Members' }]} />

      {tab === 'chat' ? <Chat me={me} db={db} /> : (
        <Card title="Kingdom members" subtitle="Ranked by Glory">
          <div className="list">
            {members.map((u, i) => (
              <div key={u.id} className={`list-row ${u.id === me.id ? 'me-row' : ''}`}>
                <span className="rank-num">{i + 1}</span>
                <Avatar user={u} size={40} />
                <div className="grow">
                  <b className="truncate" style={{ display: 'block' }}>{u.name}{u.id === me.id && ' (you)'}</b>
                  <span className="small muted">“{u.nick}” {u.teamRole && <RoleBadge role={u.teamRole} />}</span>
                </div>
                <Badge tone="blue">{fmt(u.points)} {db.settings.unitName}</Badge>
              </div>
            ))}
          </div>
        </Card>
      )}
    </div>
  );
}

function Chat({ me, db }) {
  const toast = useToast();
  const [text, setText] = useState('');
  const msgs = db.messages[me.team] || [];
  const end = useRef(null);
  useEffect(() => { end.current?.scrollIntoView({ block: 'end' }); }, [msgs.length]);

  const send = e => {
    e.preventDefault();
    if (!text.trim()) return;
    try { sendMessage(me.id, text); setText(''); } catch (err) { toast(err.message, 'error'); }
  };

  return (
    <Card title={`Kingdom ${me.team} chat`} subtitle="Only your kingdom can see this conversation">
      <div className="chat" role="log" aria-live="polite">
        {msgs.length === 0 && <Empty title="No messages yet">Say hello to your kingdom.</Empty>}
        {msgs.map(m => {
          const u = userById(db, m.userId);
          const mine = m.userId === me.id;
          return (
            <div key={m.id} className={`msg ${mine ? 'mine' : ''}`}>
              {!mine && <Avatar user={u} size={32} />}
              <div className="bubble">
                {!mine && <b>{u?.nick || 'Member'}</b>}
                {m.text}
                <small>{clockTime(m.at)}</small>
              </div>
            </div>
          );
        })}
        <div ref={end} />
      </div>
      <form className="chat-form" onSubmit={send}>
        <input className="input" value={text} maxLength={500} onChange={e => setText(e.target.value)} placeholder="Message your kingdom…" aria-label="Message" />
        <Button type="submit" icon={Send} disabled={!text.trim()} aria-label="Send">Send</Button>
      </form>
    </Card>
  );
}
