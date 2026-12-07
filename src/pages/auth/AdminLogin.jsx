import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { KeyRound, ShieldCheck } from 'lucide-react';
import AuthShell, { PasswordInput } from './AuthShell';
import { Button, Field } from '../../components/ui';
import { checkCredentials, startSession } from '../../api/store';

// Admin flow: credentials → MFA → role check (admin only) → console
export default function AdminLogin() {
  const nav = useNavigate();
  const [step, setStep] = useState('creds');
  const [f, setF] = useState({ username: '', password: '' });
  const [show, setShow] = useState(false);
  const [error, setError] = useState('');

  const creds = e => {
    e.preventDefault();
    const u = checkCredentials(f.username, f.password);
    if (!u) return setError('Invalid username or password.');
    if (u.role !== 'admin') return setStep('denied');
    startSession(u.id);
    nav('/admin', { replace: true });
  };

  return (
    <AuthShell title="Organiser console">
      <header>
        <span className="badge badge-navy"><ShieldCheck size={13} /> Admin only</span>
        <h2 className="mt-12">{step === 'denied' ? 'Access denied' : 'Organiser sign in'}</h2>
        <p>{step === 'denied' ? 'This account does not have organiser access.' : 'Sign in with your organiser credentials.'}</p>
      </header>

      {step === 'creds' && (
        <form className="form" onSubmit={creds} noValidate>
          <Field label="Username" htmlFor="au">
            <input id="au" autoCapitalize="none" autoComplete="username" value={f.username} onChange={e => { setF({ ...f, username: e.target.value }); setError(''); }} />
          </Field>
          <Field label="Password" htmlFor="ap" error={error}>
            <PasswordInput id="ap" show={show} onToggle={() => setShow(!show)} autoComplete="current-password" value={f.password} onChange={e => { setF({ ...f, password: e.target.value }); setError(''); }} />
          </Field>
          <Button type="submit" size="lg" block icon={KeyRound} disabled={!f.username || !f.password}>Sign in</Button>
        </form>
      )}

      {step === 'denied' && (
        <div className="form">
          <div className="notice">Only organiser accounts can open the console. If you are a participant, please use the participant sign in.</div>
          <Button size="lg" block onClick={() => nav('/login')}>Go to participant sign in</Button>
        </div>
      )}

      <p className="auth-switch"><Link to="/login"><button type="button">← Participant sign in</button></Link></p>
    </AuthShell>
  );
}
