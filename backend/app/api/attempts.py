from fastapi import APIRouter

from backend.app.schemas.attempt import StartAttemptRequest, SubmitStepRequest
from backend.app.services.attempt_service import AttemptService

router = APIRouter(prefix="/attempts", tags=["Attempts"])


@router.post("/start")
def start_attempt(req: StartAttemptRequest):
    return AttemptService.start_attempt(req.task_type, req.student_id)


@router.post("/step")
def submit_step(req: SubmitStepRequest):
    return AttemptService.submit_step(
        req.attempt_id,
        req.step_index,
        req.answer,
        req.time_spent_seconds
    )

@router.post("/finish")
def finish_attempt(attempt_id: int, final_answer: str):
    return AttemptService.finish_attempt(attempt_id, final_answer)

@router.get("/{attempt_id}/history")
def get_history(attempt_id: int):
    return AttemptService.get_history(attempt_id)