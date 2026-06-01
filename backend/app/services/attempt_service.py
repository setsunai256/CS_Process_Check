from backend.app.engines.registry import TASK_ENGINES


ATTEMPTS = {}  # временно в памяти (потом БД)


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
    def submit_step(attempt_id: int, step_index: int, answer: dict):
        attempt = ATTEMPTS.get(attempt_id)

        if not attempt:
            return {"error": "attempt not found"}

        engine = attempt["engine"]
        variant = attempt["variant"]

        result = engine.validate_step(variant, step_index, answer)

        if result["correct"]:
            attempt["current_step"] += 1

            finished = attempt["current_step"] >= len(attempt["steps"])
            attempt["finished"] = finished

            return {
                "correct": True,
                "next_step": attempt["current_step"],
                "finished": finished
            }

        return {
            "correct": False,
            "next_step": attempt["current_step"]
        }