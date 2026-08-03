from __future__ import annotations

from collections import defaultdict
from datetime import datetime, timezone

from fastapi import APIRouter, Depends, HTTPException, Query, status

from ..database import query_all, query_one
from ..dependencies import get_current_user
from ..services.grading import effective_final_score
from ..services.task_engine import get_scenario

router = APIRouter(prefix='/api', tags=['analytics'])


def _require_student_access(student_id: int, user: dict) -> None:
    if user.get('role') == 'teacher':
        return
    if int(user['id']) != int(student_id):
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail='Нет доступа к данным студента')


def _require_attempt_access(attempt_id: int, user: dict) -> dict:
    attempt = query_one(
        '''SELECT a.*, u.group_name, u.full_name
           FROM assignment_attempts a
           JOIN users u ON u.id = a.user_id
           WHERE a.id = ?''',
        (attempt_id,),
    )
    if not attempt:
        raise HTTPException(status_code=404, detail='Попытка не найдена')
    if user.get('role') != 'teacher' and int(attempt['user_id']) != int(user['id']):
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail='Нет доступа к попытке')
    return attempt


def _parse_dt(value: str | None) -> datetime | None:
    if not value:
        return None
    try:
        dt = datetime.fromisoformat(str(value).replace('Z', '+00:00'))
        if dt.tzinfo is None:
            dt = dt.replace(tzinfo=timezone.utc)
        return dt
    except ValueError:
        return None


@router.get('/analytics/student/{student_id}/stats')
def student_stats(student_id: int, user: dict = Depends(get_current_user)) -> dict:

    _require_student_access(student_id, user)
    attempts = query_all('SELECT * FROM assignment_attempts WHERE user_id = ? ORDER BY id', (student_id,))
    submitted = [a for a in attempts if a['status'] == 'submitted']
    avg_score = round(sum(effective_final_score(a) for a in submitted) / len(submitted), 2) if submitted else 0

    rows = query_all(
        '''SELECT t.task_id, t.points_awarded, t.points_total
           FROM task_attempts t
           JOIN assignment_attempts a ON a.id = t.attempt_id
           WHERE a.user_id = ?''',
        (student_id,),
    )
    by_category: dict[str, list[float]] = defaultdict(list)
    for row in rows:
        total = float(row['points_total'] or 0)
        if total > 0:
            
            scenario = get_scenario(row['task_id'])
            category = scenario.category if scenario else 'Без категории'
            by_category[category].append(round(100 * float(row['points_awarded']) / total, 2))

    category_performance = [
        {
            'category': category,
            'average_score': round(sum(values) / len(values), 2),
            'completed': len(values),
        }
        for category, values in sorted(by_category.items())
        if values
    ]
    best_category = ''
    if category_performance:
        best_category = max(category_performance, key=lambda item: item['average_score'])['category']

    seconds_row = query_one(
        '''SELECT COALESCE(SUM(l.seconds_spent), 0) AS seconds_spent
           FROM step_logs l
           JOIN task_attempts t ON t.id = l.task_attempt_id
           JOIN assignment_attempts a ON a.id = t.attempt_id
           WHERE a.user_id = ?''',
        (student_id,),
    )
    total_minutes = int(round(float(seconds_row['seconds_spent'] or 0) / 60)) if seconds_row else 0

    time_rows = query_all(
        '''SELECT substr(l.created_at, 1, 10) AS day, COALESCE(SUM(l.seconds_spent), 0) AS seconds_spent
           FROM step_logs l
           JOIN task_attempts t ON t.id = l.task_attempt_id
           JOIN assignment_attempts a ON a.id = t.attempt_id
           WHERE a.user_id = ?
           GROUP BY substr(l.created_at, 1, 10)
           ORDER BY day DESC
           LIMIT 7''',
        (student_id,),
    )

    return {
        'total_assignments': len(attempts),
        'completed_assignments': len(submitted),
        'average_score': avg_score,
        'total_time_spent': total_minutes,
        'streak_days': len(time_rows),
        'best_category': best_category,
        'category_performance': category_performance,
        'time_distribution': [
            {'day': row['day'], 'hours_spent': round(float(row['seconds_spent'] or 0) / 3600, 2)}
            for row in reversed(time_rows)
        ],
    }


