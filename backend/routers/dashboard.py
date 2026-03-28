from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session
from database import get_db
import models
import auth as auth_utils
from services.risk_engine import get_dashboard_stats

router = APIRouter(prefix="/api/dashboard", tags=["Dashboard"])


@router.get("/stats")
def get_stats(
    db: Session = Depends(get_db),
    current_user: models.User = Depends(auth_utils.get_current_user),
):
    """Return aggregated dashboard KPIs for the current tenant."""
    return get_dashboard_stats(db, current_user.tenant_id)


@router.get("/network-graph")
def get_network_graph(
    db: Session = Depends(get_db),
    current_user: models.User = Depends(auth_utils.get_current_user),
):
    """Generate a dynamic network attack graph mapping based on active logs."""
    logs = db.query(models.LogEntry).filter(
        models.LogEntry.tenant_id == current_user.tenant_id,
        models.LogEntry.analyzed == True
    ).all()

    # Pre-defined internal architecture map
    nodes = {
        "Internet": {"id": "Internet", "group": 1, "size": 30, "color": "#1e293b", "name": "Public Internet"},
        "Firewall": {"id": "Firewall", "group": 2, "size": 25, "color": "#3b82f6", "name": "Perimeter Firewall"},
        "DMZ_Web": {"id": "DMZ_Web", "group": 3, "size": 20, "color": "#6366f1", "name": "Public Web Server"},
        "Auth_Server": {"id": "Auth_Server", "group": 3, "size": 20, "color": "#6366f1", "name": "IAM Authentication"},
        "Internal_DB": {"id": "Internal_DB", "group": 4, "size": 25, "color": "#10b981", "name": "Core Database (PII)"},
        "File_Share": {"id": "File_Share", "group": 4, "size": 20, "color": "#10b981", "name": "Employee File Share"}
    }
    
    links = [
        {"source": "Internet", "target": "Firewall", "value": 1, "color": "rgba(100, 116, 139, 0.4)"},
        {"source": "Firewall", "target": "DMZ_Web", "value": 2, "color": "rgba(99, 102, 241, 0.4)"},
        {"source": "Firewall", "target": "Auth_Server", "value": 2, "color": "rgba(99, 102, 241, 0.4)"},
        {"source": "DMZ_Web", "target": "Internal_DB", "value": 3, "color": "rgba(16, 185, 129, 0.4)"},
        {"source": "Auth_Server", "target": "File_Share", "value": 3, "color": "rgba(16, 185, 129, 0.4)"},
        {"source": "Auth_Server", "target": "Internal_DB", "value": 3, "color": "rgba(16, 185, 129, 0.4)"},
    ]

    # Map threats dynamically creating attacker nodes
    for log in logs:
        attacker_id = f"Attacker_{log.id}"
        severity_color = "#f43f5e" if log.severity == "Critical" else ("#f59e0b" if log.severity == "High" else "#eab308")
        
        # Add attacker node
        nodes[attacker_id] = {
            "id": attacker_id, 
            "group": 5, 
            "size": 15, 
            "color": severity_color,
            "name": f"Threat: {log.threat_type}"
        }
        
        # Determine target based on threat type
        t_type = str(log.threat_type).lower()
        if "sql" in t_type or "data" in t_type:
            target = "Internal_DB"
            # Show lateral movement bypass
            links.append({"source": attacker_id, "target": "DMZ_Web", "value": 1, "color": severity_color, "isThreat": True})
            links.append({"source": "DMZ_Web", "target": target, "value": 4, "color": severity_color, "isThreat": True})
        elif "brute force" in t_type or "phish" in t_type or "privilege" in t_type:
            target = "Auth_Server"
            links.append({"source": attacker_id, "target": "Internet", "value": 1, "color": severity_color, "isThreat": True})
            links.append({"source": "Internet", "target": target, "value": 4, "color": severity_color, "isThreat": True})
        elif "ransomware" in t_type or "malware" in t_type:
            target = "File_Share"
            links.append({"source": attacker_id, "target": "Internet", "value": 1, "color": severity_color, "isThreat": True})
            links.append({"source": "Internet", "target": target, "value": 5, "color": severity_color, "isThreat": True})
        else:
            target = "Firewall"
            links.append({"source": attacker_id, "target": target, "value": 1, "color": severity_color, "isThreat": True})

        # Mark compromised internal nodes red if critical and NOT mitigated
        if log.severity in ["High", "Critical"] and not getattr(log, "is_mitigated", False):
            nodes[target]["color"] = "#ef4444"
            nodes[target]["isCompromised"] = True

    return {
        "nodes": list(nodes.values()),
        "links": links
    }

@router.get("/health")
def health():
    return {"status": "ok", "service": "CyberGuard AI"}
