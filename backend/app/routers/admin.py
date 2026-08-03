from __future__ import annotations

import csv
import io
import json
import zipfile
from io import BytesIO

from fastapi import APIRouter, Depends, HTTPException, Query, Response

from ..database import execute, query_all, query_one
from ..dependencies import require_teacher
from ..schemas import ControlSettingsIn, GradeAdjustIn, ManualReviewIn
from ..services.grading import calculate_independence, effective_final_score, final_grade_from_score
from ..services.pdf_report import build_attempt_pdf

router = APIRouter(prefix='/api/admin', tags=['admin'])



@router.get('/control/settings')
def control_settings(_: dict = Depends(require_teacher)) -> dict:
    settings = query_one('SELECT * FROM assignment_control_settings WHERE id = 1')
    if not settings:
        execute(
            '''INSERT OR IGNORE INTO assignment_control_settings(id, is_open, available_from, duration_minutes)
               VALUES (1, 0, NULL, 90)'''
        )
        settings = query_one('SELECT * FROM assignment_control_settings WHERE id = 1')
    return {
        'is_open': bool(settings.get('is_open')) if settings else False,
        'available_from': settings.get('available_from') if settings else None,
        'duration_minutes': int(settings.get('duration_minutes') or 90) if settings else 90,
        'updated_at': settings.get('updated_at') if settings else None,
    }


@router.patch('/control/settings')
def update_control_settings(
    data: ControlSettingsIn,
    _: dict = Depends(require_teacher),
) -> dict:
    execute(
        '''INSERT INTO assignment_control_settings(id, is_open, available_from, duration_minutes, updated_at)
           VALUES (1, ?, ?, ?, CURRENT_TIMESTAMP)
           ON CONFLICT(id) DO UPDATE SET
               is_open = excluded.is_open,
               available_from = excluded.available_from,
               duration_minutes = excluded.duration_minutes,
               updated_at = CURRENT_TIMESTAMP''',
        (1 if data.is_open else 0, data.available_from, data.duration_minutes),
    )
    return control_settings(_)

def _build_items(attempts: list[dict]) -> list[dict]:
    items = []
    for a in attempts:
        effective = effective_final_score(a)
        items.append(
            {
                'attempt_id': a['id'],
                'student': a['full_name'],
                'email': a['email'],
                'group_name': a['group_name'],
                'variant_number': a['variant_number'],
                'status': a['status'],
                'started_at': a['started_at'],
                'submitted_at': a['submitted_at'],
                'accuracy_score': a['accuracy_score'],
                'independence_score': a['independence_score'],
                'final_score': a['final_score'],
                'effective_score': effective,
                'grade': final_grade_from_score(effective),
                'teacher_adjusted_score': a.get('teacher_adjusted_score'),
                'teacher_comment': a.get('teacher_comment'),
            }
        )
    return items


@router.get('/results')
def results(_: dict = Depends(require_teacher)) -> dict:
    attempts = query_all(
        '''SELECT a.*, u.full_name, u.email, u.group_name
           FROM assignment_attempts a
           JOIN users u ON u.id = a.user_id
           ORDER BY u.group_name, u.full_name, a.started_at DESC'''
    )
    return {'items': _build_items(attempts)}


