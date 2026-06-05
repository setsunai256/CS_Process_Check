from __future__ import annotations
from fastapi import APIRouter, Depends, HTTPException, status
from ..auth import create_access_token, hash_password, verify_password
from ..database import execute, query_one
from ..dependencies import get_current_user
from ..schemas import LoginIn, RegisterIn

router = APIRouter(prefix='/api/auth', tags=['auth'])

def public_user(user: dict) -> dict:
    return {k: user[k] for k in ['id','email','full_name','group_name','role','birthday_day','birthday_month','student_ticket']}

@router.post('/register')
def register(data: RegisterIn) -> dict:
    if query_one('SELECT id FROM users WHERE email = ?', (data.email.lower(),)):
        raise HTTPException(status_code=status.HTTP_409_CONFLICT, detail='Пользователь с таким email уже существует')
    user_id = execute('''INSERT INTO users(email, password_hash, full_name, group_name, role, birthday_day, birthday_month, student_ticket)
                         VALUES (?, ?, ?, ?, 'student', ?, ?, ?)''',
                      (data.email.lower(), hash_password(data.password), data.full_name, data.group_name, data.birthday_day, data.birthday_month, data.student_ticket))
    user = query_one('SELECT * FROM users WHERE id = ?', (user_id,))
    return {'access_token': create_access_token(user), 'token_type': 'bearer', 'user': public_user(user)}

@router.post('/login')
def login(data: LoginIn) -> dict:
    user = query_one('SELECT * FROM users WHERE email = ?', (data.email.lower(),))
    if not user or not verify_password(data.password, user['password_hash']):
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail='Неверный email или пароль')
    return {'access_token': create_access_token(user), 'token_type': 'bearer', 'user': public_user(user)}

@router.get('/me')
def me(user: dict = Depends(get_current_user)) -> dict:
    return public_user(user)
