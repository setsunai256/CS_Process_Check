from __future__ import annotations
from .auth import hash_password
from .database import execute, query_one

def seed_teacher() -> None:
    email = 'teacher@example.com'
    if query_one('SELECT id FROM users WHERE email = ?', (email,)):
        return
    execute('''INSERT INTO users(email, password_hash, full_name, group_name, role, birthday_day, birthday_month, student_ticket)
               VALUES (?, ?, ?, ?, ?, ?, ?, ?)''',
            (email, hash_password('teacher123'), 'Александр Суханов', 'Преподаватели', 'teacher', 1, 1, '0'))
