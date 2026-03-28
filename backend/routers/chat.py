from typing import List, Optional
from fastapi import APIRouter, Depends, HTTPException
from fastapi.responses import StreamingResponse
from sqlalchemy.orm import Session
from pydantic import BaseModel
from database import get_db
import models
import auth as auth_utils
from services.ai_service import chat_with_copilot

router = APIRouter(prefix="/api/chat", tags=["AI Copilot"])


class ChatRequest(BaseModel):
    message: str
    log_id: Optional[int] = None
    history: List[dict] = []   # [{"role": "user"|"assistant", "content": "..."}]


class ChatResponse(BaseModel):
    reply: str
    log_context_used: bool


@router.post("/", response_model=ChatResponse)
async def chat(
    payload: ChatRequest,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(auth_utils.get_current_user),
):
    """Send a message to the AI Copilot. Optionally attach a log for context."""
    log_context = None

    if payload.log_id:
        log_entry = (
            db.query(models.LogEntry)
            .filter(
                models.LogEntry.id == payload.log_id,
                models.LogEntry.tenant_id == current_user.tenant_id,
            )
            .first()
        )
        if log_entry:
            log_context = f"""LOG ENTRY #{log_entry.id}
Source: {log_entry.source_type}
Severity: {log_entry.severity}
Threat Type: {log_entry.threat_type}
Risk Score: {log_entry.risk_score}
Summary: {log_entry.threat_summary}
MITRE: {log_entry.mitre_technique}
Raw Log: {log_entry.raw_log[:1500]}"""

    # Build message history
    messages = list(payload.history)
    messages.append({"role": "user", "content": payload.message})

    reply = await chat_with_copilot(messages, log_context=log_context)

    # Persist chat messages
    if payload.log_id:
        db.add(models.ChatMessage(
            tenant_id=current_user.tenant_id,
            user_id=current_user.id,
            role="user",
            content=payload.message,
            log_entry_id=payload.log_id,
        ))
        db.add(models.ChatMessage(
            tenant_id=current_user.tenant_id,
            user_id=current_user.id,
            role="assistant",
            content=reply,
            log_entry_id=payload.log_id,
        ))
        db.commit()

    return {"reply": reply, "log_context_used": log_context is not None}


@router.get("/history/{log_id}")
def get_chat_history(
    log_id: int,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(auth_utils.get_current_user),
):
    """Retrieve saved chat history for a specific log entry."""
    messages = (
        db.query(models.ChatMessage)
        .filter(
            models.ChatMessage.tenant_id == current_user.tenant_id,
            models.ChatMessage.log_entry_id == log_id,
        )
        .order_by(models.ChatMessage.created_at.asc())
        .all()
    )
    return [
        {
            "role": m.role,
            "content": m.content,
            "created_at": m.created_at.isoformat(),
        }
        for m in messages
    ]
