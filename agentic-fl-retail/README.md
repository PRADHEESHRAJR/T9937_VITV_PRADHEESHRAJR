# 🚀 Agentic-FL: Federated Agentic AI System for Privacy-Preserving Retail Demand Forecasting

A production-ready, zero-cost, locally executable enterprise AI system that simulates Federated Learning across 10 retail edge nodes using the Rossmann Store Sales dataset, with an autonomous LLM agent (Ollama) dynamically orchestrating model aggregation.

---

## 📁 Project Structure

```
agentic-fl-retail/
├── backend/
│   ├── app/
│   │   ├── main.py              ← FastAPI entrypoint
│   │   ├── config.py            ← App configuration
│   │   ├── federated/
│   │   │   ├── edge_node.py     ← SGDRegressor FL edge training
│   │   │   ├── aggregator.py    ← Weighted model aggregation
│   │   │   └── agent.py        ← Ollama LLM agentic orchestrator
│   │   ├── api/
│   │   │   ├── routes.py        ← All REST + WebSocket endpoints
│   │   │   └── models.py        ← Pydantic data models
│   │   └── data/
│   │       └── processor.py     ← Dataset loading & partitioning
│   ├── data/
│   │   └── train_rossmann.csv   ← Rossmann Store Sales dataset ← PUT HERE
│   └── requirements.txt
├── frontend/
│   ├── src/
│   │   ├── App.tsx              ← Root with React Router
│   │   ├── pages/               ← 6 full pages
│   │   ├── components/          ← Layout, charts, UI components
│   │   ├── services/api.ts      ← API client
│   │   └── types/index.ts       ← TypeScript types
│   ├── package.json
│   └── vite.config.ts
├── run_backend.bat              ← One-click backend startup
├── run_frontend.bat             ← One-click frontend startup
└── README.md
```

---

## 🛠️ Software Requirements

### System Requirements
| Software | Version | Purpose |
|---|---|---|
| Python | 3.10+ | Backend runtime |
| Node.js | 18+ (LTS) | Frontend runtime |
| npm | 9+ | Package manager |
| Ollama | Latest | Local LLM (optional) |

### Download Links
- **Python**: https://www.python.org/downloads/
- **Node.js**: https://nodejs.org/en/download
- **Ollama**: https://ollama.com/download (optional, system works without it)

---

## ⚡ Quick Start (Step-by-Step)

### Step 1: Download the Dataset

1. Go to: https://www.kaggle.com/c/rossmann-store-sales/data
2. Download `train.csv`
3. Rename it to `train_rossmann.csv`
4. Place it in: `agentic-fl-retail/backend/data/train_rossmann.csv`

### Step 2: Start the Backend

**Option A — Double-click (easiest):**
```
Double-click: run_backend.bat
```

**Option B — VS Code Terminal:**
```powershell
cd agentic-fl-retail/backend

# Create virtual environment
python -m venv venv

# Activate
venv\Scripts\activate

# Install dependencies
pip install -r requirements.txt

# Start server
python -m uvicorn app.main:app --host 0.0.0.0 --port 8000 --reload
```

Backend will be available at: **http://localhost:8000**
API Docs at: **http://localhost:8000/docs**

### Step 3: Start the Frontend

**Option A — Double-click:**
```
Double-click: run_frontend.bat
```

**Option B — VS Code Terminal (new terminal):**
```powershell
cd agentic-fl-retail/frontend

# Install packages
npm install

# Start dev server
npm run dev
```

Frontend will be at: **http://localhost:5173**

### Step 4: (Optional) Enable LLM Agent with Ollama

```powershell
# Install Ollama from https://ollama.com/download
# Then open a new terminal:

# Pull the lightweight model (2GB)
ollama pull llama3.2:3b

# Start Ollama server
ollama serve
```

The system works without Ollama using fallback inverse-MSE weighting.

---

## 🖥️ Application Pages

| Page | URL | Description |
|---|---|---|
| **Dashboard** | `/` | KPI overview, sales charts, quick actions |
| **Federated Round** | `/federated` | Run FL training, view node results + charts |
| **Store Analytics** | `/stores` | Per-store timeseries, promo analysis |
| **Agent Orchestrator** | `/agent` | Live LLM reasoning terminal via WebSocket |
| **Prediction** | `/predict` | Manual input → sales forecast with confidence |
| **Data Explorer** | `/explorer` | Paginated dataset browser with search |

---

## 🔌 API Endpoints

