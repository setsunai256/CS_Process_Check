import { useEffect, useState } from 'react';
import { api, apiUrl, getToken, patchJson } from '../api/client';
import GroupBarChart from '../components/GroupBarChart';
import DashboardStats from '../components/DashboardStats';
import TelemetryDashboard from '../components/TelemetryDashboard';
import { IconSearch } from '../components/Icons';
import JournalModal from '../components/JournalModal';
import PageSkeleton from '../components/PageSkeleton';
import { useToast } from '../context/ToastContext';
import { useLanguage } from '../context/LanguageContext';
import { formatUserPayload } from '../lib/formatLog';
import type { GroupSummary } from '../types';

type ResultItem = {
  attempt_id: number;
  student: string;
  email: string;
  group_name: string;
  variant_number: number;
  status: string;
  accuracy_score: number;
  independence_score: number;
  final_score: number;
  effective_score: number;
  grade: number;
  teacher_adjusted_score?: number | null;
  teacher_comment?: string | null;
};

type TaskRow = {
  id: number;
  task_id: string;
  title: string;
  status: string;
  points_awarded: number;
  points_total: number;
};

type LogRow = {
  id: number;
  title: string;
  prompt: string;
  step_type: string;
  is_correct: boolean;
  feedback: string;
  seconds_spent: number;
  user_payload: Record<string, unknown>;
  expected_payload?: Record<string, unknown>;
};

type TelemetryRow = {
  id: number;
  event_type: string;
  created_at: string;
  task_id: string | null;
  payload: Record<string, unknown>;
};

type ControlSettings = {
  is_open: boolean;
  available_from: string | null;
  duration_minutes: number;
  updated_at?: string | null;
};

