from __future__ import annotations

import json
from datetime import datetime, timedelta

from fastapi import APIRouter, Depends, HTTPException, status

from ..database import execute, get_connection, query_all, query_one
from ..dependencies import get_current_user
from ..config import MAX_STEP_SUBMISSIONS
from ..schemas import StepSubmitIn, TelemetryIn
from ..services.grading import (
    calculate_independence,
    effective_final_score,
    final_grade_from_score,
)
from ..services.task_engine import all_scenarios, get_scenario, variant_from_user

router = APIRouter(prefix='/api', tags=['assignment'])

# ---------------------------------------------------------------------------
# Вспомогательные функции
# ---------------------------------------------------------------------------

def public_step(step: dict) -> dict:
    """Убирает поле expected перед отправкой на фронт."""
    return {k: v for k, v in step.items() if k != 'expected'}


def _check_deadline(attempt: dict) -> None:
    """Выбрасывает 400, если дедлайн прошёл."""
    deadline_str = attempt.get('deadline_at', '')
    if not deadline_str:
        return
    try:
        # Поддерживаем формат с 'Z' и без
        deadline = datetime.fromisoformat(deadline_str.replace('Z', '+00:00'))
        now = datetime.now(tz=deadline.tzinfo)
        if now > deadline:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail='Время контрольной истекло.',
            )
    except ValueError:
        pass  # Некорректный формат — пропускаем


def ensure_attempt(user: dict) -> dict:
    """Возвращает текущую активную попытку или создаёт новую."""
    attempt = query_one(
        "SELECT * FROM assignment_attempts WHERE user_id = ? AND status = 'in_progress' "
        "ORDER BY id DESC LIMIT 1",
        (user['id'],),
    )
    if attempt:
        return attempt

    variant = variant_from_user(user)
    deadline_at = (datetime.utcnow() + timedelta(hours=2)).isoformat(timespec='seconds') + 'Z'
    attempt_id = execute(
        'INSERT INTO assignment_attempts(user_id, variant_number, deadline_at) VALUES (?, ?, ?)',
        (user['id'], variant['variant_number'], deadline_at),
    )
    with get_connection() as conn:
        for scenario in all_scenarios():
            steps = scenario.steps(variant)
            conn.execute(
                '''INSERT INTO task_attempts(
                       attempt_id, task_id, task_type, title, category,
                       status, current_step, points_total, correct_answer
                   ) VALUES (?, ?, ?, ?, ?, 'available', 0, ?, ?)''',
                (
                    attempt_id,
                    scenario.id,
                    scenario.task_type,
                    scenario.title,
                    scenario.category,
                    len(steps),
                    scenario.correct_answer(variant),
                ),
            )
        conn.commit()
    return query_one('SELECT * FROM assignment_attempts WHERE id = ?', (attempt_id,))


def step_submission_info(task: dict) -> dict:
    if task['status'] == 'completed':
        return {
            'used': 0,
            'max': MAX_STEP_SUBMISSIONS,
            'remaining': MAX_STEP_SUBMISSIONS,
            'exhausted': False,
        }
    step_index = int(task['current_step'])
    row = query_one(
        'SELECT COUNT(*) AS c FROM step_logs WHERE task_attempt_id = ? AND step_index = ?',
        (task['id'], step_index),
    )
    used = int(row['c']) if row else 0
    remaining = max(0, MAX_STEP_SUBMISSIONS - used)
    return {
        'used': used,
        'max': MAX_STEP_SUBMISSIONS,
        'remaining': remaining,
        'exhausted': used >= MAX_STEP_SUBMISSIONS,
    }


def serialize_attempt(attempt: dict, user: dict) -> dict:
    v = variant_from_user(user)
    effective = effective_final_score(attempt)
    return {
        'id': attempt['id'],
        'variant_number': attempt['variant_number'],
        'deadline_at': attempt['deadline_at'],
        'status': attempt['status'],
        'started_at': attempt['started_at'],
        'submitted_at': attempt['submitted_at'],
        'accuracy_score': attempt['accuracy_score'],
        'independence_score': attempt['independence_score'],
        'final_score': attempt['final_score'],
        'effective_score': effective,
        'grade': final_grade_from_score(effective),
        'teacher_adjusted_score': attempt.get('teacher_adjusted_score'),
        'teacher_comment': attempt.get('teacher_comment'),
        'parameters': {
            'd': v['d'],
            'm': v['m'],
            'x': v['x'],
            'k': v['k'],
            'probabilities': v['probabilities'],
        },
    }


# ---------------------------------------------------------------------------
# Эндпоинты
# ---------------------------------------------------------------------------

