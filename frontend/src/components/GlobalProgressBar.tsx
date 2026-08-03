import { useEffect, useRef, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { api } from '../api/client';
import { useAuth } from '../context/AuthContext';
import { useLanguage } from '../context/LanguageContext';
import { isTaskResolved } from '../lib/taskStatus';

export default function GlobalProgressBar() {
  const { user } = useAuth();
  const { t } = useLanguage();
  const location = useLocation();
  const [progress, setProgress] = useState(0);
  const [isVisible, setIsVisible] = useState(false);
  const [currentTask, setCurrentTask] = useState('');
  const barRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!user || user.role === 'teacher') {
      setIsVisible(false);
      return;
    }

    // Hide on login/register pages
    if (location.pathname === '/login' || location.pathname === '/register') {
      setIsVisible(false);
      return;
    }

    const loadProgress = async () => {
      try {
        const data = await api<{ attempt: any; tasks: any[] }>('/api/assignment/tasks');
        const tasks = data.tasks;
        const done = tasks.filter(isTaskResolved).length;
        const progressPercent = tasks.length ? Math.round((done / tasks.length) * 100) : 0;
        const current = tasks.find((t: any) => t.status === 'in_progress');

        setProgress(progressPercent);
        setCurrentTask(current?.title || '');
        setIsVisible(progressPercent > 0 && progressPercent < 100);
      } catch {
        setIsVisible(false);
      }
    };

    loadProgress();
    const interval = setInterval(loadProgress, 30000); // Update every 30 seconds

    return () => clearInterval(interval);
  }, [user, location]);

  if (!isVisible) return null;

  return (
    <div className="global-progress-bar">
      <div className="global-progress-content">
        <Link to="/assignment" className="global-progress-link">
          <span className="progress-text">
            {currentTask ? `${t('progress.executing')} ${currentTask}` : t('progress.assignment')}
          </span>
          <span className="progress-percentage">{progress}%</span>
        </Link>
      </div>
      <div ref={barRef} className="global-progress-track">
        <div
          className="global-progress-fill"
          style={{
            width: `${progress}%`,
            background: `linear-gradient(90deg, var(--c-main), var(--c-success))`,
          }}
        />
      </div>
    </div>
  );
}
