export interface HealthStatus {
  status: 'ok';
  uptimeSeconds: number;
  timestamp: string;
  mongoConnected: boolean;
}
