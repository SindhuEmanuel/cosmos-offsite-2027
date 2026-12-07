import { NavLink, Outlet, useNavigate } from 'react-router-dom';
import { BarChart3, CheckSquare, FolderUp, ListPlus, LogOut, Scale, ShieldCheck, Users, UsersRound } from 'lucide-react';
import { Brand } from '../pages/auth/AuthShell';
import SyncPill from '../components/SyncPill';
import ThemeToggle from '../components/ThemeToggle';
import { logout, useDb } from '../api/store';

const NAV = [
  { to: '/admin', label: 'Overview', icon: BarChart3, end: true },
  { to: '/admin/approvals', label: 'Approvals', icon: CheckSquare, count: true },
  { to: '/admin/tasks', label: 'Mission builder', icon: ListPlus },
  { to: '/admin/scoring', label: 'Glory & fort', icon: Scale },
  { to: '/admin/teams', label: 'Kingdom manager', icon: UsersRound },
  { to: '/admin/people', label: 'Warriors', icon: Users },
  { to: '/admin/uploads', label: 'Uploads', icon: FolderUp },
];

export default function AdminLayout() {
  const db = useDb();
  const nav = useNavigate();
  const pending = db.submissions.filter(s => s.status === 'pending').length;
  const out = () => { logout(); nav('/admin/login', { replace: true }); };

  const links = NAV.map(n => (
    <NavLink key={n.to} to={n.to} end={n.end}>
      <n.icon size={18} /> {n.label}
      {n.count && pending > 0 && <span className="count">{pending}</span>}
    </NavLink>
  ));

  return (
    <div className="admin">
      <aside className="admin-side">
        <Brand small />
        <div className="badge badge-navy mt-16" style={{ background: 'rgba(255,255,255,.1)', width: 'fit-content' }}><ShieldCheck size={13} /> Royal command</div>
        <nav aria-label="Admin">{links}</nav>
        <div className="admin-side-foot">
          <SyncPill /> <ThemeToggle />
          <button className="btn btn-ghost" style={{ color: '#f0d9a0', justifyContent: 'flex-start' }} onClick={out}><LogOut size={18} /> Sign out</button>
        </div>
      </aside>

      <header className="admin-top">
        <div className="admin-top-row">
          <Brand small />
          <button className="icon-btn" style={{ color: '#fff' }} onClick={out} aria-label="Sign out"><LogOut size={20} /></button>
        </div>
        <nav className="admin-tabs" aria-label="Admin">{links}</nav>
      </header>

      <main className="admin-main"><Outlet /></main>
    </div>
  );
}
