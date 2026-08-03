"""Application package bootstrap.

Loads .env files for local development before other modules read settings.
Docker Compose still passes variables through env_file, so this is safe for both modes.
"""
from __future__ import annotations

from pathlib import Path

try:
    from dotenv import load_dotenv

    _APP_DIR = Path(__file__).resolve().parent
    _BACKEND_DIR = _APP_DIR.parent
    _PROJECT_DIR = _BACKEND_DIR.parent
    load_dotenv(_PROJECT_DIR / '.env')
    load_dotenv(_BACKEND_DIR / '.env', override=False)
except Exception:
    # The application can still run with real environment variables if
    # python-dotenv is not installed in a constrained environment.
    pass
