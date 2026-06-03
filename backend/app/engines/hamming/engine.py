from backend.app.engines.base import TaskEngine
import random


class HammingEngine(TaskEngine):

    def generate_variant(self):
        d1 = random.choice([0, 1])
        d2 = random.choice([0, 1])
        d3 = random.choice([0, 1])
        d4 = random.choice([0, 1])
        return {
            "data_bits": f"{d1}{d2}{d3}{d4}"
        }

    def get_steps(self, variant):
        d1, d2, d3, d4 = map(int, variant["data_bits"])

        p1 = d1 ^ d2 ^ d4
        p2 = d1 ^ d3 ^ d4
        p3 = d2 ^ d3 ^ d4

        # Теперь только 3 шага вычислений
        return [
            {
                "step": 0,
                "type": "calc_p1",
                "expected_p": p1,
                "formula": f"{d1} XOR {d2} XOR {d4}"
            },
            {
                "step": 1,
                "type": "calc_p2",
                "expected_p": p2,
                "formula": f"{d1} XOR {d3} XOR {d4}"
            },
            {
                "step": 2,
                "type": "calc_p3",
                "expected_p": p3,
                "formula": f"{d2} XOR {d3} XOR {d4}"
            }
        ]

    def get_steps_metadata(self, variant):
        d1, d2, d3, d4 = variant["data_bits"]
        return [
            f"Шаг 1: Вычислите контрольный бит p1 (XOR для {d1}, {d2}, {d4}). Введите 0 или 1.",
            f"Шаг 2: Вычислите контрольный бит p2 (XOR для {d1}, {d3}, {d4}). Введите 0 или 1.",
            f"Шаг 3: Вычислите контрольный бит p3 (XOR для {d2}, {d3}, {d4}). Введите 0 или 1."
        ]

    def validate_step(self, expected_steps, step_index: int, answer: dict):
        if step_index >= len(expected_steps):
            return {"correct": False, "hint": "Все шаги вычислений уже пройдены."}

        expected = expected_steps[step_index]
        user_p = answer.get("p")

        if user_p not in [0, 1]:
            return {"correct": False, "hint": "Значение должно быть 0 или 1."}

        if user_p != expected["expected_p"]:
            return {
                "correct": False,
                "hint": f"Неверно. Проверьте операцию XOR: {expected['formula']}."
            }
        return {"correct": True}

    def build_final_answer(self, steps, variant=None):
        # Если variant передан (мы обновим сервис, чтобы он его передавал)
        if variant:
            d1, d2, d3, d4 = variant["data_bits"]
            p1 = steps[0]["expected_p"]
            p2 = steps[1]["expected_p"]
            p3 = steps[2]["expected_p"]
            return f"{p1}{p2}{d1}{p3}{d2}{d3}{d4}"

        # Фолбэк, если variant не передан (берем из формулы, но это костыль, лучше передавать variant)
        return "0000000"