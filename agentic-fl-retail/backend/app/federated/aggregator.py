"""
Federated Aggregator: combines edge node model weights into a global model.
Supports both FedAvg (static) and Agentic (LLM-driven) weight strategies.
"""
import numpy as np
from typing import List, Dict, Any
import math


def fedavg_weights(node_payloads: List[Dict[str, Any]]) -> np.ndarray:
    """Classic FedAvg: weight by data volume."""
    total_volume = sum(p["data_volume"] for p in node_payloads)
    if total_volume == 0:
        return np.ones(len(node_payloads)) / len(node_payloads)
    return np.array([p["data_volume"] / total_volume for p in node_payloads])


def inverse_mse_weights(node_payloads: List[Dict[str, Any]]) -> np.ndarray:
    """Weight nodes by inverse MSE (better models get more weight)."""
    mses = np.array([max(p["mse"], 1e-6) for p in node_payloads])
    inv_mse = 1.0 / mses
    return inv_mse / inv_mse.sum()


def aggregate(
    node_payloads: List[Dict[str, Any]],
    agentic_weights: List[float] = None,
    method: str = "agentic",
) -> Dict[str, Any]:
    """
    Aggregate local model weights into a global model.

    Args:
        node_payloads: List of edge node result payloads
        agentic_weights: Optional custom weights from the LLM agent
        method: 'agentic', 'fedavg', or 'inverse_mse'

    Returns:
        Global model dict with aggregated coef + intercept
    """
    valid_payloads = [p for p in node_payloads if p["status"] == "trained"]
    if not valid_payloads:
        return {"coef": None, "intercept": None, "method": method, "weights": []}

    n = len(valid_payloads)
    num_features = len(valid_payloads[0]["coef"])

    # Determine aggregation weights
    if method == "agentic" and agentic_weights and len(agentic_weights) == n:
        weights = np.array(agentic_weights, dtype=float)
        # Normalize to sum to 1
        weights = weights / weights.sum()
    elif method == "inverse_mse":
        weights = inverse_mse_weights(valid_payloads)
    else:
        weights = fedavg_weights(valid_payloads)

    # Weighted average of coefficients
    global_coef = np.zeros(num_features)
    global_intercept = 0.0
    for i, payload in enumerate(valid_payloads):
        global_coef += weights[i] * np.array(payload["coef"])
        global_intercept += weights[i] * payload["intercept"]

    # Compute weighted global MSE estimate
    weighted_mse = sum(
        weights[i] * valid_payloads[i]["mse"] for i in range(n)
    )

    return {
        "global_coef": global_coef.tolist(),
        "global_intercept": float(global_intercept),
        "method": method,
        "weights": weights.tolist(),
        "store_ids": [p["store_id"] for p in valid_payloads],
        "node_mses": [p["mse"] for p in valid_payloads],
        "estimated_global_mse": round(float(weighted_mse), 4),
        "num_nodes": n,
    }
