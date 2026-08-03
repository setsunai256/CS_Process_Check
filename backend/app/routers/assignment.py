from __future__ import annotations

import json
from datetime import datetime, timedelta, timezone

from fastapi import APIRouter, Depends, HTTPException, Query, status

from ..database import execute, get_connection, query_all, query_one
from ..dependencies import get_current_user, require_student
from ..config import CONTROL_DURATION_MINUTES, MAX_STEP_SUBMISSIONS
from ..schemas import StepSubmitIn, TelemetryIn, TrainingStepSubmitIn
from ..services.grading import (
    calculate_independence,
    effective_final_score,
    final_grade_from_score,
)
from ..services.task_engine import all_scenarios, generate_random_variant, get_scenario, training_variant_from_seed

router = APIRouter(prefix='/api', tags=['assignment'])

# ---------------------------------------------------------------------------
# Вспомогательные функции
# ---------------------------------------------------------------------------

SAFE_STEP_KEYS = {
    'index',
    'kind',
    'input_type',
    'title',
    'description',
    'choices',
    'fields',
    'tokens',
    # безопасная структура интерактивных шагов
    'rows',
    'base',
    'start_dividend',
    'row_count',
    'source',
    'terms',
    'symbols',
    'code_alphabet',
    'max_code_length',
    'positions',
    'parity_positions',
    'received_bits',
    'formula',
    'formula_note',
    'formula_values',
    'min_words',
    'placeholder',
}


def public_step(step: dict) -> dict:
    """Возвращает только безопасные для студента поля текущего шага.

    Внутренние проверочные данные (`expected`, `accumulated_data`,
    `final_answer` и т.п.) не должны попадать на frontend до отправки
    ответа студентом.
    """
    return {k: v for k, v in step.items() if k in SAFE_STEP_KEYS}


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


def _parse_datetime_utc(value: str | None) -> datetime | None:
    if not value:
        return None
    try:
        parsed = datetime.fromisoformat(value.replace('Z', '+00:00'))
    except ValueError:
        return None
    if parsed.tzinfo is None:
        parsed = parsed.replace(tzinfo=timezone.utc)
    return parsed.astimezone(timezone.utc)


def _control_settings() -> dict:
    settings = query_one('SELECT * FROM assignment_control_settings WHERE id = 1')
    return settings or {
        'is_open': 0,
        'available_from': None,
        'duration_minutes': CONTROL_DURATION_MINUTES,
    }


def _check_assignment_available() -> dict:
    settings = _control_settings()
    if not int(settings.get('is_open') or 0):
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail='Контрольная ещё не открыта преподавателем.',
        )
    available_from = _parse_datetime_utc(settings.get('available_from'))
    now = datetime.now(timezone.utc)
    if available_from and now < available_from:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail='Контрольная будет доступна с ' + available_from.isoformat(timespec='minutes').replace('+00:00', 'Z'),
        )
    return settings


def _variant_from_attempt(attempt: dict) -> dict:
    raw = attempt.get('variant_data') if attempt else None
    try:
        data = json.loads(raw or '{}')
    except (TypeError, ValueError, json.JSONDecodeError):
        data = {}
    if not data:
        data = generate_random_variant(seed=f'legacy-attempt:{attempt.get("id") if attempt else "new"}')
    return data


def _scenario_category(task_id: str) -> str:
    scenario = get_scenario(task_id)
    return scenario.category if scenario else ''


def ensure_attempt(user: dict) -> dict:
    """Возвращает последнюю попытку студента или создаёт первую.

    После сдачи новой попытки автоматически не создаются: пересдачу должен
    открывать преподаватель отдельным административным действием. Это
    предотвращает бесконечные повторные прохождения контрольной.
    """
    attempt = query_one(
        'SELECT * FROM assignment_attempts WHERE user_id = ? ORDER BY id DESC LIMIT 1',
        (user['id'],),
    )
    if attempt:
        return attempt

    settings = _check_assignment_available()
    duration_minutes = int(settings.get('duration_minutes') or CONTROL_DURATION_MINUTES)
    variant = generate_random_variant()
    deadline_at = (
        datetime.now(timezone.utc) + timedelta(minutes=duration_minutes)
    ).isoformat(timespec='seconds').replace('+00:00', 'Z')
    attempt_id = execute(
        'INSERT INTO assignment_attempts(user_id, variant_number, variant_data, deadline_at) VALUES (?, ?, ?, ?)',
        (user['id'], variant['variant_number'], json.dumps(variant, ensure_ascii=False), deadline_at),
    )
    with get_connection() as conn:
        for scenario in all_scenarios():
            steps = scenario.steps(variant)
            conn.execute(
                '''INSERT INTO task_attempts(
                       attempt_id, task_id, title,
                       status, current_step, points_total, correct_answer
                   ) VALUES (?, ?, ?, 'available', 0, ?, ?)''',
                (
                    attempt_id,
                    scenario.id,
                    scenario.title,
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
    v = _variant_from_attempt(attempt)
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
            'x': v['x'],
            'k': v['k'],
            'probabilities': v['probabilities'],
            'binary_source': v.get('binary_source'),
        },
    }




