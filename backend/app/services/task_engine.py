from __future__ import annotations

import math
import re
from dataclasses import dataclass
from decimal import Decimal, ROUND_HALF_UP
from typing import Any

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


def round_half_up(value: float) -> int:
    return int(Decimal(str(value)).quantize(Decimal('1'), rounding=ROUND_HALF_UP))


# ---------------------------------------------------------------------------
# Параметры варианта
# ---------------------------------------------------------------------------

def variant_from_user(user: dict[str, Any]) -> dict[str, Any]:
    d = int(user.get('birthday_day') or 1)
    m = int(user.get('birthday_month') or 1)
    ticket = normalize_text(user.get('student_ticket'))
    variant_number = (
        int(ticket[-1])
        if ticket and ticket[-1].isdigit()
        else ((int(user['id']) - 1) % 10) + 1
    )
    if variant_number == 0:
        variant_number = 10

    x = d + m + 40
    k = round_half_up(m / 3 + (16 - m) / 4)
    probs = {
        'a': d / 100,
        'b': m / 100,
        'c': 0.20,
        'd': 0.10,
        'e': 0.10,
        'f': 0.05,
    }
    probs['g'] = round(1 - probs['a'] - probs['b'] - 0.45, 10)
    return {
        'd': d,
        'm': m,
        'x': x,
        'k': k,
        'variant_number': variant_number,
        'probabilities': probs,
    }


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
    ) -> ValidationResult:
        step = self.steps(variant)[step_index]
        kind = step['kind']
        expected = step.get('expected', {})
        ok = False
        feedback = 'Проверьте введённые данные.'

        if kind == 'choice':
            ok = normalize_text(payload.get('value')) == normalize_text(expected.get('value'))
            feedback = (
                'Алгоритм выбран верно.'
                if ok
                else expected.get('hint', 'Выберите правильный алгоритм.')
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
            feedback = 'Шаг выполнен верно.' if ok else 'Ошибки в полях: ' + ', '.join(errors)

        elif kind == 'token_order':
            actual = [normalize_text(t) for t in payload.get('tokens', [])]
            ok = actual == [normalize_text(t) for t in expected.get('tokens', [])]
            feedback = (
                'Формула собрана правильно.'
                if ok
                else 'Проверьте порядок символов формулы.'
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
                else 'Порядок элементов не совпадает с алгоритмом.'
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

        elif kind == 'code_map':
            ok = parse_code_map(payload.get('code_map', '')) == expected.get('code_map', {})
            feedback = (
                'Кодовая таблица верна.'
                if ok
                else 'Проверьте рекурсивное назначение 0/1.'
            )

        elif kind == 'essay':
            ok, feedback = validate_essay(payload, expected)

        final = (
            self.correct_answer(variant)
            if ok and step_index == len(self.steps(variant)) - 1
            else ''
        )
        return ValidationResult(ok, feedback, expected, 1 if ok else 0, final)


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
) -> tuple[bool, str]:
    section_names = ['intro', 'theses', 'arguments', 'conclusion']
    sections = {name: normalize_text(payload.get(name)) for name in section_names}
    min_by_section = expected.get('min_section_words', DEFAULT_SECTION_MIN_WORDS)

    for name in section_names:
        text = sections[name]
        need = int(min_by_section.get(name, DEFAULT_SECTION_MIN_WORDS[name]))
        got = _section_word_count(text)
        if len(text) < 15 or got < need:
            label = SECTION_LABELS[name]
            return (
                False,
                f'Раздел «{label}» слишком короткий ({got} слов, нужно не менее {need}).',
            )

    pairs = [('intro', 'conclusion'), ('theses', 'arguments')]
    for a, b in pairs:
        if sections[a] and sections[b] and _text_similarity(sections[a], sections[b]) > 0.72:
            return (
                False,
                f'Разделы «{SECTION_LABELS[a]}» и «{SECTION_LABELS[b]}» почти совпадают — напишите содержательный ответ.',
            )

    full = ' '.join(sections.values()).lower()
    words = re.findall(r'[а-яА-Яa-zA-Z0-9]+', full)
    if len(words) < int(expected.get('min_words', 90)):
        return False, f'Общий объём ответа мал ({len(words)} слов, нужно не менее {expected.get("min_words", 90)}).'

    if words:
        unique_ratio = len(set(words)) / len(words)
        if len(words) > 40 and unique_ratio < 0.38:
            return False, 'В ответе слишком много повторов — переформулируйте мысли своими словами.'

    keywords = [k.lower() for k in expected.get('keywords', []) if k]
    hits = [k for k in keywords if k in full]
    need_hits = max(3, min(5, len(keywords))) if keywords else 0
    if keywords and len(hits) < need_hits:
        missing = [k for k in keywords if k not in hits][:4]
        return (
            False,
            'Добавьте ключевые понятия по теме'
            + (f': {", ".join(missing)}' if missing else '.'),
        )

    return True, 'Теоретический ответ структурирован, разделы заполнены, ключевые понятия присутствуют.'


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
            f'x = d + m + 40. Нужно перевести x в систему счисления с основанием {base}.'
        )

    def steps(self, variant: dict[str, Any]) -> list[dict[str, Any]]:
        x = int(variant['x'])
        steps: list[dict[str, Any]] = [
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
            }
        ]
        for item in division_chain(x, self.base):
            steps.append(
                {
                    'index': len(steps),
                    'kind': 'fields',
                    'input_type': 'fields',
                    'title': f"Деление: {item['dividend']} ÷ {self.base}",
                    'description': 'Введите частное и остаток.',
                    'fields': [
                        {'name': 'quotient', 'label': 'Частное', 'type': 'number', 'tolerance': 0},
                        {'name': 'remainder', 'label': 'Остаток', 'type': 'number', 'tolerance': 0},
                    ],
                    'expected': {
                        'quotient': item['quotient'],
                        'remainder': item['remainder'],
                    },
                }
            )
        steps.append(
            {
                'index': len(steps),
                'kind': 'fields',
                'input_type': 'fields',
                'title': 'Соберите итоговое число',
                'description': 'Запишите остатки в обратном порядке.',
                'fields': [{'name': 'answer', 'label': 'Ответ', 'type': 'text'}],
                'expected': {'answer': to_base(x, self.base)},
            }
        )
        return steps

    def correct_answer(self, variant: dict[str, Any]) -> str:
        return f"{to_base(int(variant['x']), self.base)}_{self.base}"


