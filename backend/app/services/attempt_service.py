import time
from backend.app.engines.registry import TASK_ENGINES

ATTEMPTS = {}  # Позже заменим на Базу Данных (SQLite/PostgreSQL)


class AttemptService:

    @staticmethod
    def start_attempt(task_type: str, student_id: int):
        if task_type not in TASK_ENGINES:
            return {"error": "Unknown task type"}

        engine = TASK_ENGINES[task_type]
        variant = engine.generate_variant()

        steps_metadata = engine.get_steps_metadata(variant)

        attempt_id = len(ATTEMPTS) + 1
        start_time = time.time()

        ATTEMPTS[attempt_id] = {
            "student_id": student_id,
            "task_type": task_type,
            "engine": engine,
            "variant": variant,
            "current_step": 0,
            "finished": False,
            "telemetry": {
                "started_at": start_time,
                "step_times": [],
                "mistakes_count": 0
            },
            "_server_side_steps": engine.get_steps(variant)
        }

        return {
            "attempt_id": attempt_id,
            "variant": variant,
            "current_step_description": steps_metadata[0] if steps_metadata else "Завершено",
            "total_steps": len(steps_metadata)
        }

    @staticmethod
    @staticmethod
    def submit_step(attempt_id: int, step_index: int, answer: dict, time_spent: int):
        attempt = ATTEMPTS.get(attempt_id)
        if not attempt or attempt["finished"]:
            return {"error": "Invalid or finished attempt"}

        if step_index != attempt["current_step"]:
            return {"error": "Step index mismatch. Solve previous steps first."}

        engine = attempt["engine"]
        expected_steps = attempt["_server_side_steps"]

        result = engine.validate_step(expected_steps, step_index, answer)

        # Собираем телеметрию
        attempt["telemetry"]["step_times"].append({
            "step": step_index,
            "time_spent": time_spent,
            "is_correct": result["correct"]
        })

        if not result["correct"]:
            attempt["telemetry"]["mistakes_count"] += 1

            # Собираем историю только для УСПЕШНО пройденных шагов
            completed_steps = []
            for i in range(attempt["current_step"]):  # Только уже пройденные шаги
                completed_steps.append({
                    "step_index": i,
                    "data": expected_steps[i]
                })

            return {
                "correct": False,
                "hint": result.get("hint", "Попробуйте перепроверить вычисления"),
                "current_step": step_index,
                "completed_steps": completed_steps
            }

        # Если верно, переходим дальше
        attempt["current_step"] += 1
        next_step = attempt["current_step"]
        total_steps = len(expected_steps)

        if next_step >= total_steps:
            attempt["finished"] = True

        steps_meta = engine.get_steps_metadata(attempt["variant"])
        next_desc = steps_meta[next_step] if next_step < total_steps else None

        # Собираем историю для успешно пройденных шагов
        completed_steps = []
        for i in range(attempt["current_step"]):  # Только уже пройденные шаги
            completed_steps.append({
                "step_index": i,
                "data": expected_steps[i]
            })

        return {
            "correct": True,
            "next_step": next_step,
            "finished": attempt["finished"],
            "next_step_description": next_desc,
            "completed_steps": completed_steps
        }

    @staticmethod
    @staticmethod
    def finish_attempt(attempt_id: int, final_answer: str):
        attempt = ATTEMPTS.get(attempt_id)
        if not attempt:
            return {"error": "Attempt not found"}

        # Разрешаем завершать, только если все шаги вычислений пройдены
        expected_steps = attempt["_server_side_steps"]
        if attempt["current_step"] < len(expected_steps):
            return {
                "error": "Сначала завершите все шаги вычислений.",
                "current_step": attempt["current_step"],
                "total_steps": len(expected_steps)
            }

        engine = attempt["engine"]
        variant = attempt["variant"]

        # Передаем variant в build_final_answer для точной сборки
        expected_answer = engine.build_final_answer(expected_steps, variant)

        is_correct = final_answer.strip().upper() == expected_answer.strip().upper()

        attempt["finished"] = True
        attempt["final_answer"] = final_answer
        attempt["expected_answer"] = expected_answer
        attempt["result"] = is_correct
        attempt["telemetry"]["finished_at"] = time.time()

        total_time = attempt["telemetry"]["finished_at"] - attempt["telemetry"]["started_at"]

        return {
            "correct": is_correct,
            "expected_answer": expected_answer,
            "your_answer": final_answer,
            "message": "Контрольная завершена!" if is_correct else "Есть ошибка в итоговой сборке.",
            "telemetry_summary": {
                "total_time_seconds": int(total_time),
                "mistakes_count": attempt["telemetry"]["mistakes_count"],
                "steps_completed": len(attempt["telemetry"]["step_times"])
            }
        }

    @staticmethod
    def get_history(attempt_id: int):
        """Возвращает детальную историю попытки"""
        attempt = ATTEMPTS.get(attempt_id)
        if not attempt:
            return {"error": "Attempt not found"}

        engine = attempt["engine"]
        expected_steps = attempt["_server_side_steps"]
        steps_meta = engine.get_steps_metadata(attempt["variant"])

        # Собираем информацию о пройденных шагах
        completed_steps = []
        for i, step_data in enumerate(attempt["telemetry"]["step_times"]):
            completed_steps.append({
                "step_index": i,
                "description": steps_meta[i] if i < len(steps_meta) else f"Шаг {i + 1}",
                "time_spent": step_data["time_spent"],
                "is_correct": step_data["is_correct"]
            })

        # Считаем общее время, если попытка завершена
        total_time = None
        if attempt["finished"] and "finished_at" in attempt["telemetry"]:
            total_time = int(attempt["telemetry"]["finished_at"] - attempt["telemetry"]["started_at"])

        return {
            "attempt_id": attempt_id,
            "task_type": attempt["task_type"],
            "student_id": attempt["student_id"],
            "variant": attempt["variant"],
            "finished": attempt["finished"],
            "current_step": attempt["current_step"],
            "total_steps": len(expected_steps),
            "completed_steps": completed_steps,
            "remaining_steps": len(expected_steps) - attempt["current_step"],
            "result": attempt.get("result"),
            "final_answer": attempt.get("final_answer"),
            "expected_answer": attempt.get("expected_answer"),
            "telemetry": {
                "total_time_seconds": total_time,
                "mistakes_count": attempt["telemetry"]["mistakes_count"],
                "step_times": attempt["telemetry"]["step_times"]
            }
        }