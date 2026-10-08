"""
Agentic Orchestrator: Uses Ollama LLM to autonomously determine
custom mathematical aggregation weights for the federated learning round.
Falls back gracefully if Ollama is unavailable.
"""
import json
import re
import logging
from typing import List, Dict, Any, AsyncGenerator
import httpx

logger = logging.getLogger(__name__)

OLLAMA_BASE_URL = "http://localhost:11434"
OLLAMA_MODEL = "llama3.2:3b"

SYSTEM_PROMPT = """You are an Agentic AI Orchestrator for a Federated Learning system.
Your role is to act as a MATHEMATICAL CONTROL PLANE, not a chatbot.

You will receive performance metadata from multiple retail store edge nodes.
Your task is to reason step-by-step and output PRECISE NUMERICAL AGGREGATION WEIGHTS
that will be used to combine the local models into a global forecasting model.

Rules:
1. Analyze each node's MSE (lower is better), data_volume (more data = more reliable), promo_rate, and holiday_rate.
2. Assign higher weights to nodes with lower MSE and higher data volume.
3. Penalize nodes with extremely high MSE (above 500,000).
4. Account for regional variance: nodes with high promo_rate or holiday_rate may have learned niche patterns.
5. Output ONLY a valid JSON object with the key "weights" containing a list of floats.
6. The weights do NOT need to sum to 1 (the system will normalize them).
7. Always output 10 weights corresponding to the 10 nodes in the order provided.

RESPOND WITH ONLY VALID JSON. NO MARKDOWN. NO EXPLANATION. JUST JSON."""

ANALYSIS_PROMPT_TEMPLATE = """
FEDERATED LEARNING ROUND METADATA — ANALYZE AND OUTPUT AGGREGATION WEIGHTS

Node Performance Summary:
{node_summary}

CRITICAL TASK: Output aggregation weights for each node based on their performance metrics.
Nodes with LOWER MSE and HIGHER data_volume should receive HIGHER weights.
Respond with ONLY this JSON (no markdown, no explanation):
{{"weights": [w1, w2, w3, w4, w5, w6, w7, w8, w9, w10], "reasoning": "brief one-line reason"}}
"""


async def ollama_is_available() -> bool:
    """Check if Ollama server is running."""
    try:
        async with httpx.AsyncClient(timeout=3.0) as client:
            resp = await client.get(f"{OLLAMA_BASE_URL}/api/tags")
            return resp.status_code == 200
    except Exception:
        return False


async def get_available_models() -> List[str]:
    """Return list of locally available Ollama models."""
    try:
        async with httpx.AsyncClient(timeout=5.0) as client:
            resp = await client.get(f"{OLLAMA_BASE_URL}/api/tags")
            data = resp.json()
            return [m["name"] for m in data.get("models", [])]
    except Exception:
        return []


def _build_node_summary(node_payloads: List[Dict[str, Any]]) -> str:
    """Format node metadata for the LLM prompt."""
    lines = []
    for i, node in enumerate(node_payloads):
        lines.append(
            f"Node {i+1} | Store #{node['store_id']} | "
            f"MSE: {node['mse']:.2f} | RMSE: {node['rmse']:.2f} | "
            f"Data Volume: {node['data_volume']} records | "
            f"Avg Sales: ${node['avg_sales']:.2f} | "
            f"Promo Rate: {node['promo_rate']*100:.1f}% | "
            f"Holiday Rate: {node['holiday_rate']*100:.1f}%"
        )
    return "\n".join(lines)


def _fallback_weights(node_payloads: List[Dict[str, Any]]) -> Dict[str, Any]:
    """Generate fallback weights using inverse-MSE when Ollama is unavailable."""
    import numpy as np

    mses = [max(p.get("mse", 9999), 1e-6) for p in node_payloads]
    inv_mse = [1.0 / m for m in mses]
    total = sum(inv_mse)
    weights = [round(w / total, 6) for w in inv_mse]

    return {
        "weights": weights,
        "reasoning": "Fallback: Inverse-MSE weighting (Ollama unavailable)",
        "method": "fallback_inverse_mse",
        "ollama_available": False,
        "raw_response": "N/A",
    }


