from pydantic import BaseModel
from typing import Dict, Any, Optional


class StartAttemptRequest(BaseModel):
    task_type: str
    student_id: Optional[int] = 1


class SubmitStepRequest(BaseModel):
    attempt_id: int
    step_index: int
    answer: Dict[str, Any]  # Принимает ЛЮБОЙ словарь.
    time_spent_seconds: int


class FinishAttemptRequest(BaseModel):
    attempt_id: int
    final_answer: str