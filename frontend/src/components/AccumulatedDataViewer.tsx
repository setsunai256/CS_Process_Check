import React from 'react';
import { useLanguage } from '../context/LanguageContext';

interface AccumulatedDataViewerProps {
  data: Record<string, unknown>;
  stepType?: string;
}

export default function AccumulatedDataViewer({ data, stepType }: AccumulatedDataViewerProps) {
  const { language } = useLanguage();
  const label = language === 'en' ? 'Calculation' : '{label}';
  const dataLabel = language === 'en' ? 'Data from previous steps' : '{dataLabel}';
  if (!data || Object.keys(data).length === 0) return null;

  // Приоритетное отображение поля calculation
  if (data.calculation) {
    return (
      <div className="accumulated-data-container">
        <details className="accumulated-data-details" open>
          <summary className="accumulated-data-summary">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <circle cx="12" cy="12" r="10" />
              <polyline points="12 6 12 12 16 14" />
            </svg>
            {label}
          </summary>
          <div className="accumulated-data-content">
            <div className="calculation-display">
              {String(data.calculation)}
            </div>
          </div>
        </details>
      </div>
    );
  }

  const renderValue = (key: string, value: unknown): React.ReactNode => {
    if (typeof value === 'object' && value !== null) {
      return (
        <div className="nested-data">
          {Object.entries(value as Record<string, unknown>).map(([k, v]) => (
            <div key={k} className="data-item">
              <span className="data-key">{k}:</span>
              <span className="data-value">{String(v)}</span>
            </div>
          ))}
        </div>
      );
    }
    return <span className="data-value">{String(value)}</span>;
  };

  return (
    <div className="accumulated-data-container">
      <details className="accumulated-data-details">
        <summary className="accumulated-data-summary">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <circle cx="12" cy="12" r="10" />
            <polyline points="12 6 12 12 16 14" />
          </svg>
          {dataLabel}
        </summary>
        <div className="accumulated-data-content">
          {Object.entries(data).map(([key, value]) => (
            <div key={key} className="data-row">
              <span className="data-key">{key}:</span>
              {renderValue(key, value)}
            </div>
          ))}
        </div>
      </details>
    </div>
  );
}
