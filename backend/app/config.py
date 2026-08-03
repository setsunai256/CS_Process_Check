import os

"""Общие настройки приложения."""

MAX_STEP_SUBMISSIONS = int(os.getenv('MAX_STEP_SUBMISSIONS', '5'))
CONTROL_DURATION_MINUTES = int(os.getenv('CONTROL_DURATION_MINUTES', '90'))

DEADLINE_ALERT_MINUTES = (60, 30, 15, 5)

# Local LLM / Ollama settings for theoretical answers
OLLAMA_URL = os.getenv('OLLAMA_URL', 'http://localhost:11434')
OLLAMA_MODEL = os.getenv('OLLAMA_MODEL', 'qwen2.5:3b-instruct')
LLM_ENABLED = os.getenv('LLM_ENABLED', 'true')
LLM_TIMEOUT_SECONDS = float(os.getenv('LLM_TIMEOUT_SECONDS', '30'))
LLM_PASS_THRESHOLD = float(os.getenv('LLM_PASS_THRESHOLD', '0.65'))
LLM_FALLBACK_HEURISTIC = os.getenv('LLM_FALLBACK_HEURISTIC', 'false')
