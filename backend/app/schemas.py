from __future__ import annotations
from typing import Any, Literal
from pydantic import BaseModel, EmailStr, Field, field_validator

class RegisterIn(BaseModel):
    email: EmailStr
    password: str = Field(min_length=6)
    full_name: str = Field(min_length=3, max_length=120)
    group_name: str = Field(min_length=2, max_length=40)
    birthday_day: int = Field(ge=1, le=31)
    birthday_month: int = Field(ge=1, le=12)
    student_ticket: str = Field(default='', max_length=40)
    @field_validator('full_name', 'group_name')
    @classmethod
    def strip_text(cls, value: str) -> str:
        return value.strip()

class LoginIn(BaseModel):
    email: EmailStr
    password: str

class StepSubmitIn(BaseModel):
    payload: dict[str, Any]
    seconds_spent: float = Field(default=0, ge=0)

class TelemetryIn(BaseModel):
    task_id: str | None = None
    event_type: Literal['paste', 'copy', 'blur', 'focus', 'keydown', 'idle', 'manual']
    payload: dict[str, Any] = Field(default_factory=dict)

class GradeAdjustIn(BaseModel):
    adjusted_score: float | None = Field(default=None, ge=0, le=100)
    comment: str | None = Field(default=None, max_length=2000)

    @field_validator('comment')
    @classmethod
    def strip_comment(cls, value: str | None) -> str | None:
        if value is None:
            return None
        return value.strip() or None
