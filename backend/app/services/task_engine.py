from __future__ import annotations

import hashlib
import math
import random
import re
from dataclasses import dataclass
from decimal import Decimal, ROUND_HALF_UP
from typing import Any

from .llm_checker import check_theory_answer

DIGITS = '0123456789ABCDEF'

# ---------------------------------------------------------------------------
# Утилиты
# ---------------------------------------------------------------------------

def normalize_text(value: Any) -> str:
    return str(value or '').strip()


def normalize_compact(value: Any) -> str:
    return re.sub(r'\s+', '', normalize_text(value)).upper()


def parse_float(value: Any) -> float | None:
    try:
        return float(str(value).replace(',', '.').strip())
    except (TypeError, ValueError):
        return None


def almost_equal(actual: Any, expected: float, tolerance: float = 1e-3) -> bool:
    actual_float = parse_float(actual)
    return actual_float is not None and abs(actual_float - expected) <= tolerance


def to_base(number: int, base: int) -> str:
    if number == 0:
        return '0'
    sign = '-' if number < 0 else ''
    n = abs(number)
    result: list[str] = []
    while n:
        n, r = divmod(n, base)
        result.append(DIGITS[r])
    return sign + ''.join(reversed(result))


def division_chain(number: int, base: int) -> list[dict[str, int]]:
    n = number
    steps: list[dict[str, int]] = []
    while n:
        q, r = divmod(n, base)
        steps.append({'dividend': n, 'base': base, 'quotient': q, 'remainder': r})
        n = q
    return steps or [{'dividend': 0, 'base': base, 'quotient': 0, 'remainder': 0}]


def binary_weight_terms(source: str) -> list[dict[str, Any]]:
    """Возвращает безопасные строки разложения двоичного числа по степеням 2."""
    integer, frac = source.split('.')
    rows: list[dict[str, Any]] = []
    for i, bit in enumerate(integer):
        power = len(integer) - i - 1
        weight = 2 ** power
        rows.append({
            'bit': bit,
            'power': power,
            'weight': weight,
            'contribution': int(bit) * weight,
        })
    for i, bit in enumerate(frac, start=1):
        power = -i
        weight = 2 ** power
        rows.append({
            'bit': bit,
            'power': power,
            'weight': weight,
            'contribution': int(bit) * weight,
        })
    return rows


def round_half_up(value: float) -> int:
    return int(Decimal(str(value)).quantize(Decimal('1'), rounding=ROUND_HALF_UP))


def as_symbol_list(value: Any) -> list[str]:
    """Нормализует массив символов/токенов из payload frontend."""
    if isinstance(value, str):
        raw = re.split(r'[,;\s]+', value)
    else:
        raw = value or []
    result: list[str] = []
    for item in raw:
        if isinstance(item, dict):
            item = item.get('id') or item.get('value') or item.get('label')
        text = normalize_text(item).lower()
        if text:
            result.append(text)
    return result


def token_id(token: Any) -> str:
    if isinstance(token, dict):
        return normalize_text(token.get('id') or token.get('value') or token.get('label'))
    return normalize_text(token)


def is_non_increasing_probability_order(symbols: list[str], probs: dict[str, float]) -> bool:
    """Проверяет сортировку по убыванию вероятности с допустимой перестановкой равных вероятностей."""
    normalized_probs = {str(k).lower(): float(v) for k, v in probs.items()}
    if sorted(symbols) != sorted(normalized_probs):
        return False
    return all(
        normalized_probs[symbols[i]] + 1e-12 >= normalized_probs[symbols[i + 1]]
        for i in range(len(symbols) - 1)
    )


def best_split_after_indices(symbols: list[str], probs: dict[str, float]) -> list[int]:
    """Возвращает все допустимые индексы split_after_index с минимальной разницей сумм."""
    if len(symbols) < 2:
        return []
    normalized_probs = {str(k).lower(): float(v) for k, v in probs.items()}
    total = sum(normalized_probs[s.lower()] for s in symbols)
    best: list[int] = []
    best_diff: float | None = None
    left_sum = 0.0
    for i in range(len(symbols) - 1):
        left_sum += normalized_probs[symbols[i].lower()]
        diff = abs(left_sum - (total - left_sum))
        if best_diff is None or diff < best_diff - 1e-12:
            best_diff = diff
            best = [i]
        elif best_diff is not None and abs(diff - best_diff) <= 1e-12:
            best.append(i)
    return best


# ---------------------------------------------------------------------------
# Параметры варианта
# ---------------------------------------------------------------------------


def _generated_probabilities(rng: random.Random) -> dict[str, float]:
    """Генерирует устойчивый набор вероятностей для тренировочного режима."""
    weights = [rng.randint(6, 24) for _ in range(7)]
    total = sum(weights)
    symbols = ['a', 'b', 'c', 'd', 'e', 'f', 'g']
    probs: dict[str, float] = {}
    running = 0.0
    for symbol, weight in zip(symbols[:-1], weights[:-1]):
        value = round(weight / total, 2)
        # не даём вероятности стать нулевой из-за округления
        value = max(0.03, value)
        probs[symbol] = value
        running += value
    probs[symbols[-1]] = round(max(0.03, 1.0 - running), 2)
    # Если округление увело сумму, корректируем последний элемент.
    diff = round(1.0 - sum(probs.values()), 2)
    probs[symbols[-1]] = round(probs[symbols[-1]] + diff, 2)
    return probs


def _rng_from_seed(seed: str | int | None) -> random.Random | random.SystemRandom:
    if seed is None:
        return random.SystemRandom()
    digest = hashlib.sha256(str(seed).encode('utf-8')).hexdigest()
    return random.Random(int(digest[:16], 16))


def generate_random_variant(seed: str | int | None = None) -> dict[str, Any]:
    """Генерирует случайный вариант без персональных данных студента."""
    rng = _rng_from_seed(seed)
    int_part = rng.randint(45, 999)
    frac_len = rng.randint(3, 5)
    frac_part = ''.join(str(rng.randint(0, 1)) for _ in range(frac_len)).rstrip('0') or '101'
    return {
        'x': rng.randint(45, 120),
        'k': rng.randint(4, 8),
        'variant_number': rng.randint(1, 10),
        'probabilities': _generated_probabilities(rng),
        'binary_source': f'{to_base(int_part, 2)}.{frac_part}',
    }


def training_variant_from_seed(user: dict[str, Any], seed: str | int | None) -> dict[str, Any]:
    raw_seed = str(seed or 'default')
    variant = generate_random_variant(seed=f'{user.get("id")}:training:{raw_seed}')
    variant['training_seed'] = raw_seed
    return variant


# ---------------------------------------------------------------------------
# Результат валидации
# ---------------------------------------------------------------------------

@dataclass
class ValidationResult:
    is_correct: bool
    feedback: str
    expected_payload: dict[str, Any]
    points_awarded: float = 0
    final_answer: str = ''
    requires_manual_review: bool = False


# ---------------------------------------------------------------------------
# Базовый сценарий
# ---------------------------------------------------------------------------

