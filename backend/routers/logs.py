import json
import csv
import io
import asyncio
from typing import Optional, List
from fastapi import APIRouter, Depends, HTTPException, UploadFile, File, BackgroundTasks, Query
from sqlalchemy.orm import Session
from pydantic import BaseModel
from database import get_db
import models
import auth as auth_utils
from services.ai_service import analyze_log
from services.risk_engine import calculate_risk_score

router = APIRouter(prefix="/api/logs", tags=["Log Ingestion & Analysis"])


class LogAnalysisOut(BaseModel):
    id: int
    raw_log: str
    source_type: str
    threat_summary: Optional[str]
    threat_type: Optional[str]
    severity: Optional[str]
    risk_score: Optional[float]
    recommended_action: Optional[str]
    mitre_technique: Optional[str]
    analyzed: bool
    is_mitigated: bool
    created_at: str

    class Config:
        from_attributes = True


class SingleLogRequest(BaseModel):
    raw_log: str
    source_type: str = "manual"


async def _analyze_and_save(entry_id: int, raw_log: str, db: Session):
    """Background task: AI analysis + risk scoring → update DB."""
    entry = db.query(models.LogEntry).filter(models.LogEntry.id == entry_id).first()
    if not entry:
        return
    try:
        result = await analyze_log(raw_log)
        ai_score = result.get("risk_score")
        final_score = calculate_risk_score(
            severity=result.get("severity", "Low"),
            threat_type=result.get("threat_type", "Unknown"),
            raw_log=raw_log,
            ai_score=ai_score,
            tenant_id=entry.tenant_id,
            db=db,
        )
        entry.threat_summary = result.get("threat_summary")
        entry.threat_type = result.get("threat_type")
        entry.severity = result.get("severity", "Low")
        entry.risk_score = final_score
        entry.recommended_action = result.get("recommended_action")
        entry.mitre_technique = result.get("mitre_technique")
        entry.analyzed = True
        db.commit()
    except Exception as e:
        entry.threat_summary = f"Analysis failed: {str(e)}"
        entry.analyzed = True
        db.commit()


@router.post("/analyze", response_model=LogAnalysisOut)
async def analyze_single_log(
    payload: SingleLogRequest,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(auth_utils.get_current_user),
):
    """Analyze a single raw log entry synchronously."""
    entry = models.LogEntry(
        tenant_id=current_user.tenant_id,
        raw_log=payload.raw_log,
        source_type=payload.source_type,
    )
    db.add(entry)
    db.commit()
    db.refresh(entry)

    # Run analysis synchronously for immediate response
    result = await analyze_log(payload.raw_log)
    ai_score = result.get("risk_score")
    final_score = calculate_risk_score(
        severity=result.get("severity", "Low"),
        threat_type=result.get("threat_type", "Unknown"),
        raw_log=payload.raw_log,
        ai_score=ai_score,
        tenant_id=current_user.tenant_id,
        db=db,
    )
    entry.threat_summary = result.get("threat_summary")
    entry.threat_type = result.get("threat_type")
    entry.severity = result.get("severity", "Low")
    entry.risk_score = final_score
    entry.recommended_action = result.get("recommended_action")
    entry.mitre_technique = result.get("mitre_technique")
    entry.analyzed = True
    db.commit()
    db.refresh(entry)

    return _entry_to_out(entry)