function toDatetimeLocal(value: string | null): string {
  if (!value) return '';
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return '';
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

function fromDatetimeLocal(value: string): string | null {
  if (!value) return null;
  const d = new Date(value);
  return Number.isNaN(d.getTime()) ? null : d.toISOString();
}

type Details = {
  attempt: ResultItem & {
    id: number;
    full_name: string;
    effective_score: number;
    final_score: number;
  };
  tasks: TaskRow[];
  logs: LogRow[];
  telemetry: TelemetryRow[];
};

export default function AdminDashboard() {
  const toast = useToast();
  const { t } = useLanguage();
  const [items, setItems] = useState<ResultItem[]>([]);
  const [groups, setGroups] = useState<GroupSummary[]>([]);
  const [details, setDetails] = useState<Details | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [gradeScore, setGradeScore] = useState('');
  const [gradeComment, setGradeComment] = useState('');
  const [gradeSaving, setGradeSaving] = useState(false);
  const [controlSettings, setControlSettings] = useState<ControlSettings | null>(null);
  const [controlOpen, setControlOpen] = useState(false);
  const [controlAvailableFrom, setControlAvailableFrom] = useState('');
  const [controlDuration, setControlDuration] = useState('90');
  const [controlSaving, setControlSaving] = useState(false);

  const [groupFilter, setGroupFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [search, setSearch] = useState('');
  const [sortField, setSortField] = useState<keyof ResultItem>('student');
  const [sortAsc, setSortAsc] = useState(true);

  async function load() {
    try {
      setLoading(true);
      const [results, summary, control] = await Promise.all([
        api<{ items: ResultItem[] }>('/api/admin/results'),
        api<{ groups: GroupSummary[] }>('/api/admin/groups/summary'),
        api<ControlSettings>('/api/admin/control/settings'),
      ]);
      setItems(results.items);
      setGroups(summary.groups);
      setControlSettings(control);
      setControlOpen(control.is_open);
      setControlAvailableFrom(toDatetimeLocal(control.available_from));
      setControlDuration(String(control.duration_minutes));
      setError('');
    } catch (err) {
      setError(err instanceof Error ? err.message : t('error.load_failed'));
    } finally {
      setLoading(false);
    }
  }

  async function openDetails(id: number) {
    setGradeScore('');
    setGradeComment('');
    const d = await api<Details>(`/api/admin/attempts/${id}`);
    setDetails(d);
    const adj = d.attempt.teacher_adjusted_score;
    setGradeScore(adj != null ? String(adj) : '');
    setGradeComment(d.attempt.teacher_comment || '');
  }

  useEffect(() => {
    load();
  }, []);

  async function downloadCsv() {
    const token = getToken();
    const res = await fetch(apiUrl('/api/admin/results.csv'), {
      headers: { Authorization: `Bearer ${token}` },
    });
    if (!res.ok) {
      toast.error(t('admin.csv_error') || 'Failed to download CSV');
      return;
    }
    const blob = await res.blob();
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'processcheck-results.csv';
    a.click();
    URL.revokeObjectURL(url);
    toast.success(t('admin.csv_loaded') || 'CSV downloaded');
  }

  async function downloadPdf(attemptId: number) {
    const token = getToken();
    const res = await fetch(apiUrl(`/api/admin/attempts/${attemptId}/report.pdf`), {
      headers: { Authorization: `Bearer ${token}` },
    });
    if (!res.ok) {
      toast.error(t('admin.pdf_error') || 'Failed to generate PDF');
      return;
    }
    const blob = await res.blob();
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `processcheck-${attemptId}.pdf`;
    a.click();
    URL.revokeObjectURL(url);
    toast.success(t('admin.pdf_loaded') || 'PDF downloaded');
  }

  async function downloadGroupZip() {
    if (!groupFilter) {
      toast.error(t('admin.choose_group') || 'Choose a group in the filter first');
      return;
    }
    const token = getToken();
    const res = await fetch(
      apiUrl(`/api/admin/reports.zip?group=${encodeURIComponent(groupFilter)}`),
      { headers: { Authorization: `Bearer ${token}` } },
    );
    if (!res.ok) {
      toast.error(t('admin.no_group_submissions') || 'No submitted works in group or server error');
      return;
    }
    const blob = await res.blob();
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `processcheck-${groupFilter}.zip`;
    a.click();
    URL.revokeObjectURL(url);
    toast.success(t('admin.group_pdf_loaded') || 'Group PDF archive downloaded');
  }

  async function saveGrade() {
    if (!details) return;
    setGradeSaving(true);
    try {
      const score = gradeScore.trim() === '' ? null : Number(gradeScore);
      if (score !== null && (Number.isNaN(score) || score < 0 || score > 100)) {
        toast.error(t('admin.score_range') || 'Final score must be between 0 and 100');
        return;
      }
      await patchJson(`/api/admin/attempts/${details.attempt.id}/grade`, {
        adjusted_score: score,
        comment: gradeComment.trim() || null,
      });
      toast.success(t('admin.adjustment_saved'));
      await load();
      await openDetails(details.attempt.id);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : t('admin.adjustment_error'));
    } finally {
      setGradeSaving(false);
    }
  }

  async function clearGrade() {
    if (!details) return;
    setGradeSaving(true);
    try {
      await patchJson(`/api/admin/attempts/${details.attempt.id}/grade`, {
        adjusted_score: null,
        comment: null,
      });
      setGradeScore('');
      setGradeComment('');
      toast.success(t('admin.adjustment_reset') || 'Adjustment reset');
      await load();
      await openDetails(details.attempt.id);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : t('common.error'));
    } finally {
      setGradeSaving(false);
    }
  }

  async function saveControlSettings() {
    const duration = Number(controlDuration);
    if (!Number.isFinite(duration) || duration < 5 || duration > 360) {
      toast.error(t('admin.duration_range') || 'Duration must be from 5 to 360 minutes');
      return;
    }
    setControlSaving(true);
    try {
      const updated = await patchJson<ControlSettings>('/api/admin/control/settings', {
        is_open: controlOpen,
        available_from: fromDatetimeLocal(controlAvailableFrom),
        duration_minutes: duration,
      });
      setControlSettings(updated);
      setControlOpen(updated.is_open);
      setControlAvailableFrom(toDatetimeLocal(updated.available_from));
      setControlDuration(String(updated.duration_minutes));
      toast.success(t('admin.control_saved') || 'Assignment settings saved');
    } catch (err) {
      toast.error(err instanceof Error ? err.message : t('admin.control_save_error'));
    } finally {
      setControlSaving(false);
    }
  }

  async function resolveManualReviewTask(task: TaskRow, isCorrect: boolean) {
    if (!details) return;
    const defaultPoints = isCorrect ? task.points_total : 0;
    const entered = window.prompt(
      isCorrect
        ? `Сколько баллов начислить за ручную проверку? Максимум: ${task.points_total}`
        : 'Сколько баллов оставить за ответ? Обычно 0.',
      String(defaultPoints),
    );
    if (entered === null) return;
    const points = Number(entered);
    if (!Number.isFinite(points) || points < 0 || points > task.points_total) {
      toast.error(`Баллы должны быть от 0 до ${task.points_total}`);
      return;
    }
    const comment = window.prompt('Комментарий преподавателя', isCorrect ? 'Ответ принят после ручной проверки' : 'Ответ не соответствует критериям') || '';
    try {
      await patchJson(`/api/admin/attempts/${details.attempt.id}/tasks/${task.id}/manual-review`, {
        is_correct: isCorrect,
        points_awarded: points,
        comment,
      });
      toast.success(t('admin.manual_saved') || 'Ручная проверка сохранена');
      await load();
      await openDetails(details.attempt.id);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : t('admin.manual_save_error')); 
    }
  }

  const groupNames = [...new Set(items.map((i) => i.group_name))].sort();
  const q = search.trim().toLowerCase();

  const filtered = items
    .filter((i) => !groupFilter || i.group_name === groupFilter)
    .filter((i) => !statusFilter || i.status === statusFilter)
    .filter(
      (i) =>
        !q ||
        i.student.toLowerCase().includes(q) ||
        i.email.toLowerCase().includes(q),
    )
    .sort((a, b) => {
      const av = a[sortField];
      const bv = b[sortField];
      const cmp =
        typeof av === 'string' ? av.localeCompare(String(bv)) : Number(av) - Number(bv);
      return sortAsc ? cmp : -cmp;
    });

  function toggleSort(field: keyof ResultItem) {
    if (sortField === field) setSortAsc((v) => !v);
    else {
      setSortField(field);
      setSortAsc(true);
    }
  }

  function SortIcon({ field }: { field: keyof ResultItem }) {
    if (sortField !== field) return <span className="sort-icon">↕</span>;
    return <span className="sort-icon active">{sortAsc ? '↑' : '↓'}</span>;
  }

  if (loading) return <PageSkeleton lines={6} />;
  if (error) return <div className="alert error">{error}</div>;

  return (
    <div>
      <div className="page-header">
        <div>
          <span className="eyebrow">{t('admin.title')}</span>
          <h1>{t('dashboard.results')}</h1>
          <p className="muted">{t('dashboard.description')}</p>
        </div>
        <div className="header-actions-col">
          <button className="primary" type="button" onClick={downloadCsv}>
            {t('dashboard.export_csv')}
          </button>
          <button className="ghost" type="button" onClick={downloadGroupZip}>
            {t('dashboard.pdf_group')}
          </button>
        </div>
      </div>

      <section className="control-settings-card card">
        <div>
          <span className="eyebrow">{t('admin.control_section')}</span>
          <h2>{t('admin.availability_timer')}</h2>
          <p className="muted">
            {t('admin.control_hint')}
          </p>
        </div>
        <div className="form-grid control-settings-grid">
          <label className="switch-row">
            <input
              type="checkbox"
              checked={controlOpen}
              onChange={(e) => setControlOpen(e.target.checked)}
            />
            {t('admin.open_assignment')}
          </label>
          <label>
            {t('admin.available_from')}
            <input
              type="datetime-local"
              value={controlAvailableFrom}
              onChange={(e) => setControlAvailableFrom(e.target.value)}
            />
          </label>
          <label>
            {t('admin.duration_minutes')}
            <input
              type="number"
              min={5}
              max={360}
              value={controlDuration}
              onChange={(e) => setControlDuration(e.target.value)}
            />
          </label>
        </div>
        <div className="step-actions">
          <button className="primary" type="button" onClick={saveControlSettings} disabled={controlSaving}>
            {controlSaving ? t('common.saving') : t('admin.save_settings')}
          </button>
          {controlSettings && (
            <span className="muted small">
              {t('admin.currently')} {controlSettings.is_open ? t('common.open') : t('common.closed')} · {t('admin.duration')} {controlSettings.duration_minutes} {t('common.minutes_short')}.
            </span>
          )}
        </div>
      </section>

      <DashboardStats
        totalStudents={items.length}
        completedAssignments={items.filter(i => i.status === 'submitted').length}
        averageScore={items.length > 0 ? Math.round(items.reduce((sum, i) => sum + i.final_score, 0) / items.length) : 0}
        pendingGrading={items.filter(i => i.status === 'manual_review').length}
      />

      <section className="group-summary-section card">
        <h2>{t('admin.group_summary_title')}</h2>
        <GroupBarChart groups={groups} />
        <div className="group-summary-grid">
          {groups.map((g) => (
            <div className="group-summary-card" key={g.group_name}>
              <h3>{g.group_name}</h3>
              <ul>
                <li>{t('dashboard.students')}: {g.students}</li>
                <li>{t('dashboard.submitted')}: {g.submitted ?? 0}</li>
                <li>{t('dashboard.in_progress')}: {g.in_progress ?? 0}</li>
                <li>{t('dashboard.avg_score')}: {g.avg_score != null ? `${g.avg_score}%` : '—'}</li>
                <li className={g.paste_events > 0 ? 'warn' : ''}>
                  {t('dashboard.paste_events')}: {g.paste_events ?? 0}
                </li>
              </ul>
            </div>
          ))}
        </div>
      </section>

      <div className="filters-bar">
        <label className="search-field">
          <IconSearch size={18} />
          <input
            type="search"
            placeholder={t('admin.search_placeholder')}
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </label>
        <label>
          {t('admin.group')}
          <select value={groupFilter} onChange={(e) => setGroupFilter(e.target.value)}>
            <option value="">{t('admin.all')}</option>
            {groupNames.map((g) => (
              <option key={g} value={g}>
                {g}
              </option>
            ))}
          </select>
        </label>
        <label>
          {t('admin.status')}
          <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}>
            <option value="">{t('admin.all')}</option>
            <option value="in_progress">{t('status.in_progress')}</option>
            <option value="submitted">{t('dashboard.submitted')}</option>
            <option value="manual_review">{t('status.manual_review')}</option>
          </select>
        </label>
        <span className="muted small">
          {filtered.length} {t('common.of')} {items.length}
        </span>
      </div>

      <div className="table-card">
        <table>
          <thead>
            <tr>
              <th onClick={() => toggleSort('student')} className="sortable">
                {t('admin.student')} <SortIcon field="student" />
              </th>
              <th onClick={() => toggleSort('group_name')} className="sortable">
                {t('admin.group')} <SortIcon field="group_name" />
              </th>
              <th>{t('admin.variant')}</th>
              <th onClick={() => toggleSort('status')} className="sortable">
                {t('admin.status')} <SortIcon field="status" />
              </th>
              <th onClick={() => toggleSort('effective_score')} className="sortable">
                {t('admin.final')} <SortIcon field="effective_score" />
              </th>
              <th onClick={() => toggleSort('grade')} className="sortable">
                {t('admin.grade')} <SortIcon field="grade" />
              </th>
              <th></th>
            </tr>
          </thead>
          <tbody>
            {filtered.map((i) => (
              <tr key={i.attempt_id}>
                <td>
                  {i.student}
                  <br />
                  <span className="muted small">{i.email}</span>
                </td>
                <td>{i.group_name}</td>
                <td>{i.variant_number}</td>
                <td>
                  <span className={`status-badge ${i.status}`}>
                    {i.status === 'submitted' ? t('dashboard.submitted') : i.status === 'manual_review' ? t('status.manual_review') : t('status.in_progress')}
                  </span>
                </td>
                <td>
                  <strong>{i.effective_score}%</strong>
                  <br />
                  <span className="muted small">{t('admin.auto')} {i.final_score}%</span>
                </td>
                <td>
                  <strong>{i.grade}</strong>
                </td>
                <td>
                  <button className="ghost" type="button" onClick={() => openDetails(i.attempt_id)}>
                    {t('admin.journal')}
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <JournalModal
        open={Boolean(details)}
        title={
          details
            ? `${t('admin.journal')}: ${details.attempt.full_name} — attempt #${details.attempt.id}`
            : ''
        }
        onClose={() => setDetails(null)}
        headerActions={
          details ? (
            <button
              className="ghost"
              type="button"
              onClick={() => downloadPdf(details.attempt.id)}
            >
              PDF
            </button>
          ) : null
        }
      >
        {details && (
          <>
            <p className="muted">
              {t('admin.auto')} {details.attempt.final_score}% · {t('admin.final')} {details.attempt.effective_score}% ·
              {t('admin.grade')} {details.attempt.grade}
            </p>

            <div className="grade-adjust-card">
              <h3>{t('admin.grade_adjustment')}</h3>
              <div className="form-grid two">
                <label>
                  {t('admin.final_percent')}
                  <input
                    type="number"
                    min={0}
                    max={100}
                    step={0.1}
                    value={gradeScore}
                    onChange={(e) => setGradeScore(e.target.value)}
                  />
                </label>
                <label>
                  {t('admin.comment')}
                  <input
                    type="text"
                    value={gradeComment}
                    onChange={(e) => setGradeComment(e.target.value)}
                  />
                </label>
              </div>
              <div className="step-actions">
                <button className="primary" type="button" onClick={saveGrade} disabled={gradeSaving}>
                  {gradeSaving ? t('common.saving') : t('button.save')}
                </button>
                <button className="ghost" type="button" onClick={clearGrade} disabled={gradeSaving}>
                  {t('admin.reset')}
                </button>
              </div>
            </div>

            <div className="task-grid small-grid">
              {details.tasks.map((task) => (
                <div className="mini-card" key={task.id}>
                  <strong>{task.title}</strong>
                  <span>
                    {task.points_awarded}/{task.points_total}
                  </span>
                  {task.status === 'manual_review' && (
                    <div className="step-actions compact">
                      <button className="primary small" type="button" onClick={() => resolveManualReviewTask(task, true)}>
                        {t('admin.manual_accept')}
                      </button>
                      <button className="ghost small" type="button" onClick={() => resolveManualReviewTask(task, false)}>
                        {t('admin.manual_reject')}
                      </button>
                    </div>
                  )}
                </div>
              ))}
            </div>

            <h3>{t('admin.steps')}</h3>
            {details.logs.map((l) => (
              <div className={`history-item ${l.is_correct ? 'ok' : 'bad'}`} key={l.id}>
                <div>
                  <strong>{l.title || l.prompt}</strong>
                  <p className="muted small">{l.feedback}</p>
                  <p className="log-answer">{formatUserPayload(l.user_payload)}</p>
                </div>
                <span>
                  {l.is_correct ? t('task.correct') : t('task.incorrect')}
                  <br />
                  <span className="muted small">{Math.round(l.seconds_spent)} {t('common.seconds_short')}</span>
                </span>
              </div>
            ))}

            <h3>{t('admin.telemetry')}</h3>
            <TelemetryDashboard telemetry={details.telemetry} />
          </>
        )}
      </JournalModal>
    </div>
  );
}