@router.get('/assignment/current')
def current_assignment(user: dict = Depends(get_current_user)) -> dict:
    if user['role'] == 'teacher':
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail='Преподаватель не проходит контрольную',
        )
    return serialize_attempt(ensure_attempt(user), user)


@router.get('/assignment/tasks')
def assignment_tasks(user: dict = Depends(get_current_user)) -> dict:
    attempt = ensure_attempt(user)
    tasks = query_all(
        'SELECT * FROM task_attempts WHERE attempt_id = ? ORDER BY id',
        (attempt['id'],),
    )
    return {
        'attempt': serialize_attempt(attempt, user),
        'tasks': [
            {
                'task_id': t['task_id'],
                'title': t['title'],
                'category': t['category'],
                'status': t['status'],
                'current_step': t['current_step'],
                'points_total': t['points_total'],
                'points_awarded': t['points_awarded'],
                'progress_percent': (
                    round(100 * (t['current_step'] / t['points_total']), 1)
                    if t['points_total']
                    else 0
                ),
            }
            for t in tasks
        ],
    }


@router.get('/tasks/{task_id}')
def task_state(task_id: str, user: dict = Depends(get_current_user)) -> dict:
    attempt = ensure_attempt(user)
    v = variant_from_user(user)
    scenario = get_scenario(task_id)
    if not scenario:
        raise HTTPException(status_code=404, detail='Задание не найдено')

    task = query_one(
        'SELECT * FROM task_attempts WHERE attempt_id = ? AND task_id = ?',
        (attempt['id'], task_id),
    )
    if not task:
        raise HTTPException(status_code=404, detail='Попытка задания не найдена')

    logs = query_all(
        'SELECT * FROM step_logs WHERE task_attempt_id = ? ORDER BY id',
        (task['id'],),
    )
    steps = scenario.steps(v)
    current_step = None
    if task['status'] != 'completed' and int(task['current_step']) < len(steps):
        current_step = public_step(steps[int(task['current_step'])])

    return {
        'task': {
            'task_id': scenario.id,
            'title': scenario.title,
            'category': scenario.category,
            'description': scenario.description,
            'status': task['status'],
            'current_step': task['current_step'],
            'points_total': task['points_total'],
            'points_awarded': task['points_awarded'],
            'correct_answer': task['correct_answer'] if task['status'] == 'completed' else None,
        },
        'variant': v,
        'current_step': current_step,
        'step_submissions': step_submission_info(task),
        'history': [
            {
                'id': l['id'],
                'step_index': l['step_index'],
                'step_type': l['step_type'],
                'prompt': l['prompt'],
                'user_payload': json.loads(l['user_payload']),
                'is_correct': bool(l['is_correct']),
                'feedback': l['feedback'],
                'seconds_spent': l['seconds_spent'],
                'created_at': l['created_at'],
            }
            for l in logs
        ],
    }


@router.post('/tasks/{task_id}/submit-step')
def submit_step(
    task_id: str,
    data: StepSubmitIn,
    user: dict = Depends(get_current_user),
) -> dict:
    attempt = ensure_attempt(user)

    if attempt['status'] != 'in_progress':
        raise HTTPException(status_code=400, detail='Контрольная уже завершена')

    # Проверка дедлайна при каждой отправке шага
    _check_deadline(attempt)

    scenario = get_scenario(task_id)
    if not scenario:
        raise HTTPException(status_code=404, detail='Задание не найдено')

    task = query_one(
        'SELECT * FROM task_attempts WHERE attempt_id = ? AND task_id = ?',
        (attempt['id'], task_id),
    )
    if not task:
        raise HTTPException(status_code=404, detail='Попытка задания не найдена')
    if task['status'] == 'completed':
        raise HTTPException(status_code=400, detail='Задание уже выполнено')

    v = variant_from_user(user)
    steps = scenario.steps(v)
    step_index = int(task['current_step'])
    if step_index >= len(steps):
        raise HTTPException(status_code=400, detail='Все шаги уже пройдены')

    submissions = step_submission_info(task)
    if submissions['exhausted']:
        raise HTTPException(
            status_code=400,
            detail=f'Лимит попыток на этом шаге исчерпан ({MAX_STEP_SUBMISSIONS}).',
        )

    step = steps[step_index]
    result = scenario.validate(v, step_index, data.payload)

    execute(
        '''INSERT INTO step_logs(
               task_attempt_id, step_index, step_type, prompt,
               user_payload, expected_payload,
               is_correct, feedback, points_awarded, seconds_spent
           ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)''',
        (
            task['id'],
            step_index,
            step['kind'],
            step['title'],
            json.dumps(data.payload, ensure_ascii=False),
            json.dumps(result.expected_payload, ensure_ascii=False),
            1 if result.is_correct else 0,
            result.feedback,
            result.points_awarded,
            data.seconds_spent,
        ),
    )

    if result.is_correct:
        next_step = step_index + 1
        if not task['started_at']:
            execute(
                'UPDATE task_attempts SET started_at = CURRENT_TIMESTAMP WHERE id = ?',
                (task['id'],),
            )
        if next_step >= len(steps):
            execute(
                """UPDATE task_attempts
                   SET current_step = ?, points_awarded = points_awarded + ?,
                       status = 'completed', completed_at = CURRENT_TIMESTAMP,
                       final_answer = ?
                   WHERE id = ?""",
                (next_step, result.points_awarded, result.final_answer, task['id']),
            )
        else:
            execute(
                'UPDATE task_attempts SET current_step = ?, points_awarded = points_awarded + ? WHERE id = ?',
                (next_step, result.points_awarded, task['id']),
            )

    return {'ok': result.is_correct, 'feedback': result.feedback, **task_state(task_id, user)}


