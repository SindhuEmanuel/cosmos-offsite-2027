import { Link } from 'react-router-dom';
import { ArrowRight, Megaphone, Sparkles, Zap } from 'lucide-react';
import { Avatar, Button, Card, Progress, RoleBadge } from '../../components/ui';
import { HeroArt } from '../../components/Art';
import { GuildBanner } from '../../components/Art';
import Countdown from '../../components/Countdown';
import { TaskRow, TYPE_META } from '../../components/taskUi';
import {
  GUILD_META, individualRanking, nameOf, taskState, teamLabel, teamRanking, useDb, useSessionUser, userById, userPoints,
} from '../../api/store';
import { fmt, greeting, timeAgo } from '../../lib/utils';

export default function Home() {
  const db = useDb();
  const me = useSessionUser();
  const pts = userPoints(db, me.id);
  const ranking = individualRanking(db);
  const rank = ranking.findIndex(u => u.id === me.id) + 1;
  const core = db.tasks.filter(t => t.core);
  const doneCore = core.filter(t => taskState(db, me.id, t) === 'done').length;
  const live = db.tasks.filter(t => t.status === 'live');
  const todo = live.filter(t => ['open', 'retry'].includes(taskState(db, me.id, t)));
  const next = todo.sort((a, b) => Number(b.core) - Number(a.core))[0];
  const teams = teamRanking(db);
  const teamPos = me.team ? teams.findIndex(t => t.id === me.team) + 1 : null;
  const NextIcon = next ? TYPE_META[next.type]?.icon : Sparkles;

  const myGuild = me.team ? GUILD_META[me.team] : null;
  const board = teams.slice(0, 4);

  return (
    <div className="stack">
      <section className="hero">
        <HeroArt />
        <div className="hero-inner">
          <p className="hero-kicker">{greeting()}, {me.name.split(' ')[0]}</p>
          <p className="hero-over">COSMOS 2027</p>
          <h1 className="hero-title">Kalinga Conquest</h1>
          <p className="hero-tag">Strategy · Teamwork · Victory</p>
          <p className="hero-sub">Unite your kingdom. Conquer Kalinga.</p>
          <Countdown to={db.settings.eventEnd} />
          <Link to="/tasks" className="btn btn-primary btn-lg hero-cta">Enter the Kingdom <ArrowRight size={18} /></Link>
        </div>
      </section>

      <div className="banners banners-2">
        {[1, 2, 3, 4].map(i => <GuildBanner key={i} id={i} name={teamLabel(db, i)} sub={GUILD_META[i].motto} />)}
      </div>

      <div className="tiles">
        <Link to="/team" className="tile" style={myGuild ? { '--g': myGuild.color } : undefined}>
          <h3>Your Kingdom</h3>
          <div className="tile-emblem">{myGuild ? myGuild.emblem : '🏰'}</div>
          <b>{me.team ? teamLabel(db, me.team) : 'Not yet assigned'}</b>
          <span className="tile-sub">{me.team ? `Rank #${teamPos} of 4` : 'Spin the wheel to join'}</span>
          {me.teamRole && <RoleBadge role={me.teamRole} />}
        </Link>
        <div className="tile tile-glory">
          <h3>Your Glory</h3>
          <div className="glory-medal"><span>{fmt(pts)}</span></div>
          <span className="tile-sub">Rank #{rank} of {ranking.length}</span>
        </div>
        <Link to={next ? `/tasks/${next.id}` : '/tasks'} className="tile">
          <h3>Current Mission</h3>
          <div className="tile-emblem"><NextIcon size={34} /></div>
          <b>{next ? next.title : 'All missions done'}</b>
          <span className="tile-sub">{next ? `+${next.points} ${db.settings.unitName}` : 'Well fought!'}</span>
          <span className="btn btn-gold btn-sm">{next ? 'View mission' : 'See all'}</span>
        </Link>
        <Link to="/leaderboard" className="tile">
          <h3>Hall of Glory</h3>
          <ol className="mini-board">
            {board.map((t, i) => (
              <li key={t.id}><span className="mb-rank">{i + 1}</span><span className="mb-emblem" style={{ background: GUILD_META[t.id].color }}>{GUILD_META[t.id].emblem}</span><b className="truncate">{teamLabel(db, t.id)}</b><em>{fmt(t.points)}</em></li>
            ))}
          </ol>
        </Link>
      </div>

      {db.settings.announcement && (
        <div className="notice">
          <Megaphone size={20} />
          <div><b>Royal proclamation</b><div className="small">{db.settings.announcement}</div></div>
        </div>
      )}

      <Card
        title="Your royal decrees"
        subtitle={doneCore === core.length ? 'All decrees fulfilled — well done!' : `${doneCore} of ${core.length} decrees fulfilled`}
        action={<Link className="card-link" to="/tasks">All missions <ArrowRight size={15} /></Link>}
      >
        <Progress value={doneCore} max={core.length} label="Checklist progress" />
        <div className="stack-sm mt-16">
          {core.map(t => <TaskRow key={t.id} db={db} me={me} task={t} />)}
        </div>
      </Card>

      {next && !next.core && (
        <Card className="next-up">
          <span className="next-icon"><NextIcon size={24} /></span>
          <div className="grow">
            <div className="muted tiny strong">NEW CAMPAIGN</div>
            <h3>{next.title}</h3>
            <p className="small muted">+{next.points} {db.settings.unitName}{next.speedBonus ? ' · fastest finishers earn a bonus' : ''}</p>
          </div>
          <Link to={`/tasks/${next.id}`}><Button size="sm" icon={Zap}>Start</Button></Link>
        </Card>
      )}

      <div className="grid-2">
        <Card title="Top warriors" action={<Link className="card-link" to="/leaderboard">View all <ArrowRight size={15} /></Link>}>
          <div className="list">
            {ranking.slice(0, 3).map((u, i) => (
              <div className={`list-row ${u.id === me.id ? 'me-row' : ''}`} key={u.id}>
                <span className="rank-num">{['🥇', '🥈', '🥉'][i]}</span>
                <Avatar user={u} size={38} />
                <div className="grow"><b className="truncate" style={{ display: 'block' }}>{u.name}{u.id === me.id && ' (you)'}</b>
                  <span className="small muted">{teamLabel(db, u.team)}</span></div>
                <b>{fmt(u.points)}</b>
              </div>
            ))}
          </div>
        </Card>

        <Card title="Royal chronicle" action={<Link className="card-link" to="/feed">Royal court <ArrowRight size={15} /></Link>}>
          <div className="list">
            {db.feed.slice(0, 4).map(f => (
              <div className="list-row" key={f.id}>
                {f.userId ? <Avatar user={userById(db, f.userId)} size={34} /> : <span className="feed-icon tone-blue"><Megaphone size={16} /></span>}
                <div className="grow small"><b>{f.userId ? nameOf(db, f.userId) : 'Organisers'}</b> {f.text}
                  <div className="tiny muted">{timeAgo(f.at)}</div></div>
              </div>
            ))}
          </div>
        </Card>
      </div>
    </div>
  );
}
