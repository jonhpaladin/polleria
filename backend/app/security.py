"""Primitivas puras de seguridad: contraseñas, tokens y bloqueo de login."""

import base64
import hashlib
import hmac
import secrets
from dataclasses import dataclass
from datetime import datetime

SCRYPT_N = 2**15
SCRYPT_R = 8
SCRYPT_P = 1
SCRYPT_MAXMEM = 64 * 1024 * 1024
SALT_BYTES = 16
KEY_BYTES = 32
SESSION_DAYS = 30
MAX_LOGIN_ATTEMPTS = 5
LOGIN_WINDOW_SECONDS = 15 * 60
LOGIN_LOCK_SECONDS = 15 * 60
MIN_PASSWORD_LENGTH = 8
MAX_PASSWORD_LENGTH = 200


@dataclass(frozen=True)
class AuthUser:
    """Identidad autenticada que viaja por las dependencias de FastAPI."""

    user_id: int
    username: str
    role: str
    branch_id: str | None
    branch_name: str | None = None
    branch_address: str | None = None
    session_id: int | None = None


@dataclass(frozen=True)
class BranchScope:
    """Sucursal efectiva de una petición; `None` solo para admin consolidado."""

    user: AuthUser
    branch_id: str | None


def _b64(data: bytes) -> str:
    return base64.b64encode(data).decode("ascii")


def _unb64(value: str) -> bytes:
    return base64.b64decode(value.encode("ascii"), validate=True)


def hash_password(password: str) -> str:
    """Genera un hash scrypt con sal aleatoria y parámetros embebidos."""
    if len(password) < MIN_PASSWORD_LENGTH:
        raise ValueError(f"La contraseña debe tener al menos {MIN_PASSWORD_LENGTH} caracteres")
    if len(password) > MAX_PASSWORD_LENGTH:
        raise ValueError(f"La contraseña no puede exceder {MAX_PASSWORD_LENGTH} caracteres")
    salt = secrets.token_bytes(SALT_BYTES)
    digest = hashlib.scrypt(
        password.encode("utf-8"),
        salt=salt,
        n=SCRYPT_N,
        r=SCRYPT_R,
        p=SCRYPT_P,
        maxmem=SCRYPT_MAXMEM,
        dklen=KEY_BYTES,
    )
    return f"scrypt${SCRYPT_N}${SCRYPT_R}${SCRYPT_P}${_b64(salt)}${_b64(digest)}"


def verify_password(password: str, stored: str) -> bool:
    """Compara en tiempo constante; un hash corrupto nunca deja pasar."""
    try:
        algorithm, n_text, r_text, p_text, salt_text, digest_text = stored.split("$")
        if algorithm != "scrypt":
            return False
        salt = _unb64(salt_text)
        expected = _unb64(digest_text)
        actual = hashlib.scrypt(
            password.encode("utf-8"),
            salt=salt,
            n=int(n_text),
            r=int(r_text),
            p=int(p_text),
            maxmem=SCRYPT_MAXMEM,
            dklen=len(expected),
        )
        return hmac.compare_digest(actual, expected)
    except (ValueError, TypeError):
        return False


def _dummy_hash() -> str:
    """Hash fijo para igualar el costo cuando el usuario no existe."""
    digest = hashlib.scrypt(
        b"polleria-dummy-password",
        salt=b"polleria-dummy-s",
        n=SCRYPT_N,
        r=SCRYPT_R,
        p=SCRYPT_P,
        maxmem=SCRYPT_MAXMEM,
        dklen=KEY_BYTES,
    )
    return f"scrypt${SCRYPT_N}${SCRYPT_R}${SCRYPT_P}${_b64(b'polleria-dummy-s')}${_b64(digest)}"


DUMMY_PASSWORD_HASH = _dummy_hash()


def new_session_token() -> str:
    """Token opaco de 256 bits; solo se entrega al cliente, nunca se persiste."""
    return secrets.token_urlsafe(32)


def hash_token(token: str) -> str:
    """SHA-256 del token aleatorio; suficiente porque no es una contraseña humana."""
    return hashlib.sha256(token.encode("utf-8")).hexdigest()


def normalize_username(username: str) -> str:
    return username.strip().lower()


def throttle_key(username: str) -> str:
    """Clave estable para el rate limit sin guardar el usuario en claro."""
    return hashlib.sha256(normalize_username(username).encode("utf-8")).hexdigest()


def login_window_expired(window_started_at: datetime, now: datetime) -> bool:
    return (now - window_started_at).total_seconds() > LOGIN_WINDOW_SECONDS
