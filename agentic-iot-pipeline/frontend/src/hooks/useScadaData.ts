import { useState, useEffect, useCallback } from 'react'
import axios from 'axios'

const API_BASE = '/api'

export interface SummaryStats {
  total_records: number
  total_segments: number
  alarm_count: number
  normal_count: number
  blockage_count: number
  leak_count: number
  surge_count: number
  degradation_count: number
  avg_pressure: number
  avg_flow_rate: number
  avg_temperature: number
  avg_energy: number
  max_pressure: number
  min_pressure: number
  anomaly_rate: number
}

export interface TimeSeriesPoint {
  timestamp: string
  pressure: number
  flow_rate: number
  temperature: number
  energy_consumption: number
  pump_speed: number
  segment_id: number
  event_type: string
  alarm_triggered: number
}

export interface SegmentStat {
  segment_id: number
  avg_pressure: number
  avg_flow_rate: number
  avg_temperature: number
  alarm_rate: number
  dominant_event: string
  health_score: number
  record_count: number
}

export interface AlarmRecord {
  timestamp: string
  segment_id: number
  event_type: string
  pressure: number
  flow_rate: number
  temperature: number
  severity: string
}

export function useScadaData() {
  const [summary, setSummary] = useState<SummaryStats | null>(null)
  const [timeSeries, setTimeSeries] = useState<TimeSeriesPoint[]>([])
  const [segments, setSegments] = useState<SegmentStat[]>([])
  const [events, setEvents] = useState<Record<string, number>>({})
  const [alarms, setAlarms] = useState<AlarmRecord[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [lastUpdate, setLastUpdate] = useState<Date>(new Date())

  const fetchAll = useCallback(async () => {
    try {
      const [summaryRes, tsRes, segRes, evRes, alRes] = await Promise.all([
        axios.get(`${API_BASE}/summary`),
        axios.get(`${API_BASE}/timeseries?limit=150`),
        axios.get(`${API_BASE}/segments`),
        axios.get(`${API_BASE}/events`),
        axios.get(`${API_BASE}/alarms?limit=20`),
      ])
      setSummary(summaryRes.data)
      setTimeSeries(tsRes.data)
      setSegments(segRes.data)
      setEvents(evRes.data)
      setAlarms(alRes.data)
      setError(null)
      setLastUpdate(new Date())
    } catch (err: any) {
      setError(err?.message || 'Failed to connect to backend. Make sure the server is running on port 8000.')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    fetchAll()
    const interval = setInterval(fetchAll, 30000) // refresh every 30s
    return () => clearInterval(interval)
  }, [fetchAll])

  return { summary, timeSeries, segments, events, alarms, loading, error, lastUpdate, refetch: fetchAll }
}
