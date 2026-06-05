import { useEffect, useRef, useState } from 'react';
import type { GroupSummary } from '../types';
import { useLanguage } from '../context/LanguageContext';

export default function GroupBarChart({ groups }: { groups: GroupSummary[] }) {
  const { t } = useLanguage();
  const [visible, setVisible] = useState(false);
  const containerRef = useRef<HTMLDivElement | null>(null);

  const withScore = groups.filter((g) => g.avg_score != null);
  const max = Math.max(...withScore.map((g) => g.avg_score ?? 0), 1);

  useEffect(() => {
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setVisible(true);
        }
      },
      { threshold: 0.1 }
    );

    if (containerRef.current) {
      observer.observe(containerRef.current);
    }

    return () => observer.disconnect();
  }, []);

  const getColorForScore = (score: number) => {
    if (score >= 90) return 'var(--success)';
    if (score >= 75) return 'var(--c-main)';
    if (score >= 60) return 'var(--c-mid)';
    return 'var(--danger)';
  };

  return (
    <div ref={containerRef} className="bar-chart bar-chart--animated">
      {withScore.map((g, index) => (
        <div 
          className="bar-chart-row" 
          key={g.group_name}
          style={{
            opacity: visible ? 1 : 0,
            transform: visible ? 'translateY(0)' : 'translateY(20px)',
            transition: `all 0.5s ease ${index * 0.1}s`,
          }}
        >
          <span className="bar-chart-label">{g.group_name}</span>
          <div className="bar-chart-track">
            <div
              className="bar-chart-fill"
              style={{
                width: `${((g.avg_score ?? 0) / max) * 100}%`,
                background: `linear-gradient(90deg, ${getColorForScore(g.avg_score ?? 0)}, var(--c-main))`,
                transition: `width 1s ease ${index * 0.1}s`,
              }}
            />
          </div>
          <span className="bar-chart-value">{g.avg_score}%</span>
        </div>
      ))}
      {withScore.length === 0 && <p className="muted">{t('chart.no_data')}</p>}
    </div>
  );
}
