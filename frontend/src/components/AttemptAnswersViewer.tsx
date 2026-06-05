import { useState } from 'react';
import { api } from '../api/client';
import { useLanguage } from '../context/LanguageContext';
import { IconChevronRight, IconChevronDown } from './Icons';
import type { LogRow } from '../pages/AdminDashboard';

type AttemptAnswersProps = {
  attemptId: number;
  taskId: string;
};

type StepLog = {
  step_id: number;
  step_type: string;
  prompt: string;
  user_answer: string;
  is_correct: boolean;
  correct_answer?: string;
  feedback: string;
  seconds_spent: number;
};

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
            <span>{expanded ? t('result.hide_answers') : t('result.show_answers')}</span>
          </>
        )}
      </button>

      {expanded && logs.length > 0 && (
        <div className="answers-list">
          {logs.map((log, index) => (
            <div key={log.step_id} className="answer-item">
              <div className="answer-header">
                <span className="answer-number">{t('result.step')} {index + 1}</span>
                <span className={`answer-status ${log.is_correct ? 'correct' : 'incorrect'}`}>
                  {log.is_correct ? t('result.correct') : t('result.incorrect')}
                </span>
              </div>
              
              <div className="answer-content">
                <div className="answer-section">
                  <span className="answer-label">{t('result.question')}:</span>
                  <p className="answer-text">{log.prompt}</p>
                </div>

                <div className="answer-section">
                  <span className="answer-label">{t('result.my_answer')}:</span>
                  <p className={`answer-text user-answer ${!log.is_correct ? 'incorrect' : ''}`}>
                    {log.user_answer || t('result.no_answer')}
                  </p>
                </div>

                {!log.is_correct && log.correct_answer && (
                  <div className="answer-section">
                    <span className="answer-label">{t('result.correct_answer')}:</span>
                    <p className="answer-text correct-answer">{log.correct_answer}</p>
                  </div>
                )}

                {log.feedback && (
                  <div className="answer-section">
                    <span className="answer-label">{t('result.feedback')}:</span>
                    <p className="answer-text feedback">{log.feedback}</p>
                  </div>
                )}

                <div className="answer-meta">
                  <span className="answer-time">{log.seconds_spent} {t('answer.seconds')}</span>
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
