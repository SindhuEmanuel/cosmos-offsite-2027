import { useEffect, useState } from 'react';

export default function Countdown({ to }) {
  const [now, setNow] = useState(Date.now());
  useEffect(() => { const t = setInterval(() => setNow(Date.now()), 1000); return () => clearInterval(t); }, []);
  const left = Math.max(0, (to || now) - now);
  const parts = [['Days', Math.floor(left / 864e5)], ['Hours', Math.floor(left / 36e5) % 24], ['Mins', Math.floor(left / 6e4) % 60], ['Secs', Math.floor(left / 1e3) % 60]];
  return (
    <div className="countdown" role="timer" aria-label="Time until the event ends">
      {parts.map(([l, v]) => <div key={l}><b>{String(v).padStart(2, '0')}</b><span>{l}</span></div>)}
    </div>
  );
}
