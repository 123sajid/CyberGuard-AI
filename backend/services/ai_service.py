"""
AI Service — Ollama Backend
============================
Uses the locally-running Ollama server (https://ollama.com) for all LLM inference.
No external API keys required.

Supported models (must be pulled first):
  ollama pull tinyllama
  ollama pull qwen2.5:0.5b
  ollama pull llama3
  ollama pull mistral
  ollama pull gemma2
  ollama pull phi3
"""

import json
import re
import httpx
from config import settings

OLLAMA_CHAT_URL = f"{settings.OLLAMA_HOST}/api/chat"
OLLAMA_GENERATE_URL = f"{settings.OLLAMA_HOST}/api/generate"

ANALYSIS_PROMPT = """You are CyberGuard AI, an expert cybersecurity analyst with 20+ years of experience.
Analyze the following security log entry and provide a structured threat assessment.

LOG DATA:
{log_data}

You MUST respond with ONLY a valid JSON object — no explanation, no markdown, no extra text.
The JSON must follow this exact structure:
{{
  "threat_summary": "2-3 sentence human-readable explanation of what happened",
  "threat_type": "One of: Brute Force | Phishing | Malware | Ransomware | Data Exfiltration | Insider Threat | DDoS | Reconnaissance | Privilege Escalation | Lateral Movement | Credential Stuffing | SQL Injection | XSS | Command Injection | Unknown",
  "severity": "One of: Low | Medium | High | Critical",
  "risk_score": <integer 0-100>,
  "recommended_action": "Step-by-step remediation instructions",
  "mitre_technique": "MITRE ATT&CK technique ID and name, e.g. T1110 - Brute Force",
  "indicators_of_compromise": ["list", "of", "IOCs"],
  "affected_assets": ["list of affected IPs, users, or systems"],
  "confidence": <integer 0-100>
}}"""

CHAT_SYSTEM = """You are a Cybersecurity Assistant. You only talk about cybersecurity. Keep answers under 3 sentences."""


async def analyze_log(raw_log: str) -> dict:
    """Send a log entry to Ollama and get structured threat analysis."""
    prompt = ANALYSIS_PROMPT.format(log_data=raw_log[:3000])
    try:
        async with httpx.AsyncClient(timeout=60.0) as client:
            response = await client.post(
                OLLAMA_GENERATE_URL,
                json={
                    "model": settings.OLLAMA_MODEL,
                    "prompt": prompt,
                    "stream": False,
                    "format": "json",
                    "options": {"temperature": 0.1, "num_predict": 1024},
                },
            )
            response.raise_for_status()
            data = response.json()
            raw_text = data.get("response", "")
            result = _extract_json(raw_text)
            return result
    except httpx.ConnectError:
        # Ollama not running — fall back to rule-based engine
        return _rule_based_analysis(raw_log)
    except Exception:
        return _rule_based_analysis(raw_log)


async def chat_with_copilot(messages: list, log_context: str = None) -> str:
    """Multi-turn conversation with the Ollama AI Copilot."""
    system_content = CHAT_SYSTEM
    if log_context:
        system_content += f"\n\nCURRENT LOG CONTEXT:\n{log_context[:2000]}"

    ollama_messages = [{"role": "system", "content": system_content}]
    ollama_messages.extend(messages[-10:])  # Keep last 10 turns

    try:
        async with httpx.AsyncClient(timeout=90.0) as client:
            response = await client.post(
                OLLAMA_CHAT_URL,
                json={
                    "model": settings.OLLAMA_MODEL,
                    "messages": ollama_messages,
                    "stream": False,
                    "options": {"temperature": 0.1, "num_predict": 400},
                },
            )
            response.raise_for_status()
            data = response.json()
            return data.get("message", {}).get("content", "Sorry, I could not generate a response.")
    except httpx.ConnectError:
        return (
            "⚠️ **Ollama is not running.** Please start it with `ollama serve` and ensure "
            f"you have pulled the model: `ollama pull {settings.OLLAMA_MODEL}`"
        )
    except Exception as e:
        return _fallback_chat_response(messages[-1]["content"] if messages else "")


