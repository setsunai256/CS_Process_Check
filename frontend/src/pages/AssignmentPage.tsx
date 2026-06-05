import { useEffect, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { api } from '../api/client';
import Breadcrumbs from '../components/Breadcrumbs';
import DeadlinePanel from '../components/DeadlinePanel';
import PageSkeleton from '../components/PageSkeleton';
import SubmitAssignmentModal from '../components/SubmitAssignmentModal';
import TaskStepper from '../components/TaskStepper';
import { useToast } from '../context/ToastContext';
import { useLanguage } from '../context/LanguageContext';
import { useSubmitAssignment, type SubmitResult } from '../hooks/useSubmitAssignment';
import { incompleteTasks } from '../lib/assignmentTasks';
import { findContinueTaskId, getTaskStatusMeta } from '../lib/taskStatus';
import type { Assignment, TaskCard } from '../types';

type LocationState = {
  highlightIncomplete?: boolean;
  submitResult?: SubmitResult;
};

export default function AssignmentPage() {
  const location = useLocation();
  const navigate = useNavigate();
  const toast = useToast();
  const { t } = useLanguage();
  const locState = (location.state as LocationState | null) ?? {};
  const [assignment, setAssignment] = useState<Assignment | null>(null);
  const [tasks, setTasks] = useState<TaskCard[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [highlightIncomplete, setHighlightIncomplete] = useState(
    Boolean(locState.highlightIncomplete),
  );
  const [showSubmitModal, setShowSubmitModal] = useState(false);
  const { submit: submitAssignment, submitting, error: submitError } = useSubmitAssignment();

  async function load() {
    try {
      const d = await api<{ attempt: Assignment; tasks: TaskCard[] }>('/api/assignment/tasks');
      setAssignment(d.attempt);
      setTasks(d.tasks);
      setError('');
    } catch (err) {
      setError(err instanceof Error ? err.message : t('error.load_failed'));
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    load();
  }, []);

  useEffect(() => {
    if (locState.highlightIncomplete) setHighlightIncomplete(true);
    if (locState.highlightIncomplete || locState.submitResult) {
      navigate(location.pathname, { replace: true, state: {} });
    }
  }, [location.key]);

  useEffect(() => {
    if (submitError) toast.error(submitError);
  }, [submitError, toast]);

  function requestSubmit() {
    const pending = incompleteTasks(tasks);
    if (pending.length > 0) {
      setShowSubmitModal(true);
      return;
    }
    void confirmSubmit();
  }

  async function confirmSubmit() {
    const r = await submitAssignment();
    if (!r) return;
    setShowSubmitModal(false);
    setHighlightIncomplete(false);
    toast.success(`${t('assignment.submitted_success')} ${r.grade}`);
    await load();
    navigate('/my-result');
  }

  function cancelSubmit() {
    setShowSubmitModal(false);
    setHighlightIncomplete(true);
    toast.info(t('assignment.continue_incomplete'));
  }

  if (loading) return <PageSkeleton />;
  if (error) return <div className="alert error">{error}</div>;
  if (!assignment) return null;

  const done = tasks.filter((t) => t.status === 'completed').length;
  const pending = incompleteTasks(tasks);
  const progress = tasks.length ? Math.round((done / tasks.length) * 100) : 0;
  const continueId = findContinueTaskId(tasks);

  return (
    <div>
      <Breadcrumbs
        items={[{ label: t('nav.home'), to: '/' }, { label: t('nav.assignment') }]}
      />

      <div className="page-header">
        <div>
          <span className="eyebrow">{t('assignment.title')}</span>
          <h1>{t('assignment.variant')} {assignment.variant_number}</h1>
          <p className="muted">
            {t('assignment.completed')} {done} / {tasks.length} · {progress}%
          </p>
        </div>
        <div className="assignment-deadline-col">
          <DeadlinePanel
            attemptId={assignment.id}
            deadlineAt={assignment.deadline_at}
            enabled={assignment.status === 'in_progress'}
          />
          {assignment.status === 'in_progress' && continueId && (
            <Link className="ghost link-button" to={`/tasks/${continueId}`}>
              {t('welcome.continue')}
            </Link>
          )}
          {assignment.status === 'in_progress' && (
            <button className="primary" type="button" onClick={requestSubmit} disabled={submitting}>
              {submitting ? t('assignment.submitting') : t('assignment.finish')}
            </button>
          )}
          {assignment.status === 'submitted' && (
            <Link className="primary link-button" to="/my-result">
              {t('result.my_result')}
            </Link>
          )}
        </div>
      </div>

      <div className="dashboard-progress card compact-progress">
        <span className="muted">{t('assignment.overall_progress')}</span>
        <div className="progress progress--lg">
          <span style={{ width: `${progress}%` }} />
        </div>
      </div>

      <TaskStepper tasks={tasks} />

      <div className="param-card">
        <strong>{t('assignment.parameters')}</strong>
        <span>d = {assignment.parameters.d}</span>
        <span>m = {assignment.parameters.m}</span>
        <span>x = {assignment.parameters.x}</span>
        <span>k = {assignment.parameters.k}</span>
      </div>

      {highlightIncomplete && pending.length > 0 && (
        <div className="alert error">
          {t('assignment.incomplete_highlight')}
        </div>
      )}

      <div className="task-grid">
        {tasks.map((task) => {
          const meta = getTaskStatusMeta(task);
          const highlight = highlightIncomplete && task.status !== 'completed';
          return (
            <Link
              to={`/tasks/${task.task_id}`}
              className={`task-card ${meta.cardClass}${highlight ? ' task-card--incomplete' : ''}`}
              key={task.task_id}
            >
              <span className={meta.badgeClass}>{meta.label}</span>
              <span className="category">{task.category}</span>
              <h3>{task.title}</h3>
              <div className="progress">
                <span style={{ width: `${Math.min(task.progress_percent, 100)}%` }} />
              </div>
              <p>
                {task.points_awarded}/{task.points_total} {t('assignment.steps')}
              </p>
            </Link>
          );
        })}
      </div>

      <SubmitAssignmentModal
        open={showSubmitModal}
        incompleteCount={pending.length}
        totalCount={tasks.length}
        submitting={submitting}
        onCancel={cancelSubmit}
        onConfirm={() => void confirmSubmit()}
      />
    </div>
  );
}