@router.get('/groups/summary')
def groups_summary(_: dict = Depends(require_teacher)) -> dict:
    rows = query_all(
        '''SELECT
               u.group_name,
               COUNT(DISTINCT u.id) AS students,
               COUNT(a.id) AS attempts,
               SUM(CASE WHEN a.status = 'submitted' THEN 1 ELSE 0 END) AS submitted,
               SUM(CASE WHEN a.status = 'in_progress' THEN 1 ELSE 0 END) AS in_progress,
               ROUND(AVG(
                   CASE WHEN a.status = 'submitted'
                   THEN COALESCE(a.teacher_adjusted_score, a.final_score)
                   END
               ), 2) AS avg_score,
               ROUND(AVG(
                   CASE WHEN a.status = 'submitted' THEN a.accuracy_score END
               ), 2) AS avg_accuracy,
               ROUND(AVG(
                   CASE WHEN a.status = 'submitted' THEN a.independence_score END
               ), 2) AS avg_independence
           FROM users u
           LEFT JOIN assignment_attempts a ON a.user_id = u.id
           WHERE u.role = 'student'
           GROUP BY u.group_name
           ORDER BY u.group_name'''
    )
    paste_by_group = {
        r['group_name']: int(r['paste_events'] or 0)
        for r in query_all(
            '''SELECT u.group_name, COUNT(*) AS paste_events
               FROM telemetry_events te
               JOIN assignment_attempts a ON a.id = te.attempt_id
               JOIN users u ON u.id = a.user_id
               WHERE te.event_type = 'paste' AND u.role = 'student'
               GROUP BY u.group_name'''
        )
    }
    for row in rows:
        row['paste_events'] = paste_by_group.get(row['group_name'], 0)
    return {'groups': rows}


@router.get('/attempts/{attempt_id}')
def attempt_details(attempt_id: int, _: dict = Depends(require_teacher)) -> dict:
    attempt = query_one(
        '''SELECT a.*, u.full_name, u.email, u.group_name
           FROM assignment_attempts a
           JOIN users u ON u.id = a.user_id
           WHERE a.id = ?''',
        (attempt_id,),
    )
    if not attempt:
        raise HTTPException(status_code=404, detail='Попытка не найдена')
    tasks = query_all(
        'SELECT * FROM task_attempts WHERE attempt_id = ? ORDER BY id',
        (attempt_id,),
    )
    logs = query_all(
        '''SELECT l.*, t.task_id, t.title
           FROM step_logs l
           JOIN task_attempts t ON t.id = l.task_attempt_id
           WHERE t.attempt_id = ?
           ORDER BY l.id''',
        (attempt_id,),
    )
    telemetry = query_all(
        'SELECT * FROM telemetry_events WHERE attempt_id = ? ORDER BY id',
        (attempt_id,),
    )
    effective = effective_final_score(attempt)
    return {
        'attempt': {
            **attempt,
            'effective_score': effective,
            'grade': final_grade_from_score(effective),
        },
        'tasks': tasks,
        'logs': [
            {
                **l,
                'user_payload': json.loads(l['user_payload']),
                'expected_payload': json.loads(l['expected_payload']),
            }
            for l in logs
        ],
        'telemetry': telemetry,
    }



def _recalculate_attempt_scores(attempt_id: int) -> None:
    tasks = query_all('SELECT * FROM task_attempts WHERE attempt_id = ?', (attempt_id,))
    logs = query_all(
        """SELECT l.* FROM step_logs l
           JOIN task_attempts t ON t.id = l.task_attempt_id
           WHERE t.attempt_id = ?""",
        (attempt_id,),
    )
    events = query_all('SELECT * FROM telemetry_events WHERE attempt_id = ?', (attempt_id,))
    total = sum(float(t['points_total'] or 0) for t in tasks) or 1
    awarded = sum(float(t['points_awarded'] or 0) for t in tasks)
    accuracy = round(100 * awarded / total, 2)
    independence, _ = calculate_independence(logs, events)
    final_score = round(accuracy * 0.7 + independence * 0.3, 2)
    execute(
        """UPDATE assignment_attempts
           SET accuracy_score = ?, independence_score = ?, final_score = ?
           WHERE id = ?""",
        (accuracy, independence, final_score, attempt_id),
    )

