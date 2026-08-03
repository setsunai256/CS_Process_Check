import { Link, NavLink, Outlet, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import { useLanguage } from '../context/LanguageContext';
import { ToastProvider } from '../context/ToastContext';
import { IconAward, IconClipboard, IconHome, IconInfo, IconUsers, IconMoon, IconSun, IconGlobe } from './Icons';
import AchievementBadge from './AchievementBadge';
import ParticleBackground from './ParticleBackground';
import SidebarWidgets from './SidebarWidgets';

function navClass({ isActive }: { isActive: boolean }) {
  return isActive ? 'nav-link nav-link--active' : 'nav-link';
}

export default function Layout() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const { theme, toggleTheme } = useTheme();
  const { language, setLanguage, t } = useLanguage();
  const isTeacher = user?.role === 'teacher';

  return (
    <ToastProvider>
      <div className="app-shell">
        <aside className="sidebar">
          <Link to="/" className="brand">
            <span className="brand-mark">CS</span>
            <span>ProcessCheck</span>
          </Link>
          
          <button
            type="button"
            className="theme-toggle"
            onClick={toggleTheme}
            title={theme === 'dark' ? t('nav.switch_light') : t('nav.switch_dark')}
          >
            {theme === 'dark' ? <IconSun size={18} /> : <IconMoon size={18} />}
            <span>{theme === 'dark' ? t('nav.light_theme') : t('nav.dark_theme')}</span>
          </button>

          <button
            type="button"
            className="language-toggle"
            onClick={() => setLanguage(language === 'ru' ? 'en' : 'ru')}
            title={language === 'ru' ? t('lang.switch_en') : t('lang.switch_ru')}
          >
            <IconGlobe size={18} />
            <span>{language === 'ru' ? 'EN' : 'RU'}</span>
          </button>

          <nav>
            {isTeacher ? (
              <NavLink to="/admin" className={navClass}>
                <IconUsers size={18} />
                {t('nav.admin')}
              </NavLink>
            ) : (
              <>
                <NavLink to="/" end className={navClass}>
                  <IconHome size={18} />
                  {t('nav.home')}
                </NavLink>
                <NavLink to="/assignment" className={navClass}>
                  <IconClipboard size={18} />
                  {t('nav.assignment')}
                </NavLink>
                <NavLink to="/training" className={navClass}>
                  <IconClipboard size={18} />
                  {t('nav.training')}
                </NavLink>
                <NavLink to="/my-result" className={navClass}>
                  <IconAward size={18} />
                  {t('nav.my_result')}
                </NavLink>
                <NavLink to="/about" className={navClass}>
                  <IconInfo size={18} />
                  {t('nav.about')}
                </NavLink>
              </>
            )}
          </nav>

          <SidebarWidgets />
          <AchievementBadge />

          {user && (
            <div className="profile-card">
              <strong>{user.full_name}</strong>
              <span>{user.group_name}</span>
              <button
                type="button"
                className="ghost"
                onClick={() => {
                  logout();
                  navigate('/login');
                }}
              >
                {t('nav.logout')}
              </button>
            </div>
          )}
        </aside>

        <main className="content">
          <ParticleBackground />
          <Outlet />
        </main>
      </div>
    </ToastProvider>
  );
}
