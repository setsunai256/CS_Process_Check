from __future__ import annotations

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from .database import init_db
from .routers import admin, assignment, auth
from .seed import seed_teacher

app = FastAPI(title='CS-ProcessCheck API', version='1.0.0')

app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        'http://localhost:5173',
        'http://127.0.0.1:5173',
        'http://localhost:3000',
    ],
    allow_credentials=True,
    allow_methods=['*'],
    allow_headers=['*'],
)


@app.on_event('startup')
def startup() -> None:
    init_db()
    seed_teacher()


@app.get('/api/health')
def health() -> dict:
    return {'status': 'ok'}


app.include_router(auth.router)
app.include_router(assignment.router)
app.include_router(admin.router)
