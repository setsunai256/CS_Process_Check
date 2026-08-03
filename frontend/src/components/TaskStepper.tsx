import { Link } from 'react-router-dom';
import type { TaskCard } from '../types';
import { getTaskStatusMeta } from '../lib/taskStatus';
import { useLanguage } from '../context/LanguageContext';

type Props = {
  tasks: TaskCard[];
  currentTaskId?: string;
};

export default function TaskStepper({ tasks, currentTaskId }: Props) {
  const { t: tFn } = useLanguage();
  return (
    <div className="task-stepper" role="list">
      {tasks.map((t, index) => {
        const meta = getTaskStatusMeta(t, tFn);
        const active = t.task_id === currentTaskId;
        return (
          <Link
            key={t.task_id}
            to={`/tasks/${t.task_id}`}
            className={`stepper-node ${meta.stepperClass}${active ? ' stepper-node--active' : ''}`}
            role="listitem"
            title={t.title}
          >
            <span className="stepper-index">{index + 1}</span>
            <span className="stepper-label">{index + 1}</span>
          </Link>
        );
      })}
    </div>
  );
}