# ---------------------------------------------------------------------------
# Режим тренировки
# ---------------------------------------------------------------------------


def _serialize_training_task(scenario, variant: dict) -> dict:
    steps = scenario.steps(variant)
    return {
        'task_id': scenario.id,
        'title': scenario.title,
        'category': scenario.category,
        'status': 'training',
        'current_step': 0,
        'points_total': len(steps),
        'points_awarded': 0,
        'progress_percent': 0,
        'description': scenario.description,
    }


@router.get('/training/tasks')
def training_tasks(user: dict = Depends(require_student)) -> dict:
    """Возвращает задания для тренировочного режима.

    Тренировка не зависит от расписания контрольной, не создаёт попытку в
    журнале преподавателя и может запускаться сколько угодно раз.
    """
    preview_variant = training_variant_from_seed(user, 'preview')
    return {
        'mode': 'training',
        'title': 'Режим тренировки',
        'description': 'Решайте задания из контрольной без ограничения попыток. Для каждого нового запуска генерируются новые входные данные.',
        'tasks': [_serialize_training_task(scenario, preview_variant) for scenario in all_scenarios()],
    }


@router.get('/training/tasks/{task_id}')
def training_task_state(
    task_id: str,
    seed: str = Query(..., min_length=1),
    step_index: int = Query(0, ge=0),
    user: dict = Depends(require_student),
) -> dict:
    scenario = get_scenario(task_id)
    if not scenario:
        raise HTTPException(status_code=404, detail='Задание не найдено')

    variant = training_variant_from_seed(user, seed)
    steps = scenario.steps(variant)
    bounded_index = min(step_index, len(steps))
    current_step = None if bounded_index >= len(steps) else public_step(steps[bounded_index])

    return {
        'mode': 'training',
        'seed': seed,
        'next_step_index': bounded_index,
        'completed': bounded_index >= len(steps),
        'task': {
            'task_id': scenario.id,
            'title': scenario.title,
            'category': scenario.category,
            'description': scenario.description,
            'status': 'completed' if bounded_index >= len(steps) else 'training',
            'current_step': bounded_index,
            'points_total': len(steps),
            'points_awarded': bounded_index,
            'correct_answer': scenario.correct_answer(variant) if bounded_index >= len(steps) else None,
        },
        'variant': variant,
        'current_step': current_step,
        'step_submissions': {
            'used': 0,
            'max': 0,
            'remaining': 0,
            'exhausted': False,
            'unlimited': True,
        },
        'history': [],
    }


@router.post('/training/tasks/{task_id}/submit-step')
def submit_training_step(
    task_id: str,
    data: TrainingStepSubmitIn,
    user: dict = Depends(require_student),
) -> dict:
    scenario = get_scenario(task_id)
    if not scenario:
        raise HTTPException(status_code=404, detail='Задание не найдено')

    variant = training_variant_from_seed(user, data.seed)
    steps = scenario.steps(variant)
    step_index = int(data.step_index)
    if step_index >= len(steps):
        raise HTTPException(status_code=400, detail='Все шаги уже пройдены')

    step = steps[step_index]
    result = scenario.validate(variant, step_index, data.payload, context={'mode': 'training'})
    next_index = step_index + 1 if result.is_correct else step_index
    state = training_task_state(task_id, data.seed, next_index, user)
    state.update({
        'ok': result.is_correct,
        'feedback': result.feedback,
        'checked_step': {
            'id': int(datetime.now(timezone.utc).timestamp() * 1000),
            'step_index': step_index,
            'step_type': step['kind'],
            'prompt': step['title'],
            'user_payload': data.payload,
            'expected_payload': result.expected_payload if result.is_correct else {},
            'is_correct': result.is_correct,
            'feedback': result.feedback,
            'points_awarded': result.points_awarded,
            'requires_manual_review': result.requires_manual_review,
            'seconds_spent': data.seconds_spent,
            'created_at': datetime.now(timezone.utc).isoformat(timespec='seconds').replace('+00:00', 'Z'),
            'accumulated_data': step.get('accumulated_data', {}) if result.is_correct else {},
        },
    })
    return state

# ---------------------------------------------------------------------------
# Эндпоинты
# ---------------------------------------------------------------------------

@router.get('/assignment/current')
def current_assignment(user: dict = Depends(require_student)) -> dict:
    return serialize_attempt(ensure_attempt(user), user)


