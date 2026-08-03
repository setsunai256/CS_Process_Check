from __future__ import annotations

import json

from .task_engine import parse_float


def calculate_independence(
    logs: list[dict],
    telemetry: list[dict],
) -> tuple[float, list[str]]:
    score = 100.0
    flags: list[str] = []

    def _requires_manual_review(log: dict) -> bool:
        try:
            return bool(json.loads(log.get('expected_payload') or '{}').get('requires_manual_review'))
        except (TypeError, ValueError, json.JSONDecodeError):
            return False

    # Штраф за ошибочные попытки. Ответы, ожидающие ручной проверки из-за
    # недоступной LLM, не считаются ошибками самостоятельности.
    wrong = [l for l in logs if not int(l['is_correct']) and not _requires_manual_review(l)]
    if wrong:
        penalty = min(25, len(wrong) * 3)
        score -= penalty
        flags.append(f'Ошибочных попыток: {len(wrong)} (-{penalty})')

    # Штраф за подозрительно быстрые шаги (< 2 сек)
    fast = [
        l for l in logs
        if int(l['is_correct'])
        and parse_float(l.get('seconds_spent')) is not None
        and float(l.get('seconds_spent') or 0) < 2
    ]
    if len(fast) >= 3:
        penalty = min(20, len(fast) * 4)
        score -= penalty
        flags.append(f'Слишком быстрых шагов: {len(fast)} (-{penalty})')

    # Штраф за вставки
    paste_events = [e for e in telemetry if e.get('event_type') == 'paste']
    if paste_events:
        penalty = min(30, len(paste_events) * 12)
        score -= penalty
        flags.append(f'Вставки: {len(paste_events)} (-{penalty})')

    # Штраф за частые уходы со страницы
    blur_events = [e for e in telemetry if e.get('event_type') == 'blur']
    if len(blur_events) > 12:
        score -= 8
        flags.append('Частые уходы со страницы (-8)')

    return max(0.0, round(score, 2)), flags


def effective_final_score(attempt: dict) -> float:
    adjusted = attempt.get('teacher_adjusted_score')
    if adjusted is not None:
        return float(adjusted)
    return float(attempt.get('final_score') or 0)


def final_grade_from_score(score: float) -> int:
    if score >= 85:
        return 5
    if score >= 70:
        return 4
    if score >= 55:
        return 3
    return 2
