"""Didit.me-compatible identity verification (KYC) endpoints and webhook handler."""

import hashlib
import hmac
import json
import os
import time
import uuid
from typing import Literal

import httpx
from fastapi import APIRouter, Depends, HTTPException, Request, status
from pydantic import BaseModel, EmailStr, Field
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.users import VerificationSession, get_session

router = APIRouter(tags=["kyc"])

DIDIT_API_BASE = os.getenv("DIDIT_API_BASE", "https://verification.didit.me/v3")


class KycSessionCreateRequest(BaseModel):
    """Optional callback override when initiating a verification session."""

    callback_url: str | None = None


class KycSessionResponse(BaseModel):
    """Public representation of a KYC verification session."""

    id: uuid.UUID
    provider: str
    status: str
    verification_url: str
    email: str | None = None
    full_name: str | None = None
    document_type: str | None = None
    document_number_last4: str | None = None
    country_code: str = "ET"


class SandboxVerificationSubmit(BaseModel):
    """Payload submitted by the built-in Didit-style verification flow in sandbox mode."""

    email: EmailStr
    full_name: str = Field(..., min_length=2, max_length=200)
    document_type: Literal["national_id", "passport", "drivers_license"]
    document_number: str = Field(..., min_length=4, max_length=64)
    country_code: str = Field(default="ET", min_length=2, max_length=8)
    liveness_passed: bool = True


def _serialize_session(record: VerificationSession) -> KycSessionResponse:
    return KycSessionResponse(
        id=record.id,
        provider=record.provider,
        status=record.status,
        verification_url=record.verification_url,
        email=record.email,
        full_name=record.full_name,
        document_type=record.document_type,
        document_number_last4=record.document_number_last4,
        country_code=record.country_code,
    )


def _get_frontend_origin() -> str:
    return (os.getenv("CORS_ORIGIN") or "http://localhost:3001").rstrip("/")


@router.post("/api/kyc/sessions", response_model=KycSessionResponse, status_code=201)
async def create_kyc_session(
    payload: KycSessionCreateRequest | None = None,
    db: AsyncSession = Depends(get_session),
):
    """Create a Didit.me verification session (or sandbox session when keys are unset)."""
    session_id = uuid.uuid4()
    didit_api_key = os.getenv("DIDIT_API_KEY", "").strip()
    didit_workflow_id = os.getenv("DIDIT_WORKFLOW_ID", "").strip()
    frontend_origin = _get_frontend_origin()
    callback_url = (
        payload.callback_url
        if payload and payload.callback_url
        else f"{frontend_origin}/register?kyc_session_id={session_id}"
    )

    if didit_api_key and didit_workflow_id:
        async with httpx.AsyncClient(timeout=15.0) as client:
            resp = await client.post(
                f"{DIDIT_API_BASE.rstrip('/')}/session/",
                headers={"x-api-key": didit_api_key, "Content-Type": "application/json"},
                json={
                    "workflow_id": didit_workflow_id,
                    "callback": callback_url,
                    "vendor_data": str(session_id),
                },
            )
        if resp.status_code >= 400:
            raise HTTPException(
                status_code=status.HTTP_502_BAD_GATEWAY,
                detail="Failed to create Didit verification session",
            )
        data = resp.json()
        provider = "didit"
        provider_session_id = str(data.get("session_id") or session_id)
        verification_url = str(data.get("url") or callback_url)
        initial_status = str(data.get("status") or "Not Started")
    else:
        provider = "sandbox"
        provider_session_id = f"sandbox_{session_id}"
        verification_url = f"{frontend_origin}/verify/{session_id}"
        initial_status = "Not Started"

    record = VerificationSession(
        id=session_id,
        provider=provider,
        provider_session_id=provider_session_id,
        status=initial_status,
        verification_url=verification_url,
    )
    db.add(record)
    await db.commit()
    await db.refresh(record)
    return _serialize_session(record)


@router.get("/api/kyc/sessions/{session_id}", response_model=KycSessionResponse)
async def get_kyc_session(
    session_id: uuid.UUID,
    db: AsyncSession = Depends(get_session),
):
    """Fetch the current status and verified attributes of a KYC session."""
    result = await db.execute(
        select(VerificationSession).where(VerificationSession.id == session_id)
    )
    record = result.scalar_one_or_none()
    if record is None:
        raise HTTPException(status_code=404, detail="KYC session not found")
    return _serialize_session(record)