def _extract_json(text: str) -> dict:
    """Robustly extract JSON from LLM response text."""
    # Try direct parse
    try:
        return json.loads(text.strip())
    except json.JSONDecodeError:
        pass
    # Try extracting from markdown code block
    match = re.search(r"```(?:json)?\s*([\s\S]+?)\s*```", text)
    if match:
        try:
            return json.loads(match.group(1))
        except json.JSONDecodeError:
            pass
    # Try extracting first { ... } block
    match = re.search(r"\{[\s\S]+\}", text)
    if match:
        try:
            return json.loads(match.group(0))
        except json.JSONDecodeError:
            pass
    # Give up — use rule-based
    return {}


# ─────────────────────────────────────────────────────────────
# Rule-Based Fallback (when Ollama is unavailable)
# ─────────────────────────────────────────────────────────────

def _rule_based_analysis(log: str) -> dict:
    """Pure rule-based analysis — works even without a running LLM."""
    log_lower = log.lower()

    threat_type = "Unknown"
    severity = "Low"
    risk_score = 20.0
    summary = "Security log entry recorded. No specific threat pattern matched — manual review recommended."
    action = "Review log manually. Correlate with other events from the same source. Escalate if pattern repeats."
    mitre = "N/A"
    iocs = []

    if any(k in log_lower for k in ["failed login", "authentication failure", "invalid password", "logon failure", "bad credentials"]):
        threat_type = "Brute Force"
        severity = "Medium"
        risk_score = 55.0
        summary = "Multiple failed authentication attempts detected. This pattern is consistent with a brute-force or credential stuffing attack targeting user accounts."
        action = "1. Block the source IP at the perimeter firewall.\n2. Enforce MFA on all affected accounts immediately.\n3. Review account lockout thresholds.\n4. Check if any attempts succeeded — look for subsequent logins.\n5. Alert the account owner."
        mitre = "T1110 - Brute Force"

    elif any(k in log_lower for k in ["ransomware", ".locked", ".encrypted", "ransom note", "decrypt"]):
        threat_type = "Ransomware"
        severity = "Critical"
        risk_score = 97.0
        summary = "Ransomware activity detected. Files may be actively encrypted or a ransomware payload has been deployed on the host."
        action = "1. ISOLATE the affected system from the network immediately.\n2. Disable all network shares accessible from the host.\n3. Preserve a forensic image before any remediation.\n4. Contact your incident response team.\n5. Do NOT pay ransom without expert guidance.\n6. Restore from offline backups."
        mitre = "T1486 - Data Encrypted for Impact"

    elif any(k in log_lower for k in ["port scan", "nmap", "scanning", "syn scan", "reconnaissance", "host discovery"]):
        threat_type = "Reconnaissance"
        severity = "Medium"
        risk_score = 45.0
        summary = "Network scanning or reconnaissance detected. An external or internal actor is mapping your network topology and open services."
        action = "1. Block the scanning source IP at the firewall.\n2. Review which services are publicly exposed.\n3. Enable IDS/IPS rules for scan detection.\n4. Monitor for follow-up exploitation attempts from the same source."
        mitre = "T1046 - Network Service Discovery"

    elif any(k in log_lower for k in ["data exfil", "large upload", "outbound transfer", "exfiltration", "unusual egress"]):
        threat_type = "Data Exfiltration"
        severity = "Critical"
        risk_score = 92.0
        summary = "Potential data exfiltration detected. An unusually large outbound data transfer may indicate sensitive data is being stolen."
        action = "1. Block the outbound connection immediately.\n2. Identify exactly what data was transferred and where.\n3. Notify the Data Protection Officer.\n4. Begin GDPR/compliance breach assessment.\n5. Preserve all network flow logs.\n6. Conduct endpoint forensics on the source host."
        mitre = "T1048 - Exfiltration Over Alternative Protocol"

    elif any(k in log_lower for k in ["malware", "trojan", "virus", "payload", "shellcode", "worm", "spyware"]):
        threat_type = "Malware"
        severity = "High"
        risk_score = 80.0
        summary = "Malware or a malicious payload detected on a system. The threat may be actively executing or waiting for a trigger."
        action = "1. Quarantine the affected endpoint immediately.\n2. Run a full EDR/AV scan.\n3. Check for lateral movement to adjacent systems.\n4. Review startup items, scheduled tasks, and run keys.\n5. Reimage the system if compromise is confirmed."
        mitre = "T1059 - Command and Scripting Interpreter"

    elif any(k in log_lower for k in ["ddos", "syn flood", "udp flood", "volumetric", "amplification attack"]):
        threat_type = "DDoS"
        severity = "High"
        risk_score = 75.0
        summary = "DDoS attack patterns detected. A high volume of malicious traffic is targeting your infrastructure and may cause service disruption."
        action = "1. Enable rate-limiting on affected endpoints.\n2. Activate your DDoS mitigation provider/CDN scrubbing.\n3. Contact your upstream ISP for traffic black-holing.\n4. Identify attack vectors and adjust firewall ACL rules.\n5. Enable CAPTCHA on all public-facing endpoints."
        mitre = "T1498 - Network Denial of Service"

    elif any(k in log_lower for k in ["phishing", "suspicious email", "spear phish", "credential harvest", "malicious link"]):
        threat_type = "Phishing"
        severity = "High"
        risk_score = 70.0
        summary = "Phishing activity detected. An attacker may be harvesting credentials via deceptive emails or fake login pages targeting your users."
        action = "1. Block the malicious URL/domain in your email gateway and proxy.\n2. Alert all affected users immediately.\n3. Force password resets for any users who may have clicked.\n4. Review email gateway logs for distribution scope.\n5. Report the phishing domain to abuse registries."
        mitre = "T1566 - Phishing"

    elif any(k in log_lower for k in ["privilege escalation", "sudo", "privilege", "elevation", "runas", "uac bypass"]):
        threat_type = "Privilege Escalation"
        severity = "High"
        risk_score = 82.0
        summary = "Privilege escalation attempt detected. An actor may be attempting to gain elevated permissions on a system."
        action = "1. Revoke elevated sessions immediately.\n2. Review sudoers/admin group membership changes.\n3. Check for new services or scheduled tasks created with high privileges.\n4. Audit all recent privilege grants.\n5. Enforce principle of least privilege."
        mitre = "T1068 - Exploitation for Privilege Escalation"

    elif any(k in log_lower for k in ["sql injection", "sqlmap", "' or 1=1", "union select", "drop table"]):
        threat_type = "SQL Injection"
        severity = "High"
        risk_score = 78.0
        summary = "SQL injection attempt detected in application logs. An attacker is attempting to manipulate database queries via malicious input."
        action = "1. Block the source IP immediately.\n2. Review application WAF rules and enable SQL injection protection.\n3. Audit the targeted endpoint for vulnerability.\n4. Check database audit logs for executed unauthorized queries.\n5. Apply parameterized queries / prepared statements to the vulnerable code."
        mitre = "T1190 - Exploit Public-Facing Application"

    elif any(k in log_lower for k in ["lateral movement", "pass the hash", "pass the ticket", "psexec", "wmi exec"]):
        threat_type = "Lateral Movement"
        severity = "Critical"
        risk_score = 90.0
        summary = "Lateral movement techniques detected. An attacker with initial access is attempting to spread to other systems within your network."
        action = "1. Isolate all affected hosts immediately.\n2. Reset credentials for all compromised accounts.\n3. Review SMB, WMI, and RDP connection logs.\n4. Enable network segmentation to limit blast radius.\n5. Engage incident response — this indicates an active breach."
        mitre = "T1021 - Remote Services"

    return {
        "threat_summary": summary,
        "threat_type": threat_type,
        "severity": severity,
        "risk_score": risk_score,
        "recommended_action": action,
        "mitre_technique": mitre,
        "indicators_of_compromise": iocs,
        "affected_assets": [],
        "confidence": 55,
    }


def _fallback_chat_response(question: str) -> str:
    q = question.lower()
    if "mean" in q or "what is" in q or "explain" in q:
        return "This log indicates a potential security event. I recommend reviewing the raw log carefully and checking if the source IP or user account has prior suspicious activity in your SIEM."
    elif "should i do" in q or "next step" in q or "recommend" in q:
        return "**Recommended next steps:**\n1. Verify if this is a true positive by correlating with other events\n2. Check the source IP against threat intelligence blocklists\n3. Escalate to senior analyst if severity is High/Critical\n4. Document your findings in your incident tracker"
        return "To determine if this is a real threat:\n- Is this event frequency unusual?\n- Is the source IP known/trusted?\n- Does the timing match business hours?\n- Can you correlate this with other events from the same source?\n- Check your threat intel feeds for the source IP/domain."
    return f"⚠️ **Ollama is offline.** Start with `ollama serve` and pull your model with `ollama pull {settings.OLLAMA_MODEL}`."
