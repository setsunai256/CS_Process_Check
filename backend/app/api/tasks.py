from fastapi import APIRouter
from backend.app.engines.registry import TASK_ENGINES

router = APIRouter(prefix="/tasks", tags=["Tasks"])


@router.get("/steps/{task_type}")
def get_steps_example(task_type: str):
    engine = TASK_ENGINES[task_type]

    variant = engine.generate_variant()

    return {
        "variant": variant,
        "steps": engine.get_steps(variant)
    }