@router.patch('/attempts/{attempt_id}/grade')
def adjust_grade(
    attempt_id: int,
    data: GradeAdjustIn,
    _: dict = Depends(require_teacher),
) -> dict:
    attempt = query_one('SELECT * FROM assignment_attempts WHERE id = ?', (attempt_id,))
    if not attempt:
        raise HTTPException(status_code=404, detail='Попытка не найдена')

    execute(
        '''UPDATE assignment_attempts
           SET teacher_adjusted_score = ?, teacher_comment = ?
           WHERE id = ?''',
        (data.adjusted_score, data.comment, attempt_id),
    )
    updated = query_one(
        '''SELECT a.*, u.full_name, u.email, u.group_name
           FROM assignment_attempts a
           JOIN users u ON u.id = a.user_id
           WHERE a.id = ?''',
        (attempt_id,),
    )
    effective = effective_final_score(updated or {})
    return {
        'ok': True,
        'effective_score': effective,
        'grade': final_grade_from_score(effective),
        'teacher_adjusted_score': updated.get('teacher_adjusted_score') if updated else None,
        'teacher_comment': updated.get('teacher_comment') if updated else None,
    }



@router.patch('/attempts/{attempt_id}/tasks/{task_attempt_id}/manual-review')
def resolve_manual_review(
    attempt_id: int,
    task_attempt_id: int,
    data: ManualReviewIn,
    _: dict = Depends(require_teacher),
) -> dict:
    task = query_one(
        'SELECT * FROM task_attempts WHERE id = ? AND attempt_id = ?',
        (task_attempt_id, attempt_id),
    )
    if not task:
        raise HTTPException(status_code=404, detail='Задание не найдено')
    if task.get('status') != 'manual_review':
        raise HTTPException(status_code=400, detail='Задание не находится на ручной проверке')

    total = float(task.get('points_total') or 0)
    if data.points_awarded is None:
        points = total if data.is_correct else 0.0
    else:
        points = min(total, max(0.0, float(data.points_awarded)))

    final_answer = 'Ответ принят преподавателем' if data.is_correct else 'Ответ отклонён преподавателем'
    if data.comment:
        final_answer += f': {data.comment}'

    execute(
        """UPDATE task_attempts
           SET status = 'completed', points_awarded = ?, completed_at = CURRENT_TIMESTAMP, final_answer = ?
           WHERE id = ?""",
        (points, final_answer, task_attempt_id),
    )
    execute(
        """UPDATE step_logs
           SET is_correct = ?, points_awarded = ?, feedback = ?
           WHERE task_attempt_id = ? AND step_index = (
               SELECT MAX(step_index) FROM step_logs WHERE task_attempt_id = ?
           )""",
        (1 if data.is_correct else 0, points, final_answer, task_attempt_id, task_attempt_id),
    )
    _recalculate_attempt_scores(attempt_id)
    attempt = query_one('SELECT * FROM assignment_attempts WHERE id = ?', (attempt_id,))
    effective = effective_final_score(attempt or {})
    return {
        'ok': True,
        'task_status': 'completed',
        'points_awarded': points,
        'effective_score': effective,
        'grade': final_grade_from_score(effective),
    }

@router.get('/attempts/{attempt_id}/report.pdf')
def attempt_pdf(attempt_id: int, _: dict = Depends(require_teacher)) -> Response:
    attempt = query_one(
        '''SELECT a.*, u.full_name, u.email, u.group_name
           FROM assignment_attempts a
           JOIN users u ON u.id = a.user_id
           WHERE a.id = ?''',
        (attempt_id,),
    )
    if not attempt:
        raise HTTPException(status_code=404, detail='Попытка не найдена')
    tasks = query_all(
        'SELECT * FROM task_attempts WHERE attempt_id = ? ORDER BY id',
        (attempt_id,),
    )
    logs = query_all(
        '''SELECT l.*, t.title
           FROM step_logs l
           JOIN task_attempts t ON t.id = l.task_attempt_id
           WHERE t.attempt_id = ?
           ORDER BY l.id''',
        (attempt_id,),
    )
    telemetry = query_all(
        'SELECT * FROM telemetry_events WHERE attempt_id = ? ORDER BY id',
        (attempt_id,),
    )
    pdf_bytes = build_attempt_pdf(attempt, tasks, logs, telemetry)
    filename = f"processcheck-{attempt_id}-{attempt.get('full_name', 'student')}.pdf"
    safe_name = ''.join(c if c.isalnum() or c in '-_.' else '_' for c in filename)
    return Response(
        content=pdf_bytes,
        media_type='application/pdf',
        headers={'Content-Disposition': f'attachment; filename="{safe_name}"'},
    )