class TaskScenario:
    id = ''
    title = ''
    category = ''
    task_type = ''
    description = ''

    def steps(self, variant: dict[str, Any]) -> list[dict[str, Any]]:
        raise NotImplementedError

    def correct_answer(self, variant: dict[str, Any]) -> str:
        raise NotImplementedError

    def validate(
        self,
        variant: dict[str, Any],
        step_index: int,
        payload: dict[str, Any],
        context: dict[str, Any] | None = None,
    ) -> ValidationResult:
        step = self.steps(variant)[step_index]
        kind = step['kind']
        expected = step.get('expected', {})
        ok = False
        feedback = 'Проверьте введённые данные.'
        manual_review = False

        if kind == 'choice':
            ok = normalize_text(payload.get('value')) == normalize_text(expected.get('value'))
            feedback = (
                'Алгоритм выбран верно.'
                if ok
                else 'Выберите правильный алгоритм.'
            )

        elif kind == 'fields':
            ok = True
            errors: list[str] = []
            for field in step.get('fields', []):
                name = field['name']
                ev = expected.get(name)
                av = payload.get(name)
                if field.get('type') == 'number':
                    if not almost_equal(av, float(ev), float(field.get('tolerance', 1e-3))):
                        ok = False
                        errors.append(field.get('label', name))
                else:
                    if normalize_compact(av) != normalize_compact(ev):
                        ok = False
                        errors.append(field.get('label', name))
            feedback = 'Шаг выполнен верно.' if ok else f'Проверьте поля: {", ".join(errors)}. Ответ не соответствует ожидаемому значению.'

        elif kind in {'token_order', 'remainder_order'}:
            actual = [normalize_text(t) for t in payload.get('tokens', [])]
            ok = actual == [normalize_text(t) for t in expected.get('tokens', [])]
            feedback = (
                'Последовательность токенов собрана правильно.'
                if ok
                else 'Проверьте порядок выбранных токенов.'
            )

        elif kind == 'symbol_order':
            actual = as_symbol_list(payload.get('tokens') or payload.get('items'))
            probs = expected.get('probabilities', {})
            ok = is_non_increasing_probability_order(actual, probs)
            feedback = (
                'Символы упорядочены по убыванию вероятностей.'
                if ok
                else 'Расположите все символы так, чтобы вероятности не возрастали слева направо.'
            )

        elif kind == 'split_index':
            try:
                actual_index = int(payload.get('split_after_index'))
            except (TypeError, ValueError):
                actual_index = -1
            allowed = [int(x) for x in expected.get('split_after_indices', [])]
            ok = actual_index in allowed
            feedback = (
                'Разбиение выбрано корректно: суммы групп максимально близки.'
                if ok
                else 'Выберите такое место разбиения, при котором суммы вероятностей двух групп отличаются минимально.'
            )

        elif kind == 'division_table':
            expected_rows = expected.get('rows', [])
            actual_rows = payload.get('rows') or []
            ok = isinstance(actual_rows, list) and len(actual_rows) == len(expected_rows)
            bad_rows: list[str] = []
            if ok:
                for idx, exp_row in enumerate(expected_rows):
                    actual_row = actual_rows[idx] if idx < len(actual_rows) and isinstance(actual_rows[idx], dict) else {}
                    try:
                        dividend = int(str(actual_row.get('dividend')).strip())
                        quotient = int(str(actual_row.get('quotient')).strip())
                        remainder = int(str(actual_row.get('remainder')).strip())
                    except (TypeError, ValueError):
                        ok = False
                        bad_rows.append(str(idx + 1))
                        continue
                    if (
                        dividend != int(exp_row['dividend'])
                        or quotient != int(exp_row['quotient'])
                        or remainder != int(exp_row['remainder'])
                    ):
                        ok = False
                        bad_rows.append(str(idx + 1))
            feedback = (
                'Таблица последовательного деления заполнена правильно.'
                if ok
                else 'Проверьте делимое, частное и остаток в строках: ' + ', '.join(bad_rows or ['все']) + '.'
            )

        elif kind == 'power_sum_table':
            expected_rows = expected.get('rows', [])
            actual_rows = payload.get('rows') or []
            ok = isinstance(actual_rows, list) and len(actual_rows) == len(expected_rows)
            bad_rows: list[str] = []
            if ok:
                for idx, exp_row in enumerate(expected_rows):
                    actual_row = actual_rows[idx] if idx < len(actual_rows) and isinstance(actual_rows[idx], dict) else {}
                    contribution = parse_float(actual_row.get('contribution'))
                    if contribution is None or abs(contribution - float(exp_row['contribution'])) > 1e-6:
                        ok = False
                        bad_rows.append(str(idx + 1))
            answer = parse_float(payload.get('answer'))
            if answer is None or abs(answer - float(expected.get('answer'))) > 1e-6:
                ok = False
                bad_rows.append('итоговая сумма')
            feedback = (
                'Таблица разложения по весам разрядов заполнена правильно.'
                if ok
                else 'Проверьте вклад битов и итоговую сумму: ' + ', '.join(bad_rows or ['все']) + '.'
            )

        elif kind == 'bit_table':
            actual_bits = payload.get('bits') or {}
            expected_bits = {str(k): int(v) for k, v in expected.get('bits', {}).items()}
            ok = True
            bad: list[str] = []
            for pos, exp_bit in expected_bits.items():
                try:
                    bit = int(actual_bits.get(pos))
                except (TypeError, ValueError):
                    ok = False
                    bad.append(pos)
                    continue
                if bit != exp_bit:
                    ok = False
                    bad.append(pos)
            feedback = (
                'Контрольные биты рассчитаны верно.'
                if ok
                else 'Проверьте контрольные позиции: ' + ', '.join(bad) + '.'
            )

        elif kind == 'coverage_table':
            actual = payload.get('coverage') or {}
            expected_cov = expected.get('coverage', {})
            ok = True
            bad: list[str] = []
            for parity_pos, exp_positions in expected_cov.items():
                got = actual.get(str(parity_pos), [])
                got_set = {int(x) for x in got if str(x).isdigit()}
                exp_set = {int(x) for x in exp_positions}
                if got_set != exp_set:
                    ok = False
                    bad.append(str(parity_pos))
            feedback = (
                'Покрытие контрольных битов выбрано верно.'
                if ok
                else 'Проверьте набор контролируемых позиций для P' + ', P'.join(bad) + '.'
            )

        elif kind == 'sequence':
            actual = payload.get('items')
            items = (
                [x.strip() for x in actual.split(',')]
                if isinstance(actual, str)
                else [normalize_text(x) for x in actual or []]
            )
            items = [x for x in items if x]
            ok = [x.lower() for x in items] == [x.lower() for x in expected.get('items', [])]
            feedback = (
                'Последовательность верная.'
                if ok
                else 'Проверьте порядок элементов в последовательности.'
            )

        elif kind == 'split':
            left = set(
                x.strip().lower()
                for x in str(payload.get('left', '')).split(',')
                if x.strip()
            )
            right = set(
                x.strip().lower()
                for x in str(payload.get('right', '')).split(',')
                if x.strip()
            )
            ok = (
                left == set(expected.get('left', []))
                and right == set(expected.get('right', []))
            )
            feedback = (
                'Разбиение групп корректно.'
                if ok
                else 'Разбейте список на группы с максимально близкими суммами вероятностей.'
            )

        elif kind in {'code_map', 'code_table_builder'}:
            actual_map = normalize_code_map_payload(payload.get('code_map') or payload.get('codes') or '')
            expected_map = {str(k).lower(): str(v) for k, v in expected.get('code_map', {}).items()}
            ok = actual_map == dict(sorted(expected_map.items()))
            feedback = (
                'Кодовая таблица верна.'
                if ok
                else 'Проверьте путь каждого символа по дереву разбиений: левая ветвь — 0, правая — 1.'
            )

        elif kind == 'codeword_table':
            expected_codeword = normalize_compact(expected.get('codeword'))
            actual_codeword = normalize_compact(payload.get('codeword'))
            if not actual_codeword and isinstance(payload.get('bits'), dict):
                bits = payload.get('bits') or {}
                actual_codeword = ''.join(str(bits.get(str(i), '')) for i in range(1, len(expected_codeword) + 1))
            ok = actual_codeword == expected_codeword
            feedback = (
                'Кодовое слово собрано правильно.'
                if ok
                else 'Проверьте биты по позициям: данные должны остаться на своих местах, контрольные биты — из предыдущего шага.'
            )

        elif kind == 'hamming_syndrome':
            expected_syndrome = {str(k): int(v) for k, v in expected.get('syndrome', {}).items()}
            actual_syndrome = payload.get('syndrome') or {}
            syndrome_ok = True
            for parity, exp_bit in expected_syndrome.items():
                try:
                    got_bit = int(actual_syndrome.get(parity))
                except (TypeError, ValueError):
                    syndrome_ok = False
                    break
                if got_bit != exp_bit:
                    syndrome_ok = False
                    break
            try:
                error_position = int(payload.get('error_position'))
            except (TypeError, ValueError):
                error_position = -1
            corrected_codeword = normalize_compact(payload.get('corrected_codeword'))
            ok = (
                syndrome_ok
                and error_position == int(expected.get('error_position'))
                and corrected_codeword == normalize_compact(expected.get('corrected_codeword'))
            )
            feedback = (
                'Синдром, позиция ошибки и исправленное слово определены верно.'
                if ok
                else 'Проверьте синдром: его двоичное значение указывает номер ошибочной позиции, затем этот бит нужно инвертировать.'
            )

        elif kind == 'essay':
            allow_fallback = bool(context and context.get('mode') == 'training')
            ok, feedback, llm_meta = validate_essay(payload, expected, allow_fallback=allow_fallback)
            manual_review = bool(llm_meta.get('requires_manual_review'))
            expected = {**expected, **llm_meta}

        final = (
            self.correct_answer(variant)
            if ok and step_index == len(self.steps(variant)) - 1
            else ''
        )
        return ValidationResult(ok, feedback, expected, 1 if ok else 0, final, manual_review)


