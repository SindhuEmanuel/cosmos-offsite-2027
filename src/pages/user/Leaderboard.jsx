import { useState } from 'react';
import { Avatar, Badge, Card, RoleBadge, Tabs } from '../../components/ui';
import { GUILD_META, WARRIOR_TITLES, individualRanking, teamLabel, teamRanking, useDb, useSessionUser } from '../../api/store';
import ShareResults from '../../components/ShareResults';
import { fmt } from '../../lib/utils';

function Podium({ items, render }) {
  const order = [1, 0, 2];
  return (
    <div className="podium">
      {order.map(i => items[i] ? (
        <div key={i} className={`podium-col p${i + 1}`}>
          {render(items[i])}
          <div className="podium-bar">{i + 1}</div>
        </div>
      ) : <div key={i} />)}
    </div>
  );
}

const BANNER = Object.values(GUILD_META).map(g => g.color);

// The march to the fort: every kingdom is a lane; its banner moves right as Glory is collected.
function FortMarch({ db, teams, meTeam }) {
  const unit = db.settings.unitName;
  const goal = db.settings.fortGoal;
  const ruler = teams[0]?.conquered ? teams[0] : null;
  return (
    <Card className="fort-card">
      <div className="fort-head">
        <div>
          <div className="fort-kicker">THE SIEGE</div>
          <h2>{db.settings.fortName}</h2>
          <p className="small">First kingdom to gather <b>{fmt(goal)} {unit}</b> captures the fort.</p>
        </div>
        <span className="fort-big" aria-hidden="true">🏰</span>
      </div>

      {ruler && (
        <div className="fort-ruler">
          <span aria-hidden="true">👑</span> <b>{teamLabel(db, ruler.id)}</b> has captured {db.settings.fortName}
          {ruler.maharaja ? <> — hail {ruler.rankTitle.title} <b>{ruler.maharaja.nick}</b>, Maharaja of {teamLabel(db, ruler.id)}!</> : '!'}
        </div>
      )}

      <div className="lanes">
        {teams.map((t, i) => {
          const pct = Math.round(t.progress * 100);
          const mine = t.id === meTeam;
          return (
            <div className={`lane ${mine ? 'lane-mine' : ''}`} key={t.id}>
              <div className="lane-top">
                <b>{['🥇', '🥈', '🥉', ''][i]} {teamLabel(db, t.id)}</b>
                <Badge tone="amber">{t.rankTitle.title}</Badge>
                {mine && <Badge tone="green">Your kingdom</Badge>}
                <span className="lane-pts">{fmt(t.points)} {unit}</span>
              </div>
              <div className="lane-track" role="img" aria-label={`${teamLabel(db, t.id)} is ${pct} percent of the way to ${db.settings.fortName}`}>
                <div className="lane-fill" style={{ width: pct + '%', background: BANNER[(t.id - 1) % 4] }} />
                <span className="lane-flag" style={{ left: `calc(${pct}% - ${pct > 90 ? 22 : pct < 6 ? 0 : 11}px)` }} aria-hidden="true">🚩</span>
                <span className="lane-fort" aria-hidden="true">🏰</span>
              </div>
              <div className="lane-foot">
                <span>{t.conquered ? '⚔️ Fort captured' : `${fmt(Math.max(0, goal - t.points))} ${unit} to go`}</span>
                <span>{t.maharaja ? <>👑 {t.maharaja.nick}</> : 'No Maharaja yet'}</span>
              </div>
            </div>
          );
        })}
      </div>
    </Card>
  );
}

export default function Leaderboard() {
  const db = useDb();
  const me = useSessionUser();
  const unit = db.settings.unitName;
  const [tab, setTab] = useState('teams');
  const people = individualRanking(db);
  const teams = teamRanking(db);
  const myRank = people.findIndex(u => u.id === me.id) + 1;
  const myPts = people[myRank - 1]?.points || 0;

  return (
    <div className="stack">
      <div className="page-head">
        <h1>Leaderboard</h1>
        <p>Kingdoms race to capture {db.settings.fortName}. Standings update live.</p>
      </div>
      <ShareResults />
      <Tabs value={tab} onChange={setTab} items={[{ value: 'teams', label: 'Kingdoms' }, { value: 'people', label: 'Warriors' }]} />

      {tab === 'teams' ? (
        <>
          <FortMarch db={db} teams={teams} meTeam={me.team} />
          <Card title="Royal courts" subtitle="Each kingdom is led by a Maharaja and a Thalapathy">
            <div className="stack-sm">
              {teams.map((t, i) => (
                <div key={t.id} className="court">
                  <div className="between">
                    <b>{['🥇', '🥈', '🥉', ''][i]} {teamLabel(db, t.id)}</b>
                    <span className="small muted">{t.rankTitle.title} · {t.members.length} warriors</span>
                  </div>
                  <div className="court-leads">
                    {[['maharaja', t.maharaja], ['thalapathy', t.thalapathy]].map(([role, u]) => (
                      <div className="court-lead" key={role}>
                        {u ? <Avatar user={u} size={34} /> : <span className="avatar" style={{ width: 34, height: 34 }}>?</span>}
                        <div className="grow">
                          <RoleBadge role={role} />
                          <div className="small truncate">{u ? u.name : 'Not yet named'}</div>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </Card>
          <div className="info-box">Titles by rank: Rajadhiraja (King of Kings) · Chakravarthi (Emperor) · Vendhar (Crowned King) · Mannan (King). The leading warriors are honoured as Raja Raja, Rajendra and Karikala.</div>
        </>
      ) : (
        <>
          <Card>
            <Podium items={people} render={u => (
              <>
                <Avatar user={u} size={u.id === people[0].id ? 60 : 48} />
                <div className="name truncate">{u.nick}</div>
                <div className="tiny" style={{ color: 'var(--gold)' }}>{WARRIOR_TITLES[people.findIndex(p => p.id === u.id)]}</div>
                {u.teamRole && <RoleBadge role={u.teamRole} />}
                <div className="pts">{fmt(u.points)} {unit}</div>
              </>
            )} />
          </Card>
          <Card title="All warriors" subtitle={`${people.length} participants`}>
            <div className="list">
              {people.map((u, i) => (
                <div key={u.id} className={`list-row ${u.id === me.id ? 'me-row' : ''}`}>
                  <span className="rank-num">{i + 1}</span>
                  <Avatar user={u} size={38} />
                  <div className="grow">
                    <b className="truncate" style={{ display: 'block' }}>{u.name}{u.id === me.id && ' (you)'}</b>
                    <span className="small muted">{u.team ? teamLabel(db, u.team) : 'No kingdom yet'} {u.teamRole && <RoleBadge role={u.teamRole} />}</span>
                  </div>
                  <b>{fmt(u.points)}</b>
                </div>
              ))}
            </div>
          </Card>
          <div className="my-pos">
            <Avatar user={me} size={36} />
            <div className="grow"><b>Your position</b><div className="small" style={{ color: '#f0d9a0' }}>{fmt(myPts)} {unit}</div></div>
            <b style={{ fontSize: '1.4rem' }}>#{myRank}</b>
          </div>
        </>
      )}
    </div>
  );
}
