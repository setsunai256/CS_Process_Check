import { useEffect, useState } from 'react';
import { Navigate, useSearchParams } from 'react-router-dom';
import { handleTusurCallback, isTusurOAuthConfigured } from '../api/client';
import { useAuth } from '../context/AuthContext';
import { useLanguage } from '../context/LanguageContext';
import PageSkeleton from '../components/PageSkeleton';

export default function TusurCallbackPage() {
  const [searchParams] = useSearchParams();
  const { setAuthenticatedUser } = useAuth();
  const { t } = useLanguage();
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    // Graceful fallback if OAuth not configured
    if (!isTusurOAuthConfigured()) {
      setError(t('tusur.not_configured'));
      setLoading(false);
      return;
    }

    const code = searchParams.get('code');
    if (!code) {
      setError(t('tusur.no_code'));
      setLoading(false);
      return;
    }

    handleTusurCallback(code)
      .then((result) => {
        if (result.user) {
          setAuthenticatedUser(result.user);
          setLoading(false);
        }
      })
      .catch((err) => {
        setError(err instanceof Error ? err.message : t('tusur.auth_error'));
        setLoading(false);
      });
  }, [searchParams, setAuthenticatedUser, t]);

  if (loading) return <PageSkeleton lines={3} />;
  if (error) return (
    <div className="auth-screen">
      <div className="auth-card">
        <h1>{t('tusur.error_title')}</h1>
        <div className="alert error">{error}</div>
        <a href="/login" className="primary link-button">{t('tusur.back_to_login')}</a>
      </div>
    </div>
  );
  
  return <Navigate to="/" />;
}
