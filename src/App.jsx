import { Navigate, Route, Routes } from 'react-router-dom';
import { useSessionUser } from './api/store';
import Login from './pages/auth/Login';
import Register from './pages/auth/Register';
import AdminLogin from './pages/auth/AdminLogin';
import UserLayout from './layouts/UserLayout';
import AdminLayout from './layouts/AdminLayout';
import Home from './pages/user/Home';
import Tasks from './pages/user/Tasks';
import TaskDetail from './pages/user/TaskDetail';
import Leaderboard from './pages/user/Leaderboard';
import Team from './pages/user/Team';
import Feed from './pages/user/Feed';
import Profile from './pages/user/Profile';
import Overview from './pages/admin/Overview';
import Approvals from './pages/admin/Approvals';
import TaskBuilder from './pages/admin/TaskBuilder';
import Scoring from './pages/admin/Scoring';
import TeamManager from './pages/admin/TeamManager';
import People from './pages/admin/People';
import Uploads from './pages/admin/Uploads';

function RequireUser({ children }) {
  const me = useSessionUser();
  if (!me) return <Navigate to="/login" replace />;
  if (me.role === 'admin') return <Navigate to="/admin" replace />;
  return children;
}

// Role check (admin only) — per the admin flow: login + MFA → role check → console
function RequireAdmin({ children }) {
  const me = useSessionUser();
  if (!me) return <Navigate to="/admin/login" replace />;
  if (me.role !== 'admin') return <Navigate to="/" replace />;
  return children;
}

function GuestOnly({ children }) {
  const me = useSessionUser();
  if (me) return <Navigate to={me.role === 'admin' ? '/admin' : '/'} replace />;
  return children;
}

export default function App() {
  return (
    <Routes>
      <Route path="/login" element={<GuestOnly><Login /></GuestOnly>} />
      <Route path="/register" element={<GuestOnly><Register /></GuestOnly>} />
      <Route path="/admin/login" element={<GuestOnly><AdminLogin /></GuestOnly>} />

      <Route element={<RequireUser><UserLayout /></RequireUser>}>
        <Route index element={<Home />} />
        <Route path="tasks" element={<Tasks />} />
        <Route path="tasks/:id" element={<TaskDetail />} />
        <Route path="leaderboard" element={<Leaderboard />} />
        <Route path="team" element={<Team />} />
        <Route path="feed" element={<Feed />} />
        <Route path="profile" element={<Profile />} />
      </Route>

      <Route path="/admin" element={<RequireAdmin><AdminLayout /></RequireAdmin>}>
        <Route index element={<Overview />} />
        <Route path="approvals" element={<Approvals />} />
        <Route path="tasks" element={<TaskBuilder />} />
        <Route path="scoring" element={<Scoring />} />
        <Route path="teams" element={<TeamManager />} />
        <Route path="people" element={<People />} />
        <Route path="uploads" element={<Uploads />} />
      </Route>

      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}
