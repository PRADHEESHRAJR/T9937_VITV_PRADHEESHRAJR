# RAGuard — Agentic-IoT Framework for Predictive Maintenance
## Oil & Gas Pipeline Monitoring with Multi-RAG & Context-Aware Safety Protocols

---

## 🏗️ Project Structure

```
agentic-iot-pipeline/
├── backend/
│   ├── main.py                 # FastAPI server (port 8000)
│   ├── rag_engine.py           # RAGuard Multi-RAG FAISS engine
│   ├── mcp_server.py           # FastMCP tool dispatcher
│   ├── scada_processor.py      # SCADA CSV data processor + anomaly detection
│   ├── safety_validator.py     # Deterministic safety gating
│   ├── requirements.txt
│   └── data/
│       ├── scada_pipeline.csv  # SCADA telemetry dataset
│       ├── technical_manuals.txt
│       └── safety_protocols.txt
├── frontend/
│   ├── package.json
│   ├── vite.config.ts
│   ├── tailwind.config.js
│   └── src/
│       ├── App.tsx             # Router + layout
│       ├── pages/
│       │   ├── Dashboard.tsx   # Live SCADA telemetry
│       │   ├── Analytics.tsx   # Statistical analysis
│       │   ├── PipelineMap.tsx # Network topology view
│       │   ├── AIDiagnostics.tsx  # RAGuard chat + diagnosis
│       │   ├── ManualInput.tsx # Manual sensor entry + AI
│       │   └── SafetyProtocols.tsx
│       ├── components/
│       │   ├── Navbar.tsx
│       │   ├── TelemetryCard.tsx
│       │   └── AlertBanner.tsx
│       └── hooks/
│           └── useScadaData.ts
├── setup.bat
├── run_backend.bat
└── run_frontend.bat
```

---

## 📦 Software Requirements

### Required Software (Install First)
| Software | Version | Download |
|----------|---------|----------|
| **Python** | 3.10+ | https://python.org |
| **Node.js** | 18+ LTS | https://nodejs.org |
| **VS Code** | Latest | https://code.visualstudio.com |
| **Ollama** (optional) | Latest | https://ollama.com |

### Python Libraries (auto-installed)
```
fastapi, uvicorn, pandas, numpy, faiss-cpu, sentence-transformers,
httpx, python-dotenv, mcp, scikit-learn, pydantic
```

### Node.js Libraries (auto-installed)
```
react, react-dom, react-router-dom, recharts, lucide-react, axios,
framer-motion, tailwindcss, vite, typescript
```

---

## 🚀 Step-by-Step Setup in VS Code

### Step 1: Open in VS Code
```
1. Launch VS Code
2. File → Open Folder → Select "agentic-iot-pipeline"
3. Open Terminal: View → Terminal (Ctrl+`)
```

### Step 2: Backend Setup
```powershell
# In VS Code Terminal:
cd backend
python -m venv venv
.\venv\Scripts\Activate.ps1
pip install -r requirements.txt
```

> If PowerShell blocks scripts:
> ```powershell
> Set-ExecutionPolicy -Scope CurrentUser -ExecutionPolicy RemoteSigned
> ```

### Step 3: Frontend Setup
```powershell
# Open a NEW terminal (+ button)
cd frontend
npm install
```

### Step 4: (Optional) Install Ollama AI
```
1. Download from https://ollama.com/download
2. After install, open CMD and run:
   ollama pull phi3
