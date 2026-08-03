from __future__ import annotations

import json
import os
import re
import urllib.error
import urllib.request
from dataclasses import dataclass
from typing import Any


OLLAMA_URL = os.getenv('OLLAMA_URL', 'http://localhost:11434').rstrip('/')
OLLAMA_MODEL = os.getenv('OLLAMA_MODEL', 'qwen2.5:3b-instruct')
LLM_ENABLED = os.getenv('LLM_ENABLED', 'true').lower() in {'1', 'true', 'yes', 'on'}
LLM_TIMEOUT_SECONDS = float(os.getenv('LLM_TIMEOUT_SECONDS', '30'))
LLM_HEALTH_TIMEOUT_SECONDS = float(os.getenv('LLM_HEALTH_TIMEOUT_SECONDS', '3'))
# Fallback is allowed only where caller explicitly permits it, for example in training mode.
LLM_FALLBACK_HEURISTIC = os.getenv('LLM_FALLBACK_HEURISTIC', 'false').lower() in {'1', 'true', 'yes', 'on'}
LLM_PASS_THRESHOLD = float(os.getenv('LLM_PASS_THRESHOLD', '0.65'))


@dataclass
class TheoryCheck:
    is_correct: bool
    feedback: str
    score: float
    source: str
    missing_concepts: list[str]
    requires_manual_review: bool = False
    error_code: str = ''


class LLMUnavailableError(Exception):
    """Ollama server is not reachable."""


class LLMModelNotFoundError(Exception):
    """Ollama is reachable, but the configured model is absent."""


class LLMInvalidResponseError(Exception):
    """Model returned malformed or incomplete JSON."""


def _words(text: str) -> list[str]:
    return re.findall(r'[а-яА-Яa-zA-Z0-9ёЁ]+', text.lower())


def _heuristic_check(answer: str, keywords: list[str], min_words: int) -> TheoryCheck:
    """Non-authoritative training fallback.

    It is intentionally marked as heuristic and should not be used to grade a
    control assignment. The caller decides whether this fallback is allowed.
    """
    words = _words(answer)
    full = answer.lower()
    if len(words) < min_words:
        return TheoryCheck(
            False,
            f'Ответ слишком короткий: {len(words)} слов, нужно не менее {min_words}.',
            0.0,
            'heuristic',
            [],
        )
    unique_ratio = len(set(words)) / max(1, len(words))
    if len(words) > 40 and unique_ratio < 0.35:
        return TheoryCheck(
            False,
            'В ответе слишком много повторов — переформулируйте мысли своими словами.',
            0.2,
            'heuristic',
            [],
        )
    hits = [k for k in keywords if k.lower() in full]
    need_hits = max(3, min(5, len(keywords))) if keywords else 0
    missing = [k for k in keywords if k.lower() not in full]
    keyword_score = len(hits) / max(1, need_hits) if need_hits else 1.0
    volume_score = min(1.0, len(words) / max(1, min_words * 1.25))
    score = max(0.0, min(1.0, 0.55 * min(1.0, keyword_score) + 0.45 * volume_score))
    ok = len(hits) >= need_hits and len(words) >= min_words
    if ok:
        feedback = 'Ответ принят резервной тренировочной проверкой: объём достаточный, ключевые понятия присутствуют.'
    else:
        feedback = 'Резервная тренировочная проверка: добавьте ключевые понятия по теме' + (f': {", ".join(missing[:4])}' if missing else '.')
    return TheoryCheck(ok, feedback, score, 'heuristic', missing[:6])


def _extract_json(text: str) -> dict[str, Any]:
    text = text.strip()
    if text.startswith('```'):
        text = re.sub(r'^```(?:json)?\s*', '', text, flags=re.IGNORECASE)
        text = re.sub(r'\s*```$', '', text)
    try:
        return json.loads(text)
    except json.JSONDecodeError:
        match = re.search(r'\{.*\}', text, re.S)
        if match:
            return json.loads(match.group(0))
        raise LLMInvalidResponseError('Model response is not valid JSON')


def _request_json(path: str, body: dict[str, Any] | None = None, timeout: float = 5) -> dict[str, Any]:
    url = f'{OLLAMA_URL}{path}'
    data = None
    method = 'GET'
    if body is not None:
        data = json.dumps(body, ensure_ascii=False).encode('utf-8')
        method = 'POST'
    req = urllib.request.Request(
        url,
        data=data,
        headers={'Content-Type': 'application/json'},
        method=method,
    )
    try:
        with urllib.request.urlopen(req, timeout=timeout) as response:
            return json.loads(response.read().decode('utf-8'))
    except urllib.error.HTTPError:
        raise
    except (urllib.error.URLError, TimeoutError, OSError) as exc:
        raise LLMUnavailableError(str(exc)) from exc
    except json.JSONDecodeError as exc:
        raise LLMInvalidResponseError(str(exc)) from exc


def check_ollama_available() -> None:
    """Fast health-check: server is reachable and model is downloaded."""
    data = _request_json('/api/tags', timeout=LLM_HEALTH_TIMEOUT_SECONDS)
    models = data.get('models') or []
    names = {
        str(item.get('name') or item.get('model') or '').strip()
        for item in models
        if isinstance(item, dict)
    }
    if OLLAMA_MODEL not in names:
        # Ollama names are normally exact tags. Keep the message actionable.
        raise LLMModelNotFoundError(
            f'Модель {OLLAMA_MODEL} не найдена. Выполните: ollama pull {OLLAMA_MODEL}'
        )


