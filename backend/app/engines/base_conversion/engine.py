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

    def validate_step(self, steps, step_index: int, answer: dict):

        # защита от выхода за границы
        if step_index >= len(steps):
            return {"correct": False, "error": "step out of range"}

        expected = steps[step_index]

        return {
            "correct": (
                answer["quotient"] == expected["quotient"]
                and answer["remainder"] == expected["remainder"]
            )
        }

    # правильное преобразование в hex / любую систему
    @staticmethod
    def digit_to_char(d: int) -> str:
        if d < 10:
            return str(d)
        return chr(ord("A") + d - 10)

    def build_final_answer(self, steps):
        remainders = [s["remainder"] for s in steps]

        return "".join(
            self.digit_to_char(d)
            for d in reversed(remainders)
        )