"""FastAPI Users setup: SQLAlchemy user table, JWT auth backend, and routers.

Include the routers in your FastAPI app:

    from app.users import auth_router, register_router, fastapi_users
    app.include_router(auth_router, prefix="/auth/jwt", tags=["auth"])
    app.include_router(register_router, prefix="/auth", tags=["auth"])
"""

from datetime import datetime
import os
import uuid
from collections.abc import AsyncGenerator
from pathlib import Path
from typing import Any
from urllib.parse import parse_qsl, urlencode, urlparse, urlunparse

from dotenv import load_dotenv
from fastapi import Depends, HTTPException, Request, status
from fastapi_users import BaseUserManager, FastAPIUsers, UUIDIDMixin, exceptions, schemas
from fastapi_users.authentication import (
    AuthenticationBackend,
    BearerTransport,
    JWTStrategy,
)
from fastapi_users.db import SQLAlchemyBaseUserTableUUID, SQLAlchemyUserDatabase
from sqlalchemy import DateTime, String, func, select, text
from sqlalchemy.dialects.postgresql import UUID as PG_UUID
from sqlalchemy.ext.asyncio import AsyncSession, async_sessionmaker, create_async_engine
from sqlalchemy.orm import DeclarativeBase, Mapped, mapped_column

_SERVER_DIR = Path(__file__).resolve().parents[2]
_ROOT_DIR = _SERVER_DIR.parents[1]
load_dotenv(_SERVER_DIR / ".env")
load_dotenv(_ROOT_DIR / ".env")


def _get_async_database_config() -> tuple[str, dict[str, Any]]:
    """Resolve the database URL from .env and adapt it for SQLAlchemy + asyncpg."""
    raw_url = (
        os.getenv("USERS_DATABASE_URL")
        or os.getenv("DATABASE_URL")
        or os.getenv("DATABASE")
    )
    if not raw_url:
        raise RuntimeError(
            "Database URL not configured. Set USERS_DATABASE_URL, DATABASE_URL, or DATABASE in .env."
        )

    url = raw_url.strip()
    if url.startswith("postgres://"):
        url = "postgresql+asyncpg://" + url[len("postgres://") :]
    elif url.startswith("postgresql://"):
        url = "postgresql+asyncpg://" + url[len("postgresql://") :]
    elif url.startswith("postgresql+psycopg://"):
        url = "postgresql+asyncpg://" + url[len("postgresql+psycopg://") :]

    connect_args: dict[str, Any] = {}
    if url.startswith("postgresql+asyncpg://"):
        parsed = urlparse(url)
        query_params = parse_qsl(parsed.query, keep_blank_values=True)
        filtered_params: list[tuple[str, str]] = []
        for key, value in query_params:
            if key == "sslmode":
                if value in {"require", "verify-ca", "verify-full"}:
                    connect_args["ssl"] = "require"
            elif key == "channel_binding":
                # asyncpg does not accept channel_binding as a connect() kwarg
                continue
            else:
                filtered_params.append((key, value))
        url = urlunparse(parsed._replace(query=urlencode(filtered_params)))

    return url, connect_args


AUTH_SECRET = os.getenv("AUTH_SECRET", "change-me-to-a-real-secret")
USERS_DATABASE_URL, _CONNECT_ARGS = _get_async_database_config()


class Base(DeclarativeBase):
    """Declarative base for auth tables."""


class User(SQLAlchemyBaseUserTableUUID, Base):
    """User table managed by FastAPI Users with KYC verification metadata."""

    kyc_session_id: Mapped[str | None] = mapped_column(String(128), unique=True, nullable=True)
    full_name: Mapped[str | None] = mapped_column(String(200), nullable=True)
    document_type: Mapped[str | None] = mapped_column(String(64), nullable=True)


class VerificationSession(Base):
    """Identity verification (Didit.me / sandbox) session state."""

    __tablename__ = "verification_sessions"

    id: Mapped[uuid.UUID] = mapped_column(
        PG_UUID(as_uuid=True), primary_key=True, default=uuid.uuid4
    )
    provider: Mapped[str] = mapped_column(String(32), default="sandbox")
    provider_session_id: Mapped[str] = mapped_column(String(128), unique=True, index=True)
    status: Mapped[str] = mapped_column(String(32), default="Not Started")
    verification_url: Mapped[str] = mapped_column(String(512))
    email: Mapped[str | None] = mapped_column(String(320), nullable=True)
    full_name: Mapped[str | None] = mapped_column(String(200), nullable=True)
    document_type: Mapped[str | None] = mapped_column(String(64), nullable=True)
    document_number_last4: Mapped[str | None] = mapped_column(String(16), nullable=True)
    country_code: Mapped[str] = mapped_column(String(8), default="ET")
    consumed_by_user_id: Mapped[uuid.UUID | None] = mapped_column(
        PG_UUID(as_uuid=True), nullable=True
    )
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), server_default=func.now()
    )
    updated_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), server_default=func.now(), onupdate=func.now()
    )


