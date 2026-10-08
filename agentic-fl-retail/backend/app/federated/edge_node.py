"""
Edge Node: Simulates an isolated retail store FL participant.
Trains a local SGDRegressor and returns weights + metadata.
"""
import numpy as np
import pandas as pd
from sklearn.linear_model import SGDRegressor
from sklearn.preprocessing import StandardScaler
from sklearn.metrics import mean_squared_error
from typing import Dict, Any, List
import sys
import os

sys.path.append(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
from app.data.processor import get_feature_columns


FEATURE_COLS = get_feature_columns()


class EdgeNode:
    """
    Simulates a federated learning edge node (retail store).
    Raw data never leaves this node — only weights + metadata are shared.
    """

    def __init__(self, store_id: int, data: pd.DataFrame):
        self.store_id = store_id
        self.data = data
        self.model = SGDRegressor(
            loss="squared_error",
            penalty="l2",
            alpha=0.001,
            max_iter=200,
            tol=1e-4,
            random_state=42,
            warm_start=True,
        )
        self.scaler = StandardScaler()
        self.is_trained = False
        self.last_mse = None
        self.last_coef = None
        self.last_intercept = None
        self.training_log: List[float] = []

    def _prepare_features(self) -> tuple:
        df = self.data.copy()
        # Drop rows with any missing feature
        df = df.dropna(subset=FEATURE_COLS + ["Sales"])
        X = df[FEATURE_COLS].values.astype(float)
        y = df["Sales"].values.astype(float)
        return X, y

    def train(self, global_coef: np.ndarray = None, global_intercept: float = None) -> Dict[str, Any]:
        """
        Train the local model. If global weights provided, warm-start from them.
        Returns a secure JSON payload (no raw data).
        """
        X, y = self._prepare_features()
        n_samples = len(X)

        if n_samples < 10:
            return self._empty_payload()

        # Split 80/20
        split = int(0.8 * n_samples)
        X_train, X_test = X[:split], X[split:]
        y_train, y_test = y[:split], y[split:]

        # Scale
        X_train_scaled = self.scaler.fit_transform(X_train)
        X_test_scaled = self.scaler.transform(X_test)

        # Warm-start with global model if provided
        if global_coef is not None and self.is_trained:
            self.model.coef_ = global_coef.copy()
            self.model.intercept_ = np.array([global_intercept])

        # Incremental training epochs
        self.training_log = []
        for epoch in range(10):
            self.model.partial_fit(X_train_scaled, y_train)
            y_pred_train = self.model.predict(X_train_scaled)
            epoch_mse = mean_squared_error(y_train, y_pred_train)
            self.training_log.append(round(float(epoch_mse), 2))

        # Evaluate
        y_pred = self.model.predict(X_test_scaled)
        mse = float(mean_squared_error(y_test, y_pred))
        rmse = float(np.sqrt(mse))

        self.last_mse = mse
        self.last_coef = self.model.coef_.tolist()
        self.last_intercept = float(self.model.intercept_[0])
        self.is_trained = True

        # Return ONLY non-sensitive metadata + weights
        return {
            "store_id": self.store_id,
            "data_volume": n_samples,
            "mse": round(mse, 4),
            "rmse": round(rmse, 4),
            "coef": self.last_coef,
            "intercept": self.last_intercept,
            "training_log": self.training_log,
            "feature_names": FEATURE_COLS,
            "promo_rate": round(float(self.data["Promo"].mean()), 4),
            "holiday_rate": round(float((self.data["StateHoliday"] != 0).mean()), 4),
            "avg_sales": round(float(self.data["Sales"].mean()), 2),
            "status": "trained",
        }

    def predict(self, features: Dict[str, float]) -> float:
        """Generate a sales prediction from manual feature input."""
        if not self.is_trained:
            return 0.0
        try:
            X = np.array([[features.get(col, 0) for col in FEATURE_COLS]], dtype=float)
            X_scaled = self.scaler.transform(X)
            pred = float(self.model.predict(X_scaled)[0])
            return max(0.0, round(pred, 2))
        except Exception:
            return 0.0

    def _empty_payload(self) -> Dict[str, Any]:
        return {
            "store_id": self.store_id,
            "data_volume": 0,
            "mse": 9999.0,
            "rmse": 9999.0,
            "coef": [0.0] * len(FEATURE_COLS),
            "intercept": 0.0,
            "training_log": [],
            "feature_names": FEATURE_COLS,
            "promo_rate": 0.0,
            "holiday_rate": 0.0,
            "avg_sales": 0.0,
            "status": "insufficient_data",
        }
