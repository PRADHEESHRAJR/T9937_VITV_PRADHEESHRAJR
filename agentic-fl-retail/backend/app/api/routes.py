"""
API Routes for the Agentic-FL backend.
"""
import asyncio
import json
import logging
import numpy as np
from typing import List, Dict, Any, Optional
from fastapi import APIRouter, HTTPException, WebSocket, WebSocketDisconnect, Depends

from app.api.models import PredictionRequest, FLRunRequest
from app.api.auth import get_current_user, require_permission
from app.data.processor import (
    load_dataset,
    partition_data,
    get_dataset_stats,
    get_store_timeseries,
    get_feature_columns,
)
from app.federated.edge_node import EdgeNode
from app.federated.aggregator import aggregate
from app.federated.agent import run_agentic_aggregation, ollama_is_available

logger = logging.getLogger(__name__)
router = APIRouter()

# Global state (in-memory for simulation)
_dataset = None
_partitions = None
_edge_nodes: Dict[int, EdgeNode] = {}
_fl_results: Optional[Dict] = None
_dataset_stats: Optional[Dict] = None


def _ensure_data():
    global _dataset, _partitions, _dataset_stats
    if _dataset is None:
        logger.info("Loading Rossmann dataset...")
        _dataset = load_dataset()
        _partitions = partition_data(_dataset)
        _dataset_stats = get_dataset_stats(_dataset)
        # Initialize edge nodes
        for store_id, df in _partitions.items():
            _edge_nodes[store_id] = EdgeNode(store_id, df)
        logger.info(f"Loaded dataset: {len(_dataset)} rows, {len(_partitions)} edge nodes.")
    return _dataset, _partitions


# ─── Health ──────────────────────────────────────────────────────────────────

@router.get("/health")
async def health():
    _ensure_data()
    ollama_ok = await ollama_is_available()
    return {
        "status": "ok",
        "dataset_loaded": _dataset is not None,
        "edge_nodes": len(_edge_nodes),
        "ollama_available": ollama_ok,
    }


# ─── Dataset ─────────────────────────────────────────────────────────────────

@router.get("/dataset/stats")
async def dataset_stats():
    _ensure_data()
    return _dataset_stats


@router.get("/dataset/stores")
async def list_stores():
    _ensure_data()
    return {
        "stores": list(_edge_nodes.keys()),
        "total": len(_edge_nodes),
    }


@router.get("/dataset/store/{store_id}/timeseries")
async def store_timeseries(store_id: int):
    _ensure_data()
    if _dataset is None:
        raise HTTPException(404, "Dataset not loaded")
    ts = get_store_timeseries(_dataset, store_id)
    return {"store_id": store_id, "timeseries": ts}


@router.get("/dataset/store/{store_id}/info")
async def store_info(store_id: int):
    _ensure_data()
    if store_id not in _edge_nodes:
        raise HTTPException(404, f"Store {store_id} not in edge nodes")
    node = _edge_nodes[store_id]
    df = node.data
    return {
        "store_id": store_id,
        "total_records": int(len(df)),
        "date_range": {
            "start": str(df["Date"].min().date()),
            "end": str(df["Date"].max().date()),
        },
        "avg_sales": round(float(df["Sales"].mean()), 2),
        "total_sales": int(df["Sales"].sum()),
        "avg_customers": round(float(df["Customers"].mean()), 2),
        "promo_rate": round(float(df["Promo"].mean() * 100), 2),
        "holiday_rate": round(float((df["StateHoliday"] != 0).mean() * 100), 2),
        "is_trained": node.is_trained,
        "last_mse": node.last_mse,
    }


@router.get("/dataset/explorer")
async def data_explorer(page: int = 1, page_size: int = 50):
    _ensure_data()
    if _dataset is None:
        raise HTTPException(404, "Dataset not loaded")
    start = (page - 1) * page_size
    end = start + page_size
    subset = _dataset.iloc[start:end].copy()
    subset["Date"] = subset["Date"].astype(str)
    
    # Sanitize NaN/inf values to prevent JSON serialization errors
    import numpy as np
    subset.replace([np.inf, -np.inf], 0, inplace=True)
    subset.fillna(0, inplace=True)
    return {
        "data": subset.to_dict(orient="records"),
        "total": len(_dataset),
        "page": page,
        "page_size": page_size,
        "total_pages": (len(_dataset) + page_size - 1) // page_size,
    }


