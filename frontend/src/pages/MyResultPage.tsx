import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import ActivityHeatMap from '../components/ActivityHeatMap';
import AnimatedInfographic from '../components/AnimatedInfographic';
import Breadcrumbs from '../components/Breadcrumbs';
import PageSkeleton from '../components/PageSkeleton';
import Timeline from '../components/Timeline';
import AttemptAnswersViewer from '../components/AttemptAnswersViewer';
import StudentAnalytics from '../components/StudentAnalytics';
import { api } from '../api/client';
import { getTaskStatusMeta, isTaskResolved } from '../lib/taskStatus';
import { useLanguage } from '../context/LanguageContext';
import type { Assignment, TaskCard } from '../types';

type MyResult = {
  attempt: Assignment;
  tasks: TaskCard[];
  flags: string[];
};

export default function MyResultPage() {
  const { t } = useLanguage();
  const [data, setData] = useState<MyResult | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    api<MyResult>('/api/assignment/my-result')
      .then(setData)
      .catch((err) => setError(err instanceof Error ? err.message : t('error.load_failed')))
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <PageSkeleton lines={5} />;
  if (error) return <div className="alert error">{error}</div>;
  if (!data) return null;

  const { attempt, tasks, flags } = data;
  const submitted = attempt.status === 'submitted';
  const score = attempt.effective_score ?? attempt.final_score;
  const grade = attempt.grade ?? 0;
  const done = tasks.filter(isTaskResolved).length;

  // Prepare timeline data
  const timelineData: Array<{ id: string; title: string; date: string; description: string; status: 'completed' | 'in-progress' | 'pending'; icon: string }> = tasks.map((task) => ({
    id: task.task_id,
    title: task.title,
    date: task.category,
    description: `${task.points_awarded}/${task.points_total} ${t('step.steps')} ${t('step.completed')}`,
    status: isTaskResolved(task) ? 'completed' : task.status === 'in_progress' ? 'in-progress' : 'pending',
    icon: '',
  }));

  return (
    <div>
      <Breadcrumbs
        items={[
          { label: t('nav.home'), to: '/' },
          { label: t('nav.my_result') },
        ]}
      />

      <div className="page-header">
        <div>
          <span className="eyebrow">{t('result.exam_results')}</span>
          <h1>{t('result.my_result')}</h1>
          <p className="muted">{t('common.variant')} {attempt.variant_number}</p>
        </div>
        {submitted && (
          <div className="grade-hero">
            <span className="grade-hero-score">{score}%</span>
            <span className="grade-hero-label">{t('result.auto_final')} {grade}</span>
          </div>
        )}
      </div>

      {!submitted && (
        <div className="alert error">
          {t('result.not_submitted')}{' '}
          <Link to="/assignment">{t('nav.assignment')}</Link>.
        </div>
      )}

      {submitted && (
        <>
          <AnimatedInfographic
            title={t('result.detail_stats')}
            items={[
              { label: t('result.accuracy'), value: attempt.accuracy_score, color: 'var(--success)' },
              { label: t('result.independence'), value: attempt.independence_score, color: 'var(--c-main)' },
              { label: t('result.auto_final'), value: attempt.final_score, color: 'var(--c-dark)' },
            ]}
            type="radial"
          />

          <div className="stats-grid">
            <div className="stat-card">
              <span className="stat-label">{t('result.accuracy')}</span>
              <strong className="stat-value">{attempt.accuracy_score}%</strong>
            </div>
            <div className="stat-card">
              <span className="stat-label">{t('result.independence')}</span>
              <strong className="stat-value">{attempt.independence_score}%</strong>
            </div>
            <div className="stat-card">
              <span className="stat-label">{t('result.tasks_completed')}</span>
              <strong className="stat-value">
                {done}/{tasks.length}
              </strong>
            </div>
            <div className="stat-card">
              <span className="stat-label">{t('result.auto_final')}</span>
              <strong className="stat-value">{attempt.final_score}%</strong>
            </div>
          </div>

          {attempt.teacher_adjusted_score != null && (
            <div className="card teacher-note">
              <strong>{t('result.teacher_adjustment')}:</strong> {attempt.teacher_adjusted_score}%
              {attempt.teacher_comment && <p className="muted">{attempt.teacher_comment}</p>}
            </div>
          )}

          {flags.length > 0 && (
            <div className="card flags-card">
              <h2>{t('result.independence_flags')}</h2>
              <ul className="flags-list">
                {flags.map((f, i) => (
                  <li key={i}>{f}</li>
                ))}
              </ul>
            </div>
          )}
        </>
      )}

      {/* Показываем частичную статистику даже если не сдано */}
      {!submitted && done > 0 && (
        <>
          <div className="stats-grid">
            <div className="stat-card">
              <span className="stat-label">{t('result.tasks_completed')}</span>
              <strong className="stat-value">
                {done}/{tasks.length}
              </strong>
            </div>
            <div className="stat-card">
              <span className="stat-label">{t('result.progress')}</span>
              <strong className="stat-value">{Math.round((done / tasks.length) * 100)}%</strong>
            </div>
          </div>

          <h2>{t('result.current_progress')}</h2>
          <Timeline items={timelineData} />
        </>
      )}

      {submitted && (
        <>
          <h2>{t('result.progress_timeline')}</h2>
          <Timeline items={timelineData} />

          <h2>{t('result.activity_analysis')}</h2>
          <ActivityHeatMap title={t('result.activity_days_hours')} attemptId={attempt.id} />
        </>
      )}

      <h2>{t('result.tasks')}</h2>
      <div className="task-grid">
        {tasks.map((task) => {
          const meta = getTaskStatusMeta(task, t);
          return (
            <div className="task-card task-card--static" key={task.task_id}>
              <span className={meta.badgeClass}>{meta.label}</span>
              <span className="category">{task.category}</span>
              <h3>{task.title}</h3>
              <div className="progress">
                <span style={{ width: `${Math.min(task.progress_percent, 100)}%` }} />
              </div>
              <p>
                {task.points_awarded}/{task.points_total} {t('step.steps')}
              </p>
              {submitted && isTaskResolved(task) && (
                <AttemptAnswersViewer attemptId={attempt.id} taskId={task.task_id} />
              )}
            </div>
          );
        })}
      </div>

      <div className="hero-actions" style={{ marginTop: 24 }}>
        <Link className="primary link-button" to="/assignment">
          {t('button.to_assignment')}
        </Link>
      </div>
    </div>
  );
}
