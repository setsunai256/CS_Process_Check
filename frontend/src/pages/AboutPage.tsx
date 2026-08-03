import Breadcrumbs from '../components/Breadcrumbs';
import { Link } from 'react-router-dom';
import { useLanguage } from '../context/LanguageContext';

export default function AboutPage() {
  const { t } = useLanguage();
  return (
    <div>
      <Breadcrumbs items={[{ label: t('nav.home'), to: '/' }, { label: t('nav.about') }]} />

      <div className="page-header">
        <div>
          <span className="eyebrow">{t('welcome.instructions')}</span>
          <h1>{t('about.how_to_use')}</h1>
          <p className="muted">{t('about.short_guide')}</p>
        </div>
      </div>

      <div className="about-grid">
        <section className="card about-step">
          <span className="about-num">1</span>
          <h2>{t('about.start_title')}</h2>
          <p>{t('about.start_text')}</p>
        </section>
        <section className="card about-step">
          <span className="about-num">2</span>
          <h2>{t('about.steps_title')}</h2>
          <p>{t('about.steps_text')}</p>
        </section>
        <section className="card about-step">
          <span className="about-num">3</span>
          <h2>{t('about.theory_title')}</h2>
          <p>{t('about.theory_text')}</p>
        </section>
        <section className="card about-step">
          <span className="about-num">4</span>
          <h2>{t('about.submit_title')}</h2>
          <p>{t('about.submit_text')}</p>
        </section>
        <section className="card about-step">
          <span className="about-num">5</span>
          <h2>{t('about.result_title')}</h2>
          <p>{t('about.result_text')}</p>
        </section>
        <section className="card about-step about-step--accent">
          <h2>{t('about.tips_title')}</h2>
          <ul className="about-tips">
            <li>{t('about.tip1')}</li>
            <li>{t('about.tip2')}</li>
            <li>{t('about.tip3')}</li>
          </ul>
          <Link className="primary link-button" to="/assignment">
            {t('about.go_assignment')}
          </Link>
        </section>
      </div>
    </div>
  );
}
