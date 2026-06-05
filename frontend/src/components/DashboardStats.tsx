import { useLanguage } from '../context/LanguageContext';

export default function DashboardStats({ 
  totalStudents, 
  completedAssignments, 
  averageScore, 
  pendingGrading 
}: { 
  totalStudents: number; 
  completedAssignments: number; 
  averageScore: number; 
  pendingGrading: number; 
}) {
  const { t } = useLanguage();
  const stats = [
    {
      label: t('stats.students'),
      value: totalStudents,
      color: 'var(--c-main)',
    },
    {
      label: t('stats.submitted'),
      value: completedAssignments,
      color: 'var(--c-success)',
    },
    {
      label: t('stats.average_score'),
      value: `${averageScore}%`,
      color: 'var(--c-mid)',
    },
    {
      label: t('stats.pending'),
      value: pendingGrading,
      color: 'var(--danger)',
    },
  ];

  return (
    <div className="dashboard-stats-grid">
      {stats.map((stat, index) => (
        <div 
          key={index} 
          className="dashboard-stat-card"
          style={{ animationDelay: `${index * 0.1}s` }}
        >
          <div className="stat-content">
            <div className="stat-label">{stat.label}</div>
            <div className="stat-value">{stat.value}</div>
          </div>
        </div>
      ))}
    </div>
  );
}