# ---------------------------------------------------------------------------
# Вспомогательные функции для валидации
# ---------------------------------------------------------------------------

def parse_code_map(raw: Any) -> dict[str, str]:
    text = normalize_text(raw)
    result: dict[str, str] = {}
    for part in re.split(r'[;\n]+', text):
        if '=' in part:
            key, value = part.split('=', 1)
            result[key.strip().lower()] = value.strip().replace(' ', '')
    return dict(sorted(result.items()))


def normalize_code_map_payload(raw: Any) -> dict[str, str]:
    """Принимает старый текстовый формат и новый объект {symbol: code}."""
    if isinstance(raw, dict):
        result: dict[str, str] = {}
        for key, value in raw.items():
            symbol = normalize_text(key).lower()
            code = re.sub(r'[^01]', '', normalize_text(value))
            if symbol:
                result[symbol] = code
        return dict(sorted(result.items()))
    return parse_code_map(raw)


SECTION_LABELS = {
    'intro': 'введение',
    'theses': 'тезисы',
    'arguments': 'аргументы',
    'conclusion': 'вывод',
}

DEFAULT_SECTION_MIN_WORDS = {
    'intro': 12,
    'theses': 15,
    'arguments': 20,
    'conclusion': 10,
}


def _section_word_count(text: str) -> int:
    return len(re.findall(r'[а-яА-Яa-zA-Z0-9]+', text))


def _text_similarity(a: str, b: str) -> float:
    wa = set(re.findall(r'[а-яА-Яa-zA-Z0-9]+', a.lower()))
    wb = set(re.findall(r'[а-яА-Яa-zA-Z0-9]+', b.lower()))
    if not wa or not wb:
        return 0.0
    return len(wa & wb) / len(wa | wb)


def validate_essay(
    payload: dict[str, Any],
    expected: dict[str, Any],
    *,
    allow_fallback: bool = False,
) -> tuple[bool, str, dict[str, Any]]:
    """Проверяет теоретический ответ через локальную LLM Ollama.

    В текущей версии теоретический вопрос — это один textarea, а не
    тестовый шаг и не набор секций. Backend отправляет в модель только
    тему, критерии и текст ответа студента.
    """
    answer = normalize_text(payload.get('answer'))
    topic = normalize_text(expected.get('topic'))
    keywords = [str(k) for k in expected.get('keywords', []) if str(k).strip()]
    min_words = int(expected.get('min_words', 80))

    if not answer:
        return False, 'Введите развёрнутый ответ на теоретический вопрос.', {
            'checker': 'local_precheck',
            'score': 0.0,
        }

    result = check_theory_answer(answer, topic, keywords, min_words=min_words, allow_fallback=allow_fallback)
    meta = {
        'checker': result.source,
        'score': round(result.score, 3),
        'missing_concepts': result.missing_concepts,
        'topic': topic,
        'requires_manual_review': result.requires_manual_review,
        'error_code': result.error_code,
    }
    if result.requires_manual_review:
        return False, result.feedback, meta
    prefix = 'Ответ принят локальной LLM. ' if result.is_correct and result.source == 'ollama' else ''
    return result.is_correct, prefix + result.feedback, meta


# ---------------------------------------------------------------------------
# Сценарий: перевод из десятичной
# ---------------------------------------------------------------------------

