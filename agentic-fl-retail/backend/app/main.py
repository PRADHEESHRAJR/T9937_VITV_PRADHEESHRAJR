"""
FastAPI main application entrypoint.
"""
import logging
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.api.routes import router
from app.api.auth import auth_router
from app.config import CORS_ORIGINS

logging.basicConfig(
    level=logging.INFO,
    format="%(asctime)s | %(levelname)s | %(name)s | %(message)s",
)

app = FastAPI(
    title="Agentic-FL Retail Forecasting API",
    description=(
        "Federated Agentic AI System for Privacy-Preserving Retail Demand Forecasting. "
        "Powered by Ollama LLM + Scikit-Learn SGDRegressor on Rossmann Store Sales data."
    ),
    version="1.0.0",
    docs_url="/docs",
    redoc_url="/redoc",
)

# CORS for React dev server
app.add_middleware(
    CORSMiddleware,
    allow_origins=CORS_ORIGINS,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(router, prefix="/api")
app.include_router(auth_router, prefix="/api")


@app.get("/")
async def root():
    return {
        "message": "Agentic-FL Retail Forecasting API",
        "docs": "/docs",
        "version": "1.0.0",
    }
