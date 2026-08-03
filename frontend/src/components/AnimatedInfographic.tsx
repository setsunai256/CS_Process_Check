import { useEffect, useRef, useState } from 'react';

interface InfographicItem {
  label: string;
  value: number;
  color: string;
  icon?: string;
}

interface AnimatedInfographicProps {
  title: string;
  items: InfographicItem[];
  type?: 'bar' | 'pie' | 'radial';
  delay?: number;
}

export default function AnimatedInfographic({
  title,
  items,
  type = 'bar',
  delay = 0,
}: AnimatedInfographicProps) {
  const [isVisible, setIsVisible] = useState(false);
  const [animatedValues, setAnimatedValues] = useState<number[]>(items.map(() => 0));
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setIsVisible(true);
        }
      },
      { threshold: 0.2 }
    );

    if (containerRef.current) {
      observer.observe(containerRef.current);
    }

    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    if (!isVisible) return;

    const timeout = setTimeout(() => {
      items.forEach((item, index) => {
        let start = 0;
        const duration = 1500 + index * 200;
        const step = (timestamp: number) => {
          if (!start) start = timestamp;
          const progress = Math.min((timestamp - start) / duration, 1);
          const easeProgress = 1 - Math.pow(1 - progress, 3);
          
          setAnimatedValues(prev => 
            prev.map((val, i) => i === index ? Math.round(easeProgress * item.value) : val)
          );

          if (progress < 1) {
            requestAnimationFrame(step);
          }
        };
        requestAnimationFrame(step);
      });
    }, delay);

    return () => clearTimeout(timeout);
  }, [isVisible, items, delay]);

  const maxValue = Math.max(...items.map(item => item.value));

  if (type === 'pie') {
    return (
      <div ref={containerRef} className="infographic infographic--pie animate-fade-in">
        <h3>{title}</h3>
        <div className="pie-chart">
          <svg viewBox="0 0 100 100" className="pie-svg">
            {items.map((item, index) => {
              const percentage = (item.value / items.reduce((sum, i) => sum + i.value, 0)) * 100;
              const previousPercentage = items
                .slice(0, index)
                .reduce((sum, i) => sum + (i.value / items.reduce((s, ii) => s + ii.value, 0)) * 100, 0);
              
              const startAngle = (previousPercentage / 100) * 360;
              const endAngle = ((previousPercentage + percentage) / 100) * 360;
              
              const x1 = 50 + 40 * Math.cos((startAngle - 90) * Math.PI / 180);
              const y1 = 50 + 40 * Math.sin((startAngle - 90) * Math.PI / 180);
              const x2 = 50 + 40 * Math.cos((endAngle - 90) * Math.PI / 180);
              const y2 = 50 + 40 * Math.sin((endAngle - 90) * Math.PI / 180);
              
              const largeArcFlag = percentage > 50 ? 1 : 0;
              
              return (
                <path
                  key={index}
                  d={`M 50 50 L ${x1} ${y1} A 40 40 0 ${largeArcFlag} 1 ${x2} ${y2} Z`}
                  fill={item.color}
                  style={{
                    opacity: isVisible ? 1 : 0,
                    transition: `opacity 0.5s ease ${delay + index * 100}ms`,
                  }}
                />
              );
            })}
          </svg>
          <div className="pie-legend">
            {items.map((item, index) => (
              <div key={index} className="legend-item">
                <span
                  className="legend-color"
                  style={{ background: item.color }}
                />
                <span className="legend-label">{item.label}</span>
                <span className="legend-value">{item.value}</span>
              </div>
            ))}
          </div>
        </div>
      </div>
    );
  }

  if (type === 'radial') {
    return (
      <div ref={containerRef} className="infographic infographic--radial animate-fade-in">
        <h3>{title}</h3>
        <div className="radial-chart">
          {items.map((item, index) => {
            const percentage = maxValue > 0 ? (animatedValues[index] / maxValue) * 100 : 0;
            const circumference = 2 * Math.PI * 40;
            const offset = circumference - (percentage / 100) * circumference;
            
            return (
              <div key={index} className="radial-item">
                <svg viewBox="0 0 100 100" className="radial-svg">
                  <circle
                    cx="50"
                    cy="50"
                    r="40"
                    fill="none"
                    stroke="rgba(16,82,95,0.1)"
                    strokeWidth="8"
                  />
                  <circle
                    cx="50"
                    cy="50"
                    r="40"
                    fill="none"
                    stroke={item.color}
                    strokeWidth="8"
                    strokeLinecap="round"
                    strokeDasharray={circumference}
                    strokeDashoffset={offset}
                    style={{
                      transition: 'stroke-dashoffset 1.5s cubic-bezier(0.4, 0, 0.2, 1)',
                      transitionDelay: `${delay + index * 150}ms`,
                    }}
                    transform="rotate(-90 50 50)"
                  />
                  <text
                    x="50"
                    y="50"
                    textAnchor="middle"
                    dy="0.3em"
                    className="radial-value"
                    style={{ fill: item.color }}
                  >
                    {animatedValues[index]}
                  </text>
                </svg>
                <span className="radial-label">{item.label}</span>
                {item.icon && <span className="radial-icon">{item.icon}</span>}
              </div>
            );
          })}
        </div>
      </div>
    );
  }

  // Default bar chart
  return (
    <div ref={containerRef} className="infographic infographic--bar animate-fade-in">
      <h3>{title}</h3>
      <div className="bar-chart">
        {items.map((item, index) => {
          const percentage = maxValue > 0 ? (animatedValues[index] / maxValue) * 100 : 0;
          
          return (
            <div key={index} className="bar-item">
              <div className="bar-info">
                <span className="bar-label">{item.label}</span>
                <span className="bar-value">{animatedValues[index]}</span>
              </div>
              <div className="bar-container">
                <div
                  className="bar-fill"
                  style={{
                    width: `${percentage}%`,
                    background: `linear-gradient(90deg, ${item.color}, ${item.color}dd)`,
                    transition: 'width 1.5s cubic-bezier(0.4, 0, 0.2, 1)',
                    transitionDelay: `${delay + index * 150}ms`,
                  }}
                />
              </div>
              {item.icon && <span className="bar-icon">{item.icon}</span>}
            </div>
          );
        })}
      </div>
    </div>
  );
}
