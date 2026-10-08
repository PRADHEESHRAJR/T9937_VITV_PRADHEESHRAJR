"""
Main FastAPI Application
Agentic-IoT Framework for Predictive Maintenance in Oil & Gas Pipelines
"""
# ── SSL / NETWORK FIX ─────────────────────────────────────────────────────────
# Corporate networks use SSL inspection (man-in-the-middle proxy) which causes
# certificate errors. Since the HuggingFace model is already cached locally,
# we set HF_HUB_OFFLINE=1 to skip ALL network calls entirely.
# We also disable urllib3 SSL verification as a belt-and-suspenders approach.
import ssl, os

# Tell HuggingFace Hub to never make any network requests (use local cache only)
os.environ['HF_HUB_OFFLINE']                  = '1'
os.environ['TRANSFORMERS_OFFLINE']             = '1'
os.environ['HF_DATASETS_OFFLINE']             = '1'
os.environ['CURL_CA_BUNDLE']                   = ''
os.environ['REQUESTS_CA_BUNDLE']               = ''
os.environ['HF_HUB_DISABLE_SSL_VERIFICATION']  = '1'
os.environ['PYTHONHTTPSVERIFY']                = '0'

# Patch Python SSL
ssl._create_default_https_context = ssl._create_unverified_context

# Patch urllib3 (used by requests/HuggingFace Hub internally)
try:
    import urllib3
    urllib3.disable_warnings(urllib3.exceptions.InsecureRequestWarning)
    # Monkey-patch urllib3 PoolManager to never verify SSL
    _orig_init = urllib3.HTTPSConnectionPool.__init__
    def _patched_init(self, *args, **kwargs):
        kwargs['cert_reqs'] = 'CERT_NONE'
        _orig_init(self, *args, **kwargs)
    urllib3.HTTPSConnectionPool.__init__ = _patched_init
except Exception:
    pass
# ──────────────────────────────────────────────────────────────────────────────


import json
import httpx
import asyncio
import random
import io
from typing import Optional, Dict, Any, List
from fastapi import FastAPI, HTTPException, UploadFile, File
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel

from scada_processor import SCADAProcessor
from rag_engine import RAGuardEngine
from mcp_server import call_tool
from safety_validator import SafetyValidator

# ─────────────────────────── CONFIG ──────────────────────────────────────────
BASE_DIR = os.path.dirname(__file__)
DATA_DIR = os.path.join(BASE_DIR, "data")
CSV_PATH = os.path.join(DATA_DIR, "scada_pipeline.csv")
OLLAMA_URL = os.getenv("OLLAMA_URL", "http://localhost:11434")
OLLAMA_MODEL = os.getenv("OLLAMA_MODEL", "phi3")