| Method | Endpoint | Description |
|---|---|---|
| GET | `/api/health` | System health + Ollama status |
| GET | `/api/dataset/stats` | Dataset statistics |
| GET | `/api/dataset/stores` | List edge node store IDs |
| GET | `/api/dataset/store/{id}/timeseries` | Monthly sales data |
| GET | `/api/dataset/store/{id}/info` | Store metadata |
| GET | `/api/dataset/explorer` | Paginated raw data |
| POST | `/api/fl/run` | Execute FL training round |
| GET | `/api/fl/results` | Last FL run results |
| GET | `/api/fl/status` | FL system status |
| POST | `/api/predict` | Sales prediction |
| GET | `/api/agent/status` | Ollama availability |
| WS | `/api/ws/agent-log` | Live agent log stream |

---

## 🏗️ Architecture

```
┌─────────────────────────────────────────────────────────┐
│                    FRONTEND (React + TS)                  │
│  Dashboard │ FL Round │ Stores │ Agent │ Predict │ Data  │
└────────────────────┬────────────────────────────────────┘
                     │ HTTP/WebSocket
┌────────────────────▼────────────────────────────────────┐
│                   BACKEND (FastAPI)                       │
│  ┌────────────┐  ┌──────────────┐  ┌─────────────────┐  │
│  │ Edge Nodes │  │  Aggregator  │  │  Agent (Ollama)  │  │
│  │ SGDRegres. │→ │ Weighted Avg │← │  LLM Reasoning  │  │
│  └────────────┘  └──────────────┘  └─────────────────┘  │
│        ↑                                                  │
│  ┌─────────────────┐                                      │
│  │ Rossmann Dataset│ (NEVER leaves this layer)            │
│  │ train_rossmann  │                                      │
│  └─────────────────┘                                      │
└─────────────────────────────────────────────────────────┘
```

### Key Principles
- **Data Privacy**: Raw sales data never leaves the edge node layer — only model weights and metadata are transmitted
- **Agentic Control**: The LLM analyzes node MSE + data volume + promo rates to assign dynamic aggregation weights
- **Zero Cost**: Fully local execution using Ollama (no cloud API needed)
- **Fallback**: If Ollama is offline, the system uses Inverse-MSE weighting automatically

---

## 📊 Technology Stack

### Backend
| Library | Version | Purpose |
|---|---|---|
| FastAPI | 0.115.5 | REST API + WebSocket |
| Uvicorn | 0.32.1 | ASGI server |
| Pandas | 2.2.3 | Data processing |
| NumPy | 1.26.4 | Numerical computing |
| Scikit-learn | 1.5.2 | SGDRegressor ML |
| httpx | 0.27.2 | Async HTTP (Ollama calls) |
| Pydantic | 2.10.0 | Data validation |

### Frontend
| Library | Version | Purpose |
|---|---|---|
| React | 18.3.1 | UI framework |
| TypeScript | 5.7.2 | Type safety |
| Vite | 6.0.5 | Build tool |
| React Router | 6.28.0 | Multi-page navigation |
| Recharts | 2.13.3 | Charts & visualizations |
| TailwindCSS | 3.4.17 | Styling |
| Framer Motion | 11.15.0 | Animations |
| Lucide React | 0.468.0 | Icons |

---

## 🔧 VS Code Setup (Recommended)

1. Install extensions:
   - **Python** (ms-python.python)
   - **Pylance** (ms-python.vscode-pylance)
   - **ESLint** (dbaeumer.vscode-eslint)
   - **Prettier** (esbenp.prettier-vscode)
   - **Tailwind CSS IntelliSense** (bradlc.vscode-tailwindcss)

2. Set Python interpreter to `backend/venv/Scripts/python.exe`

3. Use **Split Terminal**: one for backend, one for frontend

---

## 🚨 Troubleshooting

| Issue | Solution |
|---|---|
| `ModuleNotFoundError` | Run `pip install -r requirements.txt` with venv activated |
| `FileNotFoundError: train_rossmann.csv` | Place the CSV in `backend/data/` |
| Backend port 8000 busy | Change port in `config.py` and `vite.config.ts` |
| Frontend npm errors | Delete `node_modules`, run `npm install` again |
| Ollama timeout | Normal — fallback weights are used automatically |
| CORS errors | Ensure backend is running on port 8000 |

---

## 📈 Market Value

This system is designed as a **market-ready enterprise product**:
- ✅ Zero-cost operation (no cloud APIs)
- ✅ Privacy-compliant (GDPR-safe architecture)  
- ✅ Modular & extensible
- ✅ Professional dark-theme UI
- ✅ Real-world Rossmann dataset validation
- ✅ Autonomous AI orchestration with graceful fallback

---

*Built with ❤️ as a production-grade Agentic-FL demonstration system.*
