from backend.app.engines.registry import TASK_ENGINES

ATTEMPTS = {}  # временно в памяти


class AttemptService:

    @staticmethod
    def start_attempt(task_type: str):
        engine = TASK_ENGINES[task_type]

        variant = engine.generate_variant()
        steps = engine.get_steps(variant)

        attempt_id = len(ATTEMPTS) + 1

        ATTEMPTS[attempt_id] = {
            "engine": engine,
            "variant": variant,
            "steps": steps,
            "current_step": 0,
            "finished": False
        }

        return {
            "attempt_id": attempt_id,
            "variant": variant,
            "total_steps": len(steps)
        }

    @staticmethod
    def submit_step(attempt_id: int, answer: dict):
        attempt = ATTEMPTS.get(attempt_id)

        if not attempt:
            return {"error": "attempt not found"}

        if attempt["finished"]:
            return {"error": "attempt already finished"}

        steps = attempt["steps"]
        step_index = attempt["current_step"]

        # 🔥 защита от переполнения
        if step_index >= len(steps):
            return {"error": "no more steps"}

        result = attempt["engine"].validate_step(
            steps,
            step_index,
            answer
        )

        print("CURRENT STEP:", step_index)
        print("EXPECTED:", steps[step_index])
        print("ANSWER:", answer)

        if result["correct"]:
            attempt["current_step"] += 1

            next_step = attempt["current_step"]
            finished = next_step >= len(steps)

            attempt["finished"] = finished

            return {
                "correct": True,
                "next_step": next_step,
                "finished": finished
            }

        return {
            "correct": False,
            "next_step": attempt["current_step"]
        }

    @staticmethod
    def finish_attempt(attempt_id: int, final_answer: str):
        attempt = ATTEMPTS.get(attempt_id)

        if not attempt:
            return {"error": "attempt not found"}

        engine = attempt["engine"]
        steps = attempt["steps"]

        # 🔥 правильная сборка результата через engine
        expected = engine.build_final_answer(steps)

        is_correct = final_answer.upper() == expected.upper()

        attempt["finished"] = True
        attempt["final_answer"] = final_answer
        attempt["expected_answer"] = expected
        attempt["result"] = is_correct

        return {
            "correct": is_correct,
            "expected": expected,
            "your_answer": final_answer
        }

    @staticmethod
    def get_history(attempt_id: int):
        attempt = ATTEMPTS.get(attempt_id)

        if not attempt:
            return {"error": "attempt not found"}

        steps = attempt["steps"]
        current = attempt["current_step"]

        return {
            "completed_steps": steps[:current],
            "remaining_steps": len(steps) - current,
            "current_step": current,
            "all_steps": steps  # можно убрать позже
        }