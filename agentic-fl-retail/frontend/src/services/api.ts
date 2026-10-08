// API service layer using fetch (no extra dependencies)
import type {
  DatasetStats,
  StoreTimeseries,
  StoreInfo,
  FLRunResult,
  PredictionRequest,
  PredictionResult,
  HealthStatus,
  AgentStatus,
  FLStatus,
} from '../types';

const BASE = '/api';

/** Attach JWT token from localStorage to every request. */
function authHeaders(): Record<string, string> {
  const token = localStorage.getItem('afl_token');
  return token ? { Authorization: `Bearer ${token}` } : {};
}

async function fetchJSON<T>(url: string, options?: RequestInit): Promise<T> {
  const res = await fetch(`${BASE}${url}`, {
    headers: {
      'Content-Type': 'application/json',
      ...authHeaders(),
      ...(options?.headers ?? {}),
    },
    ...options,
  });

  // Session expired → clear stored credentials
  if (res.status === 401) {
    localStorage.removeItem('afl_token');
    localStorage.removeItem('afl_user');
    window.location.href = '/login';
  }

  if (!res.ok) {
    const err = await res.json().catch(() => ({ detail: res.statusText }));
    throw new Error(err.detail || `HTTP ${res.status}`);
  }
  return res.json() as Promise<T>;
}

export const api = {
  // Health
  health:      () => fetchJSON<HealthStatus>('/health'),
  agentStatus: () => fetchJSON<AgentStatus>('/agent/status'),
  flStatus:    () => fetchJSON<FLStatus>('/fl/status'),

  // Dataset
  datasetStats: () => fetchJSON<DatasetStats>('/dataset/stats'),
  listStores:   () => fetchJSON<{ stores: number[]; total: number }>('/dataset/stores'),
  storeTimeseries: (storeId: number) =>
    fetchJSON<{ store_id: number; timeseries: StoreTimeseries[] }>(
      `/dataset/store/${storeId}/timeseries`
    ),
  storeInfo:    (storeId: number) => fetchJSON<StoreInfo>(`/dataset/store/${storeId}/info`),
  dataExplorer: (page: number, pageSize = 50) =>
    fetchJSON<{
      data: Record<string, unknown>[];
      total: number;
      page: number;
      total_pages: number;
    }>(`/dataset/explorer?page=${page}&page_size=${pageSize}`),

  // Federated Learning
  runFL: (numNodes = 10, flRounds = 3, useAgent = true) =>
    fetchJSON<FLRunResult>('/fl/run', {
      method: 'POST',
      body: JSON.stringify({ num_nodes: numNodes, fl_rounds: flRounds, use_agent: useAgent }),
    }),
  flResults: () => fetchJSON<FLRunResult>('/fl/results'),

  // Prediction
  predict: (req: PredictionRequest) =>
    fetchJSON<PredictionResult>('/predict', {
      method: 'POST',
      body: JSON.stringify(req),
    }),
};

export default api;
