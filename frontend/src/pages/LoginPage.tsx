import { FormEvent, useState } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import { useLanguage } from '../context/LanguageContext';
import { ToastProvider } from '../context/ToastContext';
import { IconMoon, IconSun } from '../components/Icons';
import { loginWithTusur, isTusurOAuthConfigured } from '../api/client';

export default function LoginPage() {
  const { user, login } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const { t } = useLanguage();
  const navigate = useNavigate();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const isTusurAvailable = isTusurOAuthConfigured();

  if (user) return <Navigate to={user.role === 'teacher' ? '/admin' : '/'} />;

  async function submit(e: FormEvent) {
    e.preventDefault();
    setError('');
    setBusy(true);
    try {
      await login(email, password);
      navigate('/');
    } catch (err) {
      setError(err instanceof Error ? err.message : t('error.login'));
    } finally {
      setBusy(false);
    }
  }

  return (
    <ToastProvider>
      <div className="auth-screen">
        <button
          type="button"
          className="auth-theme-toggle"
          onClick={toggleTheme}
          title={theme === 'dark' ? t('nav.switch_light') : t('nav.switch_dark')}
        >
          {theme === 'dark' ? <IconSun size={20} /> : <IconMoon size={20} />}
        </button>
        <form className="auth-card" onSubmit={submit}>
          <div className="brand auth-brand">
            <span className="brand-mark">CS</span>
            <span>ProcessCheck</span>
          </div>
          <h1>{t('login.title')}</h1>
          <p className="muted">
            {t('login.subtitle')}
          </p>
          {error && <div className="alert error">{error}</div>}
          <label>
            Email
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
            />
          </label>
          <label>
            {t('auth.password')}
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
            />
          </label>
          <button className="primary" type="submit" disabled={busy}>
            {busy ? t('auth.entering') : t('auth.enter')}
          </button>

          {isTusurAvailable && (
            <button
              type="button"
              className="tusur-login-button"
              onClick={() => loginWithTusur()}
            >
              <span className="tusur-icon">🎓</span>
              <span>{t('login.tusur')}</span>
            </button>
          )}

          <p className="muted small">{t('login.credentials')}</p>
          <Link to="/register">{t('login.register_link')}</Link>
        </form>
      </div>
    </ToastProvider>
  );
}