@router.get('/analytics/student/{student_id}/activity')
def student_activity(student_id: int, user: dict = Depends(get_current_user)) -> dict:
    _require_student_access(student_id, user)
    rows = query_all(
        '''SELECT
               CAST(strftime('%H', l.created_at) AS INTEGER) AS hour,
               CAST(strftime('%w', l.created_at) AS INTEGER) AS day,
               COUNT(*) AS activity
           FROM step_logs l
           JOIN task_attempts t ON t.id = l.task_attempt_id
           JOIN assignment_attempts a ON a.id = t.attempt_id
           WHERE a.user_id = ?
           GROUP BY hour, day''',
        (student_id,),
    )
    return {'activity_data': rows}


@router.get('/analytics/attempts/{attempt_id}/detailed')
def attempt_detailed(attempt_id: int, user: dict = Depends(get_current_user)) -> dict:
    _require_attempt_access(attempt_id, user)
    task_rows = query_all('SELECT * FROM task_attempts WHERE attempt_id = ?', (attempt_id,))
    log_rows = query_all(
        '''SELECT l.* FROM step_logs l
           JOIN task_attempts t ON t.id = l.task_attempt_id
           WHERE t.attempt_id = ?''',
        (attempt_id,),
    )
    telemetry_rows = query_all('SELECT * FROM telemetry_events WHERE attempt_id = ?', (attempt_id,))
    total = sum(float(t['points_total'] or 0) for t in task_rows) or 1
    awarded = sum(float(t['points_awarded'] or 0) for t in task_rows)
    wrong = sum(1 for row in log_rows if not row['is_correct'])
    paste = sum(1 for row in telemetry_rows if row['event_type'] == 'paste')
    blur = sum(1 for row in telemetry_rows if row['event_type'] == 'blur')
    patterns = []
    if wrong >= 5:
        patterns.append('Много ошибочных попыток')
    if paste > 0:
        patterns.append('Были вставки из буфера обмена')
    if blur > 0:
        patterns.append('Были уходы со страницы')
    return {
        'detailed_metrics': {
            'progress': round(100 * awarded / total, 2),
            'wrong_steps': wrong,
            'paste_events': paste,
            'blur_events': blur,
            'total_logs': len(log_rows),
        },
        'patterns': patterns,
    }


@router.get('/analytics/attempts/{attempt_id}/realtime')
def attempt_realtime(attempt_id: int, user: dict = Depends(get_current_user)) -> dict:
    attempt = _require_attempt_access(attempt_id, user)
    tasks = query_all('SELECT * FROM task_attempts WHERE attempt_id = ?', (attempt_id,))
    total = sum(float(t['points_total'] or 0) for t in tasks) or 1
    awarded = sum(float(t['points_awarded'] or 0) for t in tasks)
    current_step = sum(int(t['current_step'] or 0) for t in tasks)
    deadline = _parse_dt(attempt.get('deadline_at'))
    if deadline:
        seconds = max(0, int((deadline - datetime.now(timezone.utc)).total_seconds()))
        hours, rem = divmod(seconds, 3600)
        minutes, sec = divmod(rem, 60)
        time_remaining = f'{hours}:{minutes:02d}:{sec:02d}'
    else:
        time_remaining = '0:00:00'
    return {
        'progress': round(100 * awarded / total, 2),
        'time_remaining': time_remaining,
        'current_step': current_step,
    }


@router.get('/analytics/group/{group_name}/comparison')
def group_comparison(group_name: str, user: dict = Depends(get_current_user)) -> dict:
    group_name = group_name.strip()
    if user.get('role') != 'teacher' and user.get('group_name') != group_name:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail='Нет доступа к группе')
    rows = query_all(
        '''SELECT a.*
           FROM assignment_attempts a
           JOIN users u ON u.id = a.user_id
           WHERE u.group_name = ? AND a.status = 'submitted' ''',
        (group_name,),
    )
    scores = [effective_final_score(row) for row in rows]
    average = round(sum(scores) / len(scores), 2) if scores else 0
    rank = 0
    if user.get('role') == 'student':
        own = query_one(
            '''SELECT a.* FROM assignment_attempts a
               WHERE a.user_id = ? AND a.status = 'submitted'
               ORDER BY a.id DESC LIMIT 1''',
            (user['id'],),
        )
        if own and scores:
            own_score = effective_final_score(own)
            rank = 1 + sum(1 for score in scores if score > own_score)
    return {'average_progress': average, 'student_rank': rank, 'total_students': len(scores)}


