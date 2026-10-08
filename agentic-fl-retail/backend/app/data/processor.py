"""
Dataset processor: loads and partitions the Rossmann (or synthetic) dataset.

Priority order:
  1. train_synthetic.csv  ← 30-feature enriched dataset (if exists)
  2. train_rossmann.csv   ← original 9-feature dataset (fallback)
"""
import os
import logging
import pandas as pd
import numpy as np
from typing import Dict, List

import sys
sys.path.append(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
from config import DATA_PATH, NUM_EDGE_NODES

logger = logging.getLogger(__name__)

# Synthetic dataset path (same folder as rossmann CSV)
_DATA_DIR = os.path.dirname(DATA_PATH)
SYNTHETIC_PATH = os.path.join(_DATA_DIR, "train_synthetic.csv")

# ── Feature groups ────────────────────────────────────────────────────────────
# Core features (always present)
BASE_FEATURE_COLS = [
    "Customers", "Promo", "StateHoliday", "SchoolHoliday",
    "DayOfWeek_num", "Month", "WeekOfYear", "Year",
]

# Extra features only available in synthetic dataset (safe, no Sales leakage)
SYNTHETIC_FEATURE_COLS = [
    "reorder_rate", "produce_reorder_rate", "dairy_reorder_rate",
    "new_customer_ratio", "avg_basket_size",
    "peak_hour", "morning_demand_pct", "evening_demand_pct",
    "organic_demand_index", "week_trend", "promo_lift_estimate",
]

# Category breakdown columns (derived from Sales — output only, not ML features)
CATEGORY_COLS = [
    "produce_sales", "dairy_sales", "snacks_sales",
    "beverages_sales", "personal_care_sales",
]

# Runtime flag — set after load
IS_SYNTHETIC: bool = False


def load_dataset() -> pd.DataFrame:
    """Load the best available dataset and perform feature engineering."""
    global IS_SYNTHETIC

    # Choose source
    if os.path.exists(SYNTHETIC_PATH):
        path = SYNTHETIC_PATH
        IS_SYNTHETIC = True
        logger.info("📦 Loading SYNTHETIC dataset (30 features): %s", path)
    else:
        path = DATA_PATH
        IS_SYNTHETIC = False
        logger.info("📦 Loading ROSSMANN dataset (9 features): %s", path)

    df = pd.read_csv(path, low_memory=False, parse_dates=["Date"])

    # Drop closed-store rows
    df = df[(df["Open"] == 1) & (df["Sales"] > 0)].copy()

    # Core feature engineering (always needed)
    df["Year"]        = df["Date"].dt.year
    df["Month"]       = df["Date"].dt.month
    df["WeekOfYear"]  = df["Date"].dt.isocalendar().week.astype(int)
    df["DayOfWeek_num"] = df["DayOfWeek"].astype(int)

    # Encode StateHoliday
    df["StateHoliday"] = df["StateHoliday"].replace({"0": 0, "a": 1, "b": 2, "c": 3})
    df["StateHoliday"] = pd.to_numeric(df["StateHoliday"], errors="coerce").fillna(0)

    # Clean up any infinites introduced by feature engineering (e.g., week_trend)
    df.replace([np.inf, -np.inf], np.nan, inplace=True)
    df.fillna(0, inplace=True)

    logger.info(
        "✅ Dataset loaded: %d rows × %d cols | Stores: %d | Synthetic: %s",
        len(df), len(df.columns), df["Store"].nunique(), IS_SYNTHETIC,
    )
    return df


def get_feature_columns() -> List[str]:
    """Return feature columns appropriate for the loaded dataset."""
    if IS_SYNTHETIC:
        return BASE_FEATURE_COLS + SYNTHETIC_FEATURE_COLS
    return BASE_FEATURE_COLS


def get_top_stores(df: pd.DataFrame, n: int = NUM_EDGE_NODES) -> List[int]:
    """Return the top N stores by total sales volume."""
    return (
        df.groupby("Store")["Sales"]
        .sum()
        .nlargest(n)
        .index.tolist()
    )


def partition_data(df: pd.DataFrame) -> Dict[int, pd.DataFrame]:
    """Partition dataset by store ID into isolated edge node datasets."""
    top_stores = get_top_stores(df)
    return {
        store_id: df[df["Store"] == store_id].copy().reset_index(drop=True)
        for store_id in top_stores
    }


def get_dataset_stats(df: pd.DataFrame) -> dict:
    """Return high-level statistics about the full dataset."""
    stats: dict = {
        "total_records":    int(len(df)),
        "total_stores":     int(df["Store"].nunique()),
        "date_range": {
            "start": str(df["Date"].min().date()),
            "end":   str(df["Date"].max().date()),
        },
        "avg_daily_sales":  round(float(df["Sales"].mean()), 2),
        "max_daily_sales":  int(df["Sales"].max()),
        "min_daily_sales":  int(df["Sales"].min()),
        "total_revenue":    int(df["Sales"].sum()),
        "avg_customers":    round(float(df["Customers"].mean()), 2),
        "promotion_rate":   round(float(df["Promo"].mean() * 100), 2),
        "holiday_rate":     round(float((df["StateHoliday"] != 0).mean() * 100), 2),
        "sales_by_month":       df.groupby("Month")["Sales"].mean().round(2).to_dict(),
        "sales_by_dayofweek":   df.groupby("DayOfWeek")["Sales"].mean().round(2).to_dict(),
        "top_10_stores":        df.groupby("Store")["Sales"].sum().nlargest(10).astype(int).to_dict(),
        "is_synthetic":         IS_SYNTHETIC,
        "feature_count":        len(get_feature_columns()),
    }

    # Append category stats if synthetic
    if IS_SYNTHETIC:
        for cat in CATEGORY_COLS:
            if cat in df.columns:
                stats[f"avg_{cat}"] = round(float(df[cat].mean()), 2)

    return stats


def get_store_timeseries(df: pd.DataFrame, store_id: int) -> List[dict]:
    """Return monthly aggregated timeseries for a specific store."""
    store_df = df[df["Store"] == store_id].copy()
    store_df["YearMonth"] = store_df["Date"].dt.to_period("M").astype(str)
    monthly = (
        store_df.groupby("YearMonth")
        .agg(
            avg_sales=("Sales", "mean"),
            total_sales=("Sales", "sum"),
            avg_customers=("Customers", "mean"),
            promo_days=("Promo", "sum"),
        )
        .reset_index()
    )
    return monthly.to_dict(orient="records")


def compute_category_breakdown(predicted_sales: float, day_of_week: int,
                                promo: int) -> dict:
    """
    Given a predicted sales figure, compute estimated per-category revenue.
    Uses the same Instacart ratios as the synthesis script.
    Called at prediction time — works even without synthetic dataset.
    """
    from app.data.instacart_ratios import DOW_CATEGORY_RATIOS, PROMO_CATEGORY_BOOST

    dow = max(1, min(7, int(day_of_week)))
    ratios = DOW_CATEGORY_RATIOS[dow]

    breakdown = {}
    for cat, base_ratio in ratios.items():
        if promo:
            ratio = base_ratio * PROMO_CATEGORY_BOOST[cat]
        else:
            ratio = base_ratio
        ratio = min(ratio, 0.45)
        breakdown[f"{cat}_sales"] = round(predicted_sales * ratio, 2)

    total_cat = sum(breakdown.values())
    breakdown["other_sales"] = round(max(0, predicted_sales - total_cat), 2)
    return breakdown
