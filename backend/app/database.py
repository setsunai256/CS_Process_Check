from __future__ import annotations
import os, sqlite3
from pathlib import Path
from typing import Any, Iterable

BASE_DIR = Path(__file__).resolve().parent.parent
DATA_DIR = BASE_DIR / 'data'
DATA_DIR.mkdir(parents=True, exist_ok=True)
DB_PATH = os.getenv('DATABASE_PATH', str(DATA_DIR / 'processcheck.sqlite3'))

def get_connection() -> sqlite3.Connection:
    conn = sqlite3.connect(DB_PATH, check_same_thread=False)
    conn.row_factory = sqlite3.Row
    conn.execute('PRAGMA foreign_keys = ON')
    return conn

def row_to_dict(row: sqlite3.Row | None) -> dict[str, Any] | None:
    return None if row is None else {k: row[k] for k in row.keys()}

def rows_to_dicts(rows: Iterable[sqlite3.Row]) -> list[dict[str, Any]]:
    return [row_to_dict(r) or {} for r in rows]

def init_db() -> None:
    with get_connection() as conn:
        conn.executescript('''
        CREATE TABLE IF NOT EXISTS users (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            email TEXT NOT NULL UNIQUE,
            password_hash TEXT NOT NULL,
            full_name TEXT NOT NULL,
            group_name TEXT NOT NULL,
            role TEXT NOT NULL DEFAULT 'student',
            created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
        );
        CREATE TABLE IF NOT EXISTS assignment_attempts (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
            variant_number INTEGER NOT NULL,
            variant_data TEXT NOT NULL DEFAULT '{}',
            deadline_at TEXT NOT NULL,
            started_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
            submitted_at TEXT,
            status TEXT NOT NULL DEFAULT 'in_progress',
            accuracy_score REAL NOT NULL DEFAULT 0,
            independence_score REAL NOT NULL DEFAULT 100,
            final_score REAL NOT NULL DEFAULT 0
        );
        CREATE TABLE IF NOT EXISTS task_attempts (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            attempt_id INTEGER NOT NULL REFERENCES assignment_attempts(id) ON DELETE CASCADE,
            task_id TEXT NOT NULL,
            title TEXT NOT NULL,
            status TEXT NOT NULL DEFAULT 'available',
            current_step INTEGER NOT NULL DEFAULT 0,
            points_total REAL NOT NULL DEFAULT 0,
            points_awarded REAL NOT NULL DEFAULT 0,
            final_answer TEXT DEFAULT '',
            correct_answer TEXT DEFAULT '',
            started_at TEXT,
            completed_at TEXT,
            UNIQUE(attempt_id, task_id)
        );
        CREATE TABLE IF NOT EXISTS step_logs (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            task_attempt_id INTEGER NOT NULL REFERENCES task_attempts(id) ON DELETE CASCADE,
            step_index INTEGER NOT NULL,
            step_type TEXT NOT NULL,
            prompt TEXT NOT NULL,
            user_payload TEXT NOT NULL,
            expected_payload TEXT NOT NULL,
            is_correct INTEGER NOT NULL,
            feedback TEXT NOT NULL,
            points_awarded REAL NOT NULL DEFAULT 0,
            seconds_spent REAL NOT NULL DEFAULT 0,
            created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
        );
        CREATE TABLE IF NOT EXISTS telemetry_events (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            attempt_id INTEGER NOT NULL REFERENCES assignment_attempts(id) ON DELETE CASCADE,
            task_id TEXT,
            event_type TEXT NOT NULL,
            payload TEXT NOT NULL DEFAULT '{}',
            created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
        );
        CREATE TABLE IF NOT EXISTS assignment_control_settings (
            id INTEGER PRIMARY KEY CHECK (id = 1),
            is_open INTEGER NOT NULL DEFAULT 0,
            available_from TEXT,
            duration_minutes INTEGER NOT NULL DEFAULT 90,
            updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
        );
        ''')
        _migrate_columns(conn)
        conn.execute(
            '''INSERT OR IGNORE INTO assignment_control_settings(id, is_open, available_from, duration_minutes)
               VALUES (1, 0, NULL, 90)'''
        )
        conn.executescript('''
        CREATE INDEX IF NOT EXISTS ix_assignment_attempts_user_status
            ON assignment_attempts(user_id, status);
        CREATE INDEX IF NOT EXISTS ix_task_attempts_attempt_task
            ON task_attempts(attempt_id, task_id);
        CREATE INDEX IF NOT EXISTS ix_step_logs_task_step
            ON step_logs(task_attempt_id, step_index);
        CREATE INDEX IF NOT EXISTS ix_telemetry_attempt_type
            ON telemetry_events(attempt_id, event_type);
        ''')
        conn.commit()

def _migrate_columns(conn: sqlite3.Connection) -> None:
    cols = {row[1] for row in conn.execute('PRAGMA table_info(assignment_attempts)').fetchall()}
    if 'teacher_adjusted_score' not in cols:
        conn.execute('ALTER TABLE assignment_attempts ADD COLUMN teacher_adjusted_score REAL')
    if 'teacher_comment' not in cols:
        conn.execute('ALTER TABLE assignment_attempts ADD COLUMN teacher_comment TEXT')
    if 'variant_data' not in cols:
        conn.execute('ALTER TABLE assignment_attempts ADD COLUMN variant_data TEXT NOT NULL DEFAULT "{}"')
    
    step_cols = {row[1] for row in conn.execute('PRAGMA table_info(step_logs)').fetchall()}
    if 'accumulated_data' not in step_cols:
        conn.execute('ALTER TABLE step_logs ADD COLUMN accumulated_data TEXT DEFAULT "{}"')

def query_one(sql: str, params: tuple[Any, ...] = ()) -> dict[str, Any] | None:
    with get_connection() as conn:
        return row_to_dict(conn.execute(sql, params).fetchone())

def query_all(sql: str, params: tuple[Any, ...] = ()) -> list[dict[str, Any]]:
    with get_connection() as conn:
        return rows_to_dicts(conn.execute(sql, params).fetchall())

def execute(sql: str, params: tuple[Any, ...] = ()) -> int:
    with get_connection() as conn:
        cur = conn.execute(sql, params)
        conn.commit()
        return int(cur.lastrowid or 0)
