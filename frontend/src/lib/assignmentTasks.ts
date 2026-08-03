import type { TaskCard } from '../types';
import { isTaskResolved } from './taskStatus';

export const LAST_TASK_ID = 'theory-essay';

export function incompleteTasks(tasks: TaskCard[]): TaskCard[] {
  return tasks.filter((t) => !isTaskResolved(t));
}

export function nextTaskId(tasks: TaskCard[], currentTaskId: string): string | null {
  const idx = tasks.findIndex((t) => t.task_id === currentTaskId);
  if (idx < 0 || idx >= tasks.length - 1) return null;
  return tasks[idx + 1].task_id;
}

export function isLastTask(tasks: TaskCard[], taskId: string): boolean {
  if (tasks.length === 0) return taskId === LAST_TASK_ID;
  return tasks[tasks.length - 1].task_id === taskId;
}
