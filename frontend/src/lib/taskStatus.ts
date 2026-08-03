import type { TaskCard } from '../types';

export function isTaskResolved(task: Pick<TaskCard, 'status'>): boolean {
  return task.status === 'completed' || task.status === 'manual_review';
}

export function getTaskStatusMeta(task: TaskCard, t?: (key: string) => string) {
  if (task.status === 'completed') {
    return {
      label: t ? t('status.ready') : 'Ready',
      badgeClass: 'task-status task-status--done',
      cardClass: 'task-card--done',
      stepperClass: 'stepper-node--done',
    };
  }
  if (task.status === 'manual_review') {
    return {
      label: t ? t('status.manual_review') : 'Manual review',
      badgeClass: 'task-status task-status--progress',
      cardClass: 'task-card--progress',
      stepperClass: 'stepper-node--progress',
    };
  }
  if (task.current_step > 0 || task.points_awarded > 0) {
    return {
      label: t ? t('status.in_progress') : 'In Progress',
      badgeClass: 'task-status task-status--progress',
      cardClass: 'task-card--progress',
      stepperClass: 'stepper-node--progress',
    };
  }
  return {
    label: t ? t('status.not_started') : 'Not started',
    badgeClass: 'task-status task-status--todo',
    cardClass: 'task-card--todo',
    stepperClass: '',
  };
}

export function findContinueTaskId(tasks: TaskCard[]): string | null {
  const pending = tasks.find((t) => !isTaskResolved(t));
  return pending?.task_id ?? null;
}