# ─── Federated Learning ──────────────────────────────────────────────────────

@router.post("/fl/run")
async def run_federated_learning(
    req: FLRunRequest,
    current_user: dict = Depends(require_permission("fl:run")),
):
    """
    Execute a full federated learning simulation.
    Returns round-by-round results with aggregation metrics.
    """
    global _fl_results
    _ensure_data()

    store_ids = list(_edge_nodes.keys())[: req.num_nodes]
    nodes = [_edge_nodes[sid] for sid in store_ids]

    all_rounds = []
    global_coef = None
    global_intercept = None

    initial_mse = None
    final_mse = None

    for round_num in range(1, req.fl_rounds + 1):
        logger.info(f"FL Round {round_num}/{req.fl_rounds}")

        # Train each edge node
        node_payloads = []
        for node in nodes:
            payload = node.train(global_coef, global_intercept)
            node_payloads.append(payload)

        # Agentic aggregation
        agentic_result = None
        agentic_weights = None
        reasoning = "FedAvg"

        if req.use_agent:
            agentic_result = await run_agentic_aggregation(node_payloads)
            agentic_weights = agentic_result.get("weights")
            reasoning = agentic_result.get("reasoning", "LLM-driven")
            method = "agentic"
        else:
            method = "fedavg"

        # Aggregate
        global_result = aggregate(node_payloads, agentic_weights, method)
        global_coef = np.array(global_result["global_coef"])
        global_intercept = global_result["global_intercept"]

        round_mse = global_result["estimated_global_mse"]
        if round_num == 1:
            initial_mse = round_mse
        final_mse = round_mse

        # Build round result
        weights_list = global_result.get("weights", [1.0 / len(node_payloads)] * len(node_payloads))
        round_result = {
            "round_num": round_num,
            "nodes": [
                {
                    **{k: v for k, v in p.items() if k not in ("coef", "intercept", "training_log", "feature_names")},
                    "weight": round(float(weights_list[i]), 6),
                    "training_log": p.get("training_log", []),
                }
                for i, p in enumerate(node_payloads)
            ],
            "global_mse": round_mse,
            "aggregation_method": method,
            "agentic_reasoning": reasoning,
            "weights": [round(float(w), 6) for w in weights_list],
            "agentic_raw": agentic_result.get("raw_response", "") if agentic_result else "",
            "ollama_available": agentic_result.get("ollama_available", False) if agentic_result else False,
        }
        all_rounds.append(round_result)

    improvement = 0.0
    if initial_mse and final_mse and initial_mse > 0:
        improvement = round((initial_mse - final_mse) / initial_mse * 100, 2)

    _fl_results = {
        "status": "completed",
        "total_rounds": req.fl_rounds,
        "rounds": all_rounds,
        "final_global_mse": final_mse,
        "improvement_pct": improvement,
        "ollama_available": all_rounds[-1].get("ollama_available", False) if all_rounds else False,
    }

    return _fl_results


@router.get("/fl/results")
async def get_fl_results():
    """Return the most recent FL run results."""
    if _fl_results is None:
        raise HTTPException(404, "No FL run completed yet. POST to /api/fl/run first.")
    return _fl_results


@router.get("/fl/status")
async def fl_status():
    """Return current FL system status."""
    _ensure_data()
    trained_nodes = [sid for sid, n in _edge_nodes.items() if n.is_trained]
    return {
        "total_nodes": len(_edge_nodes),
        "trained_nodes": len(trained_nodes),
        "trained_store_ids": trained_nodes,
        "fl_completed": _fl_results is not None,
        "last_global_mse": _fl_results["final_global_mse"] if _fl_results else None,
    }


