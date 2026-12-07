import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowRight, ShieldCheck } from 'lucide-react';
import AuthShell, { PasswordInput } from './AuthShell';
import { Button, Field } from '../../components/ui';
import { checkCredentials, startSession } from '../../api/store';

export default function Login() {
  const nav = useNavigate();
  const [f, setF] = useState({ username: 'demo', password: 'demo' });
  const [show, setShow] = useState(false);
  const [error, setError] = useState('');

  const submit = e => {
    e.preventDefault();
    const u = checkCredentials(f.username, f.password);
    if (!u) return setError('That username and password don’t match. Please try again.');
    if (u.role === 'admin') return setError('This is an organiser account. Use “Organiser sign in” below.');
    startSession(u.id);
    nav('/', { replace: true });
  };

  return (
    <AuthShell>
      <header>
        <h2>Sign in</h2>
      </header>
      <form className="form" onSubmit={submit} noValidate>
        <Field label="Username" htmlFor="username">
          <input id="username" autoComplete="username" autoCapitalize="none" value={f.username}
            onChange={e => { setF({ ...f, username: e.target.value }); setError(''); }} required />
        </Field>
        <Field label="Password" htmlFor="password" error={error}>
          <PasswordInput id="password" autoComplete="current-password" show={show} onToggle={() => setShow(!show)}
            value={f.password} onChange={e => { setF({ ...f, password: e.target.value }); setError(''); }} required />
        </Field>
        <Button type="submit" size="lg" block icon={ArrowRight} disabled={!f.username || !f.password}>Enter Kingdom</Button>
      </form>
      <div className="demo-note"><ShieldCheck size={15} style={{ verticalAlign: '-3px' }} /> Demo: <b>demo / demo</b></div>
      <Link to="/admin/login" className="btn btn-ghost" style={{ textDecoration: 'none' }}>
        <ShieldCheck size={18} /> <span>Organiser sign in</span>
      </Link>
    </AuthShell>
  );
}
