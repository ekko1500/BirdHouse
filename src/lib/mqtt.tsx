import { createContext, useContext, useEffect, useState, useCallback, useRef } from 'react';
import mqtt from 'mqtt';
import type { SystemStatus, SensorData, LogEntry, MqttConfig, Thresholds, SystemMode, RelayState } from '../types';
import { toast } from 'sonner';

interface MqttContextType {
  status: SystemStatus;
  sensors: SensorData;
  logs: LogEntry[];
  thresholds: Thresholds;
  chartData: (SensorData & { time: string })[];
  config: MqttConfig;
  updateConfig: (config: MqttConfig) => void;
  updateThresholds: (thresholds: Thresholds) => void;
  toggleMode: () => void;
  toggleRelay: (state: RelayState) => void;
  clearLogs: () => void;
  clearChart: () => void;
  connect: () => void;
  disconnect: () => void;
}

const MqttContext = createContext<MqttContextType | null>(null);

const TOPICS = {
  SENSOR1: 'home/humidifier/sensor1',
  SENSOR2: 'home/humidifier/sensor2',
  RELAY: 'home/humidifier/relay',
  MODE: 'home/humidifier/mode',
  COMMAND: 'home/humidifier/command',
};

export const MqttProvider = ({ children }: { children: React.ReactNode }) => {
  const [config, setConfig] = useState<MqttConfig>({
    broker: 'broker.emqx.io',
    port: 8083, // WebSockets port for EMQX
    clientId: `webclient_${Math.random().toString(16).slice(2, 10)}`,
  });

  const [thresholds, setThresholds] = useState<Thresholds>({ min: 40, max: 60 });
  const [client, setClient] = useState<mqtt.MqttClient | null>(null);
  const [status, setStatus] = useState<SystemStatus>({
    wifi: 'connected', // Mocking ESP32 wifi as connected initially
    mqtt: 'disconnected',
    lastMessage: null,
    mode: 'auto',
    relay: 'OFF',
    relaySource: 'Auto',
  });

  const [sensors, setSensors] = useState<SensorData>({
    sensor1: 0,
    sensor2: 0,
    average: 0,
    timestamp: new Date().toLocaleTimeString(),
  });

  const [logs, setLogs] = useState<LogEntry[]>([]);
  const [chartData, setChartData] = useState<(SensorData & { time: string })[]>([]);

  const addLog = useCallback((type: LogEntry['type'], message: string, severity: LogEntry['severity'] = 'info') => {
    const newLog: LogEntry = {
      id: Math.random().toString(36).substr(2, 9),
      type,
      message,
      timestamp: new Date().toLocaleTimeString(),
      severity,
    };
    setLogs((prev) => [newLog, ...prev].slice(0, 50));
  }, []);

  const connect = useCallback(() => {
    if (client) client.end();

    const url = `ws://${config.broker}:${config.port}/mqtt`;
    setStatus((prev) => ({ ...prev, mqtt: 'connecting' }));
    
    const mqttClient = mqtt.connect(url, {
      clientId: config.clientId,
      clean: true,
      reconnectPeriod: 5000,
    });

    mqttClient.on('connect', () => {
      setStatus((prev) => ({ ...prev, mqtt: 'connected' }));
      toast.success('Connected to MQTT Broker');
      addLog('connection', `Connected to ${config.broker}`);
      
      mqttClient.subscribe([
        TOPICS.SENSOR1,
        TOPICS.SENSOR2,
        TOPICS.RELAY,
        TOPICS.MODE,
      ]);
    });

    mqttClient.on('error', (err) => {
      console.error('MQTT Error:', err);
      toast.error('MQTT Connection Error');
      setStatus((prev) => ({ ...prev, mqtt: 'disconnected' }));
    });

    mqttClient.on('message', (topic, payload) => {
      const msg = payload.toString();
      setStatus((prev) => ({ ...prev, lastMessage: new Date().toLocaleTimeString() }));

      if (topic === TOPICS.SENSOR1) {
        const val = parseFloat(msg);
        setSensors((prev) => {
          const avg = (val + prev.sensor2) / 2;
          return { ...prev, sensor1: val, average: avg, timestamp: new Date().toLocaleTimeString() };
        });
      } else if (topic === TOPICS.SENSOR2) {
        const val = parseFloat(msg);
        setSensors((prev) => {
          const avg = (prev.sensor1 + val) / 2;
          return { ...prev, sensor2: val, average: avg, timestamp: new Date().toLocaleTimeString() };
        });
      } else if (topic === TOPICS.RELAY) {
        const relayState = msg as RelayState;
        setStatus((prev) => ({ ...prev, relay: relayState }));
        addLog('relay', `Relay state updated: ${relayState}`);
      } else if (topic === TOPICS.MODE) {
        const mode = msg as SystemMode;
        setStatus((prev) => ({ ...prev, mode }));
        addLog('mode', `System mode updated: ${mode}`);
      }
    });

    setClient(mqttClient);
  }, [config, addLog, client]);

  const toggleRelay = useCallback((state: RelayState) => {
    if (client) {
      // In manual mode we use COMMAND topic usually, or publish to RELAY topic if ESP32 listens there
      const topic = status.mode === 'manual' ? TOPICS.COMMAND : TOPICS.RELAY;
      client.publish(topic, state);
      addLog('command', `Sent relay command: ${state} (${status.mode} mode)`);
    }
  }, [client, status.mode, addLog]);

  const toggleMode = useCallback(() => {
    const newMode = status.mode === 'auto' ? 'manual' : 'auto';
    if (client) {
      client.publish(TOPICS.MODE, newMode);
      addLog('command', `Sent command: mode -> ${newMode}`);
    }
  }, [client, status.mode, addLog]);

  const disconnect = useCallback(() => {
    if (client) {
      client.end();
      setClient(null);
      setStatus((prev) => ({ ...prev, mqtt: 'disconnected' }));
      addLog('connection', 'Disconnected from MQTT Broker');
    }
  }, [client, addLog]);

  const lowHumidityTimerRef = useRef<NodeJS.Timeout | null>(null);

  useEffect(() => {
    if (sensors.average > 0) {
      const time = new Date().toLocaleTimeString();
      setChartData((prev) => [...prev, { ...sensors, time }].slice(-20));
      
      // Auto-mode logic
      if (status.mode === 'auto') {
        if (sensors.average < thresholds.min && status.relay === 'OFF') {
          toggleRelay('ON');
          addLog('sensor', `Low humidity detected (${sensors.average.toFixed(1)}%). Auto-mode: Turning relay ON.`, 'alert');
        } else if (sensors.average > thresholds.max && status.relay === 'ON') {
          toggleRelay('OFF');
          addLog('sensor', `High humidity reached (${sensors.average.toFixed(1)}%). Auto-mode: Turning relay OFF.`, 'warning');
        }
      }

      // Persistence alert (low humidity > 5 mins)
      if (sensors.average < thresholds.min) {
        if (!lowHumidityTimerRef.current) {
          lowHumidityTimerRef.current = setTimeout(() => {
            toast.error('Alert: Humidity has been low for more than 5 minutes!', {
              description: `Current average: ${sensors.average.toFixed(1)}%`,
              duration: 10000,
            });
            addLog('sensor', 'CRITICAL: Humidity stayed low for > 5 minutes!', 'alert');
          }, 300000); // 5 minutes
        }
      } else {
        if (lowHumidityTimerRef.current) {
          clearTimeout(lowHumidityTimerRef.current);
          lowHumidityTimerRef.current = null;
        }
      }
    }
    
    return () => {
      if (lowHumidityTimerRef.current) clearTimeout(lowHumidityTimerRef.current);
    };
  }, [sensors, status.mode, status.relay, thresholds, addLog, toggleRelay]);

  const updateConfig = (newConfig: MqttConfig) => setConfig(newConfig);
  const updateThresholds = (newThresholds: Thresholds) => setThresholds(newThresholds);
  const clearLogs = () => setLogs([]);
  const clearChart = () => setChartData([]);

  return (
    <MqttContext.Provider value={{
      status, sensors, logs, thresholds, chartData, config,
      updateConfig, updateThresholds, toggleMode, toggleRelay,
      clearLogs, clearChart, connect, disconnect
    }}>
      {children}
    </MqttContext.Provider>
  );
};

export const useMqtt = () => {
  const context = useContext(MqttContext);
  if (!context) throw new Error('useMqtt must be used within MqttProvider');
  return context;
};
