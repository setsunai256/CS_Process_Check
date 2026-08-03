from __future__ import annotations

import importlib
import os
import tempfile
from pathlib import Path


def _client():
    os.environ['DATABASE_PATH'] = tempfile.mktemp(suffix='.sqlite3')
    os.environ['SECRET_KEY'] = 'test-secret-key-that-is-long-enough-for-tests'
    os.environ['TEACHER_EMAIL'] = 'teacher@example.com'
    os.environ['TEACHER_PASSWORD'] = 'teacherpass'
    os.environ['LLM_ENABLED'] = 'false'
    from fastapi.testclient import TestClient
    from app.main import app
    return TestClient(app)


def test_assignment_training_and_roles_smoke():
    with _client() as client:
        assert client.get('/api/health').status_code == 200

        teacher_login = client.post('/api/auth/login', json={'email': 'teacher@example.com', 'password': 'teacherpass'})
        assert teacher_login.status_code == 200
        teacher_headers = {'Authorization': f"Bearer {teacher_login.json()['access_token']}"}

        student_register = client.post('/api/auth/register', json={
            'email': 'student@example.com',
            'password': 'password1',
            'full_name': 'Ivan Student',
            'group_name': '431',
        })
        assert student_register.status_code == 200
        student_headers = {'Authorization': f"Bearer {student_register.json()['access_token']}"}

        closed = client.get('/api/assignment/tasks', headers=student_headers)
        assert closed.status_code == 403

        opened = client.patch('/api/admin/control/settings', headers=teacher_headers, json={
            'is_open': True,
            'available_from': None,
            'duration_minutes': 90,
        })
        assert opened.status_code == 200

        tasks = client.get('/api/assignment/tasks', headers=student_headers)
        assert tasks.status_code == 200
        first_task = tasks.json()['tasks'][0]['task_id']

        state = client.get(f'/api/tasks/{first_task}', headers=student_headers)
        assert state.status_code == 200
        current_step = state.json()['current_step']
        assert 'expected' not in current_step
        assert 'accumulated_data' not in current_step

        training = client.get('/api/training/tasks', headers=student_headers)
        assert training.status_code == 200
        training_task = training.json()['tasks'][0]['task_id']
        training_state = client.get(f'/api/training/tasks/{training_task}?seed=demo&step_index=0', headers=student_headers)
        assert training_state.status_code == 200

        forbidden = client.get('/api/assignment/tasks', headers=teacher_headers)
        assert forbidden.status_code == 403


def test_manual_review_for_theoretical_answer():
    with _client() as client:
        teacher_login = client.post('/api/auth/login', json={'email': 'teacher@example.com', 'password': 'teacherpass'})
        teacher_headers = {'Authorization': f"Bearer {teacher_login.json()['access_token']}"}
        student_register = client.post('/api/auth/register', json={
            'email': 'student2@example.com',
            'password': 'password1',
            'full_name': 'Petr Student',
            'group_name': '431',
        })
        student_headers = {'Authorization': f"Bearer {student_register.json()['access_token']}"}
        client.patch('/api/admin/control/settings', headers=teacher_headers, json={
            'is_open': True,
            'available_from': None,
            'duration_minutes': 90,
        })

        answer = 'Кэш память это быстрый буфер между процессором и основной памятью. ' * 20
        submitted = client.post('/api/tasks/theory-essay/submit-step', headers=student_headers, json={
            'payload': {'answer': answer},
            'seconds_spent': 30,
        })
        assert submitted.status_code == 200
        assert submitted.json()['task']['status'] == 'manual_review'

        items = client.get('/api/admin/results', headers=teacher_headers).json()['items']
        attempt_id = next(item['attempt_id'] for item in items if item['email'] == 'student2@example.com')
        details = client.get(f'/api/admin/attempts/{attempt_id}', headers=teacher_headers).json()
        theory_task = next(task for task in details['tasks'] if task['task_id'] == 'theory-essay')
        resolved = client.patch(
            f'/api/admin/attempts/{attempt_id}/tasks/{theory_task["id"]}/manual-review',
            headers=teacher_headers,
            json={'is_correct': True, 'points_awarded': theory_task['points_total'], 'comment': 'Accepted'},
        )
        assert resolved.status_code == 200
        assert resolved.json()['task_status'] == 'completed'
