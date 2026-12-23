"""Clave del local para operaciones protegidas.

La administración del catálogo quedó sin clave por decisión del dueño (spec 016).
Por el hotfix temporal de la spec 021, `/sync`, `/sales` y `/reports/daily` aceptan
peticiones sin clave mientras los dispositivos se actualizan; la anulación
`POST /sales/{uuid}/void` sigue protegida con `DEVICE_KEY`. La fase B de 021
reemplazará esta protección manual por un registro automático de dispositivo.
"""

import hmac
from typing import Annotated

from fastapi import Depends, Header, HTTPException, status

from app.config import Settings, get_settings


def _matches(expected: str, provided: str | None) -> bool:
    """Compara en tiempo constante para no filtrar la clave por longitud."""
    if not provided:
        return False
    return hmac.compare_digest(expected.encode("utf-8"), provided.encode("utf-8"))


def require_device(
    settings: Annotated[Settings, Depends(get_settings)],
    x_device_key: Annotated[str | None, Header(alias="X-Device-Key")] = None,
) -> None:
    """Exige la clave del local cuando está configurada en el servidor."""
    if not settings.device_key:
        return
    if not _matches(settings.device_key, x_device_key):
        raise HTTPException(status.HTTP_401_UNAUTHORIZED, "Clave del local inválida")