# ---------------------------------------------------------------------------
# Сценарий: двоичная дробь в десятичную
# ---------------------------------------------------------------------------

class BinaryFractionToDecimalScenario(TaskScenario):
    id = 'binary-fraction-to-decimal'
    title = 'Перевод 1100110011.10101₂ в десятичную'
    category = 'Системы счисления'
    task_type = 'binary_fraction'
    description = 'Разложить двоичное число по степеням 2.'
    source = '1100110011.10101'

    def _terms(self) -> list[tuple[str, int, float]]:
        integer, frac = self.source.split('.')
        terms = [
            (bit, len(integer) - i - 1, int(bit) * 2 ** (len(integer) - i - 1))
            for i, bit in enumerate(integer)
        ]
        terms += [
            (bit, -i, int(bit) * 2 ** (-i))
            for i, bit in enumerate(frac, start=1)
        ]
        return terms

    def _value(self) -> float:
        return sum(v for _, _, v in self._terms())

    def steps(self, variant: dict[str, Any]) -> list[dict[str, Any]]:
        steps: list[dict[str, Any]] = [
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
            }
        ]
        for bit, power, value in self._terms():
            steps.append(
                {
                    'index': len(steps),
                    'kind': 'fields',
                    'input_type': 'fields',
                    'title': f'Вклад бита {bit} при степени 2^{power}',
                    'description': 'Введите значение слагаемого.',
                    'fields': [
                        {'name': 'value', 'label': 'Значение', 'type': 'number', 'tolerance': 1e-6}
                    ],
                    'expected': {'value': value},
                }
            )
        steps.append(
            {
                'index': len(steps),
                'kind': 'fields',
                'input_type': 'fields',
                'title': 'Сложите все слагаемые',
                'description': 'Введите итог.',
                'fields': [
                    {'name': 'answer', 'label': 'Ответ', 'type': 'number', 'tolerance': 1e-6}
                ],
                'expected': {'answer': self._value()},
            }
        )
        return steps

    def correct_answer(self, variant: dict[str, Any]) -> str:
        return str(self._value())


# ---------------------------------------------------------------------------
# Сценарий: дополнительный код
# ---------------------------------------------------------------------------

