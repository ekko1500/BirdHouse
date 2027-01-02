import {
  createContext,
  useContext,
  useEffect,
  useState,
  useCallback,
  useRef,
} from "react"
import mqtt from "mqtt"
import type {
  SystemStatus,
  SensorData,
  LogEntry,
  SensorEvent,
  MqttConfig,
  Thresholds,
  SystemMode,
  RelayState,
} from "../types"
import { toast } from "sonner"
import { supabase } from "./supabase"

interface MqttContextType {
  status: SystemStatus
  sensors: SensorData
  logs: LogEntry[]
  sensorEvents: SensorEvent[]
  thresholds: Thresholds
  chartData: (SensorData & { time: string })[]
  config: MqttConfig
  updateConfig: (config: MqttConfig) => void
  updateThresholds: (thresholds: Thresholds) => void
  saveThresholds: (thresholds: Thresholds) => Promise<void>
  toggleMode: () => void
  setMode: (mode: SystemMode) => void
  toggleMist: (state: RelayState) => void
  adjustInterval: (value: number) => void
  clearLogs: () => void
  clearChart: () => void
  refreshChart: () => Promise<void>
  connect: () => void
  disconnect: () => void
}

const MqttContext = createContext<MqttContextType | null>(null)

const TOPICS = {
  MIST: "home/humidifier/mist",
  MODE: "home/humidifier/mode",
  SENSOR_DATA: "home/humidifier/sensor_data",
  SENSOR_EVENT: "home/humidifier/sensor_event",
  COMMAND: "home/humidifier/command",
  THRESHOLDS: "home/humidifier/thresholds",
}

// Supabase Tables
const THRESHOLD_TABLE = "bird_house"
const SENSOR_TABLE = "sensor_readings"