class DecimalToBaseScenario(TaskScenario):
    def __init__(self, base: int):
        self.base = base
        self.id = f'decimal-to-base-{base}'
        self.title = f'Перевод x из десятичной в {base}-ю систему'
        self.category = 'Системы счисления'
        self.task_type = 'base_conversion'
        self.description = (
            f'Дано случайное десятичное число x. Нужно перевести x в систему счисления с основанием {base}.'
        )

    def steps(self, variant: dict[str, Any]) -> list[dict[str, Any]]:
        x = int(variant['x'])
        div_steps = division_chain(x, self.base)
        remainders = [str(item['remainder']) for item in div_steps]

        return [
            {
                'index': 0,
                'kind': 'choice',
                'input_type': 'choice',
                'title': 'Определите алгоритм',
                'description': (
                    f'Как перевести целое десятичное число {x} в систему с основанием {self.base}?'
                ),
                'choices': [
                    {
                        'value': 'successive_division',
                        'label': 'Последовательно делить на основание и записывать остатки',
                    },
                    {
                        'value': 'successive_multiplication',
                        'label': 'Последовательно умножать дробную часть',
                    },
                    {'value': 'direct_table', 'label': 'Заменить цифры по ASCII'},
                ],
                'expected': {
                    'value': 'successive_division',
                    'hint': 'Для целой части используется деление на основание.',
                },
            },
            {
                'index': 1,
                'kind': 'division_table',
                'input_type': 'division_table',
                'title': 'Заполните таблицу последовательного деления',
                'description': (
                    'Заполните строку, затем появится следующая. Делимое новой строки формируется из введённого вами частного, поэтому его нельзя заранее списать из таблицы.'
                ),
                'base': self.base,
                'start_dividend': x,
                'row_count': len(div_steps),
                'expected': {
                    'rows': [
                        {
                            'dividend': item['dividend'],
                            'quotient': item['quotient'],
                            'remainder': item['remainder'],
                        }
                        for item in div_steps
                    ]
                },
                'accumulated_data': {
                    'division_chain': div_steps,
                    'calculation': '; '.join(
                        f"{item['dividend']} ÷ {self.base} = {item['quotient']}, остаток {item['remainder']}"
                        for item in div_steps
                    ),
                },
            },
            {
                'index': 2,
                'kind': 'fields',
                'input_type': 'fields',
                'title': 'Введите итоговое число',
                'description': (
                    'Прочитайте остатки снизу вверх и самостоятельно введите итоговое число. '
                    f'Основание системы счисления — {self.base}; индекс основания писать не нужно.'
                ),
                'fields': [
                    {
                        'name': 'answer',
                        'label': f'Ответ в системе с основанием {self.base}',
                        'type': 'text',
                    }
                ],
                'expected': {
                    'answer': to_base(x, self.base),
                },
                'accumulated_data': {
                    'all_remainders': remainders,
                    'calculation': 'Остатки читаются снизу вверх: ' + ''.join(reversed(remainders)),
                },
            },
        ]

    def correct_answer(self, variant: dict[str, Any]) -> str:
        return f"{to_base(int(variant['x']), self.base)}_{self.base}"


# ---------------------------------------------------------------------------
# Сценарий: двоичная дробь в десятичную
# ---------------------------------------------------------------------------

class BinaryFractionToDecimalScenario(TaskScenario):
    id = 'binary-fraction-to-decimal'
    title = 'Перевод двоичного числа в десятичную систему'
    category = 'Системы счисления'
    task_type = 'binary_fraction'
    description = 'Разложить двоичное число по степеням 2.'
    source = '1100110011.10101'

    def _source(self, variant: dict[str, Any]) -> str:
        return str(variant.get('binary_source') or self.source)

    def _terms(self, variant: dict[str, Any]) -> list[dict[str, Any]]:
        return binary_weight_terms(self._source(variant))

    def _value(self, variant: dict[str, Any]) -> float:
        return sum(float(row['contribution']) for row in self._terms(variant))

    def steps(self, variant: dict[str, Any]) -> list[dict[str, Any]]:
        source = self._source(variant)
        terms = self._terms(variant)
        return [
            {
                'index': 0,
                'kind': 'choice',
                'input_type': 'choice',
                'title': 'Выберите принцип перевода',
                'description': 'Как перевести позиционное двоичное число?',
                'choices': [
                    {
                        'value': 'weighted_sum',
                        'label': 'Разложить по степеням основания и сложить',
                    },
                    {'value': 'division_by_two', 'label': 'Делить число на 2'},
                    {'value': 'shannon_formula', 'label': 'Применить формулу энтропии'},
                ],
                'expected': {
                    'value': 'weighted_sum',
                    'hint': 'Нужна сумма цифра × основание^позиция.',
                },
            },
            {
                'index': 1,
                'kind': 'power_sum_table',
                'input_type': 'power_sum_table',
                'title': 'Заполните таблицу разложения по весам разрядов',
                'description': (
                    f'Для числа {source}₂ укажите вклад каждого бита и итоговую сумму. '
                    'Вес разряда уже указан в таблице, отдельный столбец степеней не требуется.'
                ),
                'formula': 'N = Σ bᵢ · 2ᵏ',
                'formula_note': 'В таблице уже показан вес 2ᵏ каждого разряда. Вклад равен бит × вес.',
                'source': source,
                'terms': [
                    {'bit': row['bit'], 'weight': row['weight']}
                    for row in terms
                ],
                'expected': {
                    'rows': terms,
                    'answer': self._value(variant),
                },
                'accumulated_data': {
                    'terms': terms,
                    'calculation': ' + '.join(str(row['contribution']) for row in terms)
                    + f' = {self._value(variant)}',
                },
            },
        ]

    def correct_answer(self, variant: dict[str, Any]) -> str:
        return str(self._value(variant))


# ---------------------------------------------------------------------------
# Сценарий: дополнительный код
# ---------------------------------------------------------------------------

class TwosComplementScenario(TaskScenario):
    id = 'twos-complement'
    title = 'Вычисления в дополнительном коде'
    category = 'Представление чисел'
    task_type = 'twos_complement'
    description = 'Вычислить -x+50, -50+x, -50-x в 16-битном дополнительном коде.'

    def _signed16(self, n: int) -> str:
        if not -32768 <= n <= 32767:
            raise ValueError(f'{n} не представимо в 16-битном дополнительном коде')
        return format(n & 0xFFFF, '016b')

    def steps(self, variant: dict[str, Any]) -> list[dict[str, Any]]:
        x = int(variant['x'])
        exprs = [('-x+50', -x + 50), ('-50+x', -50 + x), ('-50-x', -50 - x)]
        steps: list[dict[str, Any]] = [
            {
                'index': 0,
                'kind': 'choice',
                'input_type': 'choice',
                'title': 'Как получить отрицательное число?',
                'description': 'Выберите действие для дополнительного кода.',
                'choices': [
                    {'value': 'invert_plus_one', 'label': 'Инвертировать биты и прибавить 1'},
                    {'value': 'drop_sign', 'label': 'Убрать знак минус'},
                    {'value': 'multiply_by_two', 'label': 'Умножить модуль на 2'},
                ],
                'expected': {
                    'value': 'invert_plus_one',
                    'hint': 'Дополнительный код = инверсия + 1.',
                },
                'accumulated_data': {
                    'x': x,
                    'hint': 'Инверсия бит + 1 для получения отрицательного числа'
                }
            }
        ]
        for i, (name, result) in enumerate(exprs):
            steps.append(
                {
                    'index': len(steps),
                    'kind': 'fields',
                    'input_type': 'fields',
                    'title': f'Вычислите {name}',
                    'description': f'x = {x}. Введите 16-битный результат в дополнительном коде и десятичное значение.',
                    'fields': [
                        {'name': 'bits', 'label': '16-битный результат', 'type': 'text'},
                        {
                            'name': 'decimal',
                            'label': 'Десятичный результат',
                            'type': 'number',
                            'tolerance': 0,
                        },
                    ],
                    'expected': {'bits': self._signed16(result), 'decimal': result},
                    'accumulated_data': {
                        'calculation': f'{name} = {result}, в двоичном виде: {self._signed16(result)}',
                        'expression': name,
                        'decimal_result': result,
                    }
                }
            )
        return steps

    def correct_answer(self, variant: dict[str, Any]) -> str:
        x = int(variant['x'])
        vals = {'-x+50': -x + 50, '-50+x': -50 + x, '-50-x': -50 - x}
        return '; '.join(f'{k}={v} ({self._signed16(v)})' for k, v in vals.items())


