import { useState } from 'react';
import { Heart, Image as ImageIcon, Megaphone, Newspaper, Trophy, UserPlus } from 'lucide-react';
import { Avatar, Card, Empty, Modal, Tabs } from '../../components/ui';
import { nameOf, submissionFor, toggleLike, useDb, useSessionUser, userById } from '../../api/store';
import { timeAgo } from '../../lib/utils';

const KIND_ICON = { info: [Megaphone, 'tone-blue'], join: [UserPlus, 'tone-green'], task: [Trophy, 'tone-amber'], photo: [ImageIcon, 'tone-blue'] };

export default function Feed() {
  const db = useDb();
  const me = useSessionUser();
  const [tab, setTab] = useState('feed');
  const [zoom, setZoom] = useState(null);

  const photos = db.submissions.filter(s => s.status === 'approved' && s.data?.photo).sort((a, b) => b.at - a.at);
  const subOf = id => db.submissions.find(s => s.id === id);

  return (
    <div className="stack">
      <div className="page-head">
        <h1>Royal court</h1>
        <p>Proclamations and deeds from across the realm.</p>
      </div>
      <Tabs value={tab} onChange={setTab} items={[{ value: 'feed', label: 'Chronicle' }, { value: 'photos', label: `Photos (${photos.length})` }]} />

      {tab === 'feed' ? (
        <Card>
          {db.feed.length === 0 && <Empty icon={Newspaper} title="Nothing yet">Activity will appear here as people complete tasks.</Empty>}
          {db.feed.map(f => {
            const [Icon, tone] = KIND_ICON[f.kind] || KIND_ICON.info;
            const u = f.userId ? userById(db, f.userId) : null;
            const s = f.subId ? subOf(f.subId) : null;
            const likes = s ? (db.likes[s.id] || []) : [];
            return (
              <div className="feed-item" key={f.id}>
                {u ? <Avatar user={u} size={40} /> : <span className={`feed-icon ${tone}`}><Icon size={18} /></span>}
                <div className="grow">
                  <div><b>{u ? nameOf(db, f.userId) : 'Organisers'}</b> <span className="muted">{f.text}</span></div>
                  <div className="tiny muted">{timeAgo(f.at)}</div>
                  {s?.data?.photo && (
                    <>
                      <img className="feed-photo" src={s.data.photo} alt={s.data.caption || 'Shared photo'} loading="lazy" />
                      {s.data.caption && <p className="small mt-8">{s.data.caption}</p>}
                      <button className={`like-btn ${likes.includes(me.id) ? 'on' : ''}`} aria-pressed={likes.includes(me.id)} onClick={() => toggleLike(me.id, s.id)}>
                        <Heart size={16} fill={likes.includes(me.id) ? 'currentColor' : 'none'} /> {likes.length || ''} {likes.length === 1 ? 'like' : 'likes'}
                      </button>
                    </>
                  )}
                </div>
              </div>
            );
          })}
        </Card>
      ) : (
        <Card title="Photo gallery" subtitle="Approved photos from the challenges">
          {photos.length === 0 ? <Empty icon={ImageIcon} title="No photos yet">Complete a photo challenge to be the first.</Empty> : (
            <div className="gallery">
              {photos.map(s => (
                <button key={s.id} onClick={() => setZoom(s)} aria-label={`Open photo by ${nameOf(db, s.userId)}`}>
                  <img src={s.data.photo} alt={s.data.caption || ''} loading="lazy" />
                  <span>{userById(db, s.userId)?.nick}</span>
                </button>
              ))}
            </div>
          )}
        </Card>
      )}

      {zoom && (
        <Modal title={nameOf(db, zoom.userId)} onClose={() => setZoom(null)}>
          <img className="photo-preview" src={zoom.data.photo} alt={zoom.data.caption || ''} />
          {zoom.data.caption && <p className="mt-12">{zoom.data.caption}</p>}
        </Modal>
      )}
    </div>
  );
}
