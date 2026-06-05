import { useDeadlineAlerts } from '../hooks/useDeadlineAlerts';
import { useLanguage } from '../context/LanguageContext';

type Props = {
  attemptId?: number;
  deadlineAt: string;
  enabled?: boolean;
  onExpired?: () => void;
};

export default function DeadlinePanel({ attemptId, deadlineAt, enabled = true, onExpired }: Props) {
  const { t } = useLanguage();
  const { timeLeft, alerts, dismissAlert, isLow } = useDeadlineAlerts(
    attemptId,
    deadlineAt,
    enabled,
    onExpired,
  );

  return (
    <>
      <span className={`deadline-pill ${isLow ? 'low' : ''}`}>{timeLeft}</span>
      {alerts.length > 0 && (
        <div className="deadline-alerts" role="status" aria-live="polite">
          {alerts.map((a) => (
            <div
              key={a.minutes}
              className={`deadline-alert ${a.minutes <= 5 ? 'urgent' : ''}`}
            >
              <span>{a.message}</span>
              <button
                type="button"
                className="deadline-alert-close"
                onClick={() => dismissAlert(a.minutes)}
                aria-label={t('deadline.close')}
              >
                ×
              </button>
            </div>
          ))}
        </div>
      )}
    </>
  );
}
