import { useEffect, useState } from 'react';
import { api } from '../api/client';
import { useLanguage } from '../context/LanguageContext';
import PageSkeleton from './PageSkeleton';

type StudentStats = {
  total_assignments: number;
  completed_assignments: number;
  average_score: number;
  total_time_spent: number;
  streak_days: number;
  best_category: string;
  category_performance: {
    category: string;
    average_score: number;
    completed: number;
  }[];
  time_distribution: {
    day: string;
    hours_spent: number;
  }[];
};

type StudentAnalyticsProps = {
  studentId: string;
};

export default function StudentAnalytics({ studentId }: StudentAnalyticsProps) {
  const { t } = useLanguage();
  const [stats, setStats] = useState<StudentStats | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api<StudentStats>(`/api/analytics/student/${studentId}/stats`)
      .then(setStats)
      .catch(() => setStats(null))
      .finally(() => setLoading(false));
  }, [studentId]);

  if (loading) return <PageSkeleton lines={4} />;
  if (!stats) return <p className="muted">{t('common.no_data')}</p>;

  const formatTime = (minutes: number) => {
    if (minutes < 60) return `${minutes} ${t('common.minutes_short')}`;
    const hours = Math.floor(minutes / 60);
    const mins = minutes % 60;
    return `${hours}h ${mins}${t('common.minutes_short')}`;
  };

  return (
    <div className="student-analytics">
      <h2>{t('analytics.student_analytics')}</h2>

      <div className="analytics-grid">
        {/* Main metrics */}
        <div className="analytics-card primary">
          <div className="analytics-value">{stats.average_score}%</div>
          <div className="analytics-label">{t('analytics.average_score')}</div>
        </div>

        <div className="analytics-card success">
          <div className="analytics-value">{stats.completed_assignments}/{stats.total_assignments}</div>
          <div className="analytics-label">{t('analytics.completed_assignments')}</div>
        </div>

        <div className="analytics-card info">
          <div className="analytics-value">{formatTime(stats.total_time_spent)}</div>
          <div className="analytics-label">{t('analytics.total_time')}</div>
        </div>

        <div className="analytics-card warning">
          <div className="analytics-value">{stats.streak_days} {t('achievement.days')}</div>
          <div className="analytics-label">{t('analytics.activity_streak')}</div>
        </div>
      </div>

      {/* Category performance */}
      {stats.category_performance && stats.category_performance.length > 0 && (
        <div className="analytics-section">
          <h3>{t('analytics.category_performance')}</h3>
          <div className="category-performance">
            {stats.category_performance.map((cat, index) => (
              <div className="category-item" key={index}>
                <div className="category-header">
                  <span className="category-name">{cat.category}</span>
                  <span className="category-score">{cat.average_score}%</span>
                </div>
                <div className="category-progress">
                  <div 
                    className="category-bar" 
                    style={{ width: `${cat.average_score}%` }}
                  />
                </div>
                <div className="category-meta">
                  <span className="category-completed">{cat.completed} {t('step.completed')}</span>
                </div>
              </div>
            ))}
          </div>
          {stats.best_category && (
            <div className="best-category">
              <span className="best-category-label">{t('analytics.best_category')}</span>
              <span className="best-category-value">{stats.best_category}</span>
            </div>
          )}
        </div>
      )}

      {/* Распределение времени */}
      {stats.time_distribution && stats.time_distribution.length > 0 && (
        <div className="analytics-section">
          <h3>{t('analytics.time_distribution')}</h3>
          <div className="time-distribution">
            {stats.time_distribution.map((day, index) => (
              <div className="time-day" key={index}>
                <span className="time-day-label">{day.day}</span>
                <div className="time-day-bar">
                  <div 
                    className="time-bar-fill" 
                    style={{ 
                      width: `${(day.hours_spent / Math.max(...stats.time_distribution.map(d => d.hours_spent))) * 100}%` 
                    }}
                  />
                </div>
                <span className="time-day-value">{day.hours_spent.toFixed(1)}h</span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
