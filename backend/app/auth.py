from __future__ import annotations
import base64, hashlib, hmac, json, os, secrets, time
from typing import Any

_DEFAULT_SECRET = 'dev-only-change-me-processcheck-secret-32-bytes'
SECRET_KEY = os.getenv('SECRET_KEY', _DEFAULT_SECRET)
TOKEN_TTL_SECONDS = int(os.getenv('TOKEN_TTL_SECONDS', str(60 * 60 * 10)))

def using_insecure_secret() -> bool:
    return SECRET_KEY == _DEFAULT_SECRET or len(SECRET_KEY) < 32

def _b64url(data: bytes) -> str:
    return base64.urlsafe_b64encode(data).rstrip(b'=').decode('ascii')

def _b64url_decode(data: str) -> bytes:
    return base64.urlsafe_b64decode(data + '=' * (-len(data) % 4))

def hash_password(password: str) -> str:
    salt = secrets.token_bytes(16)
    digest = hashlib.pbkdf2_hmac('sha256', password.encode(), salt, 180_000)
    return f'pbkdf2_sha256${_b64url(salt)}${_b64url(digest)}'

def verify_password(password: str, encoded: str) -> bool:
    try:
        method, salt_b64, digest_b64 = encoded.split('$', 2)
    except ValueError:
        return False
    if method != 'pbkdf2_sha256':
        return False
    salt = _b64url_decode(salt_b64)
    expected = _b64url_decode(digest_b64)
    actual = hashlib.pbkdf2_hmac('sha256', password.encode(), salt, 180_000)
    return hmac.compare_digest(actual, expected)

def create_access_token(user: dict[str, Any]) -> str:
    now = int(time.time())
    header = {'alg': 'HS256', 'typ': 'JWT'}
    payload = {'sub': str(user['id']), 'email': user['email'], 'role': user['role'], 'iat': now, 'exp': now + TOKEN_TTL_SECONDS}
    signing_input = f"{_b64url(json.dumps(header, separators=(',', ':')).encode())}.{_b64url(json.dumps(payload, separators=(',', ':')).encode())}"
    sig = hmac.new(SECRET_KEY.encode(), signing_input.encode(), hashlib.sha256).digest()
    return f'{signing_input}.{_b64url(sig)}'

def decode_access_token(token: str) -> dict[str, Any]:
    try:
        header_b64, payload_b64, sig_b64 = token.split('.')
    except ValueError as exc:
        raise ValueError('Некорректный формат JWT') from exc
    signing_input = f'{header_b64}.{payload_b64}'
    expected = hmac.new(SECRET_KEY.encode(), signing_input.encode(), hashlib.sha256).digest()
    actual = _b64url_decode(sig_b64)
    if not hmac.compare_digest(expected, actual):
        raise ValueError('Неверная подпись JWT')
    payload = json.loads(_b64url_decode(payload_b64))
    if int(payload.get('exp', 0)) < int(time.time()):
        raise ValueError('Срок действия JWT истёк')
    return payload