@router.post('/telemetry')
def telemetry(data: TelemetryIn, user: dict = Depends(get_current_user)) -> dict:
    attempt = ensure_attempt(user)
    execute(
        'INSERT INTO telemetry_events(attempt_id, task_id, event_type, payload) VALUES (?, ?, ?, ?)',
        (attempt['id'], data.task_id, data.event_type, json.dumps(data.payload, ensure_ascii=False)),
    )
    return {'ok': True}


@router.get('/assignment/my-result')
def my_result(user: dict = Depends(get_current_user)) -> dict:
    if user['role'] == 'teacher':
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail='Доступно только студентам',
        )
    attempt = query_one(
        'SELECT * FROM assignment_attempts WHERE user_id = ? ORDER BY id DESC LIMIT 1',
        (user['id'],),
    )
    if not attempt:
        raise HTTPException(status_code=404, detail='Контрольная ещё не начата')

    tasks = query_all(
        'SELECT * FROM task_attempts WHERE attempt_id = ? ORDER BY id',
        (attempt['id'],),
    )
    logs = query_all(
        '''SELECT l.* FROM step_logs l
           JOIN task_attempts t ON t.id = l.task_attempt_id
           WHERE t.attempt_id = ?''',
        (attempt['id'],),
    )
    events = query_all(
        'SELECT * FROM telemetry_events WHERE attempt_id = ?',
        (attempt['id'],),
    )
    _, flags = calculate_independence(logs, events)
    serialized = serialize_attempt(attempt, user)

    return {
        'attempt': serialized,
        'tasks': [
            {
                'task_id': t['task_id'],
                'title': t['title'],
                'category': t['category'],
                'status': t['status'],
                'points_awarded': t['points_awarded'],
                'points_total': t['points_total'],
                'progress_percent': (
                    round(100 * (t['current_step'] / t['points_total']), 1)
                    if t['points_total']
                    else 0
                ),
            }
            for t in tasks
        ],
        'flags': flags,
    }


@router.post('/assignment/submit')
def submit_assignment(user: dict = Depends(get_current_user)) -> dict:
    attempt = ensure_attempt(user)
    tasks = query_all('SELECT * FROM task_attempts WHERE attempt_id = ?', (attempt['id'],))
    logs = query_all(
        '''SELECT l.* FROM step_logs l
           JOIN task_attempts t ON t.id = l.task_attempt_id
           WHERE t.attempt_id = ?''',
        (attempt['id'],),
    )
    events = query_all('SELECT * FROM telemetry_events WHERE attempt_id = ?', (attempt['id'],))

    total = sum(float(t['points_total']) for t in tasks) or 1
    awarded = sum(float(t['points_awarded']) for t in tasks)
    accuracy = round(100 * awarded / total, 2)
    independence, flags = calculate_independence(logs, events)
    final_score = round(accuracy * 0.7 + independence * 0.3, 2)

    execute(
        """UPDATE assignment_attempts
           SET status = 'submitted', submitted_at = CURRENT_TIMESTAMP,
               accuracy_score = ?, independence_score = ?, final_score = ?
           WHERE id = ?""",
        (accuracy, independence, final_score, attempt['id']),
    )
    updated = query_one('SELECT * FROM assignment_attempts WHERE id = ?', (attempt['id'],))
    effective = effective_final_score(updated or attempt)
    return {
        'accuracy_score': accuracy,
        'independence_score': independence,
        'final_score': final_score,
        'effective_score': effective,
        'grade': final_grade_from_score(effective),
        'flags': flags,
    }
