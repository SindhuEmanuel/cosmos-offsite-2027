import { useState } from 'react';
import { Eye, EyeOff } from 'lucide-react';
import { Avatar, Badge, Button, Card, Field, useToast } from '../../components/ui';
import { GUILD_META, saveSettings, setTeamRole, setUserTeam, TEAM_IDS, teamRanking, useDb, participants } from '../../api/store';
import { fmt } from '../../lib/utils';

export default function TeamManager() {
  const db = useDb();
  const toast = useToast();
  const [names, setNames] = useState(db.settings.teamNames);
  const teams = teamRanking(db);
  const unassigned = participants(db).filter(u => !u.team);

  const reveal = () => {
    saveSettings({ teamsRevealed: !db.settings.teamsRevealed, teamNames: names });
    toast(db.settings.teamsRevealed ? 'Kingdom names hidden again' : 'Kingdom names revealed to everyone');
  };

  return (
    <div className="stack">
      <div className="page-head"><h1>Kingdom manager</h1><p>Participants are placed by the wheel. Name each kingdom’s Maharaja (captain) and Thalapathy (vice captain), or reassign anyone.</p></div>

      <Card title="Kingdom names" subtitle="Cholas, Pandyas, Cheras and Pallavas by default. You can hide the names until kickoff"
        action={<Badge tone={db.settings.teamsRevealed ? 'green' : 'amber'}>{db.settings.teamsRevealed ? 'Revealed' : 'Hidden'}</Badge>}>
        <div className="grid-2">
          {TEAM_IDS.map(id => (
            <Field key={id} label={`${GUILD_META[id].emblem} Kingdom ${id} name`} htmlFor={`tn${id}`}>
              <input id={`tn${id}`} value={names[id]} maxLength={24} onChange={e => setNames({ ...names, [id]: e.target.value })}
                onBlur={() => saveSettings({ teamNames: names })} />
            </Field>
          ))}
        </div>
        <div className="mt-16"><Button variant={db.settings.teamsRevealed ? 'secondary' : 'primary'} icon={db.settings.teamsRevealed ? EyeOff : Eye} onClick={reveal}>
          {db.settings.teamsRevealed ? 'Hide kingdom names' : 'Reveal kingdom names'}</Button></div>
      </Card>

      <div className="grid-2">
        {teams.map(t => (
          <Card key={t.id} title={`${GUILD_META[t.id].emblem} ${t.name}`} subtitle={`${t.members.length} members · ${fmt(t.points)} ${db.settings.unitName}`}>
            <div className="list">
              {t.members.map(u => (
                <div className="list-row" key={u.id}>
                  <Avatar user={u} size={34} />
                  <div className="grow truncate small"><b>{u.name}</b></div>
                  <select aria-label={`Title for ${u.name}`} value={u.teamRole || ''}
                    onChange={e => { try { setTeamRole(u.id, e.target.value); toast(e.target.value ? `${u.nick} is now ${e.target.value === 'maharaja' ? 'Maharaja' : 'Thalapathy'}` : `${u.nick} is a regular member`); } catch (err) { toast(err.message, 'error'); } }}
                    style={{ minHeight: 36, borderRadius: 10, border: '1px solid #cbd5e1', padding: '0 8px' }}>
                    <option value="">Member</option>
                    <option value="maharaja">👑 Maharaja</option>
                    <option value="thalapathy">⚔️ Thalapathy</option>
                  </select>
                  <select aria-label={`Move ${u.name}`} value={u.team} onChange={e => { setUserTeam(u.id, Number(e.target.value) || null); toast(`${u.nick} moved`); }}
                    style={{ minHeight: 36, borderRadius: 10, border: '1px solid #cbd5e1', padding: '0 8px' }}>
                    {TEAM_IDS.map(id => <option key={id} value={id}>{db.settings.teamNames[id]}</option>)}
                    <option value="">Unassign</option>
                  </select>
                </div>
              ))}
              {t.members.length === 0 && <p className="muted small">No members yet.</p>}
            </div>
          </Card>
        ))}
      </div>

      {unassigned.length > 0 && (
        <Card title="Not yet in a kingdom" subtitle="They haven’t spun the wheel">
          <div className="list">
            {unassigned.map(u => (
              <div className="list-row" key={u.id}>
                <Avatar user={u} size={34} /><div className="grow small"><b>{u.name}</b><div className="tiny muted">{u.email}</div></div>
                <select aria-label={`Assign ${u.name}`} value="" onChange={e => { setUserTeam(u.id, Number(e.target.value)); toast(`${u.nick} assigned`); }}
                  style={{ minHeight: 36, borderRadius: 10, border: '1px solid #cbd5e1', padding: '0 8px' }}>
                  <option value="">Assign…</option>
                  {TEAM_IDS.map(id => <option key={id} value={id}>{db.settings.teamNames[id]}</option>)}
                </select>
              </div>
            ))}
          </div>
        </Card>
      )}
    </div>
  );
}
