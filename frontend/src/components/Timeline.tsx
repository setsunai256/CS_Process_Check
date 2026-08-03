import { useEffect, useRef, useState } from 'react';

interface TimelineItem {
  id: string;
  title: string;
  date: string;
  description?: string;
  status: 'completed' | 'in-progress' | 'pending';
  icon?: string;
}

interface TimelineProps {
  items: TimelineItem[];
  onItemClick?: (item: TimelineItem) => void;
}

export default function Timeline({ items, onItemClick }: TimelineProps) {
  const [activeItem, setActiveItem] = useState<string | null>(null);
  const [visibleItems, setVisibleItems] = useState<Set<string>>(new Set());
  const timelineRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            const id = entry.target.getAttribute('data-item-id');
            if (id) {
              setVisibleItems((prev) => new Set([...prev, id]));
            }
          }
        });
      },
      { threshold: 0.2, rootMargin: '0px 0px -100px 0px' }
    );

    const itemsElements = timelineRef.current?.querySelectorAll('[data-item-id]');
    itemsElements?.forEach((el) => observer.observe(el));

    return () => observer.disconnect();
  }, [items]);

  const handleItemClick = (item: TimelineItem) => {
    setActiveItem(item.id);
    onItemClick?.(item);
  };

  const getStatusColor = (status: TimelineItem['status']) => {
    switch (status) {
      case 'completed':
        return 'var(--success)';
      case 'in-progress':
        return 'var(--c-main)';
      case 'pending':
        return 'var(--c-mid)';
      default:
        return 'var(--c-mid)';
    }
  };

  const getStatusIcon = (status: TimelineItem['status']) => {
    switch (status) {
      case 'completed':
        return '';
      case 'in-progress':
        return '';
      case 'pending':
        return '';
      default:
        return '';
    }
  };

  return (
    <div className="timeline" ref={timelineRef}>
      <div className="timeline-line" />
      {items.map((item, index) => (
        <div
          key={item.id}
          data-item-id={item.id}
          className={`timeline-item ${visibleItems.has(item.id) ? 'visible' : ''} ${
            activeItem === item.id ? 'active' : ''
          }`}
          style={{ animationDelay: `${index * 150}ms` }}
          onClick={() => handleItemClick(item)}
        >
          <div className="timeline-marker" style={{ background: getStatusColor(item.status) }}>
            <span className="timeline-marker-icon">{getStatusIcon(item.status)}</span>
            {item.icon && <span className="timeline-item-icon">{item.icon}</span>}
          </div>
          <div className="timeline-content">
            <div className="timeline-header">
              <h3 className="timeline-title">{item.title}</h3>
              <span className="timeline-date">{item.date}</span>
            </div>
            {item.description && (
              <p className="timeline-description">{item.description}</p>
            )}
            <div
              className="timeline-progress-bar"
              style={{
                width: activeItem === item.id ? '100%' : '0%',
                background: getStatusColor(item.status),
              }}
            />
          </div>
        </div>
      ))}
    </div>
  );
}
