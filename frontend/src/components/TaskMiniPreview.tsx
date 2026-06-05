import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../api/client';
import { useAuth } from '../context/AuthContext';
import SmartTooltip from './SmartTooltip';

interface TaskMini {
  task_id: string;
  title: string;
  category: string;
  status: string;
  progress_percent: number;
}

export default function TaskMiniPreview() {
  const { user } = useAuth();
  const [tasks, setTasks] = useState<TaskMini[]>([]);
  const [expanded, setExpanded] = useState(false);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!user || user.role === 'teacher') {
      setTasks([]);
      setLoading(false);
      return;
    }

    setLoading(true);
    api<{ tasks: TaskMini[] }>('/api/assignment/tasks')
      .then((data) => {
        setTasks(data.tasks || []);
        setLoading(false);
      })
      .catch((error) => {
        console.error('Failed to load tasks:', error);
        setTasks([]);
        setLoading(false);
      });
  }, [user]);

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'completed': return '';
      case 'in_progress': return '';
      default: return '';
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'completed': return 'var(--success)';
      case 'in_progress': return 'var(--c-main)';
      default: return 'var(--c-mid)';
    }
  };

  if (loading) {
    return <div className="mini-preview-loading">Загрузка...</div>;
  }

  if (!user || user.role === 'teacher' || tasks.length === 0) {
    return null;
  }

  return (
    <div className="task-mini-preview">
      <SmartTooltip
        message="Нажмите, чтобы увидеть все задания с их прогрессом"
        type="info"
        suggestions={[
          'Используйте для быстрого навигации между заданиями',
          'Следите за прогрессом каждого задания в реальном времени',
          'Кликните на задание для перехода к нему'
        ]}
      >
        <button
          type="button"
          className="mini-preview-toggle"
          onClick={() => setExpanded(!expanded)}
        >
          <span className="toggle-icon">{expanded ? '▼' : '▶'}</span>
          <span className="toggle-text">Мини-превью заданий</span>
          <span className="toggle-count">{tasks.length}</span>
        </button>
      </SmartTooltip>

      {expanded && (
        <div className="mini-preview-list animate-slide-in">
          {tasks.map((task) => (
            <Link
              key={task.task_id}
              to={`/tasks/${task.task_id}`}
              className="mini-preview-item"
            >
              <div className="mini-preview-content">
                <span
                  className="mini-status-icon"
                  style={{ color: getStatusColor(task.status) }}
                >
                  {getStatusIcon(task.status)}
                </span>
                <div className="mini-info">
                  <span className="mini-category">{task.category}</span>
                  <span className="mini-title">{task.title}</span>
                </div>
              </div>
              <div className="mini-progress-mini">
                <div
                  className="mini-progress-bar"
                  style={{
                    width: `${task.progress_percent}%`,
                    background: getStatusColor(task.status),
                  }}
                />
              </div>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
