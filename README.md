# CyberGuard AI 🛡️

CyberGuard AI is a modern, privacy-first, AI-powered Security Operations Center (SOC) dashboard. Built explicitly from the ground up for instantaneous navigation and secure intelligence, it uses natively localized Large Language Models (LLMs) to scan, ingest, and analyze infrastructure logs without your sensitive infrastructure data ever leaving your firewall. 

Featuring a blazing fast Next.js Single Page Application (SPA), a FastAPI multi-tenant backend, and seamless integration with **Ollama** (powered by tiny, hyper-efficient instruct models like Qwen 2.5), CyberGuard AI provides real-time threat detection, automated risk scoring, and interactive AI mitigation advice.

---

## 🎯 Ideal Customer Profile (ICP)

CyberGuard AI is engineered to help lean security teams scale their capabilities effortlessly:

1. **Managed Service Providers (MSPs):** Agencies that manage network security for multiple clients via the built-in, out-of-the-box multi-tenant application boundaries.
2. **Small-to-Medium Enterprises (SMEs):** Organizations with high security needs but small IT/DevSecOps teams that require complex logs to be translated into human-readable mitigation steps quickly.
3. **Privacy-Constrained Sectors:** Healthcare (HIPAA), Finance, and Government contractors who require the intelligence of LLMs (for reading raw logs) but are prohibited from uploading sensitive PII or infrastructure secrets to external APIs (like OpenAI/Anthropic).

---

## 🚀 Unique Selling Proposition (USP)

1. **Privacy-First Local Intelligence:** No cloud data leaks. Logs are analyzed in-house leveraging ultra-fast, local models ensuring 100% data sovereignty.
2. **Instant SPA Experience:** Designed with an advanced Next.js architecture where complex dashboard states—like background threat monitoring and AI Chat histories—are completely preserved while users switch between tabs in milliseconds.
3. **Automated Incident Action (SOAR "1-Click Mitigate"):** We transcend passive monitoring. CyberGuard natively tags logs with **MITRE ATT&CK** identifiers and calculates integer risk scores. Most importantly, it equips analysts with **1-Click Mitigation Buttons** that actively resolve incidents and log remediation statuses instantly on the backend.
4. **Live Visual Attack Path Graphing:** An immersive, canvas-based network force graph maps internet vectors logically traversing the firewall into specific internal assets natively, generating glowing indicators of compromise dynamically.
5. **Malware Sandbox (Heuristics):** Analyze unverified binaries or documents instantly by dropping them into the Sandbox. Using simulated deep YARA inspection and static header analysis.
6. **Agentic Copilot:** Includes a dedicated, context-aware "AI Security Copilot" that analysts can interrogate in natural language to quickly dive into unknown threats or generate CLI mitigation scripts.
7. **Executive Compliance Documentation:** Enables generating beautifully branded PDFs via a front-end canvas snapshotting algorithm, empowering CTO/CISOs to instantly present threat postures matching SOC2 requirements.

---

## 🛠️ Tech Stack & Key Features

* **Frontend:** Next.js (App Router, built as an SPA), React 19, TailwindCSS, Glassmorphic UI design, plus `react-force-graph-2d` for attack mapping and `jsPDF` for compliance reporting.
* **Backend:** FastAPI (Python), SQLAlchemy, PostgreSQL (pg8000), JWT built-in Multi-Tenant Authentication (Role-Based Access Control).
* **AI Engine:** Dedicated background processor running [Ollama](https://ollama.com/) fetching heavily quantized instruction models (`qwen2.5:0.5b`).

### Main Dashboard Modules
* **SOC Overview:** A high-level metric board aggregating company-wide severity metrics and generating Executive PDF Compliance Reports on the fly.
* **Attack Map:** A living Force-Directed graph of current telemetry—red nodes highlight compromised systems dynamically built strictly from live alert intelligence.
* **Malware Sandbox:** Contextual drag-and-drop heuristic engine computing SHA-256 hashes and diagnosing nested threats (like embedded malicious PDF JS or packaged Emotet).
* **Threat Monitor:** A live, auto-polling log table equipped with raw JSON/CSV ingestion, automated severity scoring, and the powerful "1-Click Mitigate" action layer.
* **Access Control (RBAC):** Manage tenant members and update Global Admin or Analyst permissions seamlessly through the interface affecting backend authorizations instantly.
* **AI Copilot:** A continuous chat pane preserving user conversation history, generating mitigation instructions tailored to your tenant operations.

---

## 🏁 How to Use & Get Started

### 1. Requirements
* `Node.js` (v18+)
* `Python` (v3.8+)
* `Ollama` installed and running locally
* A local PostgreSQL database

### 2. Backend Setup
```bash
cd backend
python -m venv venv
# Activate virtual environment (.\venv\Scripts\activate on Windows)
pip install -r requirements.txt
ollama serve     # Start Ollama service in a separate terminal
ollama pull qwen2.5:0.5b  # Download the hyper-fast AI instruct model
uvicorn main:app --reload
```

### 3. Frontend Setup
```bash
cd frontend
npm install
npm run dev
```

Visit `http://localhost:3000` to register your first Tenant and dive into the SOC!