```
> **Without Ollama**: The app works perfectly using intelligent rule-based recommendations.

### Step 5: Start Backend
```powershell
# In Terminal 1 (backend venv active):
cd backend
python main.py
```
You should see:
```
[Server] Loading SCADA data...
[Server] Building RAGuard FAISS indices...
[RAGuard] Technical index: XX chunks
[RAGuard] Safety index: XX chunks
[Server] All systems online ✅
INFO:     Uvicorn running on http://0.0.0.0:8000
```

### Step 6: Start Frontend
```powershell
# In Terminal 2:
cd frontend
npm run dev
```
You should see:
```
VITE v5.x.x  ready in XXXms
➜  Local:   http://localhost:5173/
```

### Step 7: Open Application
Open browser: **http://localhost:5173**

---

## 🎯 Application Pages

| Page | URL | Description |
|------|-----|-------------|
| **Live Dashboard** | `/` | Real-time SCADA telemetry, KPI cards, alarm table |
| **Analytics** | `/analytics` | Scatter plots, radar charts, distribution analysis |
| **Pipeline Map** | `/pipeline-map` | SVG network topology + segment health grid |
| **AI Diagnostics** | `/ai-diagnostics` | RAGuard chat interface + diagnostic pipeline |
| **Manual Input** | `/manual-input` | Enter sensor data manually → full AI analysis |
| **Safety Protocols** | `/safety` | Expandable LOTO, ESD, HAZ-MAT protocols |

---

## 🔬 How RAGuard Works

```
SCADA Telemetry Input
        │
        ▼
  Anomaly Detection (scada_processor.py)
  → Checks pressure, flow, temp, energy thresholds
        │
        ▼
  Multi-RAG Query via MCP (mcp_server.py)
  ┌─────────────────────────────────────────┐
  │  Technical FAISS DB  │  Safety FAISS DB │
  │  (How to fix it?)    │  (Is it safe?)   │
  └─────────────────────────────────────────┘
        │
        ▼
  Ollama phi3 LLM (local, offline)
  → Generates maintenance procedure
        │
        ▼
  Safety Validator (safety_validator.py)
  → Mandatory safety additions
  → Forbidden action checks
        │
        ▼
  Validated Maintenance Procedure Output
```

---

## 🔌 API Endpoints

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/health` | System health check |
| GET | `/api/summary` | SCADA summary statistics |
| GET | `/api/timeseries` | Time series data (last N points) |
| GET | `/api/segments` | Per-segment statistics |
| GET | `/api/events` | Event type distribution |
| GET | `/api/alarms` | Recent alarm records |
| GET | `/api/safety/rules` | Safety rule definitions |
| POST | `/api/diagnose` | Full RAGuard diagnostic |
| POST | `/api/chat` | AI chat with RAG context |

API Docs: http://localhost:8000/docs

---

## 🔧 Troubleshooting

### Backend won't start
```powershell
# Ensure venv is activated (you see (venv) in prompt)
# Reinstall:
pip install --upgrade pip
pip install -r requirements.txt --force-reinstall
```

### Frontend can't connect to API
- Ensure backend is running on port 8000
- Check Vite proxy in `vite.config.ts` is pointing to `http://localhost:8000`

### FAISS install fails on Windows
```powershell
pip install faiss-cpu --no-deps
pip install numpy
```

### sentence-transformers slow first run
First run downloads the `all-MiniLM-L6-v2` model (~90MB). Subsequent runs are instant.

---

## 📊 Dataset — scada_pipeline.csv

| Column | Type | Description |
|--------|------|-------------|
| timestamp | datetime | Reading timestamp |
| segment_id | int (1-50) | Pipeline segment ID |
| pressure | float (PSI) | Pipeline pressure |
| flow_rate | float (L/min) | Fluid flow rate |
| temperature | float (°C) | Fluid temperature |
| valve_status | int (0/1/2) | Closed/Open/Partial |
| pump_state | int (0/1) | Off/On |
| pump_speed | float (RPM) | Pump rotation speed |
| compressor_state | int (0/1) | Off/On |
| energy_consumption | float (kWh) | Power consumption |
| alarm_triggered | int (0/1) | Alarm flag |
| event_type | string | normal/blockage/leak/surge/degradation |
| target | int (0/1) | Maintenance required flag |

---

## 🏆 Technical Highlights

- **Zero-cost**: Uses local AI (Ollama phi3) — no cloud API costs
- **Data Privacy**: All data stays on local machine
- **Multi-RAG**: Two independent FAISS vector databases (technical + safety)
- **MCP Integration**: Secure tool invocation via Model Context Protocol
- **Safety-First**: Mandatory safety validation on all AI outputs
- **Market-Ready**: Fully packaged, runs on standard hardware (i5/16GB)

---

*RAGuard v2.0 | Agentic-IoT Framework | © 2025 | For enterprise pipeline safety*
