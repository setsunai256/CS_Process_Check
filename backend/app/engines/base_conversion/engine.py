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

        return steps  # чтобы шло сверху вниз

    def validate_step(self, variant, step_index, answer):
        steps = self.get_steps(variant)
        expected = steps[step_index]
        print("STEP INDEX:", step_index)
        print("EXPECTED:", expected)
        print("ANSWER:", answer)
        return {
            "correct": (
                    answer.quotient == expected["quotient"]
                    and answer.remainder == expected["remainder"]
            )
        }