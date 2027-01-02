export type SystemMode = 'auto' | 'manual';
export type RelayState = 'ON' | 'OFF';
export type RelaySource = 'Auto' | 'Manual' | 'Manual Override';

export interface SensorData {
  humidity: number;
  temperature: number;
  dht1_temp?: number | null;
  dht1_hum?: number | null;
  dht2_temp?: number | null;
  dht2_hum?: number | null;
  threshold?: number;
  humidity_threshold?: number;
  interval?: number;
  contactor?: string;
  mist?: string;
  timestamp: string;
}

export interface SystemStatus {
  wifi: 'connected' | 'disconnected' | 'connecting';
  mqtt: 'connected' | 'disconnected' | 'connecting';
  lastMessage: string | null;
  mode: SystemMode;
  mist: RelayState;
  relaySource: RelaySource;
}

export interface LogEntry {
  id: string;
  type: 'mode' | 'relay' | 'sensor' | 'connection' | 'command';
  message: string;
  timestamp: string;
  severity: 'info' | 'warning' | 'alert';
}

export interface SensorEvent {
  id: string;
  event: 'power_reset' | 'sensor_recovered';
  failed?: string[];
  reset_count?: number;
  time: string;
}

export interface MqttConfig {
  broker: string;
  port: number;
  clientId: string;
}

export interface Thresholds {
  humidity: number;
  temperature: number;
}
