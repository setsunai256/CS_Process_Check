import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { api, postJson } from '../api/client';
import Breadcrumbs from '../components/Breadcrumbs';
import ConfettiEffect from '../components/ConfettiEffect';
import DeadlinePanel from '../components/DeadlinePanel';
import PageSkeleton from '../components/PageSkeleton';
import StepProgressIndicator from '../components/StepProgressIndicator';
import StepRenderer from '../components/StepRenderer';
import SubmitAssignmentModal from '../components/SubmitAssignmentModal';
import TaskStepper from '../components/TaskStepper';
import { useToast } from '../context/ToastContext';
import { useLanguage } from '../context/LanguageContext';
import { useSoundEffects } from '../hooks/useSoundEffects';
import { clearEssayDraft } from '../hooks/useEssayDraft';
import { useSubmitAssignment } from '../hooks/useSubmitAssignment';
import { incompleteTasks, isLastTask, nextTaskId } from '../lib/assignmentTasks';
import type { Assignment, TaskCard, TaskState } from '../types';

export default function TaskPage() {
  const { taskId } = useParams();
  const navigate = useNavigate();
  const toast = useToast();
  const { t } = useLanguage();
  const { playSound } = useSoundEffects();
  const [state, setState] = useState<TaskState | null>(null);
  const [tasks, setTasks] = useState<TaskCard[]>([]);
  const [attemptMeta, setAttemptMeta] = useState<Pick<Assignment, 'id' | 'deadline_at' | 'status'> | null>(
    null,
  );
  const [assignmentInProgress, setAssignmentInProgress] = useState(true);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [showSubmitModal, setShowSubmitModal] = useState(false);
  const [showConfetti, setShowConfetti] = useState(false);
  const { submit: submitAssignment, submitting, error: submitError } = useSubmitAssignment();

  async function loadTasks() {
    try {
      const d = await api<{ attempt: Assignment; tasks: TaskCard[] }>('/api/assignment/tasks');
      setTasks(d.tasks);
      setAttemptMeta({
        id: d.attempt.id,
        deadline_at: d.attempt.deadline_at,
        status: d.attempt.status,
      });
      setAssignmentInProgress(d.attempt.status === 'in_progress');
    } catch {
      setTasks([]);
    }
  }

  async function load() {
    try {
      setLoading(true);
      setState(await api<TaskState>(`/api/tasks/${taskId}`));
      await loadTasks();
      setError('');
    } catch (err) {
      setError(err instanceof Error ? err.message : t('task.error_load'));
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    load();
  }, [taskId]);

  useEffect(() => {
    if (submitError) toast.error(submitError);
  }, [submitError, toast]);

  async function submit(payload: Record<string, unknown>, seconds_spent: number) {
    if (!taskId) return;
    try {
      const d = await postJson<TaskState & { ok: boolean; feedback: string }>(
        `/api/tasks/${taskId}/submit-step`,
        { payload, seconds_spent },
      );
      setState(d);
      if (d.ok) {
        playSound('success');
        toast.success(d.feedback);
        if (d.task.status === 'completed') {
          playSound('complete');
          [0, 1].forEach((idx) => clearEssayDraft(taskId, idx));
          await loadTasks();
          setShowConfetti(true);
          setTimeout(() => setShowConfetti(false), 3000);
        }
      } else {
        playSound('error');
        toast.error(d.feedback);
      }
    } catch (err) {
      playSound('error');
      toast.error(err instanceof Error ? err.message : t('task.error_check'));
    }
  }

  function telemetry(event_type: string, payload: Record<string, unknown> = {}) {
    postJson('/api/telemetry', { task_id: taskId, event_type, payload }).catch(() => undefined);
  }

  function requestFinish() {
    const pending = incompleteTasks(tasks);
    if (pending.length > 0) {
      setShowSubmitModal(true);
      return;
    }
    void finishAssignment();
  }

  async function finishAssignment() {
    const r = await submitAssignment();
    if (!r) return;
    setShowSubmitModal(false);
    setAssignmentInProgress(false);
    setShowConfetti(true);
    playSound('complete');
    toast.success(`${t('assignment.submitted_success')} ${r.grade}`);
    setTimeout(() => {
      setShowConfetti(false);
      navigate('/my-result');
    }, 3000);
  }

  function cancelFinish() {
    setShowSubmitModal(false);
    navigate('/assignment', { state: { highlightIncomplete: true } });
    toast.info(t('task.finish_remaining'));
  }

  if (loading) return <PageSkeleton lines={3} />;
  if (error) return <div className="alert error">{error}</div>;
  if (!state || !taskId) return null;

  const taskDone = state.task.status === 'completed';
  const nextId = nextTaskId(tasks, taskId);
  const onLastTask = isLastTask(tasks, taskId);
  const showTaskNav = taskDone && assignmentInProgress;

  return (
    <div>
      {showConfetti && <ConfettiEffect active={showConfetti} />}
      <Breadcrumbs
        items={[
          { label: t('nav.assignment'), to: '/assignment' },
          { label: state.task.title },
        ]}
      />

      <div className="task-top-nav">
        <Link to="/assignment" className="back-link">
          {t('task.back_to_list')}
        </Link>
        {attemptMeta && assignmentInProgress && (
          <DeadlinePanel 
            attemptId={attemptMeta.id} 
            deadlineAt={attemptMeta.deadline_at} 
            onExpired={requestFinish}
          />
        )}
        {showTaskNav && (
          <div className="task-top-actions">
            {onLastTask ? (
              <button type="button" className="primary" onClick={requestFinish} disabled={submitting}>
                {t('assignment.finish')}
              </button>
            ) : nextId ? (
              <Link to={`/tasks/${nextId}`} className="primary task-next-link">
                {t('task.next_task')}
              </Link>
            ) : null}
          </div>
        )}
      </div>

      {tasks.length > 0 && <TaskStepper tasks={tasks} currentTaskId={taskId} />}

      {state && (
        <StepProgressIndicator
          totalSteps={state.task.points_total}
          completedSteps={state.task.points_awarded}
          attemptsLeft={state.current_step?.attempts_left}
          maxAttempts={5}
        />
      )}

      <div className="page-header compact">
        <div>
          <span className="eyebrow">{state.task.category}</span>
          <h1>{state.task.title}</h1>
          <p className="muted">{state.task.description}</p>
        </div>
        <div className="score-pill">
          {state.task.points_awarded}/{state.task.points_total}
        </div>
      </div>

      {state.current_step ? (
        <StepRenderer
          step={state.current_step}
          taskId={taskId}
          stepSubmissions={state.step_submissions}
          onSubmit={submit}
          onTelemetry={telemetry}
        />
      ) : (
        <div className="card complete-card">
          <h2>{t('task.completed')}</h2>
          <p>
            {t('task.correct_result')} <strong>{state.task.correct_answer}</strong>
          </p>
          {showTaskNav && (
            <div className="complete-actions">
              {onLastTask ? (
                <button type="button" className="primary" onClick={requestFinish} disabled={submitting}>
                  {t('assignment.finish')}
                </button>
              ) : nextId ? (
                <Link to={`/tasks/${nextId}`} className="primary task-next-link">
                  {t('task.next_task')}
                </Link>
              ) : null}
              <Link to="/assignment" className="ghost">
                {t('task.back_to_list')}
              </Link>
            </div>
          )}
        </div>
      )}

      <section className="history">
        <h2>{t('task.step_history')}</h2>
        {state.history.length === 0 && <p className="muted">{t('task.no_steps_yet')}</p>}
        {state.history.map((l) => (
          <div className={`history-item ${l.is_correct ? 'ok' : 'bad'}`} key={l.id}>
            <div>
              <strong>{l.prompt}</strong>
              <p>{l.feedback}</p>
            </div>
            <span>
              {l.is_correct ? t('task.correct') : t('task.incorrect')} · {Math.round(l.seconds_spent)} сек.
            </span>
          </div>
        ))}
      </section>

      <SubmitAssignmentModal
        open={showSubmitModal}
        incompleteCount={incompleteTasks(tasks).length}
        totalCount={tasks.length}
        submitting={submitting}
        onCancel={cancelFinish}
        onConfirm={() => void finishAssignment()}
      />
    </div>
  );
}
