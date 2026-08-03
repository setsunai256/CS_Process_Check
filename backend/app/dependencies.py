from __future__ import annotations
from fastapi import Depends, HTTPException, status
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer
from .auth import decode_access_token
from .database import query_one

bearer_scheme = HTTPBearer(auto_error=True)

def get_current_user(credentials: HTTPAuthorizationCredentials = Depends(bearer_scheme)) -> dict:
    try:
        payload = decode_access_token(credentials.credentials)
    except ValueError as exc:
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail=str(exc)) from exc
    user = query_one('SELECT * FROM users WHERE id = ?', (int(payload['sub']),))
    if not user:
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail='Пользователь не найден')
    return user

def require_teacher(user: dict = Depends(get_current_user)) -> dict:
    if user.get('role') != 'teacher':
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail='Доступ только для преподавателя')
    return user


def require_student(user: dict = Depends(get_current_user)) -> dict:
    if user.get('role') != 'student':
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail='Доступ только для студента')
    return user
