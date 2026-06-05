export default function PageSkeleton({ lines = 4 }: { lines?: number }) {
  return (
    <div className="skeleton-wrap">
      <div className="skeleton skeleton-title" />
      {Array.from({ length: lines }).map((_, i) => (
        <div key={i} className="skeleton skeleton-line" style={{ width: `${88 - i * 8}%` }} />
      ))}
      <div className="skeleton-grid">
        <div className="skeleton skeleton-card" />
        <div className="skeleton skeleton-card" />
        <div className="skeleton skeleton-card" />
      </div>
    </div>
  );
}
