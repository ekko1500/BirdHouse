import { useMqtt } from "../lib/mqtt"

function formatValue(value: number | null | undefined, unit: string) {
  if (value === null || value === undefined || !Number.isFinite(value) || value < 0) return "--"
  return `${value.toFixed(1)}${unit}`
}

function SensorBlock({
  title,
  pin,
  temperature,
  humidity,
}: {
  title: string
  pin: string
  temperature?: number | null
  humidity?: number | null
}) {
  return (
    <section className="sw-card">
      <h2>
        {title} <span className="sw-pin">{pin}</span>
      </h2>
      <div className="sw-row">
        <div className="sw-metric">
          <div className="sw-label">Temperature</div>
          <div className="sw-val sw-temp">{formatValue(temperature, "°C")}</div>
        </div>
        <div className="sw-metric">
          <div className="sw-label">Humidity</div>
          <div className="sw-val sw-hum">{formatValue(humidity, "%")}</div>
        </div>
      </div>
    </section>
  )
}

export function SensorCard() {
  const { sensors, status } = useMqtt()
  const statusMessage =
    status.mqtt !== "connected"
      ? "Connecting to MQTT..."
      : status.wifi === "disconnected"
        ? "Waiting for ESP32 sensor data..."
        : ""

  return (
    <>
      {statusMessage && <div className="sw-alert">{statusMessage}</div>}
      <SensorBlock
        title="အပေါ်ထပ်"
        pin="GPIO4"
        temperature={sensors.dht1_temp}
        humidity={sensors.dht1_hum}
      />
      <SensorBlock
        title="အောက်ထပ်"
        pin="GPIO16"
        temperature={sensors.dht2_temp}
        humidity={sensors.dht2_hum}
      />
    </>
  )
}
