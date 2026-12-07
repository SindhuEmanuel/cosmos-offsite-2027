import { Mail, MessageCircle, Users } from 'lucide-react';
import { GUILD_META, individualRanking, teamLabel, teamRanking, useDb } from '../api/store';
import { fmt } from '../lib/utils';

// Teams' share link needs a page URL. Replace with the app's public link once it is live.
const SHARE_URL = 'https://play.google.com/store/apps/details?id=com.kalinga.conquest';

export function resultsText(db) {
  const unit = db.settings.unitName;
  const teams = teamRanking(db);
  const people = individualRanking(db).filter(u => u.points > 0).slice(0, 5);
  const lines = [`🏆 ${db.settings.eventName} · Kalinga Challenge — results`, '', 'Kingdoms'];
  teams.forEach((t, i) => lines.push(`${i + 1}. ${GUILD_META[t.id].emblem} ${teamLabel(db, t.id)} — ${fmt(t.points)} ${unit}${t.rankTitle ? ` (${t.rankTitle.title})` : ''}`));
  if (people.length) {
    lines.push('', 'Top warriors');
    people.forEach((u, i) => lines.push(`${i + 1}. ${u.name} — ${fmt(u.points)} ${unit}`));
  }
  lines.push('', `Updated ${new Date().toLocaleString()}`);
  return lines.join('\n');
}

export default function ShareResults() {
  const db = useDb();
  const text = resultsText(db);
  const subject = `${db.settings.eventName} — results`;
  const links = [
    { key: 'email', label: 'Email', icon: Mail, href: `mailto:?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(text)}` },
    { key: 'teams', label: 'Teams', icon: Users, href: `https://teams.microsoft.com/share?href=${encodeURIComponent(SHARE_URL)}&msgText=${encodeURIComponent(text)}` },
    { key: 'whatsapp', label: 'WhatsApp', icon: MessageCircle, href: `https://wa.me/?text=${encodeURIComponent(text)}` },
  ];
  return (
    <div className="share-bar">
      <span className="share-label">Publish results</span>
      <div className="share-btns">
        {links.map(l => (
          <a key={l.key} className={`share-btn share-${l.key}`} href={l.href} target="_blank" rel="noopener noreferrer">
            <l.icon size={17} /> {l.label}
          </a>
        ))}
      </div>
    </div>
  );
}