# ─── Prediction ──────────────────────────────────────────────────────────────

@router.post("/predict")
async def predict_sales(req: PredictionRequest):
    """Predict sales for a store given manual feature inputs."""
    _ensure_data()

    from app.data.processor import IS_SYNTHETIC, get_feature_columns
    from app.data.instacart_ratios import (
        DOW_CATEGORY_RATIOS, PROMO_CATEGORY_BOOST,
        TOP_PRODUCTS_BY_DOW, TOP_PRODUCTS_PROMO,
        REORDER_RATES_BY_DOW, PEAK_HOUR_BY_DOW,
        MORNING_PCT_BY_DOW, EVENING_PCT_BY_DOW,
        AVG_BASKET_BY_DOW, ORGANIC_INDEX_BY_MONTH,
    )

    # Base features (always used)
    features = {
        "Customers":     req.customers,
        "Promo":         req.promo,
        "StateHoliday":  req.state_holiday,
        "SchoolHoliday": req.school_holiday,
        "DayOfWeek_num": req.day_of_week,
        "Month":         req.month,
        "WeekOfYear":    req.week_of_year,
        "Year":          req.year,
    }

    # Extra synthetic features (only when synthetic dataset loaded)
    if IS_SYNTHETIC:
        dow = max(1, min(7, req.day_of_week))
        rr = REORDER_RATES_BY_DOW[dow]
        features.update({
            "reorder_rate":          rr["overall"],
            "produce_reorder_rate":  rr["produce"],
            "dairy_reorder_rate":    rr["dairy"],
            "new_customer_ratio":    round(1 - rr["overall"], 3),
            "avg_basket_size":       AVG_BASKET_BY_DOW[dow] * (1.18 if req.promo else 1.0),
            "peak_hour":             PEAK_HOUR_BY_DOW[dow],
            "morning_demand_pct":    MORNING_PCT_BY_DOW[dow],
            "evening_demand_pct":    EVENING_PCT_BY_DOW[dow],
            "organic_demand_index":  ORGANIC_INDEX_BY_MONTH.get(req.month, 1.0),
            "week_trend":            0.0,
            "promo_lift_estimate":   1.25 if req.promo else 1.0,
        })

    # Predict
    if req.store_id in _edge_nodes:
        node = _edge_nodes[req.store_id]
        if not node.is_trained:
            node.train()
        prediction = node.predict(features)
    else:
        trained = [n for n in _edge_nodes.values() if n.is_trained]
        if not trained:
            for n in list(_edge_nodes.values())[:3]:
                n.train()
            trained = [n for n in _edge_nodes.values() if n.is_trained]
        node = trained[0] if trained else None
        prediction = node.predict(features) if node else 0.0

    confidence_low  = round(prediction * 0.85, 2)
    confidence_high = round(prediction * 1.15, 2)

    # ── Category Breakdown (always computed from Instacart ratios) ────────────
    dow = max(1, min(7, req.day_of_week))
    ratios = DOW_CATEGORY_RATIOS[dow]
    cat_sales = {}
    for cat, base_ratio in ratios.items():
        ratio = base_ratio * (PROMO_CATEGORY_BOOST[cat] if req.promo else 1.0)
        cat_sales[cat] = round(prediction * min(ratio, 0.45), 2)

    total_cat = sum(cat_sales.values())
    other_sales = round(max(0, prediction - total_cat), 2)

    # Risk labels
    def risk(val, rr_val, promo):
        score = rr_val * (1.3 if promo else 1.0)
        if val == 0: return "CLOSED"
        return "HIGH" if score > 0.80 else "MEDIUM" if score > 0.65 else "LOW"

    rr = REORDER_RATES_BY_DOW[dow]
    prod_src = TOP_PRODUCTS_PROMO if req.promo else TOP_PRODUCTS_BY_DOW

    category_breakdown = {
        "produce_sales":       cat_sales.get("produce", 0),
        "dairy_sales":         cat_sales.get("dairy", 0),
        "snacks_sales":        cat_sales.get("snacks", 0),
        "beverages_sales":     cat_sales.get("beverages", 0),
        "personal_care_sales": cat_sales.get("personal_care", 0),
        "other_sales":         other_sales,
        "produce_risk":        risk(cat_sales.get("produce", 0), rr["produce"], req.promo),
        "dairy_risk":          risk(cat_sales.get("dairy", 0), rr["dairy"], req.promo),
        "stockout_risk":       risk(prediction, rr["overall"], req.promo),
        "hours_to_stockout":   round(min((prediction * 0.25) / max(prediction / 8, 1), 12), 1),
        "top_product_name":    prod_src[dow]["top"],
        "second_product_name": prod_src[dow]["second"],
        "top_product_category":prod_src[dow]["category"],
        "peak_hour":           PEAK_HOUR_BY_DOW[dow],
        "morning_demand_pct":  MORNING_PCT_BY_DOW[dow],
        "evening_demand_pct":  EVENING_PCT_BY_DOW[dow],
        "avg_basket_size":     round(AVG_BASKET_BY_DOW[dow] * (1.18 if req.promo else 1.0), 1),
        "organic_demand_index":ORGANIC_INDEX_BY_MONTH.get(req.month, 1.0),
        "reorder_rate":        rr["overall"],
        "promo_lift_estimate": 1.25 if req.promo else 1.0,
    }

    return {
        "store_id":          req.store_id,
        "predicted_sales":   round(prediction, 2),
        "confidence_low":    confidence_low,
        "confidence_high":   confidence_high,
        "confidence_level":  "85%",
        "features_used":     features,
        "model_trained":     node.is_trained if node else False,
        "node_mse":          node.last_mse if node and node.is_trained else None,
        "category_breakdown":category_breakdown,
        "is_synthetic":      IS_SYNTHETIC,
        "dataset_features":  len(features),
    }


