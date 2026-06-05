import type { TaskCard } from '../types';

export function getTaskStatusMeta(task: TaskCard) {
  if (task.status === 'completed') {
    return {
      label: 'Готово',
      badgeClass: 'task-status task-status--done',
      cardClass: 'task-card--done',
      stepperClass: 'stepper-node--done',
    };
  }
  if (task.current_step > 0 || task.points_awarded > 0) {
    return {
      label: 'В процессе',
      badgeClass: 'task-status task-status--progress',
      cardClass: 'task-card--progress',
      stepperClass: 'stepper-node--progress',
    };
  }
  return {
    label: 'Не начато',
    badgeClass: 'task-status task-status--todo',
    cardClass: 'task-card--todo',
    stepperClass: '',
  };
}

export function findContinueTaskId(tasks: TaskCard[]): string | null {
  const pending = tasks.find((t) => t.status !== 'completed');
  return pending?.task_id ?? null;
}
