import { useMemo, useRef, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, Camera, CheckCircle2, Clock, Info, RotateCw, Send, Users, Zap } from 'lucide-react';
import { Badge, Button, Card, Confetti, Field, useToast } from '../../components/ui';
import { STATE_LABEL, TYPE_META } from '../../components/taskUi';
import {
  completionCount, spinForTeam, speedBonusFor, submissionFor, submitTask, taskState, teamLabel, useDb, useSessionUser,
} from '../../api/store';
import { GUILD_META } from '../../api/store';
import { compressImage, timeLeft } from '../../lib/utils';

const SURVEY = [
  { key: 'ready', q: 'How ready do you feel to lead at the offsite?', type: 'scale' },
  { key: 'focus', q: 'Which area do you most want to focus on?', type: 'choice', options: ['Strategy', 'People', 'Delivery', 'Innovation'] },
  { key: 'expect', q: 'What is one thing you hope to take away?', type: 'text' },
];

export default function TaskDetail() {
  const { id } = useParams();
  const nav = useNavigate();
  const db = useDb();
  const me = useSessionUser();
  const task = db.tasks.find(t => t.id === id);
  const [celebrate, setCelebrate] = useState(false);
  // the kingdom is saved the instant the wheel starts; keep the wheel on screen until the animation ends
  const [spinKeep, setSpinKeep] = useState(false);
  if (!task || task.status !== 'live') {
    return <div className="stack"><Link to="/tasks" className="back-link"><ArrowLeft size={16} /> Tasks</Link>
      <Card><p>This task isn’t available right now.</p></Card></div>;
  }
  const st = taskState(db, me.id, task);
  const sub = submissionFor(db, me.id, task.id);
  const [stLabel, stTone] = STATE_LABEL[st];
  const Icon = TYPE_META[task.type]?.icon || Info;
  const rank = completionCount(db, task.id) + 1;
  const bonusNow = task.speedBonus ? speedBonusFor(db, rank) : 0;
  const celebrateNow = () => { setCelebrate(true); setTimeout(() => setCelebrate(false), 1800); };
  const canAct = st === 'open' || st === 'retry';
  const showWheel = task.type === 'spin' && (canAct || spinKeep);

  return (
    <div className="stack">
      <Confetti show={celebrate} />
      <button className="back-link" onClick={() => (window.history.length > 1 ? nav(-1) : nav('/tasks'))}><ArrowLeft size={16} /> Back</button>

      <Card className="task-hero">
        <div className="between">
          <span className="muted small strong">{task.code}</span>
          <Badge tone={stTone}>{stLabel}</Badge>
        </div>
        <h1 style={{ marginTop: 6 }}>{task.title}</h1>
        <p className="muted mt-8">{task.desc}</p>
        <div className="task-meta">
          <Badge tone="blue"><Icon size={13} /> {TYPE_META[task.type]?.label}</Badge>
          <Badge tone="blue">+{task.points} {db.settings.unitName}</Badge>
          {task.mode === 'Group' && <Badge><Users size={13} /> Group</Badge>}
          {task.closesAt && <Badge><Clock size={13} /> {timeLeft(task.closesAt)}</Badge>}
        </div>
      </Card>

      {canAct && task.speedBonus && (
        <div className="info-box">
          <Zap size={18} />
          <div>
            <b>Speed bonus</b>
            <div>{bonusNow > 0
              ? <>You’d finish <b>#{rank}</b> — earn <b>+{bonusNow} extra {db.settings.unitName}</b> if you submit now.</>
              : 'Bonus places are filled, but you still earn the full Glory reward.'}</div>
          </div>
        </div>
      )}

      {st === 'done' && sub && !spinKeep && <DonePanel sub={sub} task={task} team={sub.team} db={db} />}
      {st === 'review' && (
        <Card><div className="done-panel">
          <span className="done-icon tone-amber"><Clock size={32} /></span>
          <h2 className="mt-12">Submitted — waiting for review</h2>
          <p className="muted mt-8">The organisers will check your entry. Glory{sub?.bonus ? ` (including your +${sub.bonus} speed bonus)` : ''} are added once approved.</p>
          <div className="mt-16"><Link to="/tasks"><Button variant="secondary">Back to tasks</Button></Link></div>
        </div></Card>
      )}
      {st === 'closed' && <Card><p className="muted">This task has closed. Contact the organisers if you missed it.</p></Card>}

      {showWheel && <SpinWheel me={me} onStart={() => setSpinKeep(true)} onDone={celebrateNow} onContinue={() => nav('/tasks')} />}

      {canAct && task.type !== 'spin' && (
        <>
          {st === 'retry' && <div className="notice">Your previous submission wasn’t accepted. Please try again.</div>}
          {task.type === 'survey' && <SurveyForm task={task} me={me} onDone={celebrateNow} />}
          {task.type === 'confirm' && <ConfirmForm task={task} me={me} onDone={celebrateNow} />}
          {task.type === 'text' && <TextForm task={task} me={me} onDone={celebrateNow} />}
          {task.type === 'photo' && <PhotoForm task={task} me={me} onDone={celebrateNow} />}
          {task.type === 'xo' && <XoGame task={task} me={me} onDone={celebrateNow} />}
        </>
      )}
    </div>
  );
}