# ---------------------------------------------------------------------------
# Шеннон-Фано
# ---------------------------------------------------------------------------

def shannon_fano_codes(probs: dict[str, float]) -> dict[str, str]:
    items = sorted(probs.items(), key=lambda i: (-i[1], i[0]))
    codes: dict[str, str] = {s: '' for s, _ in items}

    def rec(part: list[tuple[str, float]]) -> None:
        if len(part) <= 1:
            return
        total = sum(p for _, p in part)
        best_i = 1
        best_diff = 999.0
        left_sum = 0.0
        for i in range(1, len(part)):
            left_sum += part[i - 1][1]
            diff = abs(left_sum - (total - left_sum))
            if diff < best_diff:
                best_diff = diff
                best_i = i
        left, right = part[:best_i], part[best_i:]
        for s, _ in left:
            codes[s] += '0'
        for s, _ in right:
            codes[s] += '1'
        rec(left)
        rec(right)

    rec(items)
    return dict(sorted(codes.items()))


def first_sf_split(probs: dict[str, float]) -> tuple[list[str], list[str]]:
    items = sorted(probs.items(), key=lambda i: (-i[1], i[0]))
    total = sum(p for _, p in items)
    best_i = 1
    best_diff = 999.0
    left_sum = 0.0
    for i in range(1, len(items)):
        left_sum += items[i - 1][1]
        diff = abs(left_sum - (total - left_sum))
        if diff < best_diff:
            best_diff = diff
            best_i = i
    return [s for s, _ in items[:best_i]], [s for s, _ in items[best_i:]]


def probability_tokens(symbols: list[str], probs: dict[str, float]) -> list[dict[str, str]]:
    return [
        {'id': s, 'label': s.upper(), 'meta': f'p={probs[s]:.4f}'}
        for s in symbols
    ]


def split_step(index: int, title: str, symbols: list[str], probs: dict[str, float]) -> dict[str, Any]:
    allowed = best_split_after_indices(symbols, probs)
    return {
        'index': index,
        'kind': 'split_index',
        'input_type': 'split_index',
        'title': title,
        'description': 'Кликните на разделитель между символами так, чтобы суммы вероятностей групп были максимально близки.',
        'tokens': probability_tokens(symbols, probs),
        'expected': {
            'split_after_indices': allowed,
            'tokens': symbols,
        },
        'accumulated_data': {
            'best_split_after_indices': allowed,
            'symbols': symbols,
            'probabilities': {symbol: probs[symbol] for symbol in symbols},
            'left': symbols[:allowed[0] + 1] if allowed else symbols,
            'right': symbols[allowed[0] + 1:] if allowed else [],
        }
    }


def entropy(probs: dict[str, float]) -> float:
    return -sum(p * math.log2(p) for p in probs.values() if p > 0)


def avg_len(codes: dict[str, str], probs: dict[str, float]) -> float:
    return sum(probs[s] * len(code) for s, code in codes.items())


