import { useDb } from '../../api/store';
import { Link, useLocation } from 'react-router-dom';
import ThemeToggle from '../../components/ThemeToggle';
import gateBg from '../../assets/gate-bg.jpg';
import infosysLogo from '../../assets/infosys-logo.png';
import { Chakra } from '../../components/Art';

export function Brand({ small }) {
  const db = useDb();
  return (
    <div className="brand">
      <span className="brand-infy"><img src={infosysLogo} alt="Infosys" /></span>
      <span className="brand-logo" aria-hidden="true"><Chakra size={30} /></span>
      <span className="brand-text">
        <b>{db.settings.eventName}</b>
        {!small && <span>{db.settings.tagline}</span>}
      </span>
    </div>
  );
}

export default function AuthShell({ title, children }) {
  const { pathname } = useLocation();
  const onRegister = pathname.startsWith('/register');
  const showTabs = !title || title.startsWith('Join');
  return (
    <div className="gate">
      <div className="gate-bgimg" aria-hidden="true"><img src={gateBg} alt="" /></div>
      <div className="gate-brand">
        <span className="brand-infy gate-infy"><img src={infosysLogo} alt="Infosys" /></span>
        <div className="gate-logos">
          <span className="gate-medal" aria-hidden="true"><Chakra size={30} /></span>
          <span className="gate-bname"><b>COSMOS 2027</b><span>— KALINGA BATTLE · 2027 —</span></span>
        </div>
        <span className="gate-pill">Inspired by history · Driven by team spirit</span>
      </div>
      <div className="gate-copy">
        <div className="gate-kicker">The royal battlefield awaits</div>
        <h1 className="gate-title">COSMOS 2027</h1>
        <h2 className="gate-sub">KALINGA CHALLENGE</h2>
        <p>Unite kingdoms, shape strategy and lead your guild to glory in an epic journey inspired by the courage and legacy of ancient India.</p>
      </div>
      <div className="gate-bottom">COSMOS 2027 · INFOSYS LEADERSHIP FUN GAMES</div>
      <main className="gate-form">
        <div className="auth-card gate-card">
          <div className="gate-eyebrow-row"><span className="gate-eyebrow">{title && !showTabs ? title : 'Enter the Kingdom'}</span><ThemeToggle /></div>
          {showTabs && (
            <div className="gate-tabs" role="tablist">
              <Link to="/login" className={!onRegister ? 'on' : ''} role="tab">Sign in</Link>
              <Link to="/register" className={onRegister ? 'on' : ''} role="tab">Register</Link>
            </div>
          )}
          {children}
        </div>
      </main>
    </div>
  );
}

export function PasswordInput({ id, show, onToggle, ...rest }) {
  return (
    <div className="input-wrap">
      <input id={id} type={show ? 'text' : 'password'} {...rest} />
      <button type="button" className="icon-btn" onClick={onToggle} aria-label={show ? 'Hide password' : 'Show password'}>
        <span className="tiny strong">{show ? 'Hide' : 'Show'}</span>
      </button>
    </div>
  );
}
