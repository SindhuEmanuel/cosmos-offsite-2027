import { Link } from 'react-router-dom';
import { Camera, Check, ChevronRight, ClipboardList, Clock, FileText, Gamepad2, RotateCw, Users } from 'lucide-react';
import { Badge } from './ui';
import { completionCount, speedBonusFor, taskState } from '../api/store';
import { timeLeft } from '../lib/utils';

export const TYPE_META = {
  survey: { icon: ClipboardList, label: 'Survey' },
  confirm: { icon: Check, label: 'Confirmation' },
  spin: { icon: RotateCw, label: 'Spin the wheel' },
  photo: { icon: Camera, label: 'Photo' },
  xo: { icon: Gamepad2, label: 'Game' },
  text: { icon: FileText, label: 'Answer' },
};

export const STATE_LABEL = {
  done: ['Done', 'green'], review: ['In review', 'amber'], open: ['To do', 'blue'],
  retry: ['Try again', 'red'], closed: ['Closed', 'neutral'],
};

export function TaskRow({ db, me, task }) {
  const st = taskState(db, me.id, task);
  const Icon = TYPE_META[task.type]?.icon || FileText;
  const [label, tone] = STATE_LABEL[st];
  const nextBonus = task.speedBonus && st === 'open' ? speedBonusFor(db, completionCount(db, task.id) + 1) : 0;
  return (
    <Link to={`/tasks/${task.id}`} className="task-row">
      <span className={`task-status ${st}`}>{st === 'done' ? <Check size={20} /> : <Icon size={18} />}</span>
      <div className="grow">
        <div className="between">
          <div className="muted tiny strong">{task.code}</div>
          <Badge tone={tone}>{label}</Badge>
        </div>
        <h3 className="truncate">{task.title}</h3>
        <div className="task-meta">
          <Badge tone="blue">+{task.points} {db.settings.unitName}</Badge>
          {nextBonus > 0 && <Badge tone="amber">+{nextBonus} speed bonus</Badge>}
          {task.mode === 'Group' && <Badge icon={Users}>Group</Badge>}
          {task.closesAt && st !== 'done' && <Badge icon={Clock}>{timeLeft(task.closesAt)}</Badge>}
        </div>
      </div>
      <ChevronRight size={20} className="muted" />
    </Link>
  );
}
