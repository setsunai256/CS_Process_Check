import type { ReactNode } from 'react';
import { useLanguage } from '../context/LanguageContext';

type Props = {
  open: boolean;
  title: string;
  onClose: () => void;
  children: ReactNode;
  headerActions?: ReactNode;
};

export default function JournalModal({ open, title, onClose, children, headerActions }: Props) {
  const { t } = useLanguage();
  if (!open) return null;

  return (
    <div className="journal-modal-overlay" role="dialog" aria-modal="true">
      <div className="journal-modal">
        <div className="drawer-header">
          <h2>{title}</h2>
          <div className="drawer-header-actions">
            {headerActions}
            <button type="button" className="ghost" onClick={onClose}>
              {t('journal.close')} ×
            </button>
          </div>
        </div>
        <div className="journal-modal-body">{children}</div>
      </div>
    </div>
  );
}
