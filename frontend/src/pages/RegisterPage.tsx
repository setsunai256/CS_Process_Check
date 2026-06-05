import { FormEvent, useState } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import { useLanguage } from '../context/LanguageContext';
import { ToastProvider } from '../context/ToastContext';
import { IconMoon, IconSun } from '../components/Icons';

export default function RegisterPage() {
  const { user, register } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const { t } = useLanguage();
  const navigate = useNavigate();
  const [form, setForm] = useState({
    email: '',
    password: '',
    full_name: '',
    group_name: '',
    birthday_day: 1,
    birthday_month: 1,
    student_ticket: '',
  });
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  if (user) return <Navigate to="/" />;

  function update(name: string, value: string) {
    setForm((prev) => ({
      ...prev,
      [name]: name.includes('birthday') ? Number(value) : value,
    }));
  }

  async function submit(e: FormEvent) {
    e.preventDefault();
    setError('');
    setBusy(true);
    try {
      await register(form);
      navigate('/');
    } catch (err) {
      setError(err instanceof Error ? err.message : t('register.error'));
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
        <form className="auth-card wide" onSubmit={submit}>
          <div className="brand auth-brand">
            <span className="brand-mark">CS</span>
            <span>ProcessCheck</span>
          </div>
          <h1>{t('register.title')}</h1>
          <p className="muted">
            {t('register.description')}
          </p>
          {error && <div className="alert error">{error}</div>}
          <div className="form-grid two">
            <label>{t('auth.email')}<input type="email" value={form.email} onChange={(e) => update('email', e.target.value)} required /></label>
            <label>{t('auth.password')}<input type="password" minLength={6} value={form.password} onChange={(e) => update('password', e.target.value)} required /></label>
            <label>{t('register.full_name')}<input value={form.full_name} onChange={(e) => update('full_name', e.target.value)} required /></label>
            <label>{t('register.group')}<input value={form.group_name} onChange={(e) => update('group_name', e.target.value)} required /></label>
            <label>{t('register.birthday')}<input type="number" min={1} max={31} value={form.birthday_day} onChange={(e) => update('birthday_day', e.target.value)} required /></label>
            <label>{t('register.birth_month')}<input type="number" min={1} max={12} value={form.birthday_month} onChange={(e) => update('birthday_month', e.target.value)} required /></label>
            <label>{t('register.student_ticket')}<input value={form.student_ticket} onChange={(e) => update('student_ticket', e.target.value)} placeholder={t('register.ticket_placeholder')} /></label>
          </div>
          <button className="primary" type="submit" disabled={busy}>
            {busy ? t('register.creating') : t('register.create_account')}
          </button>
          <Link to="/login">{t('register.has_account')}</Link>
        </form>
      </div>
    </ToastProvider>
  );
}
