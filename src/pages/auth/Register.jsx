import { useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowRight, Camera, UserPlus } from 'lucide-react';
import AuthShell, { PasswordInput } from './AuthShell';
import { Avatar, Button, Field, useToast } from '../../components/ui';
import { getDb, register, validateAccount, validateRegistration } from '../../api/store';
import { compressImage, isPhotoAvatar } from '../../lib/utils';

import { AVATARS } from '../../lib/avatars';

export default function Register() {
  const nav = useNavigate();
  const toast = useToast();
  const fileRef = useRef(null);
  const [step, setStep] = useState(1);
  const [show, setShow] = useState(false);
  const [errors, setErrors] = useState({});
  const [f, setF] = useState({ name: '', email: '', empId: '', nick: '', avatar: AVATARS[0], username: '', password: '' });
  const set = (k, v) => { setF(x => ({ ...x, [k]: v })); setErrors(e => ({ ...e, [k]: undefined })); };

  const next1 = e => {
    e.preventDefault();
    const errs = validateRegistration(getDb(), f);
    setErrors(errs);
    if (Object.keys(errs).length) return;
    if (!f.username) set('username', f.email.split('@')[0].replace(/[^a-z0-9._]/gi, '').toLowerCase());
    if (!f.nick) set('nick', f.name.trim().split(/\s+/)[0]);
    setStep(3);
  };

  const finish = e => {
    e.preventDefault();
    const errs = validateAccount(getDb(), f);
    setErrors(errs);
    if (Object.keys(errs).length) return;
    try {
      register(f);
      nav('/', { replace: true });
      toast(`Welcome, ${f.nick}! Start with Task 1.`);
    } catch (err) {
      toast(err.message, 'error');
    }
  };

  const pickPhoto = async e => {
    try { set('avatar', await compressImage(e.target.files[0], 240, 0.8)); }
    catch (err) { toast(err.message, 'error'); }
    e.target.value = '';
  };

  const avatarPicker = (
    <Field label="Choose your royal avatar" error={errors.avatar} hint="Pick an emblem or upload your own photo">
      <div className="avatar-grid">
        <button type="button" className={isPhotoAvatar(f.avatar) ? 'on' : ''} onClick={() => fileRef.current.click()} aria-label="Upload a photo">
          {isPhotoAvatar(f.avatar) ? <img src={f.avatar} alt="" /> : <Camera size={22} color="#e3b455" />}
        </button>
        {AVATARS.map(a => (
          <button type="button" key={a} className={f.avatar === a ? 'on' : ''} onClick={() => set('avatar', a)} aria-label={`Avatar ${a}`} aria-pressed={f.avatar === a}>
            <Avatar user={{ avatar: a }} size={44} />
          </button>
        ))}
      </div>
      <input ref={fileRef} type="file" accept="image/*" hidden onChange={pickPhoto} />
    </Field>
  );

  return (
    <AuthShell title="Join COSMOS Offsite 2027">
      <header>
        <div className="steps" aria-label={`Step ${step === 3 ? 2 : 1} of 2`}>
          {[1, 2].map(i => <span key={i} className={i <= (step === 3 ? 2 : 1) ? 'on' : ''} />)}
        </div>
        <h2 className="mt-16">{step === 1 ? 'Your details' : 'Choose a nickname and sign-in'}</h2>
        <p>{step === 1 ? 'All fields are mandatory.' : 'Almost done — pick how you’ll sign in.'}</p>
      </header>

      {step === 1 && (
        <form className="form" onSubmit={next1} noValidate>
          <div className="avatar-preview">
            <Avatar user={{ avatar: f.avatar, name: f.name }} size={56} />
            <div className="grow"><b>{f.name || 'Your name'}</b><div className="small muted">This is how colleagues will see you</div></div>
          </div>
          {avatarPicker}
          <Field label="Full name" htmlFor="name" error={errors.name}>
            <input id="name" autoComplete="name" value={f.name} onChange={e => set('name', e.target.value)} placeholder="Your full name" />
          </Field>
          <Field label="Email ID" htmlFor="email" error={errors.email}>
            <input id="email" type="email" inputMode="email" autoComplete="email" autoCapitalize="none" value={f.email}
              onChange={e => set('email', e.target.value)} placeholder="name@example.com" />
          </Field>
          <Field label="Employee ID (optional)" htmlFor="emp" error={errors.empId}>
            <input id="emp" autoCapitalize="characters" value={f.empId} onChange={e => set('empId', e.target.value)} placeholder="e.g. 1045829" />
          </Field>
          <Button type="submit" size="lg" block icon={ArrowRight}>Continue</Button>
        </form>
      )}

      {step === 3 && (
        <form className="form" onSubmit={finish} noValidate>
          <div className="avatar-preview">
            <Avatar user={{ avatar: f.avatar, name: f.name }} size={56} />
            <div className="grow">
              <b>{f.nick || 'Your nickname'}</b>
              <div className="small muted">{f.name}</div>
            </div>
          </div>
          <Field label="Nickname" htmlFor="nick" error={errors.nick}>
            <input id="nick" maxLength={20} value={f.nick} onChange={e => set('nick', e.target.value)} placeholder="e.g. AJ" />
          </Field>
          <Field label="Username" htmlFor="un" error={errors.username} hint="You’ll use this to sign in">
            <input id="un" autoCapitalize="none" autoComplete="username" value={f.username} onChange={e => set('username', e.target.value)} />
          </Field>
          <Field label="Password" htmlFor="pw" error={errors.password} hint="At least 6 characters">
            <PasswordInput id="pw" autoComplete="new-password" show={show} onToggle={() => setShow(!show)} value={f.password} onChange={e => set('password', e.target.value)} />
          </Field>
          <Button type="submit" size="lg" block icon={UserPlus}>Create account</Button>
        </form>
      )}

      <p className="auth-switch">Already registered? <Link to="/login"><button type="button">Sign in</button></Link></p>
    </AuthShell>
  );
}
