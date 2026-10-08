"""
SCADA Data Processor
Handles loading, processing, and anomaly detection on the SCADA pipeline dataset.
"""
import pandas as pd
import numpy as np
from datetime import datetime
from typing import List, Dict, Any


class SCADAProcessor:
    """Processes SCADA telemetry data and detects anomalies."""

    THRESHOLDS = {
        "pressure_high": 90.0,
        "pressure_low": 55.0,
        "flow_rate_low": 2.5,
        "flow_rate_high": 7.0,
        "temperature_high": 40.0,
        "temperature_low": 25.0,
        "energy_high": 50.0,
        "pump_speed_low": 900.0,
    }

    def __init__(self, csv_path: str):
        self.csv_path = csv_path
        self.df = self._load_data()

    def _load_data(self) -> pd.DataFrame:
        df = pd.read_csv(self.csv_path)
        df['timestamp'] = pd.to_datetime(df['timestamp'])
        return df

    def get_summary_stats(self) -> Dict[str, Any]:
        """Return summary statistics for dashboard."""
        df = self.df
        return {
            "total_records": len(df),
            "total_segments": int(df['segment_id'].nunique()),
            "alarm_count": int(df['alarm_triggered'].sum()),
            "normal_count": int((df['event_type'] == 'normal').sum()),
            "blockage_count": int((df['event_type'] == 'blockage').sum()),
            "leak_count": int((df['event_type'] == 'leak').sum()),
            "surge_count": int((df['event_type'] == 'surge').sum()),
            "degradation_count": int((df['event_type'] == 'degradation').sum()),
            "avg_pressure": float(df['pressure'].mean()),
            "avg_flow_rate": float(df['flow_rate'].mean()),
            "avg_temperature": float(df['temperature'].mean()),
            "avg_energy": float(df['energy_consumption'].mean()),
            "max_pressure": float(df['pressure'].max()),
            "min_pressure": float(df['pressure'].min()),
            "anomaly_rate": float(df['alarm_triggered'].mean() * 100),
        }

    def get_time_series(self, limit: int = 200) -> List[Dict]:
        """Return time series data for charts."""
        df = self.df.sort_values('timestamp').tail(limit)
        records = []
        for _, row in df.iterrows():
            records.append({
                "timestamp": row['timestamp'].strftime('%Y-%m-%d %H:%M'),
                "pressure": float(row['pressure']),
                "flow_rate": float(row['flow_rate']),
                "temperature": float(row['temperature']),
                "energy_consumption": float(row['energy_consumption']),
                "pump_speed": float(row['pump_speed']),
                "segment_id": int(row['segment_id']),
                "event_type": str(row['event_type']),
                "alarm_triggered": int(row['alarm_triggered']),
            })
        return records

    def get_segment_stats(self) -> List[Dict]:
        """Aggregate stats per segment for pipeline map."""
        stats = []
        for seg_id, grp in self.df.groupby('segment_id'):
            dominant_event = grp['event_type'].value_counts().idxmax()
            alarm_rate = float(grp['alarm_triggered'].mean())
            health_score = max(0, 100 - alarm_rate * 100 - (
                (grp['pressure'].mean() - 75) / 75 * 20
            ))
            stats.append({
                "segment_id": int(seg_id),
                "avg_pressure": float(grp['pressure'].mean()),
                "avg_flow_rate": float(grp['flow_rate'].mean()),
                "avg_temperature": float(grp['temperature'].mean()),
                "alarm_rate": alarm_rate,
                "dominant_event": dominant_event,
                "health_score": float(min(100, max(0, health_score))),
                "record_count": int(len(grp)),
            })
        return stats

    def get_event_distribution(self) -> Dict[str, int]:
        """Return event type distribution."""
        counts = self.df['event_type'].value_counts()
        return {k: int(v) for k, v in counts.items()}

    def get_recent_alarms(self, limit: int = 20) -> List[Dict]:
        """Return recent alarm events."""
        alarms = self.df[self.df['alarm_triggered'] == 1].sort_values(
            'timestamp', ascending=False
        ).head(limit)
        result = []
        for _, row in alarms.iterrows():
            result.append({
                "timestamp": row['timestamp'].strftime('%Y-%m-%d %H:%M'),
                "segment_id": int(row['segment_id']),
                "event_type": str(row['event_type']),
                "pressure": float(row['pressure']),
                "flow_rate": float(row['flow_rate']),
                "temperature": float(row['temperature']),
                "severity": self._get_severity(row),
            })
        return result

    def _get_severity(self, row) -> str:
        if row['event_type'] in ['blockage', 'surge'] and row['pressure'] > 100:
            return 'CRITICAL'
        elif row['event_type'] in ['leak'] or row['pressure'] > 90:
            return 'HIGH'
        elif row['event_type'] == 'degradation':
            return 'MEDIUM'
        return 'LOW'

    def detect_anomaly(self, reading: Dict) -> Dict:
        """Detect anomaly in a manual reading."""
        anomalies = []
        severity = "NORMAL"
        event_type = "normal"

        p = reading.get('pressure', 75)
        fr = reading.get('flow_rate', 4.5)
        temp = reading.get('temperature', 32)
        energy = reading.get('energy_consumption', 25)
        pump_speed = reading.get('pump_speed', 1300)

        if p > self.THRESHOLDS['pressure_high'] and fr < self.THRESHOLDS['flow_rate_low']:
            anomalies.append(f"HIGH PRESSURE ({p:.1f} PSI) + LOW FLOW ({fr:.1f} L/min) → Possible BLOCKAGE")
            severity = "CRITICAL"
            event_type = "blockage"
        elif p > 95:
            anomalies.append(f"PRESSURE SURGE detected: {p:.1f} PSI (threshold: 90 PSI)")
            severity = "HIGH"
            event_type = "surge"
        elif p < self.THRESHOLDS['pressure_low'] or fr < self.THRESHOLDS['flow_rate_low']:
            anomalies.append(f"LOW PRESSURE ({p:.1f} PSI) or LOW FLOW ({fr:.1f} L/min) → Possible LEAK")
            severity = "HIGH"
            event_type = "leak"
        elif energy > self.THRESHOLDS['energy_high'] or (pump_speed < self.THRESHOLDS['pump_speed_low'] and pump_speed > 0):
            anomalies.append(f"SYSTEM DEGRADATION: Energy={energy:.1f}kWh, Pump Speed={pump_speed:.0f}RPM")
            severity = "MEDIUM"
            event_type = "degradation"

        if temp > self.THRESHOLDS['temperature_high']:
            anomalies.append(f"HIGH TEMPERATURE: {temp:.1f}°C (threshold: 40°C)")
            if severity == "NORMAL":
                severity = "MEDIUM"

        return {
            "anomalies": anomalies,
            "severity": severity,
            "event_type": event_type,
            "alarm_triggered": len(anomalies) > 0,
        }

    def get_pressure_heatmap(self) -> List[Dict]:
        """Return data for pressure heatmap by segment and hour."""
        df = self.df.copy()
        df['hour'] = df['timestamp'].dt.hour
        grouped = df.groupby(['segment_id', 'hour'])['pressure'].mean().reset_index()
        return grouped.to_dict(orient='records')
