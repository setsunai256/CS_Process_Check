from fastapi import FastAPI

from backend.app.api.tasks import router as tasks_router
from backend.app.api.attempts import router as attempts_router

app = FastAPI()

app.include_router(tasks_router)
app.include_router(attempts_router)