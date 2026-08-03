import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { api, postJson } from '../api/client';
import Breadcrumbs from '../components/Breadcrumbs';
import ConfettiEffect from '../components/ConfettiEffect';
import PageSkeleton from '../components/PageSkeleton';
import StepProgressIndicator from '../components/StepProgressIndicator';
import StepRenderer from '../components/StepRenderer';
import { useLanguage } from '../context/LanguageContext';
import { useToast } from '../context/ToastContext';
import { useSoundEffects } from '../hooks/useSoundEffects';
import type { TaskState } from '../types';

type TrainingState = TaskState & {
  mode: 'training';
  seed: string;
  next_step_index: number;
  completed: boolean;
};

type TrainingSubmitResponse = TrainingState & {
  ok: boolean;
  feedback: string;
  checked_step: TaskState['history'][number];
};

function makeSeed(taskId: string): string {
  return `${taskId}-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

export default function TrainingTaskPage() {
  const { taskId } = useParams();
  const [searchParams, setSearchParams] = useSearchParams();
  const navigate = useNavigate();
  const toast = useToast();
  const { t } = useLanguage();
  const { playSound } = useSoundEffects();
  const [state, setState] = useState<TrainingState | null>(null);
  const [history, setHistory] = useState<TaskState['history']>([]);
  const [stepIndex, setStepIndex] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [showConfetti, setShowConfetti] = useState(false);

  const seed = useMemo(() => searchParams.get('seed') || '', [searchParams]);

  useEffect(() => {
    if (!taskId) return;
    if (!seed) {
      setSearchParams({ seed: makeSeed(taskId) }, { replace: true });
      return;
    }
    setStepIndex(0);
    setHistory([]);
  }, [taskId, seed, setSearchParams]);

  async function load(index = stepIndex) {
    if (!taskId || !seed) return;
    try {
      setLoading(true);
      const data = await api<TrainingState>(`/api/training/tasks/${taskId}?seed=${encodeURIComponent(seed)}&step_index=${index}`);
      setState(data);
      setError('');
    } catch (err) {
      setError(err instanceof Error ? err.message : t('training.load_error'));
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    void load(stepIndex);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [taskId, seed, stepIndex]);

  async function submit(payload: Record<string, unknown>, seconds_spent: number) {
    if (!taskId || !seed) return;
    try {
      const data = await postJson<TrainingSubmitResponse>(`/api/training/tasks/${taskId}/submit-step`, {
        payload,
        seconds_spent,
        seed,
        step_index: stepIndex,
      });
      setState(data);
      setHistory((prev) => [...prev, data.checked_step]);
      if (data.ok) {
        setStepIndex(data.next_step_index);
        playSound('success');
        toast.success(data.feedback);
        if (data.completed) {
          playSound('complete');
          setShowConfetti(true);
          setTimeout(() => setShowConfetti(false), 2500);
        }
      } else {
        playSound('error');
        toast.error(data.feedback);
      }
    } catch (err) {
      playSound('error');
      toast.error(err instanceof Error ? err.message : t('task.error_check'));
    }
  }

  function restart() {
    if (!taskId) return;
    setSearchParams({ seed: makeSeed(taskId) }, { replace: true });
    setStepIndex(0);
    setHistory([]);
    setShowConfetti(false);
  }

  function telemetry() {
    // В тренировке телеметрия не влияет на индекс самостоятельности контрольной.
  }

  if (loading) return <PageSkeleton lines={3} />;
  if (error) return <div className="alert error">{error}</div>;
  if (!state || !taskId) return null;

  return (
    <div>
      {showConfetti && <ConfettiEffect active={showConfetti} />}
      <Breadcrumbs
        items={[
          { label: t('nav.training'), to: '/training' },
          { label: state.task.title },
        ]}
      />

      <div className="task-top-nav">
        <Link to="/training" className="back-link">
          {t('training.back_to_training')}
        </Link>
        <div className="task-top-actions">
          <button type="button" className="ghost" onClick={restart}>{t('training.new_variant')}</button>
        </div>
      </div>

      <StepProgressIndicator
        totalSteps={state.task.points_total}
        completedSteps={state.task.points_awarded}
      />

      <div className="page-header compact">
        <div>
          <span className="eyebrow">{t('training.eyebrow')} · {state.task.category}</span>
          <h1>{state.task.title}</h1>
          <p className="muted">{state.task.description}</p>
        </div>
        <div className="score-pill">
          {state.task.points_awarded}/{state.task.points_total}
        </div>
      </div>

      {state.current_step ? (
        <>
          <div className="alert info">
            {t('training.training_notice')}
          </div>
          <StepRenderer
            key={`${seed}-${state.current_step.index}`}
            step={state.current_step}
            taskId={`training-${taskId}-${seed}`}
            history={history}
            onSubmit={submit}
            onTelemetry={telemetry}
          />
        </>
      ) : (
        <div className="card complete-card">
          <h2>{t('training.task_completed')}</h2>
          <p>
            {t('task.correct_result')} <strong>{state.task.correct_answer}</strong>
          </p>
          <div className="complete-actions">
            <button type="button" className="primary" onClick={restart}>{t('training.solve_again')}</button>
            <Link to="/training" className="ghost">{t('training.back_to_training')}</Link>
            <Link to="/assignment" className="ghost">{t('button.to_assignment')}</Link>
          </div>
        </div>
      )}

      <section className="history">
        <h2>{t('task.step_history')}</h2>
        {history.length === 0 && <p className="muted">{t('task.no_steps_yet')}</p>}
        {history.map((log) => (
          <div className={`history-item ${log.is_correct ? 'ok' : 'bad'}`} key={log.id}>
            <div>
              <strong>{log.prompt}</strong>
              <p>{log.feedback}</p>
            </div>
            <span>
              {log.is_correct ? t('task.correct') : t('task.incorrect')} · {Math.round(log.seconds_spent)} {t('common.seconds_short')}
            </span>
          </div>
        ))}
      </section>
    </div>
  );
}
