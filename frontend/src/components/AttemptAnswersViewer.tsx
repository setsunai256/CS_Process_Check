import { useState } from 'react';
import { api } from '../api/client';
import { useLanguage } from '../context/LanguageContext';
import { IconChevronRight, IconChevronDown } from './Icons';

type AttemptAnswersProps = {
  attemptId: number;
  taskId: string;
};

type StepLog = {
  id: number;
  step_index: number;
  step_type: string;
  prompt: string;
  user_payload?: Record<string, unknown>;
  expected_payload?: Record<string, unknown>;
  is_correct: boolean;
  feedback: string;
  seconds_spent: number;
  accumulated_data?: Record<string, unknown>;
};

function formatPayload(payload?: Record<string, unknown>): string {
  if (!payload || Object.keys(payload).length === 0) return '—';
  return JSON.stringify(payload, null, 2);
}

function stepTypeLabel(type: string, t: (key: string) => string): string {
  const key = `answers.step_type.${type}`;
  const translated = t(key);
  return translated === key ? type : translated;
}

export default function AttemptAnswersViewer({ attemptId, taskId }: AttemptAnswersProps) {
  const { t } = useLanguage();
  const [logs, setLogs] = useState<StepLog[]>([]);
  const [loading, setLoading] = useState(false);
  const [expanded, setExpanded] = useState(false);

  async function loadLogs() {
    if (expanded) {
      setExpanded(false);
      return;
    }

    setLoading(true);
    try {
      const result = await api<{ logs: StepLog[] }>(`/api/assignment/attempts/${attemptId}/tasks/${taskId}/logs`);
      setLogs(result.logs || []);
      setExpanded(true);
    } catch (err) {
      console.error('Failed to load logs:', err);
    } finally {
      setLoading(false);
    }
  }

  const correctCount = logs.filter((log) => log.is_correct).length;

  return (
    <div className="attempt-answers-viewer">
      <button
        type="button"
        className="expand-answers-button"
        onClick={loadLogs}
        disabled={loading}
      >
        {loading ? (
          t('common.loading')
        ) : (
          <>
            {expanded ? <IconChevronDown size={16} /> : <IconChevronRight size={16} />}
            <span>{expanded ? t('answers.hide_path') : t('answers.show_path')}</span>
          </>
        )}
      </button>

      {expanded && logs.length > 0 && (
        <div className="answers-list solution-path">
          <p className="muted small">
            {t('answers.report_prefix')} {correctCount} {t('answers.report_middle')} {logs.length} {t('answers.report_suffix')}
          </p>
          {logs.map((log, index) => (
            <div key={log.id} className="answer-item">
              <div className="answer-header">
                <span className="answer-number">{t('result.step')} {index + 1}: {stepTypeLabel(log.step_type, t)}</span>
                <span className={`answer-status ${log.is_correct ? 'correct' : 'incorrect'}`}>
                  {log.is_correct ? t('result.correct') : t('result.incorrect')}
                </span>
              </div>

              <div className="answer-content">
                <div className="answer-section">
                  <span className="answer-label">{t('answers.task')}</span>
                  <p className="answer-text">{log.prompt}</p>
                </div>

                <div className="answer-section">
                  <span className="answer-label">{t('answers.student_answer')}</span>
                  <pre>{formatPayload(log.user_payload)}</pre>
                </div>

                {log.expected_payload && Object.keys(log.expected_payload).length > 0 && (
                  <div className="answer-section">
                    <span className="answer-label">{t('answers.expected')}</span>
                    <pre>{formatPayload(log.expected_payload)}</pre>
                  </div>
                )}

                {Boolean(log.accumulated_data?.calculation) && (
                  <div className="answer-section">
                    <span className="answer-label">{t('answers.explanation')}</span>
                    <p className="answer-text feedback">{String(log.accumulated_data?.calculation)}</p>
                  </div>
                )}

                {log.feedback && (
                  <div className="answer-section">
                    <span className="answer-label">{t('answers.feedback')}</span>
                    <p className="answer-text feedback">{log.feedback}</p>
                  </div>
                )}

                <div className="answer-meta">
                  <span className="answer-time">{Math.round(log.seconds_spent)} {t('common.seconds_short')}</span>
                  <span className="answer-type">{log.step_type}</span>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {expanded && logs.length === 0 && !loading && (
        <p className="muted">{t('result.no_answers')}</p>
      )}
    </div>
  );
}
