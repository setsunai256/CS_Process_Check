import { Link } from 'react-router-dom';
import { IconChevronRight } from './Icons';
import { useLanguage } from '../context/LanguageContext';

export type Crumb = { label: string; to?: string };

export default function Breadcrumbs({ items }: { items: Crumb[] }) {
  const { t } = useLanguage();
  return (
    <nav className="breadcrumbs" aria-label={t('breadcrumbs.navigation')}>
      {items.map((item, i) => (
        <span key={`${item.label}-${i}`} className="breadcrumb-item">
          {i > 0 && <IconChevronRight size={14} className="breadcrumb-sep" />}
          {item.to ? (
            <Link to={item.to}>{item.label}</Link>
          ) : (
            <span className="breadcrumb-current">{item.label}</span>
          )}
        </span>
      ))}
    </nav>
  );
}