class TwosComplementScenario(TaskScenario):
    id = 'twos-complement'
    title = 'Вычисления в дополнительном коде'
    category = 'Представление чисел'
    task_type = 'twos_complement'
    description = 'Вычислить -x+50, -50+x, -50-x в 8 битах.'

    def _signed8(self, n: int) -> str:
        return format(n & 0xFF, '08b')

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
            }
        ]
        for name, result in exprs:
            steps.append(
                {
                    'index': len(steps),
                    'kind': 'fields',
                    'input_type': 'fields',
                    'title': f'Вычислите {name}',
                    'description': f'x = {x}. Введите 8-битный результат и десятичное значение.',
                    'fields': [
                        {'name': 'bits', 'label': '8-битный результат', 'type': 'text'},
                        {
                            'name': 'decimal',
                            'label': 'Десятичный результат',
                            'type': 'number',
                            'tolerance': 0,
                        },
                    ],
                    'expected': {'bits': self._signed8(result), 'decimal': result},
                }
            )
        return steps

    def correct_answer(self, variant: dict[str, Any]) -> str:
        x = int(variant['x'])
        vals = {'-x+50': -x + 50, '-50+x': -50 + x, '-50-x': -50 - x}
        return '; '.join(f'{k}={v} ({self._signed8(v)})' for k, v in vals.items())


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
        probs = variant['probabilities']
        sorted_symbols = [
            s for s, _ in sorted(probs.items(), key=lambda i: (-i[1], i[0]))
        ]
        left, right = first_sf_split(probs)
        codes = shannon_fano_codes(probs)
        return [
            {
                'index': 0,
                'kind': 'choice',
                'input_type': 'choice',
                'title': 'Первое действие алгоритма',
                'description': 'Что сделать перед разбиением символов?',
                'choices': [
                    {
                        'value': 'sort_desc',
                        'label': 'Упорядочить по убыванию вероятности',
                    },
                    {'value': 'assign_random_codes', 'label': 'Сразу назначить коды'},
                ],
                'expected': {
                    'value': 'sort_desc',
                    'hint': 'Метод начинается с сортировки.',
                },
            },
            {
                'index': 1,
                'kind': 'token_order',
                'input_type': 'token_order',
                'title': 'Соберите формулу энтропии',
                'description': 'Добавьте символы в правильном порядке.',
                'tokens': ['H', '=', '-', 'Σ', 'p_i', 'log₂', 'p_i', '1/p_i', 'n'],
                'expected': {'tokens': ['H', '=', '-', 'Σ', 'p_i', 'log₂', 'p_i']},
            },
            {
                'index': 2,
                'kind': 'fields',
                'input_type': 'fields',
                'title': 'Сумма вероятностей',
                'description': 'Введите Σpᵢ.',
                'fields': [{'name': 'sum', 'label': 'Σpᵢ', 'type': 'number', 'tolerance': 1e-6}],
                'expected': {'sum': 1.0},
            },
            {
                'index': 3,
                'kind': 'sequence',
                'input_type': 'sequence',
                'title': 'Упорядочите символы',
                'description': f'Символы через запятую по убыванию вероятности. Символы и вероятности: {", ".join([f"{s} ({probs[s]})" for s in sorted_symbols])}',
                'expected': {'items': sorted_symbols},
            },
            {
                'index': 4,
                'kind': 'split',
                'input_type': 'split',
                'title': 'Первое разбиение',
                'description': 'Левая/правая группы через запятую.',
                'expected': {'left': left, 'right': right},
            },
            {
                'index': 5,
                'kind': 'code_map',
                'input_type': 'code_map',
                'title': 'Итоговая кодовая таблица',
                'description': 'Формат: a=00; b=01 ...',
                'expected': {'code_map': codes},
            },
            {
                'index': 6,
                'kind': 'fields',
                'input_type': 'fields',
                'title': 'Энтропия',
                'description': 'Введите H, допуск 0.01.',
                'fields': [
                    {'name': 'entropy', 'label': 'H', 'type': 'number', 'tolerance': 0.01}
                ],
                'expected': {'entropy': round(entropy(probs), 4)},
            },
            {
                'index': 7,
                'kind': 'fields',
                'input_type': 'fields',
                'title': 'Средняя длина',
                'description': 'Введите Lср, допуск 0.01.',
                'fields': [
                    {'name': 'avg_length', 'label': 'Lср', 'type': 'number', 'tolerance': 0.01}
                ],
                'expected': {'avg_length': round(avg_len(codes, probs), 4)},
            },
        ]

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

    return {
        'r': r,
        'total': total,
        'layout': layout,
        'parity_bits': parity_bits,
        'codeword': ''.join(str(c) for c in code[1:]),
    }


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
            },
            {
                'index': 1,
                'kind': 'fields',
                'input_type': 'fields',
                'title': 'Количество контрольных битов',
                'description': 'Минимальное r: 2^r ≥ m+r+1.',
                'fields': [{'name': 'r', 'label': 'r', 'type': 'number', 'tolerance': 0}],
                'expected': {'r': e['r']},
            },
            {
                'index': 2,
                'kind': 'fields',
                'input_type': 'fields',
                'title': 'Макет слова',
                'description': 'p — контрольная позиция. Пример: pp1p010.',
                'fields': [{'name': 'layout', 'label': 'Макет', 'type': 'text'}],
                'expected': {'layout': e['layout']},
            },
            {
                'index': 3,
                'kind': 'fields',
                'input_type': 'fields',
                'title': 'Контрольные биты',
                'description': 'Чётный XOR.',
                'fields': parity_fields,
                'expected': e['parity_bits'],
            },
            {
                'index': 4,
                'kind': 'fields',
                'input_type': 'fields',
                'title': 'Кодовое слово',
                'description': 'Введите итоговую строку битов.',
                'fields': [
                    {'name': 'codeword', 'label': 'Код Хэмминга', 'type': 'text'}
                ],
                'expected': {'codeword': e['codeword']},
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
            },
            {
                'index': 1,
                'kind': 'fields',
                'input_type': 'fields',
                'title': 'S/N',
                'description': 'Введите отношение сигнал/шум.',
                'fields': [{'name': 'snr', 'label': 'S/N', 'type': 'number', 'tolerance': 1e-6}],
                'expected': {'snr': snr},
            },
            {
                'index': 2,
                'kind': 'fields',
                'input_type': 'fields',
                'title': 'log₂(1+S/N)',
                'description': 'Введите логарифмическую часть.',
                'fields': [
                    {
                        'name': 'log_part',
                        'label': 'log₂(1+S/N)',
                        'type': 'number',
                        'tolerance': 0.001,
                    }
                ],
                'expected': {'log_part': round(log_part, 6)},
            },
            {
                'index': 3,
                'kind': 'fields',
                'input_type': 'fields',
                'title': 'C',
                'description': 'Введите бит/с.',
                'fields': [
                    {'name': 'capacity', 'label': 'C, бит/с', 'type': 'number', 'tolerance': 1}
                ],
                'expected': {'capacity': round(capacity, 3)},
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
            }
        ]
        for levels in [8, 16, 256]:
            bits = int(math.log2(levels))
            speed = 8000 * bits
            steps.append(
                {
                    'index': len(steps),
                    'kind': 'fields',
                    'input_type': 'fields',
                    'title': f'{levels} уровней',
                    'description': 'Введите биты на отсчёт и скорость.',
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
                }
            )
        return steps

    def correct_answer(self, variant: dict[str, Any]) -> str:
        return '8 уровней: 24000; 16 уровней: 32000; 256 уровней: 64000 бит/с'


