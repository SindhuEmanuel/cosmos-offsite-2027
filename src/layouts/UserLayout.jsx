import { useEffect } from 'react';
import { NavLink, Outlet, useLocation, Link } from 'react-router-dom';
import { Home, ListChecks, Trophy, UserRound, Users } from 'lucide-react';
import { Avatar } from '../components/ui';
import ThemeToggle from '../components/ThemeToggle';
import SyncPill from '../components/SyncPill';
import { Brand } from '../pages/auth/AuthShell';
import { GUILD_META, heartbeat, individualRanking, teamLabel, taskState, useDb, useSessionUser } from '../api/store';

const NAV = [
  { to: '/', label: 'Home', icon: Home, end: true },
  { to: '/team', label: 'Kingdom', icon: Users },
  { to: '/tasks', label: 'Missions', icon: ListChecks },
  { to: '/leaderboard', label: 'Leaderboard', icon: Trophy },
  { to: '/profile', label: 'Profile', icon: UserRound },
];

export default function UserLayout() {
  const db = useDb();
  const me = useSessionUser();
  const { pathname } = useLocation();

  // live-session telemetry: mark user active + record screen views
  useEffect(() => { heartbeat(pathname); window.scrollTo(0, 0); }, [pathname]);
  useEffect(() => {
    const t = setInterval(() => heartbeat(), 60000);
    return () => clearInterval(t);
  }, []);

  const open = db.tasks.filter(t => t.status === 'live' && ['open', 'retry'].includes(taskState(db, me.id, t))).length;
  const rank = individualRanking(db).findIndex(u => u.id === me.id) + 1;

  return (
    <div className="app">
      <header className="topbar">
        <div className="topbar-inner">
          <Link to="/" style={{ textDecoration: 'none', color: 'inherit' }}><Brand small /></Link>
          <SyncPill />
          <ThemeToggle className="tt-bar" />
          <nav className="desk-nav" aria-label="Main">
            {NAV.map(n => (
              <NavLink key={n.to} to={n.to} end={n.end}><n.icon size={17} /> {n.label}</NavLink>
            ))}
          </nav>
          <Link to="/profile" className="me-chip" aria-label="Open profile">
            <span className="me-chip-text"><b>{me.nick}</b><small>#{rank} · {me.team ? `${GUILD_META[me.team].emblem} ${teamLabel(db, me.team).replace('The ', '')}` : 'No kingdom'}</small></span>
            <Avatar user={me} size={34} />
          </Link>
        </div>
      </header>

      <main className="content" id="main"><Outlet /></main>

      <nav className="bottom-nav" aria-label="Main">
        {NAV.map(n => (
          <NavLink key={n.to} to={n.to} end={n.end}>
            <n.icon size={22} />
            {n.to === '/tasks' && open > 0 && <span className="nav-dot" aria-label={`${open} open tasks`}>{open}</span>}
            <span>{n.label}</span>
          </NavLink>
        ))}
      </nav>
    </div>
  );
}