# ─────────────────────────── STARTUP ─────────────────────────────────────────
app = FastAPI(
    title="Agentic-IoT RAGuard API",
    description="Multi-RAG SCADA Predictive Maintenance Framework",
    version="2.0.0",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Initialize processors
print("[Server] Loading SCADA data...")
scada = SCADAProcessor(CSV_PATH)
print("[Server] Building RAGuard FAISS indices...")
rag = RAGuardEngine(DATA_DIR)
safety_validator = SafetyValidator()
print("[Server] All systems online ✅")


# ─────────────────────────── MODELS ──────────────────────────────────────────
class ManualReading(BaseModel):
    segment_id: int = 1
    pressure: float = 75.0
    flow_rate: float = 4.5
    temperature: float = 32.0
    valve_status: int = 1
    pump_state: int = 1
    pump_speed: float = 1300.0
    compressor_state: int = 1
    energy_consumption: float = 25.0


class DiagnosticRequest(BaseModel):
    reading: ManualReading
    include_ai: bool = True


class ChatMessage(BaseModel):
    message: str
    telemetry: Optional[Dict[str, Any]] = None


# ─────────────────────────── ENDPOINTS ───────────────────────────────────────

@app.get("/")
def root():
    return {"status": "online", "app": "Agentic-IoT RAGuard v2.0"}


@app.get("/api/health")
def health():
    return {
        "status": "healthy",
        "rag_tech_chunks": len(rag.tech_chunks),
        "rag_safety_chunks": len(rag.safety_chunks),
        "scada_records": len(scada.df),
    }


@app.get("/api/summary")
def get_summary():
    return scada.get_summary_stats()


@app.get("/api/timeseries")
def get_timeseries(limit: int = 200):
    return scada.get_time_series(limit=limit)


@app.get("/api/segments")
def get_segments():
    return scada.get_segment_stats()


@app.get("/api/events")
def get_events():
    return scada.get_event_distribution()


@app.get("/api/alarms")
def get_alarms(limit: int = 20):
    return scada.get_recent_alarms(limit=limit)


@app.get("/api/heatmap")
def get_heatmap():
    return scada.get_pressure_heatmap()


@app.get("/api/safety/rules")
def get_safety_rules():
    return safety_validator.get_safety_summary()


# ── LIVE REFRESH ──────────────────────────────────────────────────────────────
@app.get("/api/live-refresh")
def live_refresh():
    """
    Returns 5 randomly perturbed sensor values to simulate real-time SCADA streaming.
    The frontend uses this to update KPI cards and append a new point to charts.
    """
    # Pick a random segment and randomly perturb baseline values
    segment = random.randint(1, 50)
    # Choose a random event type with weighted probability
    event_roll = random.random()
    if event_roll < 0.65:
        event = 'normal'
        pressure     = round(random.uniform(68, 88), 2)
        flow_rate    = round(random.uniform(3.5, 6.0), 2)
        temperature  = round(random.uniform(28, 35), 2)
        energy       = round(random.uniform(18, 35), 2)
        pump_speed   = round(random.uniform(1200, 1450), 1)
        severity     = 'NORMAL'
    elif event_roll < 0.78:
        event = 'blockage'
        pressure     = round(random.uniform(92, 115), 2)
        flow_rate    = round(random.uniform(0.8, 2.3), 2)
        temperature  = round(random.uniform(29, 34), 2)
        energy       = round(random.uniform(30, 45), 2)
        pump_speed   = round(random.uniform(1300, 1600), 1)
        severity     = 'CRITICAL'
    elif event_roll < 0.88:
        event = 'leak'
        pressure     = round(random.uniform(45, 65), 2)
        flow_rate    = round(random.uniform(1.0, 2.5), 2)
        temperature  = round(random.uniform(28, 33), 2)
        energy       = round(random.uniform(28, 42), 2)
        pump_speed   = round(random.uniform(1400, 1700), 1)
        severity     = 'HIGH'
    elif event_roll < 0.94:
        event = 'surge'
        pressure     = round(random.uniform(100, 125), 2)
        flow_rate    = round(random.uniform(4.5, 7.0), 2)
        temperature  = round(random.uniform(30, 36), 2)
        energy       = round(random.uniform(25, 38), 2)
        pump_speed   = round(random.uniform(1100, 1350), 1)
        severity     = 'HIGH'
    else:
        event = 'degradation'
        pressure     = round(random.uniform(70, 85), 2)
        flow_rate    = round(random.uniform(3.0, 5.0), 2)
        temperature  = round(random.uniform(31, 40), 2)
        energy       = round(random.uniform(48, 70), 2)
        pump_speed   = round(random.uniform(700, 980), 1)
        severity     = 'MEDIUM'

    from datetime import datetime
    ts = datetime.now().strftime("%Y-%m-%d %H:%M:%S")

    return {
        "timestamp": ts,
        "segment_id": segment,
        "pressure": pressure,
        "flow_rate": flow_rate,
        "temperature": temperature,
        "energy_consumption": energy,
        "pump_speed": pump_speed,
        "event_type": event,
        "severity": severity,
        "alarm_triggered": 0 if event == 'normal' else 1,
    }


# ── DOCUMENT UPLOAD ───────────────────────────────────────────────────────────
@app.post("/api/upload-technical")
async def upload_technical(file: UploadFile = File(...)):
    """
    Upload a custom technical manual (TXT or PDF text).
    Rebuilds the FAISS technical index from the uploaded content.
    """
    content_bytes = await file.read()
    try:
        text = content_bytes.decode('utf-8')
    except UnicodeDecodeError:
        # Try latin-1 as fallback for older PDFs extracted to text
        text = content_bytes.decode('latin-1', errors='replace')

    if len(text.strip()) < 50:
        raise HTTPException(status_code=400, detail="Document too short — minimum 50 characters required.")

    rag.rebuild_technical_index(text)
    return {
        "status": "success",
        "message": f"Technical index rebuilt from '{file.filename}'",
        "chunks_created": len(rag.tech_chunks),
        "filename": file.filename,
        "characters": len(text),
    }


@app.post("/api/upload-safety")
async def upload_safety(file: UploadFile = File(...)):
    """
    Upload a custom safety protocol document (TXT or PDF text).
    Rebuilds the FAISS safety index from the uploaded content.
    """
    content_bytes = await file.read()
    try:
        text = content_bytes.decode('utf-8')
    except UnicodeDecodeError:
        text = content_bytes.decode('latin-1', errors='replace')

    if len(text.strip()) < 50:
        raise HTTPException(status_code=400, detail="Document too short — minimum 50 characters required.")

    rag.rebuild_safety_index(text)
    return {
        "status": "success",
        "message": f"Safety index rebuilt from '{file.filename}'",
        "chunks_created": len(rag.safety_chunks),
        "filename": file.filename,
        "characters": len(text),
    }


# ── MCP TRACE ─────────────────────────────────────────────────────────────────
@app.post("/api/mcp-trace")
async def mcp_trace(req: DiagnosticRequest):
    """
    Runs the full RAGuard pipeline and returns a step-by-step trace
    of every MCP tool call made. Used by the frontend MCP Visualization page.
    """
    import time
    reading_dict = req.reading.dict()
    trace_steps = []

    # Step 1: IoT Sensor Reading
    t0 = time.time()
    trace_steps.append({
        "step": 1,
        "node": "IoT Sensor",
        "icon": "📡",
        "status": "complete",
        "duration_ms": round((time.time() - t0) * 1000, 1),
        "input": f"Segment {reading_dict['segment_id']} telemetry received",
        "output": f"Pressure={reading_dict['pressure']} PSI, Flow={reading_dict['flow_rate']} L/min, Temp={reading_dict['temperature']}°C",
    })

    # Step 2: Anomaly Detection
    t1 = time.time()
    anomaly = scada.detect_anomaly(reading_dict)
    trace_steps.append({
        "step": 2,
        "node": "Anomaly Detector",
        "icon": "🔍",
        "status": "complete",
        "duration_ms": round((time.time() - t1) * 1000, 1),
        "input": f"Raw sensor values for Segment {reading_dict['segment_id']}",
        "output": f"Event={anomaly['event_type'].upper()}, Severity={anomaly['severity']}, Anomalies={len(anomaly['anomalies'])} detected",
    })

    # Step 3: MCP Dispatcher
    t2 = time.time()
    anomaly_desc = (
        f"Pipeline segment {reading_dict['segment_id']}: "
        f"Pressure={reading_dict['pressure']} PSI, "
        f"Flow={reading_dict['flow_rate']} L/min. "
        f"Event: {anomaly['event_type']}."
    )
    trace_steps.append({
        "step": 3,
        "node": "MCP Dispatcher",
        "icon": "🚦",
        "status": "complete",
        "duration_ms": round((time.time() - t2) * 1000, 1),
        "input": f"Anomaly description: {anomaly['event_type']}",
        "output": "Tool selected: multi_rag_diagnose → routing to Technical DB + Safety DB simultaneously",
    })

    # Step 4: Multi-RAG Engine
    t3 = time.time()
    rag_result = call_tool("multi_rag_diagnose", anomaly_description=anomaly_desc)
    tech_preview = rag_result.get("technical_context", [""])[0][:120] + "..."
    safety_preview = rag_result.get("safety_context", [""])[0][:120] + "..."
    trace_steps.append({
        "step": 4,
        "node": "Multi-RAG Engine",
        "icon": "📚",
        "status": "complete",
        "duration_ms": round((time.time() - t3) * 1000, 1),
        "input": f"Query: '{anomaly['event_type']} anomaly in pipeline'",
        "output": f"Technical DB: {tech_preview}\nSafety DB: {safety_preview}",
        "technical_chunks": rag_result.get("technical_context", []),
        "safety_chunks": rag_result.get("safety_context", []),
    })

    # Step 5: Ollama phi3
    t4 = time.time()
    prompt = build_prompt(anomaly_desc, rag_result)
    ai_raw, ollama_available = await call_ollama(prompt)
    if not ollama_available:
        ai_raw = generate_rule_based_recommendation(anomaly, reading_dict)
    trace_steps.append({
        "step": 5,
        "node": "Ollama phi3",
        "icon": "🤖",
        "status": "complete",
        "duration_ms": round((time.time() - t4) * 1000, 1),
        "input": "RAG context + anomaly description",
        "output": ai_raw[:200] + "..." if len(ai_raw) > 200 else ai_raw,
        "ollama_available": ollama_available,
        "full_response": ai_raw,
    })

    # Step 6: Safety Validator
    t5 = time.time()
    validation = safety_validator.validate_ai_recommendation(ai_raw, reading_dict)
    trace_steps.append({
        "step": 6,
        "node": "Safety Validator",
        "icon": "🛡️",
        "status": "complete",
        "duration_ms": round((time.time() - t5) * 1000, 1),
        "input": "AI recommendation text",
        "output": f"Status: {validation['overall_status']} | Safety checks: {len(validation['mandatory_safety_steps'])} mandatory steps added",
        "validation": validation,
    })

    return {
        "trace": trace_steps,
        "total_steps": len(trace_steps),
        "anomaly": anomaly,
        "ai_recommendation": ai_raw,
        "safety_validation": validation,
        "ollama_available": ollama_available,
    }



@app.post("/api/diagnose")
async def diagnose(req: DiagnosticRequest):
    """
    Full RAGuard diagnostic pipeline:
    1. Detect anomaly from SCADA reading
    2. Multi-RAG retrieval (technical + safety simultaneously)
    3. MCP-governed Ollama AI reasoning
    4. Safety validation of AI output
    """
    reading_dict = req.reading.dict()

    # Step 1: Anomaly Detection
    anomaly = scada.detect_anomaly(reading_dict)

    # Step 2: Multi-RAG Query via MCP
    anomaly_desc = (
        f"Pipeline segment {reading_dict['segment_id']}: "
        f"Pressure={reading_dict['pressure']} PSI, "
        f"Flow={reading_dict['flow_rate']} L/min, "
        f"Temperature={reading_dict['temperature']}°C, "
        f"Energy={reading_dict['energy_consumption']} kWh, "
        f"PumpSpeed={reading_dict['pump_speed']} RPM. "
        f"Event type: {anomaly['event_type']}. "
        f"Anomalies: {'; '.join(anomaly['anomalies']) if anomaly['anomalies'] else 'None detected'}"
    )

    rag_result = call_tool("multi_rag_diagnose", anomaly_description=anomaly_desc)

    ai_recommendation = ""
    ai_raw = ""
    ollama_available = False

    if req.include_ai:
        # Step 3: Ollama AI (local phi3) with RAGuard context
        prompt = build_prompt(anomaly_desc, rag_result)
        ai_raw, ollama_available = await call_ollama(prompt)

        if not ollama_available:
            # Fallback: rule-based recommendation
            ai_raw = generate_rule_based_recommendation(anomaly, reading_dict)

    # Step 4: Safety Validation
    validation = safety_validator.validate_ai_recommendation(
        ai_raw or anomaly_desc, reading_dict
    )

    return {
        "segment_id": reading_dict['segment_id'],
        "reading": reading_dict,
        "anomaly_detection": anomaly,
        "rag_context": {
            "technical_chunks": rag_result.get("technical_context", []),
            "safety_chunks": rag_result.get("safety_context", []),
        },
        "ai_recommendation": ai_raw,
        "safety_validation": validation,
        "ollama_available": ollama_available,
        "pipeline_status": anomaly['severity'],
    }


@app.post("/api/chat")
async def chat(msg: ChatMessage):
    """Simple chat endpoint for AI interaction."""
    telemetry_context = ""
    if msg.telemetry:
        telemetry_context = f"\nCurrent telemetry: {json.dumps(msg.telemetry, indent=2)}\n"

    # Get RAG context
    rag_result = call_tool("multi_rag_diagnose", anomaly_description=msg.message)

    tech_ctx = "\n".join(rag_result.get("technical_context", [])[:2])
    safety_ctx = "\n".join(rag_result.get("safety_context", [])[:2])

    prompt = f"""You are an expert pipeline safety engineer in an Oil & Gas facility.
{telemetry_context}
TECHNICAL CONTEXT from manuals:
{tech_ctx}

SAFETY PROTOCOLS:
{safety_ctx}

Engineer query: {msg.message}

Provide a concise, technically accurate response. Always reference relevant safety protocols.
Response:"""

    response, available = await call_ollama(prompt)
    if not available:
        response = f"[Offline Mode] Based on the technical manuals and safety protocols retrieved:\n\n**Technical Context:** {tech_ctx[:300]}...\n\n**Safety Note:** Always follow LOTO procedures and consult a Certified Pipeline Integrity Engineer."

    return {
        "response": response,
        "rag_context_used": True,
        "ollama_available": available,
    }


def build_prompt(anomaly_desc: str, rag_result: dict) -> str:
    tech_ctx = "\n".join(rag_result.get("technical_context", []))
    safety_ctx = "\n".join(rag_result.get("safety_context", []))

    return f"""You are a senior pipeline integrity engineer with 20 years of experience in Oil & Gas operations.

ANOMALY DETECTED:
{anomaly_desc}

TECHNICAL MANUAL CONTEXT (RAGuard - Technical DB):
{tech_ctx}

MANDATORY SAFETY PROTOCOLS (RAGuard - Safety DB):
{safety_ctx}

TASK: Generate a validated maintenance procedure that:
1. Addresses the detected anomaly with specific technical steps
2. STRICTLY complies with ALL mandatory safety protocols above
3. Includes specific parameter values (pressures, speeds, times)
4. Lists required PPE and personnel
5. Provides a 3-point safety validation checklist

Your response MUST follow this structure:
DIAGNOSIS: [Root cause analysis]
IMMEDIATE ACTIONS: [Emergency steps if critical]
MAINTENANCE PROCEDURE: [Step-by-step numbered procedure]
SAFETY REQUIREMENTS: [Mandatory safety conditions]
VALIDATION CHECKLIST: [3 mandatory checks before execution]

Response:"""


def generate_rule_based_recommendation(anomaly: dict, reading: dict) -> str:
    event = anomaly.get('event_type', 'normal')
    severity = anomaly.get('severity', 'NORMAL')

    if event == 'blockage':
        return f"""DIAGNOSIS: Pipeline blockage detected on Segment {reading['segment_id']}. High pressure ({reading['pressure']:.1f} PSI) with critically low flow ({reading['flow_rate']:.1f} L/min) indicates physical obstruction.

IMMEDIATE ACTIONS:
1. Alert operations supervisor immediately
2. Reduce pump speed by 200 RPM to avoid pressure intensification
3. Open bypass valve to redistribute flow

MAINTENANCE PROCEDURE:
1. Apply LOTO - isolate segment {reading['segment_id']}
2. Verify zero pressure with calibrated gauge
3. Inspect valve positions at both ends of segment
4. Deploy pipeline pig for mechanical obstruction removal
5. If pig fails, schedule physical inspection with fiber optic camera
6. Pressure test to 1.5x operating pressure after clearing

SAFETY REQUIREMENTS:
- Full PPE mandatory: fireproof coveralls, chemical goggles, flame-resistant gloves
- Minimum 2-person crew
- Gas monitoring device for H2S levels
- Fire suppression equipment on standby

VALIDATION CHECKLIST:
☐ Zero pressure confirmed before physical inspection
☐ LOTO applied and verified by supervisor
☐ Gas monitoring shows safe levels (LEL < 10%)"""

    elif event == 'leak':
        return f"""DIAGNOSIS: Potential leak detected on Segment {reading['segment_id']}. Low pressure ({reading['pressure']:.1f} PSI) and reduced flow ({reading['flow_rate']:.1f} L/min) indicate fluid escape.

IMMEDIATE ACTIONS:
1. Evacuate 500-foot exclusion zone
2. Activate Emergency Shutdown System (ESD)
3. Close all isolation valves for segment {reading['segment_id']}

MAINTENANCE PROCEDURE:
1. Apply LOTO on both sides of the suspected leak
2. Verify zero pressure state
3. Conduct acoustic emission scan to locate precise leak point
4. Apply temporary clamp repair for immediate containment
5. Schedule permanent weld repair within 48 hours
6. Pressure test repaired section to 110% operating pressure

SAFETY REQUIREMENTS:
- Emergency response team on standby
- Continuous atmospheric monitoring
- Hot Work Permit required for welding operations
- Wind direction assessment before any hot work

VALIDATION CHECKLIST:
☐ ESD activated and confirmed by control room
☐ Exclusion zone established and all personnel evacuated
☐ Atmospheric testing shows safe conditions"""

    elif event == 'surge':
        return f"""DIAGNOSIS: Pressure surge detected on Segment {reading['segment_id']}. Pressure {reading['pressure']:.1f} PSI exceeds normal operating range (75-90 PSI).

IMMEDIATE ACTIONS:
1. Throttle pump speed to 1000 RPM immediately
2. Open pressure relief valve
3. Monitor for 15-minute stabilization

MAINTENANCE PROCEDURE:
1. Reduce pump speed incrementally: current → 1200 → 1000 RPM
2. Open bypass pressure relief valve 25%
3. Monitor pressure gauge at 1-minute intervals
4. If pressure stabilizes, identify surge root cause
5. Inspect pump impeller for cavitation damage
6. Check pressure relief valve calibration

SAFETY REQUIREMENTS:
- Do NOT attempt physical maintenance while pressure > 90 PSI
- MAWP is 120 PSI - activate ESD if exceeded
- Monitor for pipeline fatigue stress indicators

VALIDATION CHECKLIST:
☐ Pressure stabilized below 90 PSI before maintenance
☐ Pump speed confirmed at safe operating RPM
☐ Pressure relief valve confirmed operational"""

    elif event == 'degradation':
        return f"""DIAGNOSIS: System degradation detected on Segment {reading['segment_id']}. Elevated energy consumption ({reading['energy_consumption']:.1f} kWh) with reduced pump efficiency (Speed: {reading['pump_speed']:.0f} RPM) indicates component wear.

IMMEDIATE ACTIONS:
1. Schedule maintenance within next 72 hours
2. Increase monitoring frequency to every 15 minutes
3. Prepare replacement parts: pump impeller, mechanical seal

MAINTENANCE PROCEDURE:
1. Apply LOTO and isolate segment during scheduled maintenance window
2. Inspect pump impeller for cavitation, erosion, or corrosion
3. Replace mechanical seal if vibration exceeds 0.5 mm/s
4. Check bearing temperatures - replace if > 70°C
5. Service heat exchanger and replace compressor oil
6. Calibrate pump speed sensors and energy meters
7. Run performance test at 1300 RPM baseline

SAFETY REQUIREMENTS:
- Schedule maintenance during low-demand period
- Full PPE required for all tasks
- Two-person crew mandatory

VALIDATION CHECKLIST:
☐ Performance metrics returned to baseline (Energy < 35 kWh)
☐ Pump speed stable at operating RPM
☐ Vibration levels within specification (< 0.5 mm/s)"""

    return "No significant anomaly detected. Continue routine monitoring per standard operating procedures."


async def call_ollama(prompt: str) -> tuple:
    """Call local Ollama API. Returns (response_text, is_available)."""
    try:
        async with httpx.AsyncClient(timeout=60.0) as client:
            response = await client.post(
                f"{OLLAMA_URL}/api/generate",
                json={
                    "model": OLLAMA_MODEL,
                    "prompt": prompt,
                    "stream": False,
                    "options": {
                        "temperature": 0.3,
                        "num_predict": 600,
                    }
                }
            )
            if response.status_code == 200:
                data = response.json()
                return data.get("response", ""), True
    except Exception as e:
        print(f"[Ollama] Not available: {e}")
    return "", False


if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=8000, reload=False)
