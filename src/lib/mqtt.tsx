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
  thresholds: Thresholds
  chartData: (SensorData & { time: string })[]
  config: MqttConfig
  updateConfig: (config: MqttConfig) => void
  updateThresholds: (thresholds: Thresholds) => void
  saveThresholds: (thresholds: Thresholds) => Promise<void>
  toggleMode: () => void
  toggleMist: (state: RelayState) => void
  toggleFan: (state: RelayState) => void
  clearLogs: () => void
  clearChart: () => void
  connect: () => void
  disconnect: () => void
}

const MqttContext = createContext<MqttContextType | null>(null)

const TOPICS = {
  HUMIDITY: "home/humidifier/humidity",
  TEMPERATURE: "home/humidifier/temperature",
  MIST: "home/humidifier/mist",
  FAN: "home/humidifier/fan",
  MODE: "home/humidifier/mode",
  SENSOR_DATA: "home/humidifier/sensor_data",
  COMMAND: "home/humidifier/command",
  FAN_COMMAND: "home/humidifier/fan/command",
  THRESHOLDS: "home/humidifier/thresholds",
}

// Supabase Tables
const THRESHOLD_TABLE = "bird_house"
const SENSOR_TABLE = "sensor_readings"

export const MqttProvider = ({ children }: { children: React.ReactNode }) => {
  const [config, setConfig] = useState<MqttConfig>({
    broker: "broker.emqx.io",
    port: window.location.protocol === 'https:' ? 8084 : 8083, // Secure WSS port for HTTPS
    clientId: `webclient_${Math.random().toString(16).slice(2, 10)}`,
  })

  const [thresholds, setThresholds] = useState<Thresholds>({
    humidity: 60,
    temperature: 30,
  })
  const [client, setClient] = useState<mqtt.MqttClient | null>(null)
  const clientRef = useRef<mqtt.MqttClient | null>(null)
  const [status, setStatus] = useState<SystemStatus>({
    wifi: "disconnected",
    mqtt: "disconnected",
    lastMessage: null,
    mode: "auto",
    mist: "OFF",
    fan: "OFF",
    relaySource: "Auto",
  })

  const [sensors, setSensors] = useState<SensorData>({
    humidity: -1,
    temperature: -1,
    timestamp: "Waiting...",
  })

  const [logs, setLogs] = useState<LogEntry[]>([])
  const [chartData, setChartData] = useState<(SensorData & { time: string })[]>(
    []
  )

  const fetchThresholds = useCallback(async () => {
    try {
      const { data, error } = await supabase
        .from(THRESHOLD_TABLE)
        .select("threhold_for_temperature, threhold_for_humidity")
        .limit(1)
        .single()

      if (error) throw error
      if (data) {
        setThresholds({
          humidity: data.threhold_for_humidity,
          temperature: data.threhold_for_temperature,
        })
      }
    } catch (err) {
      console.error("Error fetching thresholds:", err)
    }
  }, [])

  const fetchHistoricalData = useCallback(async () => {
    try {
      const { data, error } = await supabase
        .from(SENSOR_TABLE)
        .select("humidity, temperature, created_at")
        .order("created_at", { ascending: false })
        .limit(20)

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

  const saveThresholds = useCallback(async (newThresholds: Thresholds) => {
    try {
      const { error } = await supabase.from(THRESHOLD_TABLE).upsert({
        id: 1,
        threhold_for_temperature: newThresholds.temperature,
        threhold_for_humidity: newThresholds.humidity,
      })

      if (error) throw error
      setThresholds(newThresholds)
      
      // Publish to ESP32 so it updates immediately
      if (clientRef.current) {
        clientRef.current.publish(TOPICS.THRESHOLDS, JSON.stringify({
          humidity_threshold: newThresholds.humidity,
          temperature_threshold: newThresholds.temperature
        }))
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

    const protocol = window.location.protocol === 'https:' ? 'wss' : 'ws'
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
        TOPICS.HUMIDITY,
        TOPICS.TEMPERATURE,
        TOPICS.MIST,
        TOPICS.FAN,
        TOPICS.MODE,
        TOPICS.SENSOR_DATA,
        TOPICS.THRESHOLDS,
      ])
    })

    mqttClient.on("error", (err) => {
      console.error("MQTT Error:", err)
      setStatus((prev) => ({ ...prev, mqtt: "disconnected" }))
    })

    const esp32TimeoutRef = { current: null as NodeJS.Timeout | null }

    mqttClient.on("message", (topic, payload) => {
      const msg = payload.toString().trim()
      console.log(payload.toString())

      // Update global status state on any message
      setStatus((prev) => ({
        ...prev,
        lastMessage: new Date().toLocaleTimeString(),
        wifi: "connected",
      }))

      if (esp32TimeoutRef.current) clearTimeout(esp32TimeoutRef.current)
      esp32TimeoutRef.current = setTimeout(
        () => {
          setStatus((prev) => ({ ...prev, wifi: "disconnected" }))
          setSensors((prev) => ({
            ...prev,
            timestamp: "Connection lost",
          }))
        },
        6 * 60 * 1000
      )

      // Try JSON first
      if (msg.startsWith("{")) {
        try {
          const data = JSON.parse(msg)

          setSensors((prev) => {
            const newHumidity =
              data.humidity !== undefined
                ? Number(data.humidity)
                : prev.humidity
            const newTemperature =
              data.temperature !== undefined
                ? Number(data.temperature)
                : prev.temperature
            return {
              ...prev,
              humidity: isNaN(newHumidity) ? prev.humidity : newHumidity,
              temperature: isNaN(newTemperature)
                ? prev.temperature
                : newTemperature,
              timestamp: new Date().toLocaleTimeString(),
            }
          })

          if (data.mist_state)
            setStatus((prev) => ({ ...prev, mist: data.mist_state }))
          if (data.fan_state)
            setStatus((prev) => ({ ...prev, fan: data.fan_state }))
          if (data.mode) setStatus((prev) => ({ ...prev, mode: data.mode }))

          if (
            data.humidity_threshold !== undefined &&
            data.temperature_threshold !== undefined
          ) {
            setThresholds({
              humidity: Number(data.humidity_threshold),
              temperature: Number(data.temperature_threshold),
            })
          }
          return // Exit if JSON was processed
        } catch (e) {
          console.error("JSON parse error", e)
        }
      }

      // Fallback to topic-based parsing
      if (topic === TOPICS.HUMIDITY) {
        const val = parseFloat(msg)
        if (!isNaN(val)) {
          setSensors((prev) => ({
            ...prev,
            humidity: val,
            timestamp: new Date().toLocaleTimeString(),
          }))
        }
      } else if (topic === TOPICS.TEMPERATURE) {
        const val = parseFloat(msg)
        if (!isNaN(val)) {
          setSensors((prev) => ({
            ...prev,
            temperature: val,
            timestamp: new Date().toLocaleTimeString(),
          }))
        }
      } else if (topic === TOPICS.MIST) {
        setStatus((prev) => ({ ...prev, mist: msg as RelayState }))
      } else if (topic === TOPICS.FAN) {
        setStatus((prev) => ({ ...prev, fan: msg as RelayState }))
      } else if (topic === TOPICS.MODE) {
        setStatus((prev) => ({ ...prev, mode: msg as SystemMode }))
      }
    })

    clientRef.current = mqttClient
    setClient(mqttClient)
  }, [config, addLog])

  const toggleMist = useCallback(
    (state: RelayState) => {
      if (clientRef.current) {
        clientRef.current.publish(TOPICS.COMMAND, state)
      }
      if (status.mode === "manual") {
        setStatus((prev) => ({ ...prev, mist: state }))
      }
    },
    [clientRef, status.mode]
  )

  const toggleFan = useCallback(
    (state: RelayState) => {
      if (clientRef.current) {
        clientRef.current.publish(TOPICS.FAN_COMMAND, state)
      }
      if (status.mode === "manual") {
        setStatus((prev) => ({ ...prev, fan: state }))
      }
    },
    [clientRef, status.mode]
  )

  const toggleMode = useCallback(() => {
    const newMode = status.mode === "auto" ? "manual" : "auto"
    if (client) {
      client.publish(TOPICS.MODE, newMode)
    }
  }, [client, status.mode])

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
      setChartData((prev) => [...prev, { ...sensors, time }].slice(-20))

      if (status.mode === "auto") {
        if (sensors.humidity < thresholds.humidity && status.mist === "OFF") {
          toggleMist("ON")
          addLog(
            "sensor",
            `Low humidity detected (${sensors.humidity.toFixed(1)}%). Auto-mode: Turning mist ON.`,
            "alert"
          )
        } else if (
          sensors.humidity >= thresholds.humidity &&
          status.mist === "ON"
        ) {
          toggleMist("OFF")
          addLog(
            "sensor",
            `Target humidity reached (${sensors.humidity.toFixed(1)}%). Auto-mode: Turning mist OFF.`,
            "warning"
          )
        }
      }
    }
  }, [
    sensors,
    status.mode,
    status.mist,
    thresholds.humidity,
    addLog,
    toggleMist,
  ])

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
        thresholds,
        chartData,
        config,
        updateConfig,
        updateThresholds,
        saveThresholds,
        toggleMode,
        toggleMist,
        toggleFan,
        clearLogs,
        clearChart,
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