class ShannonFanoScenario(TaskScenario):
    id = 'shannon-fano-entropy'
    title = 'Шеннон–Фано, средняя длина и энтропия'
    category = 'Кодирование информации'
    task_type = 'shannon_fano'
    description = 'Построить код, посчитать H и Lср.'

    def steps(self, variant: dict[str, Any]) -> list[dict[str, Any]]:
        probs = {str(k).lower(): float(v) for k, v in variant['probabilities'].items()}
        sorted_items = sorted(probs.items(), key=lambda i: (-i[1], i[0]))
        sorted_symbols = [s for s, _ in sorted_items]
        codes = shannon_fano_codes(probs)
        entropy_val = entropy(probs)
        avg_len_val = avg_len(codes, probs)

        steps: list[dict[str, Any]] = [
            {
                'index': 0,
                'kind': 'choice',
                'input_type': 'choice',
                'title': 'Первое действие алгоритма',
                'description': 'Что необходимо сделать первым шагом в алгоритме Шеннона-Фано?',
                'choices': [
                    {
                        'value': 'sort_desc',
                        'label': 'Упорядочить символы по убыванию вероятности',
                    },
                    {
                        'value': 'assign_random_codes',
                        'label': 'Сразу назначить двоичные коды',
                    },
                ],
                'expected': {
                    'value': 'sort_desc',
                    'hint': 'Алгоритм начинается с сортировки символов.',
                },
            },
            {
                'index': 1,
                'kind': 'token_order',
                'input_type': 'token_order',
                'title': 'Соберите формулу энтропии',
                'description': (
                    'Соберите формулу энтропии Шеннона. Некоторые токены могут оказаться лишними.'
                ),
                'tokens': [
                    {'id': 'Σ', 'label': 'Σ'},
                    {'id': '1/p_i', 'label': '1/pᵢ'},
                    {'id': 'p_i', 'label': 'pᵢ'},
                    {'id': 'H', 'label': 'H'},
                    {'id': 'n', 'label': 'n'},
                    {'id': '=', 'label': '='},
                    {'id': 'log₂', 'label': 'log₂'},
                    {'id': '-', 'label': '−'},
                    {'id': 'p_i', 'label': 'pᵢ'},
                ],
                'expected': {
                    'tokens': ['H', '=', '-', 'Σ', 'p_i', 'log₂', 'p_i']
                },
                'accumulated_data': {
                    'entropy_formula': 'H = -Σ pᵢ log₂ pᵢ',
                    'calculation': 'H = -Σ pᵢ log₂ pᵢ',
                }
            },
            {
                'index': 2,
                'kind': 'fields',
                'input_type': 'fields',
                'title': 'Проверка вероятностей',
                'description': 'Сумма вероятностей источника должна быть равна 1.',
                'fields': [
                    {
                        'name': 'sum',
                        'label': 'Σpᵢ',
                        'type': 'number',
                        'tolerance': 1e-6
                    }
                ],
                'expected': {'sum': 1.0},
                'accumulated_data': {'sum_probability': 1.0, 'calculation': 'Σpᵢ = 1'},
            },
            {
                'index': 3,
                'kind': 'symbol_order',
                'input_type': 'symbol_order',
                'title': 'Упорядочьте символы токенами',
                'description': (
                    'Перенесите карточки в порядок невозрастания вероятностей. '
                    'Если вероятности равны, порядок таких символов может быть любым.'
                ),
                'tokens': probability_tokens(list(probs.keys()), probs),
                'expected': {
                    'probabilities': probs,
                    'items': sorted_symbols,
                },
                'accumulated_data': {
                    'sorted_symbols': sorted_symbols,
                    'symbol_probabilities': probs,
                    'calculation': 'Отсортированный порядок: ' + ', '.join(sorted_symbols),
                }
            },
        ]

        steps.append(split_step(len(steps), 'Первое разбиение отсортированного списка', sorted_symbols, probs))
        first_allowed = steps[-1]['expected']['split_after_indices']
        if first_allowed:
            first_idx = int(first_allowed[0])
            for label, group in (
                ('Рекурсивное разбиение левой группы', sorted_symbols[:first_idx + 1]),
                ('Рекурсивное разбиение правой группы', sorted_symbols[first_idx + 1:]),
            ):
                if len(group) > 1:
                    steps.append(split_step(len(steps), label, group, probs))

        steps.extend([
            {
                'index': len(steps),
                'kind': 'code_table_builder',
                'input_type': 'code_table_builder',
                'title': 'Соберите итоговую кодовую таблицу',
                'description': (
                    'Используйте дерево разбиений из предыдущих шагов: левая ветвь даёт 0, правая — 1. Коды собираются кнопками 0/1 по каждому символу.'
                ),
                'symbols': probability_tokens(sorted_symbols, probs),
                'code_alphabet': ['0', '1'],
                'max_code_length': max(len(code) for code in codes.values()),
                'expected': {'code_map': codes},
                'accumulated_data': {'codes': codes, 'calculation': str(codes)},
            },
            {
                'index': len(steps) + 1,
                'kind': 'fields',
                'input_type': 'fields',
                'title': 'Энтропия источника',
                'description': 'Вычислите энтропию источника. Допуск ±0.01',
                'formula': 'H = -Σ pᵢ log₂(pᵢ)',
                'formula_note': 'Формула остаётся перед глазами на шаге расчёта, чтобы не требовалось переписывать её на листочек.',
                'formula_values': [f'{symbol}: p={probs[symbol]}' for symbol in sorted_symbols],
                'fields': [
                    {
                        'name': 'entropy',
                        'label': 'H',
                        'type': 'number',
                        'tolerance': 0.01
                    }
                ],
                'expected': {'entropy': round(entropy_val, 4)},
                'accumulated_data': {'entropy': entropy_val, 'calculation': f'H = {entropy_val:.4f}'},
            },
            {
                'index': len(steps) + 2,
                'kind': 'fields',
                'input_type': 'fields',
                'title': 'Средняя длина кодового слова',
                'description': 'Вычислите среднюю длину кодового слова. Допуск ±0.01',
                'formula': 'Lср = Σ pᵢ · lᵢ',
                'formula_note': 'lᵢ — длина кода символа, собранного на предыдущем шаге.',
                'formula_values': [f'{symbol}: p={probs[symbol]}, l={len(codes[symbol])}' for symbol in sorted_symbols],
                'fields': [
                    {
                        'name': 'avg_length',
                        'label': 'Lср',
                        'type': 'number',
                        'tolerance': 0.01
                    }
                ],
                'expected': {'avg_length': round(avg_len_val, 4)},
                'accumulated_data': {'avg_length': avg_len_val, 'calculation': f'Lср = {avg_len_val:.4f}'},
            },
        ])
        for idx, step in enumerate(steps):
            step['index'] = idx
        return steps

    def correct_answer(self, variant: dict[str, Any]) -> str:
        probs = variant['probabilities']
        codes = shannon_fano_codes(probs)
        return (
            f'codes={codes}; H={entropy(probs):.4f}; '
            f'Lср={avg_len(codes, probs):.4f}; '
            f'равномерный={math.ceil(math.log2(len(probs)))} бит/символ'
        )


# ---------------------------------------------------------------------------
# Код Хэмминга
# ---------------------------------------------------------------------------

def hamming_even_code(data_bits: str) -> dict[str, Any]:
    m = len(data_bits)
    r = 0
    while 2 ** r < m + r + 1:
        r += 1

    total = m + r
    code: list[str | None] = [None] * (total + 1)
    data_iter = iter(data_bits)
    for pos in range(1, total + 1):
        code[pos] = 'p' if pos & (pos - 1) == 0 else next(data_iter)

    layout = ''.join(str(c) for c in code[1:])
    parity_bits: dict[str, int] = {}
    for p in [2 ** i for i in range(r)]:
        parity = 0
        for pos in range(1, total + 1):
            if pos & p and code[pos] != 'p':
                parity ^= int(code[pos] or 0)
        parity_bits[f'p{p}'] = parity
        code[p] = str(parity)

    coverage: dict[str, list[int]] = {}
    for p in [2 ** i for i in range(r)]:
        coverage[str(p)] = [pos for pos in range(1, total + 1) if pos & p]

    position_rows = []
    data_counter = 0
    for pos, raw in enumerate(layout, start=1):
        if raw == 'p':
            position_rows.append({
                'position': pos,
                'label': f'P{pos}',
                'value': '',
                'editable': True,
            })
        else:
            data_counter += 1
            position_rows.append({
                'position': pos,
                'label': f'D{data_counter}',
                'value': raw,
                'editable': False,
            })

    return {
        'r': r,
        'total': total,
        'layout': layout,
        'parity_bits': parity_bits,
        'parity_by_position': {k[1:]: v for k, v in parity_bits.items()},
        'coverage': coverage,
        'positions': position_rows,
        'codeword': ''.join(str(c) for c in code[1:]),
    }


def flip_bit_string(value: str, position_1_based: int) -> str:
    bits = list(value)
    idx = position_1_based - 1
    bits[idx] = '1' if bits[idx] == '0' else '0'
    return ''.join(bits)


def syndrome_for_error_position(error_position: int, parity_positions: list[int]) -> dict[str, int]:
    return {str(p): 1 if error_position & p else 0 for p in parity_positions}


