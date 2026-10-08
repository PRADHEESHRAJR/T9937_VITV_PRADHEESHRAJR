"""
Configuration settings for the Agentic-FL backend.
"""
import os

# --- Data ---
DATA_PATH = os.path.join(os.path.dirname(__file__), "..", "data", "train_rossmann.csv")

# --- Federated Learning ---
NUM_EDGE_NODES = 10          # Number of simulated edge nodes (stores)
FL_ROUNDS = 3                # Number of FL communication rounds
TOP_STORES_BY_SALES = True   # Use top N stores by total sales for demo clarity

# --- Ollama / LLM ---
OLLAMA_BASE_URL = "http://localhost:11434"
OLLAMA_MODEL = "phi3"          # Microsoft Phi-3 — fast and accurate on i5 laptop

# --- App ---
APP_HOST = "127.0.0.1"
APP_PORT = 8080
CORS_ORIGINS = [
    "http://localhost:5173", "http://127.0.0.1:5173",
    "http://localhost:3000", "http://127.0.0.1:3000",
]
