from __future__ import annotations
import os

from .auth import hash_password
from .database import execute, query_one

def seed_teacher() -> None:
    email = os.getenv('TEACHER_EMAIL', 'teacher@example.com').strip().lower()
    if query_one('SELECT id FROM users WHERE email = ?', (email,)):
        return
    execute(
        '''INSERT INTO users(email, password_hash, full_name, group_name, role)
           VALUES (?, ?, ?, 'Преподаватели', 'teacher')''',
        (
            email,
            hash_password(os.getenv('TEACHER_PASSWORD', 'change-me-before-demo')),
            os.getenv('TEACHER_NAME', 'Александр Суханов'),
        ),
    )