class HammingScenario(TaskScenario):
    id = 'hamming-code'
    title = 'Код Хэмминга для x₂'
    category = 'Помехоустойчивое кодирование'
    task_type = 'hamming'
    description = 'Закодировать двоичную запись x кодом Хэмминга.'

    def steps(self, variant: dict[str, Any]) -> list[dict[str, Any]]:
        data_bits = to_base(int(variant['x']), 2)
        e = hamming_even_code(data_bits)
        parity_fields = [
            {'name': k, 'label': k, 'type': 'number', 'tolerance': 0}
            for k in e['parity_bits']
        ]
        return [
            {
                'index': 0,
                'kind': 'choice',
                'input_type': 'choice',
                'title': 'Позиции контрольных битов',
                'description': f'x={variant["x"]}, x₂={data_bits}.',
                'choices': [
                    {
                        'value': 'parity_on_powers',
                        'label': 'Контрольные биты на позициях 1,2,4,8,...',
                    },
                    {
                        'value': 'data_on_powers',
                        'label': 'Данные на позициях 1,2,4,8',
                    },
                ],
                'expected': {
                    'value': 'parity_on_powers',
                    'hint': 'Позиции 2^k резервируются под контрольные биты.',
                },
                'accumulated_data': {'data_bits': data_bits, 'x': variant['x']}
            },
            {
                'index': 1,
                'kind': 'fields',
                'input_type': 'fields',
                'title': 'Количество контрольных битов',
                'description': f'Найдите минимальное r из неравенства 2^r ≥ m+r+1, где m={len(data_bits)}.',
                'formula': '2ʳ ≥ m + r + 1',
                'formula_note': f'm = {len(data_bits)} — количество информационных битов.',
                'fields': [{'name': 'r', 'label': 'r', 'type': 'number', 'tolerance': 0}],
                'expected': {'r': e['r']},
                'accumulated_data': {
                    'm': len(data_bits),
                    'r': e['r'],
                    'formula': f'2^{e["r"]} ≥ {len(data_bits)}+{e["r"]}+1',
                    'calculation': f'r = {e["r"]}',
                }
            },
            {
                'index': 2,
                'kind': 'coverage_table',
                'input_type': 'coverage_table',
                'title': 'Выберите позиции, контролируемые каждым P',
                'description': 'Отметьте позиции, номера которых в двоичной записи содержат соответствующий разряд.',
                'positions': list(range(1, e['total'] + 1)),
                'parity_positions': [int(x) for x in e['coverage'].keys()],
                'expected': {'coverage': e['coverage']},
                'accumulated_data': {
                    'coverage': e['coverage'],
                    'calculation': 'Позиция Pk контролирует номера, где установлен бит k.',
                }
            },
            {
                'index': 3,
                'kind': 'bit_table',
                'input_type': 'bit_table',
                'title': 'Заполните контрольные биты в макете слова',
                'description': 'Данные уже расставлены. Переключателями 0/1 заполните только контрольные позиции.',
                'positions': e['positions'],
                'expected': {'bits': e['parity_by_position']},
                'accumulated_data': {
                    'parity_bits': e['parity_bits'],
                    'layout': e['layout'],
                    'calculation': 'Контрольные биты: ' + ', '.join(f'{k}={v}' for k, v in e['parity_bits'].items()),
                }
            },
            {
                'index': 4,
                'kind': 'codeword_table',
                'input_type': 'codeword_table',
                'title': 'Соберите итоговое кодовое слово по позициям',
                'description': 'Данные уже зафиксированы, а контрольные позиции заполните переключателями. Это удобнее и нагляднее, чем вводить всю строку вручную.',
                'positions': e['positions'],
                'expected': {'codeword': e['codeword']},
                'accumulated_data': {
                    'codeword': e['codeword'],
                    'parity_bits': e['parity_bits'],
                    'layout': e['layout'],
                    'calculation': f'Кодовое слово: {e["codeword"]}',
                }
            },
            {
                'index': 5,
                'kind': 'hamming_syndrome',
                'input_type': 'hamming_syndrome',
                'title': 'Проверьте принятое слово и исправьте одиночную ошибку',
                'description': 'По принятому слову вычислите синдром, выберите ошибочную позицию и восстановите кодовое слово.',
                'positions': list(range(1, e['total'] + 1)),
                'parity_positions': [int(x) for x in e['coverage'].keys()],
                'received_bits': list(flip_bit_string(e['codeword'], ((int(variant['variant_number']) - 1) % e['total']) + 1)),
                'expected': {
                    'syndrome': syndrome_for_error_position(((int(variant['variant_number']) - 1) % e['total']) + 1, [int(x) for x in e['coverage'].keys()]),
                    'error_position': ((int(variant['variant_number']) - 1) % e['total']) + 1,
                    'corrected_codeword': e['codeword'],
                },
                'accumulated_data': {
                    'error_position': ((int(variant['variant_number']) - 1) % e['total']) + 1,
                    'corrected_codeword': e['codeword'],
                    'calculation': 'Синдром указывает номер ошибочной позиции, затем этот бит инвертируется.',
                }
            },
        ]

    def correct_answer(self, variant: dict[str, Any]) -> str:
        return hamming_even_code(to_base(int(variant['x']), 2))['codeword']


# ---------------------------------------------------------------------------
# Пропускная способность канала
# ---------------------------------------------------------------------------

class ChannelCapacityScenario(TaskScenario):
    id = 'channel-capacity'
    title = 'Пропускная способность канала связи'
    category = 'Информация и сигналы'
    task_type = 'capacity'
    description = 'B=100 кГц, S=5 Вт, N=1 Вт.'

    def steps(self, variant: dict[str, Any]) -> list[dict[str, Any]]:
        snr = 5
        log_part = math.log2(6)
        capacity = 100_000 * log_part
        return [
            {
                'index': 0,
                'kind': 'choice',
                'input_type': 'choice',
                'title': 'Выберите формулу',
                'description': 'Канал с шумом.',
                'choices': [
                    {'value': 'shannon_capacity', 'label': 'C = B·log₂(1+S/N)'},
                    {'value': 'entropy_only', 'label': 'H = -Σpᵢlog₂pᵢ'},
                ],
                'expected': {
                    'value': 'shannon_capacity',
                    'hint': 'Даны сигнал и шум, нужна формула Шеннона.',
                },
                'accumulated_data': {
                    'B': 100_000,
                    'S': 5,
                    'N': 1,
                    'formula': 'C = B·log₂(1+S/N)'
                }
            },
            {
                'index': 1,
                'kind': 'fields',
                'input_type': 'fields',
                'title': 'S/N',
                'description': 'Введите отношение сигнал/шум S/N для S=5 Вт и N=1 Вт.',
                'formula': 'S/N',
                'formula_note': 'Отношение сигнал/шум используется в следующем шаге формулы Шеннона.',
                'fields': [{'name': 'snr', 'label': 'S/N', 'type': 'number', 'tolerance': 1e-6}],
                'expected': {'snr': snr},
                'accumulated_data': {
                    'snr': snr,
                    'calculation': f'{snr}/{1} = {snr}'
                }
            },
            {
                'index': 2,
                'kind': 'fields',
                'input_type': 'fields',
                'title': 'log₂(1+S/N)',
                'description': f'Введите значение log₂(1+S/N) при S/N={snr}. Округлите до 0.001.',
                'formula': 'log₂(1 + S/N)',
                'formula_note': f'На предыдущем шаге получено S/N = {snr}.',
                'fields': [
                    {
                        'name': 'log_part',
                        'label': 'log₂(1+S/N)',
                        'type': 'number',
                        'tolerance': 0.001,
                    }
                ],
                'expected': {'log_part': round(log_part, 6)},
                'accumulated_data': {
                    'log_part': log_part,
                    'calculation': f'log₂(1+{snr}) = {log_part:.6f}'
                }
            },
            {
                'index': 3,
                'kind': 'fields',
                'input_type': 'fields',
                'title': 'C',
                'description': 'Введите пропускную способность C = B·log₂(1+S/N), где B=100000 Гц.',
                'fields': [
                    {'name': 'capacity', 'label': 'C, бит/с', 'type': 'number', 'tolerance': 1}
                ],
                'expected': {'capacity': round(capacity, 3)},
                'accumulated_data': {
                    'capacity': capacity,
                    'calculation': f'100_000 × {log_part:.6f} = {capacity:.2f}'
                }
            },
        ]

    def correct_answer(self, variant: dict[str, Any]) -> str:
        return f'{100_000 * math.log2(6):.2f} бит/с'


