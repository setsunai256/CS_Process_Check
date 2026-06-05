import { useEffect, useRef, useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { useLanguage } from '../context/LanguageContext';
import { getStudentActivity } from '../api/client';

interface ActivityData {
  hour: number;
  day: number;
  activity: number; // 0-100 scale
}

interface ActivityHeatMapProps {
  title?: string;
  data?: ActivityData[];
  attemptId?: number;
}

export default function ActivityHeatMap({ title, data, attemptId }: ActivityHeatMapProps) {
  const { t } = useLanguage();
  const [visibleData, setVisibleData] = useState<ActivityData[]>([]);
  const [loading, setLoading] = useState(true);
  const containerRef = useRef<HTMLDivElement>(null);
  const { user } = useAuth();

  // Generate sample data if not provided or loading
  const heatmapData = data || (loading ? generateSampleData() : []);
  const usingRealData = !loading && !data && user && attemptId;

  useEffect(() => {
    if (usingRealData) {
      setLoading(true);
      getStudentActivity(user!.id)
        .then((response) => {
          const activityData = response.activity_data || [];
          setVisibleData(activityData);
          setLoading(false);
        })
        .catch(() => {
          // Fallback to sample data on error
          setVisibleData(generateSampleData());
          setLoading(false);
        });
    } else if (data) {
      setVisibleData(data);
      setLoading(false);
    } else {
      setVisibleData(generateSampleData());
      setLoading(false);
    }
  }, [usingRealData, user, attemptId, data]);

  function getIntensityColor(activity: number) {
    if (activity === 0) return 'rgba(16, 82, 95, 0.1)';
    if (activity < 25) return 'rgba(60, 148, 164, 0.3)';
    if (activity < 50) return 'rgba(60, 148, 164, 0.5)';
    if (activity < 75) return 'rgba(60, 148, 164, 0.7)';
    return 'rgba(60, 148, 164, 0.9)';
  }

  function getIntensityLabel(activity: number) {
    if (activity === 0) return t('heatmap.no_activity');
    if (activity < 25) return t('heatmap.low');
    if (activity < 50) return t('heatmap.medium');
    if (activity < 75) return t('heatmap.high');
    return t('heatmap.very_high');
  }

  const totalActivity = visibleData.reduce((sum, item) => sum + item.activity, 0);
  const avgActivity = visibleData.length > 0 ? Math.round(totalActivity / visibleData.length) : 0;
  const peakHours = visibleData.filter(item => item.activity > 75).length;
  const activeDays = new Set(visibleData.map(item => item.day)).size;

  return (
    <div ref={containerRef} className="activity-heatmap">
      <div className="heatmap-header">
        <h3>{title || t('heatmap.activity')}</h3>
        <div className="heatmap-stats">
          <div className="stat-badge">
            <span className="stat-value">{avgActivity}%</span>
            <span className="stat-label">{t('heatmap.avg_activity')}</span>
          </div>
          <div className="stat-badge">
            <span className="stat-value">{peakHours}</span>
            <span className="stat-label">{t('heatmap.peak_hours')}</span>
          </div>
          <div className="stat-badge">
            <span className="stat-value">{activeDays}</span>
            <span className="stat-label">{t('heatmap.active_days')}</span>
          </div>
        </div>
      </div>

      <div className="heatmap-grid">
        {visibleData.map((item, index) => (
          <div
            key={`${item.day}-${item.hour}`}
            className="heatmap-cell"
            style={{
              background: getIntensityColor(item.activity),
              animationDelay: `${index * 10}ms`,
            }}
            title={`${getIntensityLabel(item.activity)}: ${item.activity}%`}
          >
            <div className="cell-content">
              {item.activity > 0 && (
                <span className="cell-activity">{item.activity}</span>
              )}
            </div>
          </div>
        ))}
      </div>

      <div className="heatmap-legend">
        <span className="legend-label">{t('heatmap.activity_label')}</span>
        <div className="legend-scale">
          <div className="legend-item">
            <div className="legend-color" style={{ background: 'rgba(16, 82, 95, 0.1)' }} />
            <span className="legend-text">{t('heatmap.no_activity_label')}</span>
          </div>
          <div className="legend-item">
            <div className="legend-color" style={{ background: 'rgba(60, 148, 164, 0.3)' }} />
            <span className="legend-text">{t('heatmap.low')}</span>
          </div>
          <div className="legend-item">
            <div className="legend-color" style={{ background: 'rgba(60, 148, 164, 0.5)' }} />
            <span className="legend-text">{t('heatmap.medium')}</span>
          </div>
          <div className="legend-item">
            <div className="legend-color" style={{ background: 'rgba(60, 148, 164, 0.7)' }} />
            <span className="legend-text">{t('heatmap.high')}</span>
          </div>
          <div className="legend-item">
            <div className="legend-color" style={{ background: 'rgba(60, 148, 164, 0.9)' }} />
            <span className="legend-text">{t('heatmap.very_high')}</span>
          </div>
        </div>
      </div>

      <div className="heatmap-insight">
        <span className="insight-text">
          {avgActivity > 70 
            ? t('heatmap.excellent_activity') 
            : avgActivity > 50 
            ? t('heatmap.good_activity') 
            : avgActivity > 30 
            ? t('heatmap.average_activity_msg') 
            : t('heatmap.low_activity_msg')}
        </span>
      </div>
    </div>
  );
}

function generateSampleData(): ActivityData[] {
  const data: ActivityData[] = [];
  const days = ['Пн', 'Вт', 'Ср', 'Чт', 'Пт', 'Сб', 'Вс'];
  const hours = Array.from({ length: 24 }, (_, i) => i);

  days.forEach((day, dayIndex) => {
    hours.forEach(hour => {
      // Generate realistic activity patterns
      let activity = 0;
      
      // Peak hours during weekdays
      if (dayIndex < 5 && hour >= 9 && hour <= 18) {
        activity = Math.random() * 60 + 30; // 30-90% activity
      }
      // Some evening activity
      else if (hour >= 18 && hour <= 22) {
        activity = Math.random() * 40 + 10; // 10-50% activity
      }
      // Random spikes
      else if (Math.random() > 0.8) {
        activity = Math.random() * 30 + 10; // 10-40% activity
      }

      data.push({
        day: dayIndex,
        hour,
        activity: Math.round(activity),
      });
    });
  });

  return data;
}
