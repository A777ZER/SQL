
from datetime import datetime, timedelta, timezone

import jwt
from argon2 import PasswordHasher
from argon2.exceptions import VerificationError

from back.config import settings


# ============================================================
# НАСТРОЙКИ БЕЗОПАСНОСТИ
# ============================================================

SECRET_KEY = settings.jwt_secret_key
ALGORITHM = "HS256"

ACCESS_TOKEN_EXPIRE_MINUTES = 60

ALLOWED_ROLES = {"student", "admin"}
MAX_PASSWORD_LENGTH = 128


# ============================================================
# ХЕШИРОВАНИЕ ПАРОЛЕЙ
# ============================================================

password_hasher = PasswordHasher(
    time_cost=3,
    memory_cost=65536,
    parallelism=4,
    hash_len=32,
    salt_len=16,
)


def hash_password(password: str) -> str:
    """Создаёт защищённый хеш пароля."""

    if not isinstance(password, str) or not password:
        raise ValueError("Пароль не может быть пустым")

    if len(password) > MAX_PASSWORD_LENGTH:
        raise ValueError("Пароль слишком длинный")

    return password_hasher.hash(password)


def verify_password(password: str, password_hash: str) -> bool:
    """Проверяет пароль относительно сохранённого хеша."""

    if not isinstance(password, str) or not isinstance(password_hash, str):
        return False

    if not password or len(password) > MAX_PASSWORD_LENGTH:
        return False

    try:
        return password_hasher.verify(password_hash, password)

    except VerificationError:
        return False


# ============================================================
# JWT — СОЗДАНИЕ ТОКЕНА
# ============================================================

def create_access_token(user_id: int, role: str) -> str:
    """Создаёт JWT-токен пользователя."""

    if not isinstance(user_id, int) or isinstance(user_id, bool) or user_id <= 0:
        raise ValueError("Некорректный ID пользователя")

    if role not in ALLOWED_ROLES:
        raise ValueError("Недопустимая роль пользователя")

    current_time = datetime.now(timezone.utc)
    expire_time = current_time + timedelta(
        minutes=ACCESS_TOKEN_EXPIRE_MINUTES
    )

    payload = {
        "sub": str(user_id),
        "role": role,
        "iat": current_time,
        "exp": expire_time,
    }

    return jwt.encode(
        payload,
        SECRET_KEY,
        algorithm=ALGORITHM,
    )


# ============================================================
# JWT — ПРОВЕРКА ТОКЕНА
# ============================================================

def decode_access_token(token: str) -> dict | None:
    """Проверяет JWT и возвращает данные пользователя."""

    if not isinstance(token, str) or not token or len(token) > 4096:
        return None

    try:
        payload = jwt.decode(
            token,
            SECRET_KEY,
            algorithms=[ALGORITHM],
            options={
                "require": ["sub", "role", "iat", "exp"],
            },
        )

        user_id = payload.get("sub")
        role = payload.get("role")

        if not isinstance(user_id, str) or not user_id.isdigit():
            return None

        if int(user_id) <= 0:
            return None

        if role not in ALLOWED_ROLES:
            return None

        return payload

    except jwt.InvalidTokenError:
        return None