# ---------------------------------------------------------------------------
# Скорость передачи звука
# ---------------------------------------------------------------------------

class AudioSpeedScenario(TaskScenario):
    id = 'audio-speed'
    title = 'Скорость передачи оцифрованного звука'
    category = 'Информация и сигналы'
    task_type = 'audio'
    description = 'f=8000 Гц, M=8,16,256.'

    def steps(self, variant: dict[str, Any]) -> list[dict[str, Any]]:
        steps: list[dict[str, Any]] = [
            {
                'index': 0,
                'kind': 'choice',
                'input_type': 'choice',
                'title': 'Биты на отсчёт',
                'description': 'Как найти бит на отсчёт?',
                'choices': [
                    {'value': 'log2_levels', 'label': 'log₂(M)'},
                    {'value': 'multiply_by_two', 'label': 'M×2'},
                ],
                'expected': {
                    'value': 'log2_levels',
                    'hint': 'M уровней кодируются log₂(M) битами.',
                },
                'accumulated_data': {
                    'formula': 'бит/отсчёт = log₂(M)',
                    'frequency': 8000
                }
            }
        ]
        for i, levels in enumerate([8, 16, 256]):
            bits = int(math.log2(levels))
            speed = 8000 * bits
            steps.append(
                {
                    'index': len(steps),
                    'kind': 'fields',
                    'input_type': 'fields',
                    'title': f'{levels} уровней',
                    'description': f'Для {levels} уровней вычислите количество бит на отсчёт и скорость при частоте 8000 отсчётов/с.',
                    'fields': [
                        {
                            'name': 'bits_per_sample',
                            'label': 'бит/отсчёт',
                            'type': 'number',
                            'tolerance': 0,
                        },
                        {'name': 'speed', 'label': 'бит/с', 'type': 'number', 'tolerance': 0},
                    ],
                    'expected': {'bits_per_sample': bits, 'speed': speed},
                    'accumulated_data': {
                        'levels': levels,
                        'bits_per_sample': bits,
                        'speed': speed,
                        'calculation': f'log₂({levels}) = {bits}, 8000 × {bits} = {speed}'
                    }
                }
            )
        return steps

    def correct_answer(self, variant: dict[str, Any]) -> str:
        return '8 уровней: 24000; 16 уровней: 32000; 256 уровней: 64000 бит/с'


# ---------------------------------------------------------------------------
# Теоретический вопрос
# ---------------------------------------------------------------------------

THEORY_TOPICS: dict[int, tuple[str, list[str]]] = {
    1:  ('Лазерный принтер и CD-ROM', ['лазерная печать', 'фотобарабан', 'тонер', 'термозакрепление', 'оптический диск']),
    2:  ('Струйный принтер и наборно-ассоциативный кэш', ['струйная печать', 'чернила', 'сопла', 'наборно-ассоциативный кэш', 'теги кэша']),
    3:  ('Оптическая мышь и флэш-память', ['оптический сенсор', 'светодиод', 'изображение поверхности', 'флэш-память', 'ячейки памяти']),
    4:  ('Матричный принтер и ассоциативный кэш', ['матричная печать', 'иголки печатающей головки', 'красящая лента', 'ассоциативный кэш', 'поиск по тегу']),
    5:  ('Механическая мышь и кэш прямого отображения', ['механическая мышь', 'шарик и ролики', 'датчики перемещения', 'кэш прямого отображения', 'линия кэша']),
    6:  ('ЭЛТ-монитор и регистры 8086', ['электронно-лучевая трубка', 'электронный луч', 'развёртка', 'регистры 8086', 'сегментные регистры']),
    7:  ('ЖК-монитор и прерывания', ['жидкие кристаллы', 'матрица пикселей', 'подсветка', 'прерывание', 'обработчик прерывания']),
    8:  ('Плазменный монитор и суперскалярный процессор', ['плазменная ячейка', 'люминофор', 'параллельное выполнение', 'суперскалярный процессор', 'конвейеры команд']),
    9:  ('Сканер и конвейерное исполнение команд', ['оптическое сканирование', 'матрица CCD или CIS', 'разрешение сканирования', 'конвейер команд', 'стадии выполнения']),
    10: ('Жёсткий диск и машина фон Неймана', ['магнитные пластины', 'сектор и дорожка', 'позиционирование головки', 'архитектура фон Неймана', 'память программ и данных']),
}


class EssayScenario(TaskScenario):
    id = 'theory-essay'
    title = 'Теоретический вопрос'
    category = 'Теория информатики'
    task_type = 'essay'
    description = 'Реферативный ответ с контролем ручного ввода.'

    def steps(self, variant: dict[str, Any]) -> list[dict[str, Any]]:
        topic, keywords = THEORY_TOPICS.get(
            int(variant['variant_number']), THEORY_TOPICS[10]
        )
        return [
            {
                'index': 0,
                'kind': 'essay',
                'input_type': 'theory_answer',
                'title': 'Теоретический вопрос',
                'description': f'Тема: {topic}. Напишите развёрнутый ответ в одном поле. Проверка выполняется локальной моделью Qwen2.5-3B-Instruct через Ollama.',
                'min_words': 80,
                'placeholder': 'Опишите основные принципы, устройство/механизм работы, назначение и ключевые особенности по теме вопроса.',
                'expected': {
                    'topic': topic,
                    'keywords': keywords,
                    'min_words': 80,
                    'checker': 'ollama:qwen2.5-3b-instruct',
                },
            },
        ]

    def correct_answer(self, variant: dict[str, Any]) -> str:
        topic = THEORY_TOPICS.get(int(variant['variant_number']), THEORY_TOPICS[10])[0]
        return f'Структурированный ответ по теме: {topic}'


# ---------------------------------------------------------------------------
# Реестр сценариев
# ---------------------------------------------------------------------------

REGISTRY: dict[str, TaskScenario] = {
    s.id: s
    for s in [
        DecimalToBaseScenario(2),
        DecimalToBaseScenario(8),
        DecimalToBaseScenario(16),
        BinaryFractionToDecimalScenario(),
        TwosComplementScenario(),
        ShannonFanoScenario(),
        HammingScenario(),
        ChannelCapacityScenario(),
        AudioSpeedScenario(),
        EssayScenario(),
    ]
}


def all_scenarios() -> list[TaskScenario]:
    return list(REGISTRY.values())


def get_scenario(task_id: str) -> TaskScenario | None:
    return REGISTRY.get(task_id)