function DonePanel({ sub, task, team, db }) {
  return (
    <Card><div className="done-panel">
      <span className="done-icon"><CheckCircle2 size={34} /></span>
      <h2 className="mt-12">{task.type === 'spin' ? `You’ve joined ${teamLabel(db, team)}` : 'Task complete'}</h2>
      {task.type === 'spin' && <p className="muted mt-8">{db.settings.teamsRevealed ? teamLabel(db, team) : 'Your kingdom name will be revealed at kickoff.'}</p>}
      <div className="breakdown">
        <div><span className="muted">Task reward</span><span>+{sub.points} {db.settings.unitName}</span></div>
        {sub.bonus > 0 && <div><span className="muted">Speed bonus (#{sub.rank})</span><span className="text-amber">+{sub.bonus}</span></div>}
        <div className="total"><span>Total earned</span><span>+{sub.points + sub.bonus} {db.settings.unitName}</span></div>
      </div>
      <div className="mt-24 row wrap" style={{ justifyContent: 'center' }}>
        <Link to="/tasks"><Button variant="secondary">More tasks</Button></Link>
        <Link to="/leaderboard"><Button>See the fort race</Button></Link>
      </div>
    </div></Card>
  );
}

function useSubmit(task, me, onDone) {
  const toast = useToast();
  const [busy, setBusy] = useState(false);
  return async data => {
    setBusy(true);
    try {
      const s = submitTask(me.id, task.id, data);
      if (s.status === 'approved') { onDone(); toast(`+${s.points + s.bonus} Glory earned!`); }
      else toast('Submitted for review');
    } catch (e) { toast(e.message, 'error'); }
    setBusy(false);
  };
}

function SurveyForm({ task, me, onDone }) {
  const send = useSubmit(task, me, onDone);
  const [a, setA] = useState({});
  const ok = SURVEY.every(q => (a[q.key] || '').toString().trim());
  return (
    <Card title="Quick survey" subtitle="Takes about a minute">
      <form className="form" onSubmit={e => { e.preventDefault(); send(a); }}>
        {SURVEY.map((q, i) => (
          <Field key={q.key} label={`${i + 1}. ${q.q}`}>
            {q.type === 'scale' && (
              <div className="scale" role="radiogroup" aria-label={q.q}>
                {[1, 2, 3, 4, 5].map(n => <button type="button" key={n} role="radio" aria-checked={a[q.key] === n} className={`choice ${a[q.key] === n ? 'on' : ''}`} onClick={() => setA({ ...a, [q.key]: n })}>{n}</button>)}
              </div>
            )}
            {q.type === 'choice' && (
              <div className="choice-row">{q.options.map(o => <button type="button" key={o} className={`choice ${a[q.key] === o ? 'on' : ''}`} onClick={() => setA({ ...a, [q.key]: o })}>{o}</button>)}</div>
            )}
            {q.type === 'text' && <textarea value={a[q.key] || ''} maxLength={300} onChange={e => setA({ ...a, [q.key]: e.target.value })} />}
          </Field>
        ))}
        <Button type="submit" size="lg" block icon={Send} disabled={!ok}>Submit survey</Button>
      </form>
    </Card>
  );
}

function ConfirmForm({ task, me, onDone }) {
  const send = useSubmit(task, me, onDone);
  const fields = task.config.fields || [];
  const [v, setV] = useState({});
  const ok = fields.every(f => (v[f.key] || '').trim());
  return (
    <Card title="Confirm" subtitle="Enter the details from your booking">
      <form className="form" onSubmit={e => { e.preventDefault(); send(v); }}>
        {fields.map(f => (
          <Field key={f.key} label={f.label} htmlFor={f.key}>
            {f.options
              ? <div className="choice-row">{f.options.map(o => <button type="button" key={o} className={`choice ${v[f.key] === o ? 'on' : ''}`} onClick={() => setV({ ...v, [f.key]: o })}>{o}</button>)}</div>
              : <input id={f.key} autoCapitalize="characters" placeholder={f.placeholder} value={v[f.key] || ''} onChange={e => setV({ ...v, [f.key]: e.target.value })} />}
          </Field>
        ))}
        <Button type="submit" size="lg" block icon={CheckCircle2} disabled={!ok}>Confirm done</Button>
      </form>
    </Card>
  );
}

function TextForm({ task, me, onDone }) {
  const send = useSubmit(task, me, onDone);
  const [t, setT] = useState('');
  return (
    <Card title="Your answer">
      <form className="form" onSubmit={e => { e.preventDefault(); send({ text: t.trim() }); }}>
        <Field hint={`${t.length}/300`}><textarea value={t} maxLength={300} onChange={e => setT(e.target.value)} placeholder="Type your answer…" /></Field>
        <Button type="submit" size="lg" block icon={Send} disabled={!t.trim()}>Submit answer</Button>
      </form>
    </Card>
  );
}

function PhotoForm({ task, me, onDone }) {
  const toast = useToast();
  const send = useSubmit(task, me, onDone);
  const ref = useRef(null);
  const [img, setImg] = useState('');
  const [cap, setCap] = useState('');
  const pick = async e => {
    try { setImg(await compressImage(e.target.files[0])); } catch (err) { toast(err.message, 'error'); }
    e.target.value = '';
  };
  return (
    <Card title="Upload your photo">
      <div className="form">
        <input ref={ref} type="file" accept="image/*" capture="user" hidden onChange={pick} />
        {img ? <img className="photo-preview" src={img} alt="Your photo preview" />
          : <button type="button" className="photo-drop" onClick={() => ref.current.click()}>
              <Camera size={30} /><b>Take or choose a photo</b><span className="small">JPG or PNG</span></button>}
        {img && <Button variant="secondary" size="sm" onClick={() => ref.current.click()}>Choose a different photo</Button>}
        <Field label="Caption (optional)"><input value={cap} maxLength={80} onChange={e => setCap(e.target.value)} placeholder="Add a short caption" /></Field>
        <Button size="lg" block icon={Send} disabled={!img} onClick={() => send({ photo: img, caption: cap.trim() })}>Submit for review</Button>
      </div>
    </Card>
  );
}

// ---- Tic-Tac-Toe vs. bot ---------------------------------------------------
const LINES = [[0, 1, 2], [3, 4, 5], [6, 7, 8], [0, 3, 6], [1, 4, 7], [2, 5, 8], [0, 4, 8], [2, 4, 6]];
const winner = b => LINES.find(l => b[l[0]] && l.every(i => b[i] === b[l[0]]));

function XoGame({ task, me, onDone }) {
  const send = useSubmit(task, me, onDone);
  const [b, setB] = useState(Array(9).fill(''));
  const [over, setOver] = useState('');
  const line = useMemo(() => winner(b), [b]);

  const play = i => {
    if (over || b[i]) return;
    const nb = [...b]; nb[i] = 'X';
    if (winner(nb)) { setB(nb); return setOver('won'); }
    if (nb.every(Boolean)) { setB(nb); return setOver('draw'); }
    const free = nb.map((v, k) => (v ? -1 : k)).filter(k => k >= 0);
    const tryWin = p => free.find(k => { const c = [...nb]; c[k] = p; return winner(c); });
    // bot blocks and wins, but picks randomly otherwise so a human can win
    let m = tryWin('O');
    if (m === undefined) m = tryWin('X');
    if (m === undefined) m = free[Math.floor(Math.random() * free.length)];
    nb[m] = 'O';
    setB(nb);
    if (winner(nb)) setOver('lost'); else if (nb.every(Boolean)) setOver('draw');
  };
  const reset = () => { setB(Array(9).fill('')); setOver(''); };

  return (
    <Card title="You are X" subtitle="Get three in a row to win">
      <div className="ttt" role="group" aria-label="Tic-Tac-Toe board">
        {b.map((v, i) => (
          <button key={i} type="button" disabled={!!over || !!v} aria-label={`Square ${i + 1}${v ? ', ' + v : ', empty'}`}
            className={`${v === 'O' ? 'o' : ''} ${line?.includes(i) ? 'win' : ''}`} onClick={() => play(i)}>{v === 'X' ? '✕' : v === 'O' ? '○' : ''}</button>
        ))}
      </div>
      <div className="center mt-16 stack-sm">
        {!over && <p className="muted small">Your move</p>}
        {over === 'won' && <><p className="strong text-green">You won! 🎉</p>
          <Button size="lg" block icon={Send} onClick={() => send({ result: 'won' })}>Claim Glory</Button></>}
        {(over === 'lost' || over === 'draw') && <><p className="strong">{over === 'draw' ? 'It’s a draw.' : 'The bot won this round.'} Try again!</p>
          <Button size="lg" block variant="secondary" icon={RotateCw} onClick={reset}>Play again</Button></>}
      </div>
    </Card>
  );
}

// ---- Spin wheel (Task 4) ---------------------------------------------------
const WHEEL_COLORS = ['#b3202f', '#2456a8', '#1f7a45', '#6b3a9c'];

function SpinWheel({ me, onStart, onDone, onContinue }) {
  const toast = useToast();
  const [angle, setAngle] = useState(0);
  const [spinning, setSpinning] = useState(false);
  const [result, setResult] = useState(null);

  const spin = () => {
    if (spinning || me.team) return;
    setSpinning(true);
    let team;
    try { team = spinForTeam(me.id); }
    catch (e) { setSpinning(false); return toast(e.message, 'error'); }
    onStart();
    // each slice is 90°, slice i is centred at i*90+45 (clockwise from the top).
    // The pointer is at the top, so rotate so the winning slice centre lands at 0°.
    const centre = (team - 1) * 90 + 45;
    setAngle(360 * 6 + (360 - centre));
    setTimeout(() => { setSpinning(false); setResult(team); onDone(); }, 4300);
  };

  const polar = (a, r) => [100 + r * Math.sin((a * Math.PI) / 180), 100 - r * Math.cos((a * Math.PI) / 180)];
  const slice = i => {
    const [x1, y1] = polar(i * 90, 96), [x2, y2] = polar((i + 1) * 90, 96);
    return `M100 100 L${x1} ${y1} A96 96 0 0 1 ${x2} ${y2} Z`;
  };

  return (
    <Card title="Spin to join your kingdom" subtitle="You only get one spin">
      <div className="wheel-wrap">
        <div className="wheel-box">
          <span className="wheel-pointer" />
          <svg className="wheel-svg" viewBox="0 0 200 200" style={{ transform: `rotate(${angle}deg)` }} role="img" aria-label="Kingdom wheel">
            {[0, 1, 2, 3].map(i => {
              const [tx, ty] = polar(i * 90 + 45, 62);
              return (
                <g key={i}>
                  <path d={slice(i)} fill={WHEEL_COLORS[i]} stroke="#e3b455" strokeWidth="2" />
                  <text x={tx} y={ty} fill="#fff" fontSize="26" textAnchor="middle" dominantBaseline="middle"
                    transform={`rotate(${i * 90 + 45} ${tx} ${ty})`}>{GUILD_META[i + 1].emblem}</text>
                </g>
              );
            })}
            <circle cx="100" cy="100" r="98" fill="none" stroke="#e3b455" strokeWidth="4" /><circle cx="100" cy="100" r="17" fill="#2a1305" stroke="#e3b455" strokeWidth="4" />
            <text x="100" y="100" textAnchor="middle" dominantBaseline="middle" fontSize="6.5" fontWeight="800" fill="#e3b455">COSMOS</text>
          </svg>
        </div>
        {result ? (
          <div className="team-reveal">
            <p className="muted">You’re joining</p>
            <div style={{ fontSize: 54 }} aria-hidden="true">{GUILD_META[result].emblem}</div>
            <h1 className="text-blue">{GUILD_META[result].name}</h1>
            <p className="muted small mt-8">{GUILD_META[result].motto} · +50 Glory added.</p>
            <div className="mt-16"><Button size="lg" onClick={onContinue}>Continue</Button></div>
          </div>
        ) : spinning ? (
          <Button size="lg" icon={RotateCw} disabled>Spinning…</Button>
        ) : (
          <>
            <Button size="lg" icon={RotateCw} onClick={spin} disabled={spinning}>{spinning ? 'Spinning…' : 'Spin the wheel'}</Button>
            <p className="muted small center">Kingdoms are balanced automatically, so every team stays about the same size.</p>
          </>
        )}
      </div>
    </Card>
  );
}
