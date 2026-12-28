"""Usuarios de sucursal y administrador global."""

from datetime import datetime

from sqlalchemy import (
    BigInteger,
    Boolean,
    CheckConstraint,
    DateTime,
    ForeignKey,
    Identity,
    Text,
    func,
)
from sqlalchemy.orm import Mapped, mapped_column

from app.models.catalog import Base


class User(Base):
    __tablename__ = "users"
    __table_args__ = (
        CheckConstraint("role IN ('branch','admin')", name="users_role_valid"),
        CheckConstraint(
            "username = lower(username) AND length(username) BETWEEN 1 AND 40",
            name="users_username_normalized",
        ),
        CheckConstraint(
            "(role = 'branch' AND branch_id IS NOT NULL) OR "
            "(role = 'admin' AND branch_id IS NULL)",
            name="users_branch_role_consistent",
        ),
    )

    id: Mapped[int] = mapped_column(BigInteger, Identity(), primary_key=True)
    username: Mapped[str] = mapped_column(Text, nullable=False, unique=True)
    password_hash: Mapped[str] = mapped_column(Text, nullable=False)
    role: Mapped[str] = mapped_column(Text, nullable=False)
    branch_id: Mapped[str | None] = mapped_column(
        Text, ForeignKey("branches.id", ondelete="RESTRICT"), nullable=True
    )
    active: Mapped[bool] = mapped_column(Boolean, nullable=False, default=True)
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), nullable=False, server_default=func.now()
    )