@router.get('/analytics/group/{group_name}/rankings')
def group_rankings(group_name: str, user: dict = Depends(get_current_user)) -> dict:
    group_name = group_name.strip()
    if user.get('role') != 'teacher' and user.get('group_name') != group_name:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail='Нет доступа к группе')
    rows = query_all(
        '''SELECT u.full_name, a.*
           FROM assignment_attempts a
           JOIN users u ON u.id = a.user_id
           WHERE u.group_name = ? AND a.status = 'submitted'
           ORDER BY COALESCE(a.teacher_adjusted_score, a.final_score) DESC, u.full_name''',
        (group_name,),
    )
    return {
        'rankings': [
            {
                'student_name': row['full_name'],
                'score': effective_final_score(row),
                'rank': index + 1,
            }
            for index, row in enumerate(rows)
        ]
    }


@router.get('/achievements/{student_id}')
def achievements(student_id: int, user: dict = Depends(get_current_user)) -> dict:
    _require_student_access(student_id, user)
    attempts = query_all('SELECT * FROM assignment_attempts WHERE user_id = ?', (student_id,))
    submitted = [a for a in attempts if a['status'] == 'submitted']
    result = []
    if submitted:
        result.append({
            'id': 'first-submit',
            'title': 'Первая сдача',
            'icon': '✅',
            'description': 'Контрольная работа была отправлена на проверку.',
            'earned_at': submitted[0]['submitted_at'],
        })
    best = max((effective_final_score(a) for a in submitted), default=0)
    if best >= 90:
        result.append({
            'id': 'excellent-score',
            'title': 'Отличный результат',
            'icon': '🏆',
            'description': 'Получено не менее 90 баллов.',
        })
    return {'achievements': result}


@router.post('/achievements/{achievement_id}/unlock')
def unlock_achievement(achievement_id: str, user: dict = Depends(get_current_user)) -> dict:
    return {'success': False, 'achievement': None, 'message': 'Достижения рассчитываются автоматически'}


@router.get('/reminders/{student_id}')
def reminders(student_id: int, user: dict = Depends(get_current_user)) -> dict:
    _require_student_access(student_id, user)
    attempt = query_one(
        '''SELECT * FROM assignment_attempts
           WHERE user_id = ? AND status = 'in_progress'
           ORDER BY id DESC LIMIT 1''',
        (student_id,),
    )
    if not attempt:
        return {'reminders': []}
    deadline = _parse_dt(attempt.get('deadline_at'))
    hours_remaining = 0
    if deadline:
        hours_remaining = max(0, round((deadline - datetime.now(timezone.utc)).total_seconds() / 3600, 2))
    return {
        'reminders': [
            {
                'id': f'attempt-{attempt["id"]}',
                'deadline': attempt['deadline_at'],
                'task_title': 'Контрольная работа по информатике',
                'hours_remaining': hours_remaining,
            }
        ]
    }


@router.post('/reminders/{task_id}')
def set_reminder(task_id: str, user: dict = Depends(get_current_user)) -> dict:
    return {'success': True}


@router.get('/materials')
def materials(category: str | None = Query(default=None), user: dict = Depends(get_current_user)) -> dict:
    all_materials = [
        {
            'id': 'number-systems',
            'title': 'Системы счисления',
            'type': 'note',
            'category': 'Системы счисления',
            'content': 'Алгоритмы перевода чисел между позиционными системами счисления.',
        },
        {
            'id': 'hamming-code',
            'title': 'Код Хэмминга',
            'type': 'note',
            'category': 'Кодирование',
            'content': 'Проверочные биты размещаются в позициях степеней двойки.',
        },
        {
            'id': 'shannon-capacity',
            'title': 'Формула Шеннона',
            'type': 'note',
            'category': 'Информация и сигналы',
            'content': 'C = B·log₂(1 + S/N), где B — полоса пропускания канала.',
        },
    ]
    if category:
        all_materials = [m for m in all_materials if m['category'] == category]
    return {'materials': all_materials}
