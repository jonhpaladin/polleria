"""Contratos de autenticación por usuario de sucursal o admin."""

from datetime import UTC, datetime
from typing import Literal

from pydantic import BaseModel, ConfigDict, Field, field_serializer


class LoginIn(BaseModel):
    model_config = ConfigDict(extra="forbid")

    username: str = Field(min_length=1, max_length=40)
    password: str = Field(min_length=1, max_length=200)


class BranchOut(BaseModel):
    model_config = ConfigDict(extra="forbid")

    id: str
    name: str
    address: str


class SessionUserOut(BaseModel):
    model_config = ConfigDict(extra="forbid")

    username: str
    role: Literal["branch", "admin"]
    branch_id: str | None
    branch: BranchOut | None


class LoginOut(BaseModel):
    model_config = ConfigDict(extra="forbid")

    token: str
    expires_at: datetime
    user: SessionUserOut

    @field_serializer("expires_at", when_used="json")
    def _serialize_expires_at(self, value: datetime) -> str:
        if value.tzinfo is None:
            value = value.replace(tzinfo=UTC)
        return value.astimezone(UTC).strftime("%Y-%m-%dT%H:%M:%SZ")


class LogoutOut(BaseModel):
    model_config = ConfigDict(extra="forbid")

    status: Literal["ok"] = "ok"
