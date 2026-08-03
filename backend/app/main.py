from __future__ import annotations

import json
from contextlib import asynccontextmanager

from fastapi import FastAPI, Request, Response
from fastapi.middleware.cors import CORSMiddleware

from .database import init_db
from .routers import admin, analytics, assignment, auth
from .seed import seed_teacher
from .auth import using_insecure_secret
from .i18n import normalize_language, translate_payload

@asynccontextmanager
async def lifespan(app: FastAPI):
    init_db()
    seed_teacher()
    yield


app = FastAPI(title='CS-ProcessCheck API', version='1.0.0', lifespan=lifespan)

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


@app.middleware('http')
async def localize_json_responses(request: Request, call_next):
    response = await call_next(request)
    lang = normalize_language(request.headers.get('accept-language') or request.headers.get('x-ui-language'))
    content_type = response.headers.get('content-type', '')
    if lang != 'en' or 'application/json' not in content_type:
        return response

    body = b''
    async for chunk in response.body_iterator:
        body += chunk

    try:
        data = json.loads(body.decode('utf-8'))
    except Exception:
        return Response(
            content=body,
            status_code=response.status_code,
            headers=dict(response.headers),
            media_type=response.media_type,
        )

    translated = translate_payload(data, lang)
    headers = dict(response.headers)
    headers.pop('content-length', None)
    return Response(
        content=json.dumps(translated, ensure_ascii=False),
        status_code=response.status_code,
        headers=headers,
        media_type='application/json',
    )


@app.get('/api/health')
def health() -> dict:
    warnings = []
    if using_insecure_secret():
        warnings.append('SECRET_KEY is not configured or is too short')
    return {'status': 'ok', 'warnings': warnings}


app.include_router(auth.router)
app.include_router(assignment.router)
app.include_router(analytics.router)
app.include_router(admin.router)
