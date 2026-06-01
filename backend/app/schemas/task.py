from pydantic import BaseModel


class GenerateTaskRequest(BaseModel):
    task_type: str