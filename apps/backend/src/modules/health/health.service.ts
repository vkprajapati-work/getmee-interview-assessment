import mongoose from 'mongoose';
import type { HealthStatus } from './health.types.js';

export class HealthService {
  public getStatus(): HealthStatus {
    return {
      status: 'ok',
      uptimeSeconds: Math.round(process.uptime()),
      timestamp: new Date().toISOString(),
      mongoConnected: mongoose.connection.readyState === 1,
    };
  }
}
