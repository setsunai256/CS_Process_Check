import { useEffect, useState } from 'react';
import { api, getToken, patchJson } from '../api/client';
import GroupBarChart from '../components/GroupBarChart';
import DashboardStats from '../components/DashboardStats';
import { IconSearch } from '../components/Icons';
import JournalModal from '../components/JournalModal';
import PageSkeleton from '../components/PageSkeleton';
import { useToast } from '../context/ToastContext';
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
  title: string;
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
};

type TelemetryRow = {
  id: number;
  event_type: string;
  created_at: string;
  task_id: string | null;
};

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
  const [items, setItems] = useState<ResultItem[]>([]);
  const [groups, setGroups] = useState<GroupSummary[]>([]);
  const [details, setDetails] = useState<Details | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [gradeScore, setGradeScore] = useState('');
  const [gradeComment, setGradeComment] = useState('');
  const [gradeSaving, setGradeSaving] = useState(false);

  const [groupFilter, setGroupFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [search, setSearch] = useState('');
  const [sortField, setSortField] = useState<keyof ResultItem>('student');
  const [sortAsc, setSortAsc] = useState(true);

  async function load() {
    try {
      setLoading(true);
      const [results, summary] = await Promise.all([
        api<{ items: ResultItem[] }>('/api/admin/results'),
        api<{ groups: GroupSummary[] }>('/api/admin/groups/summary'),
      ]);
      setItems(results.items);
      setGroups(summary.groups);
      setError('');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Ошибка загрузки');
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
    const res = await fetch('/api/admin/results.csv', {
      headers: { Authorization: `Bearer ${token}` },
    });
    if (!res.ok) {
      toast.error('Не удалось скачать CSV');
      return;
    }
    const blob = await res.blob();
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'processcheck-results.csv';
    a.click();
    URL.revokeObjectURL(url);
    toast.success('CSV загружен');
  }

  async function downloadPdf(attemptId: number) {
    const token = getToken();
    const res = await fetch(`/api/admin/attempts/${attemptId}/report.pdf`, {
      headers: { Authorization: `Bearer ${token}` },
    });
    if (!res.ok) {
      toast.error('Не удалось сформировать PDF');
      return;
    }
    const blob = await res.blob();
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `processcheck-${attemptId}.pdf`;
    a.click();
    URL.revokeObjectURL(url);
    toast.success('PDF загружен');
  }

  async function downloadGroupZip() {
    if (!groupFilter) {
      toast.error('Сначала выберите группу в фильтре');
      return;
    }
    const token = getToken();
    const res = await fetch(
      `/api/admin/reports.zip?group=${encodeURIComponent(groupFilter)}`,
      { headers: { Authorization: `Bearer ${token}` } },
    );
    if (!res.ok) {
      toast.error('Нет сданных работ в группе или ошибка сервера');
      return;
    }
    const blob = await res.blob();
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `processcheck-${groupFilter}.zip`;
    a.click();
    URL.revokeObjectURL(url);
    toast.success('Архив PDF группы загружен');
  }

  async function saveGrade() {
    if (!details) return;
    setGradeSaving(true);
    try {
      const score = gradeScore.trim() === '' ? null : Number(gradeScore);
      if (score !== null && (Number.isNaN(score) || score < 0 || score > 100)) {
        toast.error('Итог должен быть от 0 до 100');
        return;
      }
      await patchJson(`/api/admin/attempts/${details.attempt.id}/grade`, {
        adjusted_score: score,
        comment: gradeComment.trim() || null,
      });
      toast.success('Корректировка сохранена');
      await load();
      await openDetails(details.attempt.id);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Ошибка сохранения');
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
      toast.success('Корректировка сброшена');
      await load();
      await openDetails(details.attempt.id);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Ошибка');
    } finally {
      setGradeSaving(false);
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
          <span className="eyebrow">Панель преподавателя</span>
          <h1>Результаты студентов</h1>
          <p className="muted">Сводка, журналы и корректировка оценок.</p>
        </div>
        <div className="header-actions-col">
          <button className="primary" type="button" onClick={downloadCsv}>
            Экспорт CSV
          </button>
          <button className="ghost" type="button" onClick={downloadGroupZip}>
            PDF всех сданных (группа)
          </button>
        </div>
      </div>

      <DashboardStats
        totalStudents={items.length}
        completedAssignments={items.filter(i => i.status === 'submitted').length}
        averageScore={items.length > 0 ? Math.round(items.reduce((sum, i) => sum + i.final_score, 0) / items.length) : 0}
        pendingGrading={items.filter(i => i.status === 'pending').length}
      />

      <section className="group-summary-section card">
        <h2>Сводка по группам</h2>
        <GroupBarChart groups={groups} />
        <div className="group-summary-grid">
          {groups.map((g) => (
            <div className="group-summary-card" key={g.group_name}>
              <h3>{g.group_name}</h3>
              <ul>
                <li>Студентов: {g.students}</li>
                <li>Сдано: {g.submitted ?? 0}</li>
                <li>В процессе: {g.in_progress ?? 0}</li>
                <li>Средний итог: {g.avg_score != null ? `${g.avg_score}%` : '—'}</li>
                <li className={g.paste_events > 0 ? 'warn' : ''}>
                  Вставки: {g.paste_events ?? 0}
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
            placeholder="Поиск по ФИО или email"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </label>
        <label>
          Группа
          <select value={groupFilter} onChange={(e) => setGroupFilter(e.target.value)}>
            <option value="">Все</option>
            {groupNames.map((g) => (
              <option key={g} value={g}>
                {g}
              </option>
            ))}
          </select>
        </label>
        <label>
          Статус
          <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}>
            <option value="">Все</option>
            <option value="in_progress">В процессе</option>
            <option value="submitted">Сдано</option>
          </select>
        </label>
        <span className="muted small">
          {filtered.length} из {items.length}
        </span>
      </div>

      <div className="table-card">
        <table>
          <thead>
            <tr>
              <th onClick={() => toggleSort('student')} className="sortable">
                Студент <SortIcon field="student" />
              </th>
              <th onClick={() => toggleSort('group_name')} className="sortable">
                Группа <SortIcon field="group_name" />
              </th>
              <th>Вариант</th>
              <th onClick={() => toggleSort('status')} className="sortable">
                Статус <SortIcon field="status" />
              </th>
              <th onClick={() => toggleSort('effective_score')} className="sortable">
                Итог <SortIcon field="effective_score" />
              </th>
              <th onClick={() => toggleSort('grade')} className="sortable">
                Оценка <SortIcon field="grade" />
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
                    {i.status === 'submitted' ? 'Сдано' : 'В процессе'}
                  </span>
                </td>
                <td>
                  <strong>{i.effective_score}%</strong>
                  <br />
                  <span className="muted small">авто {i.final_score}%</span>
                </td>
                <td>
                  <strong>{i.grade}</strong>
                </td>
                <td>
                  <button className="ghost" type="button" onClick={() => openDetails(i.attempt_id)}>
                    Журнал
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
            ? `Журнал: ${details.attempt.full_name} — попытка #${details.attempt.id}`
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
              Авто {details.attempt.final_score}% · Итог {details.attempt.effective_score}% ·
              Оценка {details.attempt.grade}
            </p>

            <div className="grade-adjust-card">
              <h3>Корректировка оценки</h3>
              <div className="form-grid two">
                <label>
                  Итоговый %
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
                  Комментарий
                  <input
                    type="text"
                    value={gradeComment}
                    onChange={(e) => setGradeComment(e.target.value)}
                  />
                </label>
              </div>
              <div className="step-actions">
                <button className="primary" type="button" onClick={saveGrade} disabled={gradeSaving}>
                  {gradeSaving ? 'Сохраняем...' : 'Сохранить'}
                </button>
                <button className="ghost" type="button" onClick={clearGrade} disabled={gradeSaving}>
                  Сбросить
                </button>
              </div>
            </div>

            <div className="task-grid small-grid">
              {details.tasks.map((t) => (
                <div className="mini-card" key={t.id}>
                  <strong>{t.title}</strong>
                  <span>
                    {t.points_awarded}/{t.points_total}
                  </span>
                </div>
              ))}
            </div>

            <h3>Шаги</h3>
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
                  <span className="muted small">{Math.round(l.seconds_spent)} сек.</span>
                </span>
              </div>
            ))}

            <h3>Телеметрия</h3>
            <div className="telemetry-list">
              {details.telemetry.length === 0 && <p className="muted">Событий нет.</p>}
              {details.telemetry.map((e) => (
                <div key={e.id} className={`telemetry-event ${e.event_type}`}>
                  <span className="event-type">{e.event_type}</span>
                  {e.task_id && <span className="muted small">{e.task_id}</span>}
                  <span className="muted small">
                    {new Date(e.created_at).toLocaleString()}
                  </span>
                </div>
              ))}
            </div>
          </>
        )}
      </JournalModal>
    </div>
  );
}