# ---------------------------------------------------------------------------
# Теоретический вопрос
# ---------------------------------------------------------------------------

THEORY_TOPICS: dict[int, tuple[str, list[str]]] = {
    1:  ('Лазерный принтер и CD-ROM', ['лазер', 'барабан', 'тонер', 'оптичес', 'диск']),
    2:  ('Струйный принтер и наборно-ассоциативный кэш', ['струй', 'чернила', 'кэш', 'ассоциатив']),
    3:  ('Оптическая мышь и флэш-память', ['оптичес', 'сенсор', 'флэш', 'ячейк']),
    4:  ('Матричный принтер и ассоциативный кэш', ['матрич', 'игол', 'кэш', 'ассоциатив']),
    5:  ('Механическая мышь и кэш прямого доступа', ['механичес', 'шарик', 'кэш', 'прям']),
    6:  ('ЭЛТ-монитор и регистры 8086', ['элт', 'луч', 'регистр', '8086']),
    7:  ('ЖК-монитор и прерывания', ['жк', 'кристалл', 'прерыван']),
    8:  ('Плазменный монитор и суперскалярный процессор', ['плазм', 'ячейк', 'суперскаляр', 'процессор']),
    9:  ('Сканер и конвейерное исполнение команд', ['скан', 'матриц', 'конвейер', 'команд']),
    10: ('Жёсткий диск и машина фон Неймана', ['жестк', 'диск', 'фон', 'нейман']),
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
                'kind': 'choice',
                'input_type': 'choice',
                'title': 'Формат ответа',
                'description': f'Тема: {topic}',
                'choices': [
                    {
                        'value': 'structured_sections',
                        'label': 'Введение → тезисы → аргументы → вывод',
                    },
                    {'value': 'one_line', 'label': 'Одна строка'},
                ],
                'expected': {
                    'value': 'structured_sections',
                    'hint': 'Для проверки нужна структура.',
                },
            },
            {
                'index': 1,
                'kind': 'essay',
                'input_type': 'essay',
                'title': 'Напишите ответ',
                'description': f'Тема: {topic}. Вставка отслеживается телеметрией.',
                'expected': {
                    'topic': topic,
                    'keywords': keywords,
                    'min_words': 90,
                    'min_section_words': DEFAULT_SECTION_MIN_WORDS,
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
