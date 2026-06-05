import { useEffect, useRef, useState } from 'react';
import { useLanguage } from '../context/LanguageContext';

interface StepProgressIndicatorProps {
  totalSteps: number;
  completedSteps: number;
  attemptsLeft?: number;
  maxAttempts?: number;
}

export default function StepProgressIndicator({
  totalSteps,
  completedSteps,
  attemptsLeft,
  maxAttempts = 5,
}: StepProgressIndicatorProps) {
  const { t } = useLanguage();
  const [animatedProgress, setAnimatedProgress] = useState(0);
  const [isVisible, setIsVisible] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setIsVisible(true);
        }
      },
      { threshold: 0.1 }
    );

    if (containerRef.current) {
      observer.observe(containerRef.current);
    }

    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    if (!isVisible) return;

    const progress = (completedSteps / totalSteps) * 100;
    let start = 0;
    const duration = 1000;
    const step = timestamp => {
      if (!start) start = timestamp;
      const progressTime = Math.min((timestamp - start) / duration, 1);
      const easeProgress = 1 - Math.pow(1 - progressTime, 3);
      setAnimatedProgress(easeProgress * progress);

      if (progressTime < 1) {
        requestAnimationFrame(step);
      }
    };
    requestAnimationFrame(step);
  }, [isVisible, completedSteps, totalSteps]);

  const progressPercentage = Math.round((completedSteps / totalSteps) * 100);
  const attemptsPercentage = maxAttempts > 0 ? (attemptsLeft! / maxAttempts) * 100 : 100;

  return (
    <div ref={containerRef} className="step-progress-indicator">
      <div className="progress-header">
        <span className="progress-label">{t('step.task_progress')}</span>
        <span className="progress-value">{completedSteps}/{totalSteps} {t('step.steps')}</span>
      </div>
      
      <div className="main-progress">
        <div className="progress-bar-container">
          <div
            className="progress-bar-fill"
            style={{
              width: `${animatedProgress}%`,
              background: `linear-gradient(90deg, var(--c-main), var(--c-success))`,
              transition: 'width 1s cubic-bezier(0.4, 0, 0.2, 1)',
            }}
          />
        </div>
        <span className="progress-percentage">{progressPercentage}%</span>
      </div>

      {attemptsLeft !== undefined && maxAttempts > 0 && (
        <div className="attempts-indicator">
          <span className="attempts-label">{t('step.attempts')}</span>
          <div className="attempts-dots">
            {Array.from({ length: maxAttempts }).map((_, index) => {
              const isUsed = index >= attemptsLeft;
              return (
                <div
                  key={index}
                  className={`attempt-dot ${isUsed ? 'used' : 'available'}`}
                  style={{
                    animationDelay: `${index * 100}ms`,
                  }}
                />
              );
            })}
          </div>
          <span className="attempts-count">{attemptsLeft} {t('step.remaining')}</span>
        </div>
      )}

      <div className="step-metrics">
        <div className="metric">
          <span className="metric-value">~{Math.round((totalSteps - completedSteps) * 2)} {t('step.minutes_left')}</span>
          <span className="metric-label">{t('step.remaining')}</span>
        </div>
        <div className="metric">
          <span className="metric-value">{progressPercentage}%</span>
          <span className="metric-label">{t('step.completed')}</span>
        </div>
      </div>
    </div>
  );
}
