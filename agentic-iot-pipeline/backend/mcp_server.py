"""
MCP Server using FastMCP SDK
Implements the Model Context Protocol for secure AI tool invocations.
"""
import json
import sys
import os

# Add parent to path
sys.path.insert(0, os.path.dirname(__file__))

from rag_engine import RAGuardEngine

DATA_DIR = os.path.join(os.path.dirname(__file__), 'data')

# Lazy-load the RAG engine
_rag_engine = None


def get_rag_engine() -> RAGuardEngine:
    global _rag_engine
    if _rag_engine is None:
        _rag_engine = RAGuardEngine(DATA_DIR)
    return _rag_engine


def retrieve_technical_fix(anomaly_description: str) -> dict:
    """MCP Tool: Retrieve technical maintenance procedures."""
    engine = get_rag_engine()
    results = engine.retrieve_technical(anomaly_description, k=3)
    return {
        "tool": "retrieve_technical_fix",
        "query": anomaly_description,
        "results": results,
        "source": "Technical Manuals FAISS Index"
    }


def validate_safety_protocol(proposed_action: str) -> dict:
    """MCP Tool: Validate action against safety protocols."""
    engine = get_rag_engine()
    results = engine.retrieve_safety(proposed_action, k=3)

    # Safety gate: check for forbidden patterns
    forbidden_keywords = [
        "bypass", "disable", "override", "skip loto", "ignore alarm",
        "pressurize without", "weld live"
    ]
    action_lower = proposed_action.lower()
    safety_violations = [kw for kw in forbidden_keywords if kw in action_lower]

    return {
        "tool": "validate_safety_protocol",
        "proposed_action": proposed_action,
        "safety_context": results,
        "safety_violations": safety_violations,
        "is_safe": len(safety_violations) == 0,
        "source": "Safety Protocols FAISS Index"
    }


def multi_rag_diagnose(anomaly_description: str) -> dict:
    """MCP Tool: Full RAGuard diagnosis - technical + safety simultaneously."""
    engine = get_rag_engine()
    result = engine.multi_rag_query(anomaly_description)
    return {
        "tool": "multi_rag_diagnose",
        **result
    }


# MCP tool registry (called by main.py)
MCP_TOOLS = {
    "retrieve_technical_fix": retrieve_technical_fix,
    "validate_safety_protocol": validate_safety_protocol,
    "multi_rag_diagnose": multi_rag_diagnose,
}


def call_tool(tool_name: str, **kwargs) -> dict:
    """Dispatch an MCP tool call."""
    if tool_name not in MCP_TOOLS:
        return {"error": f"Unknown tool: {tool_name}"}
    return MCP_TOOLS[tool_name](**kwargs)