class UserRead(schemas.BaseUser[uuid.UUID]):
    """User read schema."""

    kyc_session_id: str | None = None
    full_name: str | None = None
    document_type: str | None = None


class UserCreate(schemas.BaseUserCreate):
    """User registration schema requiring an approved KYC verification session."""

    verification_session_id: uuid.UUID


engine = create_async_engine(USERS_DATABASE_URL, connect_args=_CONNECT_ARGS)
session_maker = async_sessionmaker(engine, expire_on_commit=False)


async def get_session() -> AsyncGenerator[AsyncSession, None]:
    """Yield an async session."""
    async with session_maker() as session:
        yield session


async def get_user_db(session: AsyncSession = Depends(get_session)):
    """Yield the FastAPI Users database adapter."""
    yield SQLAlchemyUserDatabase(session, User)


async def ensure_auth_schema() -> None:
    """Create auth/KYC tables and ensure new KYC columns exist on existing user tables."""
    async with engine.begin() as conn:
        await conn.run_sync(Base.metadata.create_all)
        await conn.execute(
            text('ALTER TABLE "user" ADD COLUMN IF NOT EXISTS kyc_session_id VARCHAR(128)')
        )
        await conn.execute(
            text('ALTER TABLE "user" ADD COLUMN IF NOT EXISTS full_name VARCHAR(200)')
        )
        await conn.execute(
            text('ALTER TABLE "user" ADD COLUMN IF NOT EXISTS document_type VARCHAR(64)')
        )
        await conn.execute(
            text(
                "ALTER TABLE verification_sessions ADD COLUMN IF NOT EXISTS email VARCHAR(320)"
            )
        )


class UserManager(UUIDIDMixin, BaseUserManager[User, uuid.UUID]):
    """User manager with shared secrets and KYC verification enforcement."""

    reset_password_token_secret = AUTH_SECRET
    verification_token_secret = AUTH_SECRET

    async def create(
        self,
        user_create: UserCreate,
        safe: bool = False,
        request: Request | None = None,
    ) -> User:
        """Create a user only after verifying an approved, unconsumed KYC session."""
        await self.validate_password(user_create.password, user_create)

        existing_user = await self.user_db.get_by_email(user_create.email)
        if existing_user is not None:
            raise exceptions.UserAlreadyExists()

        session: AsyncSession = self.user_db.session
        result = await session.execute(
            select(VerificationSession).where(
                VerificationSession.id == user_create.verification_session_id
            )
        )
        kyc_session = result.scalar_one_or_none()
        if kyc_session is None:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="KYC_SESSION_NOT_FOUND",
            )
        if kyc_session.status != "Approved":
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="KYC_NOT_APPROVED",
            )
        if kyc_session.consumed_by_user_id is not None:
            raise HTTPException(
                status_code=status.HTTP_409_CONFLICT,
                detail="KYC_SESSION_ALREADY_USED",
            )
        if (
            kyc_session.email
            and user_create.email.strip().lower() != kyc_session.email.strip().lower()
        ):
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="KYC_EMAIL_MISMATCH",
            )

        user_dict = (
            user_create.create_update_dict()
            if safe
            else user_create.create_update_dict_superuser()
        )
        user_dict.pop("verification_session_id", None)
        password = user_dict.pop("password")
        user_dict["hashed_password"] = self.password_helper.hash(password)
        user_dict["is_verified"] = True
        user_dict["kyc_session_id"] = str(kyc_session.id)
        user_dict["full_name"] = kyc_session.full_name
        user_dict["document_type"] = kyc_session.document_type

        created_user = await self.user_db.create(user_dict)
        kyc_session.consumed_by_user_id = created_user.id
        await session.commit()

        await self.on_after_register(created_user, request)
        return created_user


async def get_user_manager(user_db=Depends(get_user_db)):
    """Yield the user manager."""
    yield UserManager(user_db)


bearer_transport = BearerTransport(tokenUrl="auth/jwt/login")


def get_jwt_strategy() -> JWTStrategy:
    """JWT strategy with a one-hour lifetime."""
    return JWTStrategy(secret=AUTH_SECRET, lifetime_seconds=3600)


auth_backend = AuthenticationBackend(
    name="jwt",
    transport=bearer_transport,
    get_strategy=get_jwt_strategy,
)

fastapi_users = FastAPIUsers[User, uuid.UUID](get_user_manager, [auth_backend])

auth_router = fastapi_users.get_auth_router(auth_backend)
register_router = fastapi_users.get_register_router(UserRead, UserCreate)
current_active_user = fastapi_users.current_user(active=True)