@router.get('/assignment/tasks')
def assignment_tasks(user: dict = Depends(require_student)) -> dict:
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
                'category': _scenario_category(t['task_id']),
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
def task_state(task_id: str, user: dict = Depends(require_student)) -> dict:
    attempt = ensure_attempt(user)
    v = _variant_from_attempt(attempt)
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
    if task['status'] not in {'completed', 'manual_review'} and int(task['current_step']) < len(steps):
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
            'correct_answer': (
                task['correct_answer'] if task['status'] == 'completed'
                else task.get('final_answer') if task['status'] == 'manual_review'
                else None
            ),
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
                'requires_manual_review': bool((json.loads(l.get('expected_payload') or '{}')).get('requires_manual_review')),
                'feedback': l['feedback'],
                'seconds_spent': l['seconds_spent'],
                'created_at': l['created_at'],
                'accumulated_data': json.loads(l.get('accumulated_data', '{}')),
            }
            for l in logs
        ],
    }


@router.post('/tasks/{task_id}/submit-step')
def submit_step(
    task_id: str,
    data: StepSubmitIn,
    user: dict = Depends(require_student),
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

    v = _variant_from_attempt(attempt)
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
    result = scenario.validate(v, step_index, data.payload, context={'mode': 'assignment'})
    expected_for_log = result.expected_payload if (result.is_correct or result.requires_manual_review) else {}

    execute(
        '''INSERT INTO step_logs(
               task_attempt_id, step_index, step_type, prompt,
               user_payload, expected_payload,
               is_correct, feedback, points_awarded, seconds_spent, accumulated_data
           ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)''',
        (
            task['id'],
            step_index,
            step['kind'],
            step['title'],
            json.dumps(data.payload, ensure_ascii=False),
            json.dumps(expected_for_log, ensure_ascii=False),
            1 if result.is_correct else 0,
            result.feedback,
            result.points_awarded,
            data.seconds_spent,
            json.dumps(step.get('accumulated_data', {}), ensure_ascii=False),
        ),
    )

    if result.requires_manual_review:
        execute(
            """UPDATE task_attempts
               SET current_step = ?, status = 'manual_review',
                   completed_at = CURRENT_TIMESTAMP, final_answer = ?
               WHERE id = ?""",
            (len(steps), 'Ответ требует ручной проверки преподавателем.', task['id']),
        )
    elif result.is_correct:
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
def telemetry(data: TelemetryIn, user: dict = Depends(require_student)) -> dict:
    attempt = ensure_attempt(user)
    execute(
        'INSERT INTO telemetry_events(attempt_id, task_id, event_type, payload) VALUES (?, ?, ?, ?)',
        (attempt['id'], data.task_id, data.event_type, json.dumps(data.payload, ensure_ascii=False)),
    )
    return {'ok': True}


@router.get('/assignment/my-result')
def my_result(user: dict = Depends(require_student)) -> dict:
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
                'category': _scenario_category(t['task_id']),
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


@router.get('/assignment/attempts/{attempt_id}/tasks/{task_id}/logs')
def task_logs_for_student(
    attempt_id: int,
    task_id: str,
    user: dict = Depends(require_student),
) -> dict:
    attempt = query_one(
        'SELECT * FROM assignment_attempts WHERE id = ? AND user_id = ?',
        (attempt_id, user['id']),
    )
    if not attempt:
        raise HTTPException(status_code=404, detail='Попытка не найдена')

    task = query_one(
        'SELECT * FROM task_attempts WHERE attempt_id = ? AND task_id = ?',
        (attempt_id, task_id),
    )
    if not task:
        raise HTTPException(status_code=404, detail='Задание не найдено')

    logs = query_all(
        'SELECT * FROM step_logs WHERE task_attempt_id = ? ORDER BY id',
        (task['id'],),
    )
    show_expected = attempt['status'] == 'submitted' or task['status'] == 'completed'
    return {
        'task': {
            'task_id': task['task_id'],
            'title': task['title'],
            'status': task['status'],
            'points_awarded': task['points_awarded'],
            'points_total': task['points_total'],
        },
        'logs': [
            {
                'id': l['id'],
                'step_index': l['step_index'],
                'step_type': l['step_type'],
                'prompt': l['prompt'],
                'user_payload': json.loads(l['user_payload']),
                'expected_payload': json.loads(l['expected_payload']) if show_expected else {},
                'is_correct': bool(l['is_correct']),
                'requires_manual_review': bool((json.loads(l.get('expected_payload') or '{}')).get('requires_manual_review')),
                'feedback': l['feedback'],
                'points_awarded': l['points_awarded'],
                'seconds_spent': l['seconds_spent'],
                'created_at': l['created_at'],
                'accumulated_data': json.loads(l.get('accumulated_data', '{}')) if show_expected else {},
            }
            for l in logs
        ],
    }


@router.post('/assignment/submit')
def submit_assignment(user: dict = Depends(require_student)) -> dict:
    attempt = ensure_attempt(user)
    if attempt['status'] != 'in_progress':
        raise HTTPException(status_code=400, detail='Контрольная уже завершена')
    _check_deadline(attempt)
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
    manual_review_count = sum(1 for t in tasks if t.get('status') == 'manual_review')
    if manual_review_count:
        flags.append(f'Ответов, требующих ручной проверки: {manual_review_count}')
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