@router.post("/api/kyc/sessions/{session_id}/complete", response_model=KycSessionResponse)
async def complete_sandbox_kyc_session(
    session_id: uuid.UUID,
    payload: SandboxVerificationSubmit,
    db: AsyncSession = Depends(get_session),
):
    """Complete a sandbox Didit-style verification flow with document + liveness check."""
    result = await db.execute(
        select(VerificationSession).where(VerificationSession.id == session_id)
    )
    record = result.scalar_one_or_none()
    if record is None:
        raise HTTPException(status_code=404, detail="KYC session not found")
    if record.provider != "sandbox":
        raise HTTPException(
            status_code=400,
            detail="Live Didit sessions must be completed via Didit hosted verification",
        )
    if record.consumed_by_user_id is not None:
        raise HTTPException(status_code=409, detail="KYC session already used")

    cleaned_doc = payload.document_number.strip()
    record.email = payload.email.strip().lower()
    record.full_name = payload.full_name.strip()
    record.document_type = payload.document_type
    record.document_number_last4 = cleaned_doc[-4:] if len(cleaned_doc) >= 4 else cleaned_doc
    record.country_code = payload.country_code.upper()
    record.status = "Approved" if payload.liveness_passed else "Declined"

    await db.commit()
    await db.refresh(record)
    return _serialize_session(record)


def _verify_didit_signature(raw_body: bytes, request: Request, secret: str) -> bool:
    """Verify Didit webhook HMAC-SHA256 signature and timestamp freshness."""
    timestamp_hdr = request.headers.get("X-Timestamp")
    if timestamp_hdr:
        try:
            ts = int(timestamp_hdr)
            if abs(time.time() - ts) > 300:
                return False
        except ValueError:
            return False

    signature_v2 = request.headers.get("X-Signature-V2")
    signature_simple = request.headers.get("X-Signature-Simple")
    provided = signature_v2 or signature_simple
    if not provided:
        return False

    expected = hmac.new(secret.encode("utf-8"), raw_body, hashlib.sha256).hexdigest()
    return hmac.compare_digest(expected, provided)


@router.post("/api/webhooks/didit")
async def didit_webhook(
    request: Request,
    db: AsyncSession = Depends(get_session),
):
    """Handle Didit.me status.updated webhook events idempotently."""
    raw_body = await request.body()
    webhook_secret = os.getenv("DIDIT_WEBHOOK_SECRET", "").strip()
    if webhook_secret and not _verify_didit_signature(raw_body, request, webhook_secret):
        raise HTTPException(status_code=401, detail="Invalid Didit webhook signature")

    try:
        event = json.loads(raw_body.decode("utf-8"))
    except (UnicodeDecodeError, json.JSONDecodeError) as exc:
        raise HTTPException(status_code=400, detail="Invalid JSON payload") from exc

    provider_session_id = str(event.get("session_id") or "")
    vendor_data = event.get("vendor_data")
    new_status = event.get("status")

    record: VerificationSession | None = None
    if vendor_data:
        try:
            vendor_uuid = uuid.UUID(str(vendor_data))
            res = await db.execute(
                select(VerificationSession).where(VerificationSession.id == vendor_uuid)
            )
            record = res.scalar_one_or_none()
        except ValueError:
            record = None

    if record is None and provider_session_id:
        res = await db.execute(
            select(VerificationSession).where(
                VerificationSession.provider_session_id == provider_session_id
            )
        )
        record = res.scalar_one_or_none()

    if record is None:
        return {"received": True, "matched": False}

    if isinstance(new_status, str) and new_status:
        record.status = new_status

    decision = event.get("decision")
    if isinstance(decision, dict):
        id_verif = decision.get("id_verification")
        if isinstance(id_verif, dict):
            full_name = id_verif.get("full_name")
            doc_type = id_verif.get("document_type")
            doc_num = id_verif.get("document_number")
            if isinstance(full_name, str) and full_name:
                record.full_name = full_name
            if isinstance(doc_type, str) and doc_type:
                record.document_type = doc_type
            if isinstance(doc_num, str) and doc_num:
                record.document_number_last4 = doc_num[-4:]

    await db.commit()
    return {"received": True, "matched": True, "status": record.status}