@router.post("/upload")
async def upload_log_file(
    background_tasks: BackgroundTasks,
    file: UploadFile = File(...),
    source_type: str = "file_upload",
    db: Session = Depends(get_db),
    current_user: models.User = Depends(auth_utils.get_current_user),
):
    """Upload CSV or JSON file. Entries are analyzed in background."""
    content = await file.read()
    text = content.decode("utf-8", errors="ignore")

    raw_logs: List[str] = []

    filename = file.filename.lower()
    if filename.endswith(".json"):
        try:
            data = json.loads(text)
            if isinstance(data, list):
                raw_logs = [json.dumps(item) for item in data]
            else:
                raw_logs = [text]
        except json.JSONDecodeError:
            # Try NDJSON
            raw_logs = [line.strip() for line in text.splitlines() if line.strip()]
    elif filename.endswith(".csv"):
        reader = csv.DictReader(io.StringIO(text))
        for row in reader:
            raw_logs.append(json.dumps(row))
    else:
        # Plain text, one log per line
        raw_logs = [line.strip() for line in text.splitlines() if line.strip()]

    if not raw_logs:
        raise HTTPException(status_code=400, detail="No log entries found in file")

    # Limit to 100 per upload for POC
    raw_logs = raw_logs[:100]

    created_ids = []
    for raw in raw_logs:
        entry = models.LogEntry(
            tenant_id=current_user.tenant_id,
            raw_log=raw,
            source_type=source_type,
            filename=file.filename,
        )
        db.add(entry)
        db.flush()
        created_ids.append(entry.id)

    db.commit()

    # Kick off background analysis for each entry
    for entry_id, raw in zip(created_ids, raw_logs):
        background_tasks.add_task(_analyze_and_save, entry_id, raw, db)

    return {
        "message": f"Uploaded {len(created_ids)} log entries. Analysis running in background.",
        "entry_ids": created_ids,
    }


@router.get("/", response_model=List[LogAnalysisOut])
def list_logs(
    skip: int = Query(0, ge=0),
    limit: int = Query(20, le=100),
    severity: Optional[str] = None,
    threat_type: Optional[str] = None,
    analyzed: Optional[bool] = None,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(auth_utils.get_current_user),
):
    """List all logs for the current tenant with optional filters."""
    q = db.query(models.LogEntry).filter(models.LogEntry.tenant_id == current_user.tenant_id)
    if severity:
        q = q.filter(models.LogEntry.severity == severity)
    if threat_type:
        q = q.filter(models.LogEntry.threat_type == threat_type)
    if analyzed is not None:
        q = q.filter(models.LogEntry.analyzed == analyzed)
    logs = q.order_by(models.LogEntry.created_at.desc()).offset(skip).limit(limit).all()
    return [_entry_to_out(l) for l in logs]


@router.get("/{log_id}", response_model=LogAnalysisOut)
def get_log(
    log_id: int,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(auth_utils.get_current_user),
):
    """Get a single log entry by ID."""
    entry = (
        db.query(models.LogEntry)
        .filter(models.LogEntry.id == log_id, models.LogEntry.tenant_id == current_user.tenant_id)
        .first()
    )
    if not entry:
        raise HTTPException(status_code=404, detail="Log not found")
    return _entry_to_out(entry)


@router.post("/{log_id}/mitigate")
def mitigate_log(
    log_id: int,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(auth_utils.get_current_user),
):
    """SOAR action: Mark a log entry as mitigated."""
    entry = (
        db.query(models.LogEntry)
        .filter(models.LogEntry.id == log_id, models.LogEntry.tenant_id == current_user.tenant_id)
        .first()
    )
    if not entry:
        raise HTTPException(status_code=404, detail="Log not found")
    
    entry.is_mitigated = True
    db.commit()
    return {"status": "success", "message": "Threat mitigated successfully."}


def _entry_to_out(entry: models.LogEntry) -> dict:
    return {
        "id": entry.id,
        "raw_log": entry.raw_log,
        "source_type": entry.source_type or "unknown",
        "threat_summary": entry.threat_summary,
        "threat_type": entry.threat_type,
        "severity": entry.severity,
        "risk_score": entry.risk_score,
        "recommended_action": entry.recommended_action,
        "mitre_technique": entry.mitre_technique,
        "analyzed": entry.analyzed,
        "is_mitigated": getattr(entry, "is_mitigated", False),
        "created_at": entry.created_at.isoformat() if entry.created_at else "",
    }
