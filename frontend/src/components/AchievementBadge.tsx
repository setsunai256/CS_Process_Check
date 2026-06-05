import { useEffect, useState } from 'react';
import { getAchievements, getUserStats } from '../api/client';
import { useAuth } from '../context/AuthContext';
import { useLanguage } from '../context/LanguageContext';
import SmartTooltip from './SmartTooltip';

export default function AchievementBadge() {
  const { user } = useAuth();
  const { t } = useLanguage();
  const [achievements, setAchievements] = useState<any[]>([]);
  const [stats, setStats] = useState<any>(null);
  const [show, setShow] = useState(false);

  useEffect(() => {
    if (!user || user.role === 'teacher') return;

    // Temporarily disable achievement and stats API calls since they're not implemented in backend
    // Promise.all([
    //   getAchievements(user.id),
    //   getUserStats(user.id),
    // ])
    //   .then(([achievementsData, statsData]) => {
    //     setAchievements(achievementsData.achievements || []);
    //     setStats(statsData);
    //     if (achievementsData.achievements && achievementsData.achievements.length > 0) {
    //       setShow(true);
    //     }
    //   })
    //   .catch(() => {
    //     // Fallback to empty state
    //   });
  }, [user]);

  if (!user || user.role === 'teacher' || !show) return null;

  const earnedCount = achievements.filter((a) => a.earned_at).length;
  const totalCount = achievements.length;

  return (
    <div className="achievement-badge-container">
      <SmartTooltip
        message={`${t('achievement.count')} ${earnedCount}/${totalCount} ${t('achievement.achievements')}`}
        type="success"
        suggestions={achievements.length > 0 ? achievements.slice(0, 2).map((a: any) => a.description) : undefined}
      >
        <div className="achievement-badge">
          <span className="badge-count">{earnedCount}/{totalCount}</span>
        </div>
      </SmartTooltip>

      {stats && (
        <div className="user-stats-mini">
          <div className="stat-item">
            <span className="stat-label">{t('achievement.streak')}</span>
            <span className="stat-value">{stats.streak_days} {t('achievement.days')}</span>
          </div>
          {stats.best_category && (
            <div className="stat-item">
              <span className="stat-label">{t('achievement.best')}</span>
              <span className="stat-value">{stats.best_category}</span>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