async def run_agentic_aggregation(
    node_payloads: List[Dict[str, Any]],
    log_callback=None,
) -> Dict[str, Any]:
    """
    Main agentic aggregation function.
    Calls Ollama LLM to reason about node metadata and produce weights.

    Args:
        node_payloads: Edge node result payloads
        log_callback: Optional async callable to stream log lines to WebSocket

    Returns:
        Dict with weights, reasoning, and metadata
    """

    async def emit(msg: str):
        logger.info(msg)
        if log_callback:
            await log_callback(msg)

    await emit("🔍 [Agent] Checking Ollama availability...")

    if not await ollama_is_available():
        await emit("⚠️  [Agent] Ollama not running. Switching to fallback inverse-MSE strategy.")
        result = _fallback_weights(node_payloads)
        await emit(f"✅ [Agent] Fallback weights computed: {result['weights']}")
        return result

    models = await get_available_models()
    await emit(f"✅ [Agent] Ollama online. Available models: {models}")

    # Select best available model
    preferred = ["llama3.2:3b", "llama3.2", "llama3:8b", "llama2:7b", "mistral:7b"]
    selected_model = None
    for pref in preferred:
        for m in models:
            if pref in m.lower():
                selected_model = m
                break
        if selected_model:
            break
    if not selected_model and models:
        selected_model = models[0]
    if not selected_model:
        await emit("❌ [Agent] No models available in Ollama. Using fallback.")
        return _fallback_weights(node_payloads)

    await emit(f"🤖 [Agent] Selected model: {selected_model}")

    node_summary = _build_node_summary(node_payloads)
    await emit(f"📊 [Agent] Analyzing {len(node_payloads)} edge nodes...")
    await emit(f"📋 [Agent] Node Summary:\n{node_summary}")

    prompt = ANALYSIS_PROMPT_TEMPLATE.format(node_summary=node_summary)

    await emit("🧠 [Agent] Sending reasoning request to LLM...")

    try:
        # Increased timeout to 300s (5 minutes) for slower CPU inference
        async with httpx.AsyncClient(timeout=300.0) as client:
            payload = {
                "model": selected_model,
                "messages": [
                    {"role": "system", "content": SYSTEM_PROMPT},
                    {"role": "user", "content": prompt},
                ],
                "stream": False,
                "format": "json",
                "options": {"temperature": 0.1, "num_predict": 300},
            }
            resp = await client.post(
                f"{OLLAMA_BASE_URL}/api/chat",
                json=payload,
            )
            resp.raise_for_status()
            data = resp.json()
            raw_content = data["message"]["content"].strip()

        await emit(f"📨 [Agent] LLM Raw Response:\n{raw_content}")

        # Parse JSON from response
        # Try direct parse first
        parsed = None
        try:
            parsed = json.loads(raw_content)
        except json.JSONDecodeError:
            # Extract JSON block
            match = re.search(r"\{[\s\S]*\}", raw_content)
            if match:
                try:
                    parsed = json.loads(match.group())
                except Exception:
                    pass

        if not parsed or "weights" not in parsed:
            await emit("⚠️  [Agent] Could not parse LLM JSON. Using fallback.")
            return _fallback_weights(node_payloads)

        weights = parsed["weights"]
        reasoning = parsed.get("reasoning", "LLM-determined weights")

        # Validate length
        if len(weights) != len(node_payloads):
            await emit(f"⚠️  [Agent] Weight count mismatch ({len(weights)} vs {len(node_payloads)}). Adjusting...")
            if len(weights) > len(node_payloads):
                weights = weights[: len(node_payloads)]
            else:
                weights.extend([0.5] * (len(node_payloads) - len(weights)))

        # Ensure all positive
        weights = [max(float(w), 0.01) for w in weights]

        await emit(f"⚖️  [Agent] Final Agentic Weights: {[round(w, 4) for w in weights]}")
        await emit(f"💬 [Agent] Reasoning: {reasoning}")
        await emit("✅ [Agent] Agentic aggregation complete. Transmitting to global model.")

        return {
            "weights": weights,
            "reasoning": reasoning,
            "method": "agentic_llm",
            "ollama_available": True,
            "model_used": selected_model,
            "raw_response": raw_content,
        }

    except Exception as e:
        await emit(f"❌ [Agent] LLM call failed: {str(e)}. Falling back to inverse-MSE.")
        return _fallback_weights(node_payloads)
