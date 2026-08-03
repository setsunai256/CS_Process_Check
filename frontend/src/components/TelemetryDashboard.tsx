import React from 'react';
import { useLanguage } from '../context/LanguageContext';

interface TelemetryDashboardProps {
  telemetry: Array<{
    id: number;
    event_type: string;
    task_id: string | null;
    created_at: string;
    payload: Record<string, unknown>;
  }>;
}

export default function TelemetryDashboard({ telemetry }: TelemetryDashboardProps) {
  const { t } = useLanguage();
  if (!telemetry || telemetry.length === 0) {
    return (
      <div className="telemetry-empty">
        <p className="muted">{t('telemetry.no_data')}</p>
      </div>
    );
  }

  // Анализ событий
  const eventCounts = telemetry.reduce((acc, event) => {
    acc[event.event_type] = (acc[event.event_type] || 0) + 1;
    return acc;
  }, {} as Record<string, number>);

  const pasteEvents = telemetry.filter(e => e.event_type === 'paste');
  const blurEvents = telemetry.filter(e => e.event_type === 'blur');
  
  // {t('telemetry.by_tasks')}
  const taskAnalysis = telemetry.reduce((acc, event) => {
    if (event.task_id) {
      acc[event.task_id] = acc[event.task_id] || { count: 0, events: {} as Record<string, number> };
      acc[event.task_id].count++;
      acc[event.task_id].events[event.event_type] = (acc[event.task_id].events[event.event_type] || 0) + 1;
    }
    return acc;
  }, {} as Record<string, { count: number; events: Record<string, number> }>);

  // Временной анализ
  const firstEvent = new Date(telemetry[0].created_at);
  const lastEvent = new Date(telemetry[telemetry.length - 1].created_at);
  const duration = lastEvent.getTime() - firstEvent.getTime();
  const durationMinutes = Math.round(duration / 60000);

  return (
    <div className="telemetry-dashboard">
      <div className="telemetry-summary">
        <h3>{t('telemetry.title')}</h3>
        
        <div className="telemetry-metrics">
          <div className="metric-card">
            <span className="metric-label">{t('telemetry.total_events')}</span>
            <span className="metric-value">{telemetry.length}</span>
          </div>
          
          <div className="metric-card">
            <span className="metric-label">{t('telemetry.paste')}</span>
            <span className={`metric-value ${pasteEvents.length > 3 ? 'warning' : 'ok'}`}>
              {pasteEvents.length}
            </span>
          </div>
          
          <div className="metric-card">
            <span className="metric-label">{t('telemetry.blur')}</span>
            <span className={`metric-value ${blurEvents.length > 12 ? 'warning' : 'ok'}`}>
              {blurEvents.length}
            </span>
          </div>
          
          <div className="metric-card">
            <span className="metric-label">{t('telemetry.duration')}</span>
            <span className="metric-value">{durationMinutes} {t('common.minutes_short')}</span>
          </div>
        </div>
      </div>

      <div className="telemetry-breakdown">
        <h4>{t('telemetry.event_distribution')}</h4>
        <div className="event-distribution">
          {Object.entries(eventCounts).map(([type, count]) => (
            <div key={type} className="event-bar">
              <span className="event-type-label">{type}</span>
              <div className="event-bar-bg">
                <div 
                  className="event-bar-fill" 
                  style={{ width: `${(count / telemetry.length) * 100}%` }}
                />
              </div>
              <span className="event-count">{count}</span>
            </div>
          ))}
        </div>
      </div>

      {Object.keys(taskAnalysis).length > 0 && (
        <div className="telemetry-by-task">
          <h4>{t('telemetry.by_tasks')}</h4>
          <div className="task-analysis-list">
            {Object.entries(taskAnalysis).map(([taskId, data]) => (
              <div key={taskId} className="task-analysis-item">
                <span className="task-id">{taskId}</span>
                <span className="task-events-count">{data.count} {t('telemetry.events')}</span>
                <div className="task-events-types">
                  {Object.entries(data.events).map(([type, count]) => (
                    <span key={type} className="task-event-tag">
                      {type}: {count}
                    </span>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      <div className="telemetry-timeline">
        <h4>{t('telemetry.timeline')}</h4>
        <div className="timeline-list">
          {telemetry.slice(-10).map((event) => (
            <div key={event.id} className={`timeline-item ${event.event_type}`}>
              <span className="timeline-time">
                {new Date(event.created_at).toLocaleTimeString()}
              </span>
              <span className="timeline-type">{event.event_type}</span>
              {event.task_id && <span className="timeline-task">{event.task_id}</span>}
            </div>
          ))}
          {telemetry.length > 10 && (
            <p className="muted small">
              {t('telemetry.shown_last')} {telemetry.length} {t('telemetry.events')}
            </p>
          )}
        </div>
      </div>
    </div>
  );
}