"""
Risk Scoring Engine
===================
Implements CVSS-like dynamic risk scoring based on:
- AI-detected severity
- Threat type weights
- Historical attack patterns (frequency)
- Asset criticality multipliers
"""

from sqlalchemy.orm import Session
import models
from datetime import datetime, timedelta

# Base scores per severity tier
SEVERITY_BASE_SCORES = {
    "Low": 20,
    "Medium": 45,
    "High": 72,
    "Critical": 92,
}

# Threat type multipliers (0.5 - 1.5)
THREAT_MULTIPLIERS = {
    "Ransomware":              1.5,
    "Data Exfiltration":       1.45,
    "Privilege Escalation":    1.4,
    "Lateral Movement":        1.35,
    "Malware":                 1.3,
    "Command Injection":       1.25,
    "SQL Injection":           1.2,
    "Credential Stuffing":     1.15,
    "Brute Force":             1.1,
    "Phishing":                1.1,
    "DDoS":                    1.05,
    "Reconnaissance":          0.9,
    "XSS":                     0.85,
    "Unknown":                 1.0,
}

# Asset criticality: certain keywords in log = high-value target
ASSET_KEYWORDS = {
    "critical": 1.4,
    "domain controller": 1.5,
    "admin": 1.3,
    "root": 1.35,
    "database": 1.3,
    "production": 1.25,
    "finance": 1.4,
    "hr": 1.2,
    "vpn": 1.15,
    "cloud": 1.1,
}


def calculate_risk_score(
    severity: str,
    threat_type: str,
    raw_log: str,
    ai_score: float = None,
    tenant_id: int = None,
    db: Session = None,
) -> float:
    """
    Compute a dynamic risk score (0-100) blending:
    1. AI-provided score (if available)
    2. Rule-based CVSS-like calculation
    3. Historical frequency boost
    4. Asset criticality multiplier
    """

    # Start with severity base
    base = SEVERITY_BASE_SCORES.get(severity, 30)

    # Apply threat type multiplier
    multiplier = THREAT_MULTIPLIERS.get(threat_type, 1.0)
    rule_score = min(base * multiplier, 100)

    # If AI gave us a score, blend 60% AI / 40% rule-based
    if ai_score is not None and 0 <= ai_score <= 100:
        blended = (ai_score * 0.60) + (rule_score * 0.40)
    else:
        blended = rule_score

    # Asset criticality boost
    log_lower = raw_log.lower()
    for keyword, boost in ASSET_KEYWORDS.items():
        if keyword in log_lower:
            blended = min(blended * boost, 100)
            break  # apply only the highest matched

    # Historical frequency boost: if same threat_type appeared recently
    if db and tenant_id:
        frequency_boost = _get_frequency_boost(db, tenant_id, threat_type)
        blended = min(blended + frequency_boost, 100)

    return round(blended, 1)


def _get_frequency_boost(db: Session, tenant_id: int, threat_type: str) -> float:
    """Add up to +8 points if same threat type spiked in last 24h."""
    cutoff = datetime.utcnow() - timedelta(hours=24)
    count = (
        db.query(models.LogEntry)
        .filter(
            models.LogEntry.tenant_id == tenant_id,
            models.LogEntry.threat_type == threat_type,
            models.LogEntry.created_at >= cutoff,
        )
        .count()
    )
    if count >= 10:
        return 8.0
    elif count >= 5:
        return 5.0
    elif count >= 2:
        return 2.0
    return 0.0


def score_to_severity(score: float) -> str:
    """Convert numeric score back to severity label."""
    if score >= 80:
        return "Critical"
    elif score >= 60:
        return "High"
    elif score >= 35:
        return "Medium"
    return "Low"


def get_dashboard_stats(db: Session, tenant_id: int) -> dict:
    """Aggregate dashboard KPIs for a tenant."""
    all_logs = db.query(models.LogEntry).filter(
        models.LogEntry.tenant_id == tenant_id,
        models.LogEntry.analyzed == True
    ).all()

    total = len(all_logs)
    if total == 0:
        return {
            "total_alerts": 0,
            "critical": 0,
            "high": 0,
            "medium": 0,
            "low": 0,
            "avg_risk_score": 0,
            "top_threat_types": [],
            "recent_critical": [],
            "trend": []
        }

    severity_counts = {"Critical": 0, "High": 0, "Medium": 0, "Low": 0}
    threat_counter = {}
    scores = []

    for log in all_logs:
        sev = log.severity or "Low"
        if sev in severity_counts:
            severity_counts[sev] += 1
        tt = log.threat_type or "Unknown"
        threat_counter[tt] = threat_counter.get(tt, 0) + 1
        if log.risk_score:
            scores.append(log.risk_score)

    top_threats = sorted(threat_counter.items(), key=lambda x: -x[1])[:5]

    recent_critical = (
        db.query(models.LogEntry)
        .filter(
            models.LogEntry.tenant_id == tenant_id,
            models.LogEntry.severity.in_(["Critical", "High"]),
        )
        .order_by(models.LogEntry.created_at.desc())
        .limit(5)
        .all()
    )

    # 7-day trend
    trend = []
    for i in range(6, -1, -1):
        day = datetime.utcnow() - timedelta(days=i)
        day_start = day.replace(hour=0, minute=0, second=0)
        day_end = day.replace(hour=23, minute=59, second=59)
        count = (
            db.query(models.LogEntry)
            .filter(
                models.LogEntry.tenant_id == tenant_id,
                models.LogEntry.created_at >= day_start,
                models.LogEntry.created_at <= day_end,
            )
            .count()
        )
        trend.append({"date": day.strftime("%b %d"), "count": count})

    return {
        "total_alerts": total,
        "critical": severity_counts["Critical"],
        "high": severity_counts["High"],
        "medium": severity_counts["Medium"],
        "low": severity_counts["Low"],
        "avg_risk_score": round(sum(scores) / len(scores), 1) if scores else 0,
        "top_threat_types": [{"type": t, "count": c} for t, c in top_threats],
        "recent_critical": [
            {
                "id": l.id,
                "severity": l.severity,
                "threat_type": l.threat_type,
                "summary": l.threat_summary,
                "created_at": l.created_at.isoformat(),
            }
            for l in recent_critical
        ],
        "trend": trend,
    }
