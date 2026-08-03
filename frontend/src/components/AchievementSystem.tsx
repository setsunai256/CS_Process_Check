import { useEffect, useRef, useState } from 'react';
import { getAchievements, unlockAchievement } from '../api/client';
import { useAuth } from '../context/AuthContext';
import { useLanguage } from '../context/LanguageContext';
import { useSoundEffects } from '../hooks/useSoundEffects';

interface Achievement {
  id: string;
  title: string;
  icon: string;
  description: string;
  earned_at?: string;
}

interface AchievementNotification {
  id: string;
  achievement: Achievement;
}

export default function AchievementSystem() {
  const { user } = useAuth();
  const { t } = useLanguage();
  const { playSound } = useSoundEffects();
  const [achievements, setAchievements] = useState<Achievement[]>([]);
  const [notification, setNotification] = useState<AchievementNotification | null>(null);
  const [isVisible, setIsVisible] = useState(false);
  const notificationRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!user) return;

    // Temporarily disable achievement loading since API is not implemented in backend
    // loadAchievements();
  }, [user]);

  const loadAchievements = async () => {
    if (!user) return;
    try {
      const data = await getAchievements(user.id);
      setAchievements(data.achievements);
    } catch (error) {
      console.error('Failed to load achievements:', error);
    }
  };

  const showAchievementNotification = (achievement: Achievement) => {
    const id = `achievement-${Date.now()}`;
    setNotification({ id, achievement });
    setIsVisible(true);
    playSound('complete');

    setTimeout(() => {
      setIsVisible(false);
    }, 4000);
  };

  const triggerAchievement = async (achievementId: string) => {
    try {
      const result = await unlockAchievement(achievementId);
      if (result.success && result.achievement) {
        showAchievementNotification(result.achievement);
        loadAchievements();
      }
    } catch (error) {
      console.error('Failed to unlock achievement:', error);
    }
  };

  // Expose function to trigger achievements globally
  useEffect(() => {
    (window as any).triggerAchievement = triggerAchievement;
    return () => {
      delete (window as any).triggerAchievement;
    };
  }, []);

  if (!notification || !isVisible) return null;

  return (
    <div
      ref={notificationRef}
      className={`achievement-notification ${isVisible ? 'visible' : ''}`}
      onClick={() => setIsVisible(false)}
    >
      <div className="achievement-content">
        <div className="achievement-info">
          <span className="achievement-badge">{t('achievement.notification')}</span>
          <h3 className="achievement-title">{notification.achievement.title}</h3>
          <p className="achievement-description">{notification.achievement.description}</p>
        </div>
        <button className="achievement-close" type="button">
          ×
        </button>
      </div>
    </div>
  );
}
