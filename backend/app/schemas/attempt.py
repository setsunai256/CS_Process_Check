from pydantic import BaseModel


class Answer(BaseModel):
    quotient: int
    remainder: int


class StartAttemptRequest(BaseModel):
    task_type: str


class SubmitStepRequest(BaseModel):
    attempt_id: int
    step_index: int
    answer: Answer