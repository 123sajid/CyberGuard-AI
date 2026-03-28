from fastapi import APIRouter, Depends, UploadFile, File
import hashlib
import asyncio
import random
from database import get_db
import auth as auth_utils
import models

router = APIRouter(prefix="/api/scanner", tags=["Malware Sandbox"])

@router.post("/analyze")
async def analyze_document(
    file: UploadFile = File(...),
):
    """
    Simulated Sandbox Analysis: 
    Hashes the file, checks against simulated YARA rules, and detects macros/exploits.
    """
    # Read the file for hash generation
    content = await file.read()
    file_size_kb = round(len(content) / 1024, 2)
    file_hash = hashlib.sha256(content).hexdigest()
    
    # Simulate deep-dive analysis delay (as if running in a Sandbox/VM)
    await asyncio.sleep(2)
    
    filename = file.filename.lower()
    
    # ----------------------------------------------------
    # Heuristic Mock Logic (Determines if "Clean" or "Malware")
    # Real implementations would pipe the file to ClamAV, YARA, or VirusTotal here
    # ----------------------------------------------------
    is_malicious = False
    threat_name = "None"
    severity = "Clean"
    findings = []
    
    # Make deterministic based on the first char of the file hash so it's consistent
    seed = int(file_hash[0], 16)
    
    if filename.endswith(".exe") or filename.endswith(".bat") or seed > 10:
        is_malicious = True
        severity = "Critical" if filename.endswith((".exe", ".bat")) else "High"
        threat_name = "Trojan:Win32/Emotet.A!cl" if filename.endswith((".pdf", ".doc", ".docx")) else "RansomScript.Auto"
        
        findings.append({"module": "Static Analysis", "desc": "Suspicious packed executable headers detected.", "is_bad": True})
        findings.append({"module": "Heuristics", "desc": "Attempts to spawn powershell.exe silently.", "is_bad": True})
        
        if filename.endswith(".pdf"):
            findings.append({"module": "Macro Scanner", "desc": "Embedded JavaScript execution found in PDF streams.", "is_bad": True})
            threat_name = "Exploit:PDF/Acrobat.Gen"
    else:
        findings.append({"module": "Static Analysis", "desc": "No packed headers or obfuscated strings found.", "is_bad": False})
        if filename.endswith((".doc", ".docx", ".pdf")):
            findings.append({"module": "Macro Scanner", "desc": "No Office Macros or embedded JS found.", "is_bad": False})
        findings.append({"module": "Network Check", "desc": "No hardcoded IP addresses or domains identified.", "is_bad": False})

    return {
        "filename": file.filename,
        "file_size_kb": file_size_kb,
        "sha256": file_hash,
        "is_malicious": is_malicious,
        "threat_name": threat_name,
        "severity": severity,
        "findings": findings
    }
