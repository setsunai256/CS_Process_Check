from __future__ import annotations

import json
from datetime import datetime
from io import BytesIO
from pathlib import Path

from ..services.grading import effective_final_score, final_grade_from_score

FONT_CANDIDATES = [
    Path(__file__).resolve().parent.parent / 'assets' / 'DejaVuSans.ttf',
    Path('/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf'),
    Path('C:/Windows/Fonts/arial.ttf'),
    Path('C:/Windows/Fonts/Arial.ttf'),
]


def _make_pdf() -> 'FPDF':
    from fpdf import FPDF

    pdf = FPDF()
    pdf.set_auto_page_break(auto=True, margin=14)
    for path in FONT_CANDIDATES:
        if path.exists():
            pdf.add_font('Ui', '', str(path))
            pdf.set_font('Ui', size=11)
            return pdf
    pdf.set_font('Helvetica', size=11)
    return pdf


def _line(pdf, text: str, h: float = 6) -> None:
    pdf.multi_cell(0, h, text)
    pdf.ln(1)


def build_attempt_pdf(attempt: dict, tasks: list[dict], logs: list[dict], telemetry: list[dict]) -> bytes:
    pdf = _make_pdf()
    pdf.add_page()

    score = effective_final_score(attempt)
    grade = final_grade_from_score(score)
    auto = float(attempt.get('final_score') or 0)
    adjusted = attempt.get('teacher_adjusted_score')

    _line(pdf, 'CS-ProcessCheck — отчёт по контрольной', 8)
    _line(pdf, f"Студент: {attempt.get('full_name', '')}")
    _line(pdf, f"Группа: {attempt.get('group_name', '')} · Email: {attempt.get('email', '')}")
    _line(pdf, f"Попытка #{attempt.get('id')} · Вариант {attempt.get('variant_number')}")
    _line(pdf, f"Статус: {attempt.get('status')}")
    if attempt.get('submitted_at'):
        _line(pdf, f"Сдано: {attempt.get('submitted_at')}")
    _line(pdf, '')
    _line(
        pdf,
        f"Точность: {attempt.get('accuracy_score')}% · "
        f"Самостоятельность: {attempt.get('independence_score')}%",
    )
    _line(pdf, f"Авто-итог: {auto}% · Итоговый: {score}% · Оценка: {grade}")
    if adjusted is not None:
        _line(pdf, f"Корректировка преподавателя: {adjusted}%")
    if attempt.get('teacher_comment'):
        _line(pdf, f"Комментарий: {attempt.get('teacher_comment')}")

    _line(pdf, '')
    _line(pdf, 'Задания:', 7)
    for t in tasks:
        _line(
            pdf,
            f"  • {t.get('title')} — {t.get('points_awarded')}/{t.get('points_total')} "
            f"({t.get('status')})",
        )

    _line(pdf, '')
    _line(pdf, 'Журнал шагов:', 7)
    for log in logs:
        mark = 'OK' if int(log.get('is_correct', 0)) else 'ERR'
        title = log.get('title') or log.get('prompt', '')
        _line(
            pdf,
            f"  [{mark}] {title} — {log.get('feedback', '')} "
            f"({round(float(log.get('seconds_spent') or 0))} сек.)",
        )
        try:
            payload = json.loads(log.get('user_payload', '{}'))
            short = json.dumps(payload, ensure_ascii=False)[:200]
            if len(short) > 199:
                short += '…'
            _line(pdf, f"      Ответ: {short}")
        except (json.JSONDecodeError, TypeError):
            pass

    _line(pdf, '')
    _line(pdf, f'Телеметрия: {len(telemetry)} событий', 7)
    paste = sum(1 for e in telemetry if e.get('event_type') == 'paste')
    blur = sum(1 for e in telemetry if e.get('event_type') == 'blur')
    _line(pdf, f"  Вставки (paste): {paste} · Уходы (blur): {blur}")

    _line(pdf, '')
    _line(pdf, f"Сформировано: {datetime.now().strftime('%Y-%m-%d %H:%M')}", 6)

    out = pdf.output()
    return out if isinstance(out, (bytes, bytearray)) else out.encode('latin-1')
