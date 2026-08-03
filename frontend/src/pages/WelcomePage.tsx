import { useEffect, useState } from 'react';
import { Link, Navigate } from 'react-router-dom';
import PageSkeleton from '../components/PageSkeleton';
import AnimatedStatCard from '../components/AnimatedStatCard';
import { api } from '../api/client';
import { useAuth } from '../context/AuthContext';
import { useLanguage } from '../context/LanguageContext';
import { findContinueTaskId, isTaskResolved } from '../lib/taskStatus';
import type { Assignment, TaskCard } from '../types';

export default function WelcomePage() {
  const { user } = useAuth();
  const { t } = useLanguage();
  const [assignment, setAssignment] = useState<Assignment | null>(null);
  const [tasks, setTasks] = useState<TaskCard[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api<{ attempt: Assignment; tasks: TaskCard[] }>('/api/assignment/tasks')
      .then((d) => {
        setAssignment(d.attempt);
        setTasks(d.tasks);
      })
      .catch(() => {
        setAssignment(null);
        setTasks([]);
      })
      .finally(() => setLoading(false));
  }, []);

  if (user?.role === 'teacher') return <Navigate to="/admin" replace />;

  const done = tasks.filter(isTaskResolved).length;
  const progress = tasks.length ? Math.round((done / tasks.length) * 100) : 0;
  const continueId = findContinueTaskId(tasks);
  const submitted = assignment?.status === 'submitted';

  return (
    <div className="hero">
      <div className="hero-card animate-fade-in animate-scale-in">
        <span className="eyebrow">{t('welcome.diploma')}</span>
        <h1>{t('welcome.auto_check')}</h1>
        <p>
          {t('welcome.description')}
        </p>
        <div className="hero-actions">
          {submitted ? (
            <Link className="primary link-button" to="/my-result">
              {t('welcome.view_result')}
            </Link>
          ) : continueId ? (
            <Link className="primary link-button" to={`/tasks/${continueId}`}>
              {t('welcome.continue_exam')}
            </Link>
          ) : (
            <Link className="primary link-button" to="/assignment">
              {t('welcome.start_exam')}
            </Link>
          )}
          <Link className="ghost link-button" to="/training">
            {t('welcome.training')}
          </Link>
          <Link className="ghost link-button" to="/about">
            {t('welcome.instructions')}
          </Link>
        </div>
      </div>

      {loading ? (
        <PageSkeleton lines={2} />
      ) : assignment ? (
        <>
          <div className="stats-grid-dashboard animate-fade-in stagger-1">
            <AnimatedStatCard
              label={t('dashboard.progress')}
              value={progress}
              suffix="%"
              color="var(--c-main)"
              delay={0}
            />
            <AnimatedStatCard
              label={t('dashboard.submitted')}
              value={done}
              suffix={`/${tasks.length}`}
              color="var(--success)"
              delay={100}
            />
            <AnimatedStatCard
              label={t('common.variant')}
              value={assignment.variant_number}
              color="var(--c-dark)"
              delay={200}
            />
            {submitted && (
              <AnimatedStatCard
                label={t('welcome.grade')}
                value={assignment.grade ?? 0}
                color="var(--c-main)"
                delay={300}
              />
            )}
          </div>
          
          <div className="dashboard-panel card animate-fade-in stagger-2">
            <h2>{t('welcome.progress_details')}</h2>
            <div className="dashboard-progress">
              <div className="progress progress--lg">
                <span style={{ width: `${progress}%` }} />
              </div>
              <strong>{progress}%</strong>
            </div>
            <p className="muted">
              {t('common.variant')} {assignment.variant_number} · {t('result.tasks')} {done}/{tasks.length}
              {submitted && (
                <>
                  {' '}
                  · {t('welcome.submitted')} · {t('welcome.grade')} {assignment.grade ?? '—'}
                </>
              )}
            </p>
            <div className="hero-actions">
              <Link className="ghost link-button" to="/assignment">
                {t('welcome.all_tasks')}
              </Link>
              {!submitted && continueId && (
                <Link className="primary link-button" to={`/tasks/${continueId}`}>
                  {t('welcome.continue')}
                </Link>
              )}
            </div>
          </div>
        </>
      ) : null}

      <div className="feature-grid animate-fade-in stagger-2">
        <div>
          <strong>{t('welcome.step_check')}</strong>
          <span>{t('welcome.step_check_desc')}</span>
        </div>
        <div>
          <strong>{t('welcome.attempt_limit')}</strong>
          <span>{t('welcome.attempt_limit_desc')}</span>
        </div>
        <div>
          <strong>{t('welcome.independence_index')}</strong>
          <span>{t('welcome.independence_index_desc')}</span>
        </div>
      </div>
    </div>
  );
}
