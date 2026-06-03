from backend.app.engines.base import TaskEngine
import random


class BaseConversionEngine(TaskEngine):

    def generate_variant(self):
        return {
            "number": random.randint(10, 500),
            "target_base": random.choice([2, 8, 16])
        }

    def get_steps(self, variant):
        number = variant["number"]
        base = variant["target_base"]

        steps = []
        current = number
        step_index = 0

        while current > 0:
            quotient = current // base
            remainder = current % base

            steps.append({
                "step": step_index,
                "dividend": current,
                "divisor": base,
                "quotient": quotient,
                "remainder": remainder
            })

            current = quotient
            step_index += 1

        return steps

    def validate_step(self, expected_steps, step_index: int, answer: dict):
        if step_index >= len(expected_steps):
            return {"correct": False, "hint": "Шаг не найден"}

        expected = expected_steps[step_index]
        is_correct = (
                answer.get("quotient") == expected["quotient"]
                and answer.get("remainder") == expected["remainder"]
        )

        if not is_correct:
            return {
                "correct": False,
                "hint": f"Проверьте деление {expected['dividend']} на {expected['divisor']}. Остаток должен быть меньше делителя."
            }

        return {"correct": True}

    def get_steps_metadata(self, variant):
        # Фронтенд получит это и покажет студенту как инструкцию
        return [
            f"Разделите текущее число на основание системы счисления, запишите частное и остаток."
            for _ in range(10)  # Упрощенно, лучше считать динамически
        ]

    # правильное преобразование в hex / любую систему
    @staticmethod
    def digit_to_char(d: int) -> str:
        if d < 10:
            return str(d)
        return chr(ord("A") + d - 10)

    def build_final_answer(self, steps, variant=None):
        remainders = [s["remainder"] for s in steps]

        return "".join(
            self.digit_to_char(d)
            for d in reversed(remainders)
        )