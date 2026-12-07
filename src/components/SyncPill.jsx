import { useSyncExternalStore } from 'react';
import { subscribeStatus, syncStatus } from '../api/store';

const LABEL = { live: 'Live · shared', offline: 'Offline · retrying', connecting: 'Connecting…' };

// Small status chip for the shared Turso database. Hidden when running on local storage only.
export default function SyncPill() {
  const s = useSyncExternalStore(subscribeStatus, syncStatus);
  if (s === 'local') return null;
  return <span className={`sync-pill sync-${s}`} title="Shared database (Turso)"><i />{LABEL[s]}</span>;
}
