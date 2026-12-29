import { useMqtt } from "../lib/mqtt"

function formatValue(value: number | undefined, unit: string) {
  if (value === undefined || value < 0) return "--"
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
  temperature?: number
  humidity?: number
}) {
  return (
    <section className="rounded-3xl border-2 border-slate-200 bg-white p-5 shadow-sm">
      <div className="flex items-baseline justify-between">
        <h2 className="text-2xl font-extrabold">{title}</h2>
        <span className="text-lg font-medium text-slate-500">{pin}</span>
      </div>
      <div className="mt-4 grid grid-cols-2 gap-3">
        <div className="rounded-2xl bg-slate-50 p-4">
          <div className="text-lg text-slate-600">Temperature</div>
          <div className="mt-1 text-4xl font-extrabold leading-tight text-orange-600 sm:text-5xl">
            {formatValue(temperature, "°C")}
          </div>
        </div>
        <div className="rounded-2xl bg-slate-50 p-4">
          <div className="text-lg text-slate-600">Humidity</div>
          <div className="mt-1 text-4xl font-extrabold leading-tight text-blue-600 sm:text-5xl">
            {formatValue(humidity, "%")}
          </div>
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
      {statusMessage && (
        <div className="rounded-3xl border-2 border-amber-200 bg-amber-50 p-4 text-xl font-bold text-amber-800 sm:col-span-2">
          {statusMessage}
        </div>
      )}
      <SensorBlock
        title="DHT22-1"
        pin="GPIO4"
        temperature={sensors.dht1_temp}
        humidity={sensors.dht1_hum}
      />
      <SensorBlock
        title="DHT22-2"
        pin="GPIO16"
        temperature={sensors.dht2_temp}
        humidity={sensors.dht2_hum}
      />
    </>
  )
}
