from fastapi import APIRouter

from backend.app.schemas.attempt import StartAttemptRequest, SubmitStepRequest
from backend.app.services.attempt_service import AttemptService

router = APIRouter(prefix="/attempts", tags=["Attempts"])


@router.post("/start")
def start_attempt(req: StartAttemptRequest):
    return AttemptService.start_attempt(req.task_type)


@router.post("/step")
def submit_step(req: SubmitStepRequest):
    return AttemptService.submit_step(
        req.attempt_id,
        req.answer.dict()
    )

@router.post("/finish")
def finish_attempt(attempt_id: int, final_answer: str):
    return AttemptService.finish_attempt(attempt_id, final_answer)

@router.get("/attempts/{attempt_id}/history")
def get_history(attempt_id: int):
    return AttemptService.get_history(attempt_id)