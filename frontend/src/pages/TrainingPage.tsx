import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../api/client';
import PageSkeleton from '../components/PageSkeleton';
import { useLanguage } from '../context/LanguageContext';
import type { TaskCard } from '../types';

type TrainingTask = TaskCard & { description?: string };

type TrainingListResponse = {
  mode: 'training';
  title: string;
  description: string;
  tasks: TrainingTask[];
};

function makeSeed(taskId: string): string {
  return `${taskId}-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

export default function TrainingPage() {
  const { t } = useLanguage();
  const [tasks, setTasks] = useState<TrainingTask[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    api<TrainingListResponse>('/api/training/tasks')
      .then((data) => {
        setTasks(data.tasks);
        setError('');
      })
      .catch((err) => setError(err instanceof Error ? err.message : t('training.load_error')))
      .finally(() => setLoading(false));
  }, [t]);

  if (loading) return <PageSkeleton lines={3} />;
  if (error) return <div className="alert error">{error}</div>;

  return (
    <div>
      <div className="page-header">
        <div>
          <span className="eyebrow">{t('training.eyebrow')}</span>
          <h1>{t('training.title')}</h1>
          <p className="muted">{t('training.description')}</p>
        </div>
      </div>

      <div className="training-info-grid">
        <div className="card">
          <strong>{t('training.unlimited_title')}</strong>
          <p className="muted">{t('training.unlimited_text')}</p>
        </div>
        <div className="card">
          <strong>{t('training.generated_title')}</strong>
          <p className="muted">{t('training.generated_text')}</p>
        </div>
        <div className="card">
          <strong>{t('training.safe_title')}</strong>
          <p className="muted">{t('training.safe_text')}</p>
        </div>
      </div>

      <div className="task-grid">
        {tasks.map((task) => (
          <Link
            key={task.task_id}
            to={`/training/tasks/${task.task_id}?seed=${encodeURIComponent(makeSeed(task.task_id))}`}
            className="task-card task-card--training"
          >
            <span className="badge ok">{t('training.practice')}</span>
            <span className="category">{task.category}</span>
            <h3>{task.title}</h3>
            <p>{task.description || `${task.points_total} ${t('assignment.steps')}`}</p>
            <div className="progress">
              <span style={{ width: '0%' }} />
            </div>
            <p>{task.points_total} {t('assignment.steps')} · {t('training.new_variant_each_start')}</p>
          </Link>
        ))}
      </div>
    </div>
  );
}
