import { useState } from 'react';
import { Zap } from 'lucide-react';
import { Button, Card, Field, useToast } from '../../components/ui';
import { saveSettings, useDb } from '../../api/store';

export default function Scoring() {
  const db = useDb();
  const toast = useToast();
  const [tiers, setTiers] = useState(db.settings.speedTiers);
  const [fort, setFort] = useState({ fortName: db.settings.fortName, fortGoal: db.settings.fortGoal, unitName: db.settings.unitName });
  const set = (i, k, v) => setTiers(ts => ts.map((t, j) => (j === i ? { ...t, [k]: Number(v) } : t)));

  const save = () => {
    const sorted = [...tiers].sort((a, b) => a.upTo - b.upTo);
    if (sorted.some(t => !(t.upTo > 0) || t.pts < 0)) return toast('Enter positive numbers for each tier', 'error');
    saveSettings({ speedTiers: sorted });
    setTiers(sorted);
    toast('Scoring rules saved');
  };

  const saveFort = () => {
    if (!fort.fortName.trim() || !fort.unitName.trim() || !(Number(fort.fortGoal) > 0)) return toast('Fill in all three fields', 'error');
    saveSettings({ fortName: fort.fortName.trim(), unitName: fort.unitName.trim(), fortGoal: Number(fort.fortGoal) });
    toast('Saved');
  };

  return (
    <div className="stack" style={{ maxWidth: 760 }}>
      <div className="page-head"><h1>Scoring rules</h1><p>Reward per task is set in the Task builder. Here you control the fort, the currency and the fastest-filler bonus.</p></div>
      <Card title="Maharaja Glory & the Kalinga fort" subtitle="The treasure currency and the goal kingdoms race towards" action={<span aria-hidden="true" style={{ fontSize: 22 }}>🏰</span>}>
        <div className="form">
          <Field label="Currency name" htmlFor="un" hint="Shown everywhere rewards appear, e.g. Glory"><input id="un" value={fort.unitName} maxLength={16} onChange={e => setFort({ ...fort, unitName: e.target.value })} /></Field>
          <Field label="Fort name" htmlFor="fn"><input id="fn" value={fort.fortName} maxLength={28} onChange={e => setFort({ ...fort, fortName: e.target.value })} /></Field>
          <Field label="Goal to capture the fort" htmlFor="fg" hint="A kingdom captures the fort when its members’ total reaches this number"><input id="fg" type="number" min="1" value={fort.fortGoal} onChange={e => setFort({ ...fort, fortGoal: e.target.value })} /></Field>
          <div><Button onClick={saveFort}>Save</Button></div>
        </div>
      </Card>
      <Card title="Fastest-filler bonus" subtitle="Awarded on top of the task reward, based on finishing order" action={<Zap size={20} className="text-amber" />}>
        <div className="stack-sm">
          {tiers.map((t, i) => (
            <div className="row" key={i} style={{ alignItems: 'flex-end' }}>
              <Field label={i === 0 ? 'First' : `Up to place`} htmlFor={`u${i}`}>
                <input id={`u${i}`} type="number" min="1" value={t.upTo} onChange={e => set(i, 'upTo', e.target.value)} />
              </Field>
              <Field label="Bonus Glory" htmlFor={`p${i}`}>
                <input id={`p${i}`} type="number" min="0" value={t.pts} onChange={e => set(i, 'pts', e.target.value)} />
              </Field>
            </div>
          ))}
        </div>
        <div className="info-box mt-16">
          Example: with the tiers above, the first {tiers[0]?.upTo} people to finish a task earn +{tiers[0]?.pts}; finishers up to place {tiers[1]?.upTo} earn +{tiers[1]?.pts}, and so on. Everyone still gets the full task reward.
        </div>
        <div className="mt-16"><Button onClick={save}>Save rules</Button></div>
      </Card>
      <Card title="How Glory works">
        <ul className="small muted" style={{ margin: 0, paddingLeft: 18, lineHeight: 1.8 }}>
          <li>Tasks that need review (photos, written answers) award Glory only when approved.</li>
          <li>Speed bonus is locked in at the moment of submission, so review delays never cost participants.</li>
          <li>Kingdom total = sum of the Glory of all its members. The first kingdom to reach the goal captures the fort.</li>
          <li>Use Participants → Adjust to give or remove Glory manually.</li>
        </ul>
      </Card>
    </div>
  );
}