export const MqttProvider = ({ children }: { children: React.ReactNode }) => {
  const [config, setConfig] = useState<MqttConfig>({
    broker: "broker.emqx.io",
    port: window.location.protocol === "https:" ? 8084 : 8083, // Secure WSS port for HTTPS
    clientId: `webclient_${Math.random().toString(16).slice(2, 10)}`,
  })

  const [thresholds, setThresholds] = useState<Thresholds>({
    humidity: 60,
    temperature: 30,
  })
  const [client, setClient] = useState<mqtt.MqttClient | null>(null)
  const clientRef = useRef<mqtt.MqttClient | null>(null)
  const thresholdsRef = useRef(thresholds)
  const lastLogRef = useRef(0)

  useEffect(() => {
    thresholdsRef.current = thresholds
  }, [thresholds])
  const [status, setStatus] = useState<SystemStatus>({
    wifi: "disconnected",
    mqtt: "disconnected",
    lastMessage: null,
    mode: "auto",
    mist: "OFF",
    relaySource: "Auto",
  })

  const [sensors, setSensors] = useState<SensorData>({
    humidity: -1,
    temperature: -1,
    dht1_temp: null,
    dht1_hum: null,
    dht2_temp: null,
    dht2_hum: null,
    threshold: 30,
    interval: 5,
    contactor: "OFF",
    timestamp: "Waiting...",
  })

  const [logs, setLogs] = useState<LogEntry[]>([])
  const [sensorEvents, setSensorEvents] = useState<SensorEvent[]>([])
  const [chartData, setChartData] = useState<(SensorData & { time: string })[]>([])

  const publishThresholdsToEsp32 = useCallback((value: Thresholds) => {
    const mqttClient = clientRef.current
    if (mqttClient && mqttClient.connected) {
      mqttClient.publish(
        TOPICS.THRESHOLDS,
        JSON.stringify({ humidity: value.humidity, temperature: value.temperature })
      )
    }
  }, [])

  const fetchThresholds = useCallback(async () => {
    try {
      const { data, error } = await supabase
        .from(THRESHOLD_TABLE)
        .select("threhold_for_temperature, threhold_for_humidity, reading_interval")
        .limit(1)
        .single()

      if (error) throw error
      if (data) {
        const nextThresholds = {
          humidity: data.threhold_for_humidity,
          temperature: data.threhold_for_temperature,
        }
        thresholdsRef.current = nextThresholds
        setThresholds(nextThresholds)
        publishThresholdsToEsp32(nextThresholds)
        if (data.reading_interval !== undefined && data.reading_interval !== null) {
          setSensors((prev) => ({ ...prev, interval: Number(data.reading_interval) }))
          if (clientRef.current) {
            clientRef.current.publish(
              TOPICS.COMMAND,
              JSON.stringify({ interval: Number(data.reading_interval) })
            )
          }
        }
      }
    } catch (err) {
      console.error("Error fetching thresholds:", err)
    }
  }, [publishThresholdsToEsp32])

  const fetchHistoricalData = useCallback(async () => {
    try {
      const { data, error } = await supabase
        .from(SENSOR_TABLE)
        .select("humidity, temperature, created_at")
        .order("created_at", { ascending: false })
        .limit(100)

      if (error) throw error
      if (data) {
        const formattedData = data.reverse().map((row: any) => ({
          humidity: row.humidity,
          temperature: row.temperature,
          timestamp: new Date(row.created_at).toLocaleTimeString(),
          time: new Date(row.created_at).toLocaleTimeString(),
        }))
        setChartData(formattedData)
      }
    } catch (err) {
      console.error("Error fetching historical data:", err)
    }
  }, [])

  const logSensorData = useCallback((data: Record<string, unknown>) => {
    const now = Date.now()
    if (now - lastLogRef.current < 30000) return
    const humidity = Number(data.humidity)
    const temperature = Number(data.temperature)
    if (!Number.isFinite(humidity) || !Number.isFinite(temperature)) return
    lastLogRef.current = now
    supabase
      .from(SENSOR_TABLE)
      .insert({
        humidity,
        temperature,
        mist_state: data.mist ?? null,
        fan_state: data.fan ?? null,
        operation_mode: data.mode ?? null,
        temperature_threshold: data.threshold ?? null,
      })
      .then(({ error }) => {
        if (error) console.error("Error logging sensor data:", error)
      })
  }, [])

  const saveThresholds = useCallback(async (newThresholds: Thresholds) => {
    try {
      const { error } = await supabase.from(THRESHOLD_TABLE).upsert({
        id: 1,
        threhold_for_temperature: newThresholds.temperature,
        threhold_for_humidity: newThresholds.humidity,
      })

      if (error) throw error
      thresholdsRef.current = newThresholds
      setThresholds(newThresholds)

      // Publish to ESP32 so it updates immediately
      if (clientRef.current) {
        clientRef.current.publish(
          TOPICS.THRESHOLDS,
          JSON.stringify({
            temperature: newThresholds.temperature,
          })
        )
      }

      toast.success("Thresholds saved to Cloud")
    } catch (err) {
      console.error("Error saving thresholds:", err)
      toast.error("Failed to save thresholds to Cloud")
    }
  }, [])

  const addLog = useCallback(
    (
      type: LogEntry["type"],
      message: string,
      severity: LogEntry["severity"] = "info"
    ) => {
      const newLog: LogEntry = {
        id: Math.random().toString(36).substr(2, 9),
        type,
        message,
        timestamp: new Date().toLocaleTimeString(),
        severity,
      }
      setLogs((prev) => [newLog, ...prev].slice(0, 50))
    },
    []
  )

  const connect = useCallback(() => {
    if (clientRef.current) {
      clientRef.current.end(true)
    }

    const protocol = window.location.protocol === "https:" ? "wss" : "ws"
    const url = `${protocol}://${config.broker}:${config.port}/mqtt`
    setStatus((prev) => ({ ...prev, mqtt: "connecting" }))

    const mqttClient = mqtt.connect(url, {
      clientId: config.clientId,
      clean: true,
      reconnectPeriod: 5000,
    })

    mqttClient.on("connect", () => {
      setStatus((prev) => ({ ...prev, mqtt: "connected" }))
      toast.success("Connected to MQTT Broker")
      addLog("connection", `Connected to ${config.broker}`)

      mqttClient.subscribe([
        TOPICS.MIST,
        TOPICS.MODE,
        TOPICS.SENSOR_DATA,
        TOPICS.SENSOR_EVENT,
        TOPICS.THRESHOLDS,
      ])

      const currentThresholds = thresholdsRef.current
      mqttClient.publish(
        TOPICS.THRESHOLDS,
        JSON.stringify({ temperature: currentThresholds.temperature })
      )
    })

    mqttClient.on("error", (err) => {
      console.error("MQTT Error:", err)
      setStatus((prev) => ({ ...prev, mqtt: "disconnected" }))
    })

    const esp32TimeoutRef = { current: null as NodeJS.Timeout | null }

    mqttClient.on("message", (topic, payload) => {
      const msg = payload.toString().trim()
      console.log(payload.toString())

      // Only treat sensor_data as proof the ESP32 is alive.
      // Other topics / stray public-broker messages must not flip ESP32 status.
      if (topic === TOPICS.SENSOR_DATA) {
        setStatus((prev) => ({
          ...prev,
          lastMessage: new Date().toLocaleTimeString(),
          wifi: "connected",
        }))

        if (esp32TimeoutRef.current) clearTimeout(esp32TimeoutRef.current)
        esp32TimeoutRef.current = setTimeout(() => {
          setStatus((prev) => ({ ...prev, wifi: "disconnected" }))
          setSensors((prev) => ({
            ...prev,
            timestamp: "Connection lost",
          }))
        }, 30 * 1000)
      }

      if (topic === TOPICS.SENSOR_EVENT) {
        try {
          const data = JSON.parse(msg)
          const ev: SensorEvent = {
            id: `${Date.now()}-${Math.random()}`,
            event: data.event === "power_reset" ? "power_reset" : "sensor_recovered",
            failed: Array.isArray(data.failed) ? data.failed : undefined,
            reset_count: data.reset_count,
            time: new Date().toLocaleTimeString(),
          }
          setSensorEvents((prev) => [...prev.slice(-49), ev])
          if (ev.event === "power_reset") {
            addLog("sensor", `D26 sensor power reset (${(ev.failed || []).join(", ") || "unknown"})`, "warning")
          } else {
            addLog("sensor", "DHT sensors powered back on / recovered", "info")
          }
        } catch (e) {
          console.error("Sensor event parse error", e)
        }
        return
      }

      if (topic === TOPICS.THRESHOLDS) {
        try {
          const data = JSON.parse(msg)
          const thresholdValue =
            data.temperature ?? data.temperature_threshold ?? data.temp
          if (thresholdValue !== undefined && !isNaN(Number(thresholdValue))) {
            const next = {
              ...thresholdsRef.current,
              temperature: Number(thresholdValue),
            }
            thresholdsRef.current = next
            setThresholds(next)
          }
        } catch (e) {
          console.error("Threshold JSON parse error", e)
        }
        return
      }

      if (topic === TOPICS.MODE) {
        if (msg === "auto" || msg === "manual") {
          setStatus((prev) => ({ ...prev, mode: msg as SystemMode }))
        }
        return
      }

      // Try JSON first
      if (msg.startsWith("{")) {
        try {
          const data = JSON.parse(msg)

          setSensors((prev) => {
            const num = (value: unknown): number | null => {
              if (value === null || value === undefined || value === "")
                return null
              const n = Number(value)
              return Number.isFinite(n) ? n : null
            }
            const newHumidity = num(data.humidity) ?? prev.humidity
            const newTemperature = num(data.temperature) ?? prev.temperature
            return {
              ...prev,
              humidity: newHumidity,
              temperature: newTemperature,
              dht1_temp:
                data.dht1_temp !== undefined ? num(data.dht1_temp) : prev.dht1_temp,
              dht1_hum:
                data.dht1_hum !== undefined ? num(data.dht1_hum) : prev.dht1_hum,
              dht2_temp:
                data.dht2_temp !== undefined ? num(data.dht2_temp) : prev.dht2_temp,
              dht2_hum:
                data.dht2_hum !== undefined ? num(data.dht2_hum) : prev.dht2_hum,
              threshold: num(data.threshold) ?? prev.threshold,
              humidity_threshold: num(data.humidity_threshold) ?? prev.humidity_threshold,
              contactor: data.contactor ?? prev.contactor,
              timestamp: new Date().toLocaleTimeString(),
            }
          })

          logSensorData(data)

          const mistValue = data.mist_state ?? data.mist
          if (mistValue) {
            setStatus((prev) => ({ ...prev, mist: mistValue }))
          }
          if (data.mode) setStatus((prev) => ({ ...prev, mode: data.mode }))

          // Live per-floor chart point (includes per-sensor values + relay state)
          const now = new Date().toLocaleTimeString()
          const point: any = {
            time: now,
            timestamp: now,
            temperature: data.temperature ?? null,
            humidity: data.humidity ?? null,
            dht1_temp: data.dht1_temp ?? null,
            dht1_hum: data.dht1_hum ?? null,
            dht2_temp: data.dht2_temp ?? null,
            dht2_hum: data.dht2_hum ?? null,
            mist: data.mist ?? data.mist_state ?? "OFF",
            contactor: data.contactor ?? "OFF",
          }
          setChartData((prev) => [...prev.slice(-299), point])

          return
        } catch (e) {
          console.error("JSON parse error", e)
        }
      }

      // Fallback to topic-based parsing
      if (topic === TOPICS.MIST) {
        setStatus((prev) => ({ ...prev, mist: msg as RelayState }))
      } else if (topic === TOPICS.MODE) {
        setStatus((prev) => ({ ...prev, mode: msg as SystemMode }))
      }
    })

    clientRef.current = mqttClient
    setClient(mqttClient)
  }, [config, addLog, logSensorData])

  const toggleMist = useCallback(
    (state: RelayState) => {
      if (clientRef.current) {
        clientRef.current.publish(TOPICS.COMMAND, state)
      }
      setStatus((prev) => ({ ...prev, mist: state }))
    },
    [clientRef]
  )

  const toggleMode = useCallback(() => {
    const newMode = status.mode === "auto" ? "manual" : "auto"
    if (client) {
      client.publish(TOPICS.COMMAND, newMode)
    }
    setStatus((prev) => ({ ...prev, mode: newMode }))
  }, [client, status.mode])

  const setMode = useCallback((newMode: SystemMode) => {
    if (clientRef.current) {
      clientRef.current.publish(TOPICS.COMMAND, newMode)
    }
    setStatus((prev) => ({ ...prev, mode: newMode }))
  }, [])

  const saveInterval = useCallback(async (value: number) => {
    const clamped = Math.min(30, Math.max(5, Math.round(value)))
    setSensors((prev) => ({ ...prev, interval: clamped }))
    if (clientRef.current) {
      clientRef.current.publish(
        TOPICS.COMMAND,
        JSON.stringify({ interval: clamped })
      )
    }
    try {
      const { error } = await supabase.from(THRESHOLD_TABLE).upsert({
        id: 1,
        reading_interval: clamped,
      })
      if (error) throw error
    } catch (err) {
      console.error("Error saving interval:", err)
    }
  }, [])

  const adjustInterval = useCallback(
    (value: number) => {
      const clamped = Math.min(30, Math.max(5, value))
      if (clientRef.current) {
        clientRef.current.publish(
          TOPICS.COMMAND,
          JSON.stringify({ interval: clamped })
        )
      }
      setSensors((prev) => ({ ...prev, interval: clamped }))
      saveInterval(clamped)
    },
    [saveInterval]
  )

  const disconnect = useCallback(() => {
    if (clientRef.current) {
      clientRef.current.end(true)
      clientRef.current = null
      setClient(null)
      setStatus((prev) => ({ ...prev, mqtt: "disconnected" }))
    }
  }, [])

  useEffect(() => {
    if (sensors.humidity > 0) {
      const time = new Date().toLocaleTimeString()
      setChartData((prev) => [...prev, { ...sensors, time }].slice(-300))
    }
  }, [sensors])

  useEffect(() => {
    fetchThresholds()
    fetchHistoricalData()
    connect()
    return () => {
      if (clientRef.current) {
        clientRef.current.end(true)
        clientRef.current = null
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const updateConfig = (newConfig: MqttConfig) => setConfig(newConfig)
  const updateThresholds = (newThresholds: Thresholds) =>
    setThresholds(newThresholds)
  const clearLogs = () => setLogs([])
  const clearChart = () => setChartData([])

  return (
    <MqttContext.Provider
      value={{
        status,
        sensors,
        logs,
        sensorEvents,
        thresholds,
        chartData,
        config,
        updateConfig,
        updateThresholds,
        saveThresholds,
        toggleMode,
        setMode,
        toggleMist,
        clearLogs,
        clearChart,
        refreshChart: fetchHistoricalData,
        adjustInterval,
        connect,
        disconnect,
      }}
    >
      {children}
    </MqttContext.Provider>
  )
}

export const useMqtt = () => {
  const context = useContext(MqttContext)
  if (!context) throw new Error("useMqtt must be used within MqttProvider")
  return context
}
