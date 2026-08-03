import { useEffect, useRef, useState } from 'react';

interface AnimatedStatCardProps {
  label: string;
  value: number;
  suffix?: string;
  color?: string;
  delay?: number;
}

export default function AnimatedStatCard({
  label,
  value,
  suffix = '',
  color = 'var(--c-main)',
  delay = 0,
}: AnimatedStatCardProps) {
  const [animatedValue, setAnimatedValue] = useState(0);
  const [isVisible, setIsVisible] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setIsVisible(true);
        }
      },
      { threshold: 0.1 }
    );

    if (ref.current) {
      observer.observe(ref.current);
    }

    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    if (!isVisible) return;

    const timeout = setTimeout(() => {
      let start = 0;
      const duration = 2000;
      const step = (timestamp: number) => {
        if (!start) start = timestamp;
        const progress = Math.min((timestamp - start) / duration, 1);
        const easeProgress = 1 - Math.pow(1 - progress, 3); // ease-out cubic
        setAnimatedValue(Math.round(easeProgress * value));
        if (progress < 1) {
          window.requestAnimationFrame(step);
        }
      };
      window.requestAnimationFrame(step);
    }, delay);

    return () => clearTimeout(timeout);
  }, [isVisible, value, delay]);

  return (
    <div
      ref={ref}
      className="animated-stat-card animate-fade-in"
      style={{ animationDelay: `${delay}ms` }}
    >
      <div className="stat-content">
        <span className="stat-label">{label}</span>
        <div className="stat-value" style={{ color }}>
          {animatedValue}
          {suffix}
        </div>
      </div>
    </div>
  );
}