def _attempt_pdf_bundle(attempt_id: int) -> tuple[str, bytes]:
    attempt = query_one(
        '''SELECT a.*, u.full_name, u.email, u.group_name
           FROM assignment_attempts a
           JOIN users u ON u.id = a.user_id
           WHERE a.id = ?''',
        (attempt_id,),
    )
    if not attempt:
        raise HTTPException(status_code=404, detail='Попытка не найдена')
    tasks = query_all(
        'SELECT * FROM task_attempts WHERE attempt_id = ? ORDER BY id',
        (attempt_id,),
    )
    logs = query_all(
        '''SELECT l.*, t.title
           FROM step_logs l
           JOIN task_attempts t ON t.id = l.task_attempt_id
           WHERE t.attempt_id = ?
           ORDER BY l.id''',
        (attempt_id,),
    )
    telemetry = query_all(
        'SELECT * FROM telemetry_events WHERE attempt_id = ? ORDER BY id',
        (attempt_id,),
    )
    pdf_bytes = build_attempt_pdf(attempt, tasks, logs, telemetry)
    safe = ''.join(
        c if c.isalnum() or c in '-_.' else '_' for c in str(attempt.get('full_name', 'student'))
    )
    return f'{attempt_id}_{safe}.pdf', pdf_bytes


@router.get('/reports.zip')
def group_reports_zip(
    group: str = Query(..., min_length=1),
    _: dict = Depends(require_teacher),
) -> Response:
    attempts = query_all(
        '''SELECT a.id
           FROM assignment_attempts a
           JOIN users u ON u.id = a.user_id
           WHERE u.group_name = ? AND a.status = 'submitted'
           ORDER BY u.full_name''',
        (group.strip(),),
    )
    if not attempts:
        raise HTTPException(status_code=404, detail='Нет сданных работ в этой группе')

    buf = BytesIO()
    with zipfile.ZipFile(buf, 'w', zipfile.ZIP_DEFLATED) as archive:
        for row in attempts:
            name, pdf_bytes = _attempt_pdf_bundle(int(row['id']))
            archive.writestr(name, pdf_bytes)
    safe_group = ''.join(c if c.isalnum() or c in '-_.' else '_' for c in group.strip())
    return Response(
        content=buf.getvalue(),
        media_type='application/zip',
        headers={
            'Content-Disposition': f'attachment; filename="processcheck-{safe_group}.zip"',
        },
    )


@router.get('/results.csv')
def export_csv(_: dict = Depends(require_teacher)) -> Response:
    attempts = query_all(
        '''SELECT a.*, u.full_name, u.email, u.group_name
           FROM assignment_attempts a
           JOIN users u ON u.id = a.user_id
           ORDER BY u.group_name, u.full_name, a.started_at DESC'''
    )
    items = _build_items(attempts)
    buf = io.StringIO()
    fields = [
        'student', 'email', 'group_name',
        'variant_number', 'status', 'started_at', 'submitted_at',
        'accuracy_score', 'independence_score', 'final_score',
        'effective_score', 'grade', 'teacher_adjusted_score', 'teacher_comment',
    ]
    writer = csv.DictWriter(buf, fieldnames=fields)
    writer.writeheader()
    for row in items:
        writer.writerow({k: row.get(k, '') for k in fields})
    return Response(
        buf.getvalue(),
        media_type='text/csv; charset=utf-8',
        headers={'Content-Disposition': 'attachment; filename=processcheck-results.csv'},
    )