def _ollama_chat(prompt: str) -> str:
    check_ollama_available()
    body = {
        'model': OLLAMA_MODEL,
        'stream': False,
        'format': 'json',
        'messages': [
            {
                'role': 'system',
                'content': (
                    'Ты строгий, но справедливый проверяющий теоретических ответов по информатике. '
                    'Оценивай только по предоставленной теме, критериям и ответу студента. '
                    'Не требуй дословного совпадения, допускай синонимы и разные формулировки. '
                    'Не придумывай факты, которых нет в ответе. '
                    'Верни только валидный JSON без markdown.'
                ),
            },
            {'role': 'user', 'content': prompt},
        ],
        'options': {
            'temperature': 0.0,
            'num_predict': 220,
        },
    }
    data = _request_json('/api/chat', body=body, timeout=LLM_TIMEOUT_SECONDS)
    return str((data.get('message') or {}).get('content') or '')


def _manual_review_result(feedback: str, source: str, error_code: str) -> TheoryCheck:
    return TheoryCheck(
        False,
        feedback,
        0.0,
        source,
        [],
        requires_manual_review=True,
        error_code=error_code,
    )


def check_theory_answer(
    answer: str,
    topic: str,
    keywords: list[str],
    min_words: int = 80,
    *,
    allow_fallback: bool = False,
) -> TheoryCheck:
    answer = (answer or '').strip()
    keywords = [str(k).strip() for k in keywords if str(k).strip()]

    # Быстрый локальный фильтр: модель не должна тратить время на пустой или явно слишком короткий ответ.
    words = _words(answer)
    if len(words) < max(20, min_words // 2):
        return TheoryCheck(
            False,
            f'Ответ слишком короткий: {len(words)} слов, нужно не менее {min_words}.',
            0.0,
            'local_precheck',
            [],
        )

    if not LLM_ENABLED:
        if allow_fallback and LLM_FALLBACK_HEURISTIC:
            return _heuristic_check(answer, keywords, min_words)
        return _manual_review_result(
            'Локальная LLM-проверка отключена. Ответ сохранён и требует ручной проверки преподавателем.',
            'manual_review:llm_disabled',
            'llm_disabled',
        )

    prompt = f'''
Проверь теоретический ответ студента.

Тема: {topic}
Ожидаемые ключевые понятия или смысловые маркеры: {', '.join(keywords) if keywords else 'не заданы'}
Минимальный объём: {min_words} слов.

Ответ студента:
"""
{answer[:6000]}
"""

Критерии:
1. Ответ должен относиться к теме.
2. В ответе должны быть раскрыты основные понятия темы, а не просто перечислены слова.
3. Небольшие терминологические неточности допустимы, если смысл верный.
4. Не засчитывай ответ, если он слишком общий, не по теме, содержит бессмысленные повторы или только набор ключевых слов.
5. Не требуй идеальной полноты как в экзаменационном билете, но ответ должен быть достаточным для зачёта шага.

Верни строго JSON:
{{
  "is_correct": true или false,
  "score": число от 0 до 1,
  "feedback": "краткий комментарий студенту на русском языке, без готового эталонного ответа",
  "missing_concepts": ["нехватающее понятие 1", "нехватающее понятие 2"]
}}
'''.strip()

    try:
        raw = _ollama_chat(prompt)
        parsed = _extract_json(raw)
        if 'score' not in parsed or 'is_correct' not in parsed:
            raise LLMInvalidResponseError('JSON lacks score or is_correct')
        score = float(parsed.get('score', 0.0))
        score = max(0.0, min(1.0, score))
        model_ok = bool(parsed.get('is_correct')) and score >= LLM_PASS_THRESHOLD
        feedback = str(parsed.get('feedback') or '').strip()
        if not feedback:
            feedback = 'Ответ проверен локальной языковой моделью.' if model_ok else 'Ответ требует доработки по теме.'
        missing_raw = parsed.get('missing_concepts') or []
        missing = [str(x) for x in missing_raw if str(x).strip()][:6]
        return TheoryCheck(model_ok, feedback, score, 'ollama', missing)
    except LLMModelNotFoundError as exc:
        if allow_fallback and LLM_FALLBACK_HEURISTIC:
            fallback = _heuristic_check(answer, keywords, min_words)
            fallback.feedback = 'Модель Ollama не найдена, использована резервная проверка тренировки. ' + fallback.feedback
            fallback.source = 'heuristic_after_model_not_found'
            return fallback
        return _manual_review_result(
            str(exc) + '. Ответ сохранён и требует ручной проверки преподавателем.',
            'manual_review:model_not_found',
            'model_not_found',
        )
    except LLMUnavailableError:
        if allow_fallback and LLM_FALLBACK_HEURISTIC:
            fallback = _heuristic_check(answer, keywords, min_words)
            fallback.feedback = 'Ollama сейчас недоступна, использована резервная проверка тренировки. ' + fallback.feedback
            fallback.source = 'heuristic_after_ollama_unavailable'
            return fallback
        return _manual_review_result(
            'Ollama сейчас недоступна. Ответ сохранён и требует ручной проверки преподавателем.',
            'manual_review:ollama_unavailable',
            'ollama_unavailable',
        )
    except (urllib.error.HTTPError, LLMInvalidResponseError, ValueError, KeyError) as exc:
        if allow_fallback and LLM_FALLBACK_HEURISTIC:
            fallback = _heuristic_check(answer, keywords, min_words)
            fallback.feedback = 'LLM вернула ошибку, использована резервная проверка тренировки. ' + fallback.feedback
            fallback.source = f'heuristic_after_invalid_llm:{type(exc).__name__}'
            return fallback
        return _manual_review_result(
            'Локальная LLM вернула некорректный ответ. Ответ сохранён и требует ручной проверки преподавателем.',
            'manual_review:invalid_llm_response',
            'invalid_llm_response',
        )
