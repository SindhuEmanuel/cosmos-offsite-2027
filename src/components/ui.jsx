import { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import { CheckCircle2, AlertCircle, X } from 'lucide-react';
import { isPhotoAvatar } from '../lib/utils';
import { ROLE_META } from '../api/store';

export function Button({ variant = 'primary', size, icon: Icon, children, className = '', block, ...rest }) {
  return (
    <button
      type="button"
      className={`btn btn-${variant} ${size ? 'btn-' + size : ''} ${block ? 'btn-block' : ''} ${className}`}
      {...rest}
    >
      {Icon && <Icon size={size === 'sm' ? 16 : 18} aria-hidden="true" />}
      {children && <span>{children}</span>}
    </button>
  );
}

export function IconButton({ icon: Icon, label, className = '', ...rest }) {
  return (
    <button type="button" className={`icon-btn ${className}`} aria-label={label} title={label} {...rest}>
      <Icon size={20} aria-hidden="true" />
    </button>
  );
}

export function Card({ title, subtitle, action, children, className = '', ...rest }) {
  return (
    <section className={`card ${className}`} {...rest}>
      {(title || action) && (
        <header className="card-head">
          <div>
            {title && <h2 className="card-title">{title}</h2>}
            {subtitle && <p className="card-sub">{subtitle}</p>}
          </div>
          {action}
        </header>
      )}
      {children}
    </section>
  );
}

export function Badge({ tone = 'neutral', children, icon: Icon }) {
  return (
    <span className={`badge badge-${tone}`}>
      {Icon && <Icon size={13} aria-hidden="true" />}
      {children}
    </span>
  );
}

import { tintFor } from '../lib/avatars';
export function Avatar({ user, size = 40 }) {
  const a = user?.avatar;
  const style = { width: size, height: size, fontSize: size * 0.52 };
  if (isPhotoAvatar(a)) return <img className="avatar" src={a} alt="" style={style} />;
  if (a) return <span className="avatar avatar-emblem" style={{ ...style, background: `radial-gradient(circle at 30% 25%, ${tintFor(a)}, #1a0d08 120%)` }} aria-hidden="true">{a}</span>;
  const initials = (user?.name || '?').split(/\s+/).map(w => w[0]).slice(0, 2).join('').toUpperCase();
  return <span className="avatar avatar-initials" style={{ ...style, fontSize: size * 0.38 }} aria-hidden="true">{initials}</span>;
}

export function RoleBadge({ role }) {
  const m = ROLE_META[role];
  if (!m) return null;
  return <span className={`role-badge role-${role}`}><span aria-hidden="true">{m.icon}</span> {m.label}</span>;
}

export function Field({ label, hint, error, children, htmlFor }) {
  return (
    <div className={`field ${error ? 'has-error' : ''}`}>
      {label && <label htmlFor={htmlFor}>{label}</label>}
      {children}
      {error ? <p className="field-error" role="alert"><AlertCircle size={14} aria-hidden="true" /> {error}</p>
        : hint ? <p className="field-hint">{hint}</p> : null}
    </div>
  );
}

export function Progress({ value, max = 100, label }) {
  const pct = max ? Math.min(100, Math.round((value / max) * 100)) : 0;
  return (
    <div className="progress" role="progressbar" aria-valuenow={pct} aria-valuemin={0} aria-valuemax={100} aria-label={label}>
      <span style={{ width: pct + '%' }} />
    </div>
  );
}

export function Tabs({ items, value, onChange, className = '' }) {
  return (
    <div className={`seg ${className}`} role="tablist">
      {items.map(it => {
        const v = typeof it === 'string' ? it : it.value;
        const l = typeof it === 'string' ? it : it.label;
        return (
          <button key={v} type="button" role="tab" aria-selected={value === v} className={value === v ? 'on' : ''} onClick={() => onChange(v)}>
            {l}
          </button>
        );
      })}
    </div>
  );
}

export function Empty({ icon: Icon, title, children }) {
  return (
    <div className="empty">
      {Icon && <span className="empty-icon"><Icon size={26} aria-hidden="true" /></span>}
      <h3>{title}</h3>
      {children && <p>{children}</p>}
    </div>
  );
}

export function Stat({ label, value, sub, icon: Icon, tone = 'blue' }) {
  return (
    <div className="stat">
      <div className="stat-top">
        <span className="stat-label">{label}</span>
        {Icon && <span className={`stat-icon tone-${tone}`}><Icon size={18} aria-hidden="true" /></span>}
      </div>
      <div className="stat-value">{value}</div>
      {sub && <div className="stat-sub">{sub}</div>}
    </div>
  );
}

export function Modal({ title, onClose, children, footer, wide }) {
  const ref = useRef(null);
  useEffect(() => {
    const onKey = e => e.key === 'Escape' && onClose();
    document.addEventListener('keydown', onKey);
    ref.current?.focus();
    document.body.style.overflow = 'hidden';
    return () => { document.removeEventListener('keydown', onKey); document.body.style.overflow = ''; };
  }, [onClose]);
  return (
    <div className="modal-back" onMouseDown={e => e.target === e.currentTarget && onClose()}>
      <div className={`modal ${wide ? 'modal-wide' : ''}`} role="dialog" aria-modal="true" aria-label={title} tabIndex={-1} ref={ref}>
        <header className="modal-head">
          <h2>{title}</h2>
          <IconButton icon={X} label="Close" onClick={onClose} />
        </header>
        <div className="modal-body">{children}</div>
        {footer && <footer className="modal-foot">{footer}</footer>}
      </div>
    </div>
  );
}

// ---- toasts ----------------------------------------------------------------
const ToastCtx = createContext(() => {});
export const useToast = () => useContext(ToastCtx);

export function ToastProvider({ children }) {
  const [items, setItems] = useState([]);
  const push = useCallback((text, tone = 'success') => {
    const id = Math.random().toString(36).slice(2);
    setItems(xs => [...xs, { id, text, tone }]);
    setTimeout(() => setItems(xs => xs.filter(x => x.id !== id)), 3200);
  }, []);
  return (
    <ToastCtx.Provider value={push}>
      {children}
      <div className="toasts" aria-live="polite">
        {items.map(t => (
          <div key={t.id} className={`toast toast-${t.tone}`}>
            {t.tone === 'error' ? <AlertCircle size={18} aria-hidden="true" /> : <CheckCircle2 size={18} aria-hidden="true" />}
            <span>{t.text}</span>
          </div>
        ))}
      </div>
    </ToastCtx.Provider>
  );
}

export function Confetti({ show }) {
  if (!show) return null;
  const colors = ['#8e2330', '#d9a441', '#f5d98a', '#1f7a4d', '#3a0f17'];
  return (
    <div className="confetti" aria-hidden="true">
      {Array.from({ length: 36 }, (_, i) => (
        <i key={i} style={{ left: (i * 37) % 100 + '%', background: colors[i % 5], animationDelay: (i % 9) * 0.06 + 's' }} />
      ))}
    </div>
  );
}
