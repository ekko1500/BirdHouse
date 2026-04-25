export type SystemMode = 'auto' | 'manual';
export type RelayState = 'ON' | 'OFF';
export type RelaySource = 'Auto' | 'Manual' | 'Manual Override';

export interface SensorData {
  sensor1: number;
  sensor2: number;
  average: number;
  timestamp: string;
}

export interface SystemStatus {
  wifi: 'connected' | 'disconnected' | 'connecting';
  mqtt: 'connected' | 'disconnected' | 'connecting';
  lastMessage: string | null;
  mode: SystemMode;
  relay: RelayState;
  relaySource: RelaySource;
}

export interface LogEntry {
  id: string;
  type: 'mode' | 'relay' | 'sensor' | 'connection' | 'command';
  message: string;
  timestamp: string;
  severity: 'info' | 'warning' | 'alert';
}

export interface MqttConfig {
  broker: string;
  port: number;
  clientId: string;
}

export interface Thresholds {
  min: number;
  max: number;
}