# ─── Agent Status ─────────────────────────────────────────────────────────────

@router.get("/agent/status")
async def agent_status():
    ollama_ok = await ollama_is_available()
    return {
        "ollama_available": ollama_ok,
        "ollama_url": "http://localhost:11434",
        "recommended_model": "llama3.2:3b",
    }


# ─── WebSocket: Live Agent Log ────────────────────────────────────────────────

@router.websocket("/ws/agent-log")
async def agent_log_ws(websocket: WebSocket):
    """
    WebSocket endpoint for streaming live LLM agent reasoning logs.
    """
    await websocket.accept()

    async def send_log(msg: str):
        try:
            await websocket.send_json({"type": "log", "message": msg})
        except Exception:
            pass

    try:
        while True:
            data = await websocket.receive_text()
            cmd = json.loads(data)

            if cmd.get("action") == "run_agent":
                await send_log("🚀 [System] WebSocket agent session started.")
                _ensure_data()

                store_ids = list(_edge_nodes.keys())[:10]
                nodes = [_edge_nodes[sid] for sid in store_ids]

                await send_log("⚙️  [System] Training edge nodes...")
                node_payloads = []
                for node in nodes:
                    payload = node.train()
                    node_payloads.append(payload)
                    await send_log(
                        f"✔ Node Store #{node.store_id} trained | "
                        f"MSE: {payload['mse']:.2f} | "
                        f"Records: {payload['data_volume']}"
                    )

                await send_log("🤖 [Agent] Starting autonomous aggregation reasoning...")
                result = await run_agentic_aggregation(node_payloads, log_callback=send_log)

                await websocket.send_json({
                    "type": "result",
                    "weights": result.get("weights", []),
                    "reasoning": result.get("reasoning", ""),
                    "ollama_available": result.get("ollama_available", False),
                })
                await send_log("🎯 [System] Agent session complete.")

    except WebSocketDisconnect:
        logger.info("WebSocket client disconnected.")
    except Exception as e:
        logger.error(f"WebSocket error: {e}")
        try:
            await websocket.send_json({"type": "error", "message": str(e)})
        except Exception:
            pass
