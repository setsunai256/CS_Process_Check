import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import { api } from '../api/client';
import { useLanguage } from '../context/LanguageContext';
import { isTaskResolved } from '../lib/taskStatus';

interface Assignment {
  id: number;
  status: string;
  deadline_at: string;
}

export default function SidebarWidgets() {
  const { user } = useAuth();
  const { theme } = useTheme();
  const { t } = useLanguage();
  const [assignment, setAssignment] = useState<Assignment | null>(null);
  const [tasks, setTasks] = useState<any[]>([]);
  const [timeLeft, setTimeLeft] = useState('');

  useEffect(() => {
    if (!user) return;
    
    api<{ attempt: Assignment; tasks: any[] }>('/api/assignment/tasks')
      .then((d) => {
        setAssignment(d.attempt);
        setTasks(d.tasks);
      })
      .catch(() => {});
  }, [user]);

  useEffect(() => {
    if (!assignment?.deadline_at) return;

    const updateTimer = () => {
      const diff = new Date(assignment.deadline_at).getTime() - Date.now();
      if (diff <= 0) {
        setTimeLeft(t('sidebar.expired'));
        return;
      }
      const h = Math.floor(diff / 3_600_000);
      const m = Math.floor((diff % 3_600_000) / 60_000);
      const s = Math.floor((diff % 60_000) / 1000);
      setTimeLeft(`${h}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`);
    };

    updateTimer();
    const interval = setInterval(updateTimer, 1000);
    return () => clearInterval(interval);
  }, [assignment, t]);

  if (!user || user.role === 'teacher') return null;

  const done = tasks.filter(isTaskResolved).length;
  const progress = tasks.length ? Math.round((done / tasks.length) * 100) : 0;
  const isUrgent = timeLeft && timeLeft !== t('sidebar.expired') && timeLeft.includes('0:');

  return (
    <div className="sidebar-widgets">
      {/* Таймер дедлайна */}
      {assignment && assignment.status === 'in_progress' && (
        <div className={`widget widget-timer ${isUrgent ? 'urgent' : ''}`}>
          <div className="widget-header">
            <span className="widget-title">{t('sidebar.deadline')}</span>
          </div>
          <div className="timer-display">
            {timeLeft}
          </div>
          <div className="timer-status">
            {timeLeft === t('sidebar.expired') ? t('sidebar.time_expired') : isUrgent ? t('sidebar.urgent') : t('sidebar.time_available')}
          </div>
        </div>
      )}

      {/* Круговой прогресс */}
      {tasks.length > 0 && (
        <div className="widget widget-progress">
          <div className="widget-header">
            <span className="widget-title">{t('sidebar.progress')}</span>
          </div>
          <svg className="circular-progress" viewBox="0 0 36 36">
            <path
              className="circle-bg"
              d="M18 2.0845
                a 15.9155 15.9155 0 0 1 0 31.831
                a 15.9155 15.9155 0 0 1 0 -31.831"
            />
            <path
              className="circle-fill"
              strokeDasharray={`${progress}, 100`}
              d="M18 2.0845
                a 15.9155 15.9155 0 0 1 0 31.831
                a 15.9155 15.9155 0 0 1 0 -31.831"
            />
          </svg>
          <div className="progress-text">
            <span className="progress-value">{progress}%</span>
            <span className="progress-sub">{done}/{tasks.length} {t('sidebar.tasks')}</span>
          </div>
        </div>
      )}


    </div>
  );
}
