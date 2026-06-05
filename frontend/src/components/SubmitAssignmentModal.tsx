import { useLanguage } from '../context/LanguageContext';

type Props = {
  open: boolean;
  incompleteCount: number;
  totalCount: number;
  submitting: boolean;
  onCancel: () => void;
  onConfirm: () => void;
};

export default function SubmitAssignmentModal({
  open,
  incompleteCount,
  totalCount,
  submitting,
  onCancel,
  onConfirm,
}: Props) {
  const { t } = useLanguage();

  if (!open) return null;

  return (
    <div className="modal-overlay" role="dialog" aria-modal="true" aria-labelledby="submit-modal-title">
      <div className="modal-card">
        <h2 id="submit-modal-title">{t('modal.incomplete_title')}</h2>
        <p>
          {t('modal.incomplete_message')} <strong>{incompleteCount}</strong> {t('modal.incomplete_message2')}{' '}
          <strong>{totalCount}</strong>. {t('modal.incomplete_confirm')}
        </p>
        <div className="modal-actions">
          <button type="button" className="ghost" onClick={onCancel} disabled={submitting}>
            {t('modal.cancel_continue')}
          </button>
          <button type="button" className="primary" onClick={onConfirm} disabled={submitting}>
            {submitting ? t('assignment.submitting') : t('modal.yes_finish')}
          </button>
        </div>
      </div>
    </div>
  );
}
