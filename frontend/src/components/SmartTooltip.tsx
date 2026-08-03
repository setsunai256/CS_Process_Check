import { useEffect, useRef, useState } from 'react';
import { useLanguage } from '../context/LanguageContext';

interface SmartTooltipProps {
  message: string;
  type: 'error' | 'warning' | 'info' | 'success';
  suggestions?: string[];
  position?: 'top' | 'bottom' | 'left' | 'right';
  children: React.ReactNode;
  showDelay?: number;
}

export default function SmartTooltip({
  message,
  type,
  suggestions,
  position = 'top',
  children,
  showDelay = 300,
}: SmartTooltipProps) {
  const { t } = useLanguage();
  const [isVisible, setIsVisible] = useState(false);
  const [canShow, setCanShow] = useState(false);
  const tooltipRef = useRef<HTMLDivElement>(null);
  const timeoutRef = useRef<number | null>(null);

  useEffect(() => {
    const handleOutsideClick = (event: MouseEvent) => {
      if (tooltipRef.current && !tooltipRef.current.contains(event.target as Node)) {
        setIsVisible(false);
        setCanShow(false);
      }
    };

    document.addEventListener('mousedown', handleOutsideClick);
    return () => document.removeEventListener('mousedown', handleOutsideClick);
  }, []);

  const handleMouseEnter = () => {
    timeoutRef.current = window.setTimeout(() => {
      setCanShow(true);
      setIsVisible(true);
    }, showDelay);
  };

  const handleMouseLeave = () => {
    if (timeoutRef.current) {
      clearTimeout(timeoutRef.current);
    }
    setIsVisible(false);
    setCanShow(false);
  };

  const getIcon = () => {
    return ''; // Remove emoji icons
  };

  const getGradient = () => {
    switch (type) {
      case 'error': return 'linear-gradient(135deg, rgba(184,46,58,.15), rgba(184,46,58,.05))';
      case 'warning': return 'linear-gradient(135deg, rgba(255,165,0,.15), rgba(255,165,0,.05))';
      case 'info': return 'linear-gradient(135deg, rgba(60,148,164,.15), rgba(60,148,164,.05))';
      case 'success': return 'linear-gradient(135deg, rgba(29,123,99,.15), rgba(29,123,99,.05))';
      default: return 'linear-gradient(135deg, rgba(16,82,95,.15), rgba(16,82,95,.05))';
    }
  };

  const getBorderColor = () => {
    switch (type) {
      case 'error': return 'rgba(184,46,58,.3)';
      case 'warning': return 'rgba(255,165,0,.3)';
      case 'info': return 'rgba(60,148,164,.3)';
      case 'success': return 'rgba(29,123,99,.3)';
      default: return 'rgba(16,82,95,.3)';
    }
  };

  return (
    <div className="smart-tooltip-container" onMouseEnter={handleMouseEnter} onMouseLeave={handleMouseLeave}>
      {children}
      
      {canShow && (
        <div
          ref={tooltipRef}
          className={`smart-tooltip smart-tooltip--${position} smart-tooltip--${type} ${isVisible ? 'visible' : ''}`}
          style={{
            background: getGradient(),
            borderColor: getBorderColor(),
          }}
        >
          <div className="tooltip-header">
            <span className="tooltip-icon">{getIcon()}</span>
            <span className="tooltip-title">{type === 'error' ? t('tooltip.error') : type === 'warning' ? t('tooltip.warning') : type === 'success' ? t('tooltip.success') : t('tooltip.info')}</span>
          </div>
          
          <p className="tooltip-message">{message}</p>
          
          {suggestions && suggestions.length > 0 && (
            <div className="tooltip-suggestions">
              <span className="suggestions-label">{t('tooltip.suggestions')}</span>
              <ul className="suggestions-list">
                {suggestions.map((suggestion, index) => (
                  <li key={index}>{suggestion}</li>
                ))}
              </ul>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
