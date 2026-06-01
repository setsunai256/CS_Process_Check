from backend.app.engines.registry import TASK_ENGINES


class TaskService:

    @staticmethod
    def generate_task(task_type: str):
        engine = TASK_ENGINES[task_type]

        return engine.generate_variant()