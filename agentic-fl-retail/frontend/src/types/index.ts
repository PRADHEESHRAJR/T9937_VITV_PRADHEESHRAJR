// API Types for Agentic-FL System

export interface DatasetStats {
  total_records: number;
  total_stores: number;
  date_range: { start: string; end: string };
  avg_daily_sales: number;
  max_daily_sales: number;
  min_daily_sales: number;
  total_revenue: number;
  avg_customers: number;
  promotion_rate: number;
  holiday_rate: number;
  sales_by_month: Record<string, number>;
  sales_by_dayofweek: Record<string, number>;
  top_10_stores: Record<string, number>;
}

export interface StoreTimeseries {
  YearMonth: string;
  avg_sales: number;
  total_sales: number;
  avg_customers: number;
  promo_days: number;
}

export interface StoreInfo {
  store_id: number;
  total_records: number;
  date_range: { start: string; end: string };
  avg_sales: number;
  total_sales: number;
  avg_customers: number;
  promo_rate: number;
  holiday_rate: number;
  is_trained: boolean;
  last_mse: number | null;
}

export interface NodeResult {
  store_id: number;
  data_volume: number;
  mse: number;
  rmse: number;
  avg_sales: number;
  promo_rate: number;
  holiday_rate: number;
  status: string;
  weight: number;
  training_log: number[];
}

export interface FLRound {
  round_num: number;
  nodes: NodeResult[];
  global_mse: number;
  aggregation_method: string;
  agentic_reasoning: string;
  weights: number[];
  agentic_raw: string;
  ollama_available: boolean;
}

export interface FLRunResult {
  status: string;
  total_rounds: number;
  rounds: FLRound[];
  final_global_mse: number;
  improvement_pct: number;
  ollama_available: boolean;
}

export interface PredictionRequest {
  store_id: number;
  customers: number;
  promo: number;
  state_holiday: number;
  school_holiday: number;
  day_of_week: number;
  month: number;
  week_of_year: number;
  year: number;
}

export interface PredictionResult {
  store_id: number;
  predicted_sales: number;
  confidence_low: number;
  confidence_high: number;
  confidence_level: string;
  features_used: Record<string, number>;
  model_trained: boolean;
  node_mse: number | null;
}

export interface HealthStatus {
  status: string;
  dataset_loaded: boolean;
  edge_nodes: number;
  ollama_available: boolean;
}

export interface AgentStatus {
  ollama_available: boolean;
  ollama_url: string;
  recommended_model: string;
}

export interface FLStatus {
  total_nodes: number;
  trained_nodes: number;
  trained_store_ids: number[];
  fl_completed: boolean;
  last_global_mse: number | null;
}

export type NavPage = 
  | 'dashboard' 
  | 'federated' 
  | 'stores' 
  | 'agent' 
  | 'prediction' 
  | 'explorer';

// ─── Auth / RBAC Types ───────────────────────────────────────────────────────

export type UserRole = 'admin' | 'supervisor' | 'analyst' | 'viewer';

export interface User {
  username: string;
  full_name: string;
  email: string;
  role: UserRole;
  avatar: string;
  badge_color: string;
  permissions?: string[];
}

export interface AuthToken {
  access_token: string;
  token_type: string;
  user: User;
}

export const ROLE_LABELS: Record<UserRole, string> = {
  admin: 'Administrator',
  supervisor: 'Supervisor',
  analyst: 'Analyst',
  viewer: 'Viewer',
};

export const ROLE_COLORS: Record<UserRole, string> = {
  admin: '#f43f5e',
  supervisor: '#f59e0b',
  analyst: '#0ea5e9',
  viewer: '#64748b',
};

/** Pages each role can access */
export const ROLE_PAGES: Record<UserRole, string[]> = {
  admin:      ['/', '/federated', '/stores', '/agent', '/predict', '/explorer', '/tomorrow'],
  supervisor: ['/', '/federated', '/stores', '/predict', '/explorer', '/tomorrow'],
  analyst:    ['/', '/stores', '/predict', '/explorer', '/tomorrow'],
  viewer:     ['/', '/explorer', '/tomorrow'],
};

/** Whether a role can trigger FL training */
export const CAN_RUN_FL: Record<UserRole, boolean> = {
  admin: true, supervisor: true, analyst: false, viewer: false,
};
