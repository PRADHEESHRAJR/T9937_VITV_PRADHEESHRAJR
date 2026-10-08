"""
Pydantic models for API request/response validation.
"""
from pydantic import BaseModel, Field
from typing import List, Optional, Dict, Any


class PredictionRequest(BaseModel):
    store_id: int = Field(..., description="Store ID (1-1115)")
    customers: float = Field(500.0, description="Expected number of customers")
    promo: int = Field(0, description="Is promotion active? (0 or 1)")
    state_holiday: int = Field(0, description="State holiday type (0=None,1=Public,2=Easter,3=Christmas)")
    school_holiday: int = Field(0, description="School holiday (0 or 1)")
    day_of_week: int = Field(3, description="Day of week (1=Mon to 7=Sun)")
    month: int = Field(6, description="Month (1-12)")
    week_of_year: int = Field(25, description="Week of year (1-52)")
    year: int = Field(2015, description="Year")


class FLRunRequest(BaseModel):
    num_nodes: int = Field(10, ge=2, le=20, description="Number of edge nodes to simulate")
    fl_rounds: int = Field(3, ge=1, le=10, description="Number of FL rounds")
    use_agent: bool = Field(True, description="Use LLM agent for aggregation")


class NodeMetadata(BaseModel):
    store_id: int
    data_volume: int
    mse: float
    rmse: float
    avg_sales: float
    promo_rate: float
    holiday_rate: float
    status: str
    weight: Optional[float] = None
    training_log: Optional[List[float]] = None


class FLRoundResult(BaseModel):
    round_num: int
    nodes: List[NodeMetadata]
    global_mse: float
    aggregation_method: str
    agentic_reasoning: Optional[str] = None
    weights: List[float]


class FLRunResult(BaseModel):
    status: str
    total_rounds: int
    rounds: List[FLRoundResult]
    final_global_mse: float
    improvement_pct: float
    ollama_available: bool
    agent_model: Optional[str] = None


# ── Synthetic Dataset Models ──────────────────────────────────────────────────

class CategoryBreakdown(BaseModel):
    """Per-category estimated sales derived from Instacart ratios."""
    produce_sales: float = 0.0
    dairy_sales: float = 0.0
    snacks_sales: float = 0.0
    beverages_sales: float = 0.0
    personal_care_sales: float = 0.0
    other_sales: float = 0.0

    # Stock risk per category
    produce_risk: str = "LOW"
    dairy_risk: str = "LOW"
    stockout_risk: str = "LOW"
    hours_to_stockout: float = 12.0

    # Top products
    top_product_name: str = ""
    second_product_name: str = ""
    top_product_category: str = ""

    # Demand timing
    peak_hour: int = 10
    morning_demand_pct: float = 0.27
    evening_demand_pct: float = 0.38

    # Seasonal signals
    avg_basket_size: float = 14.5
    organic_demand_index: float = 1.0
    reorder_rate: float = 0.63
    promo_lift_estimate: float = 1.0


class PredictionResult(BaseModel):
    store_id: int
    predicted_sales: float
    confidence_low: float
    confidence_high: float
    confidence_level: str
    features_used: Dict[str, float]
    model_trained: bool
    node_mse: Optional[float] = None

    # Synthetic enrichment (None when rossmann-only dataset)
    category_breakdown: Optional[CategoryBreakdown] = None
    is_synthetic: bool = False
    dataset_features: int = 8
