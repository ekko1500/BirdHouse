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
          <div className="sw-label">အပူချိန်</div>
          <div className="sw-val sw-temp">{formatValue(temperature, "°C")}</div>
        </div>
        <div className="sw-metric">
          <div className="sw-label">စိုထိုင်းဆ</div>
          <div className="sw-val sw-hum">{formatValue(humidity, "%")}</div>
        </div>
      </div>
    </section>
  )
}

export function SensorCard() {
  const { sensors, status } = useMqtt()

  const readings = [
    sensors.dht1_temp,
    sensors.dht1_hum,
    sensors.dht2_temp,
    sensors.dht2_hum,
  ]
  const hasValidReading = readings.some(
    (v) => typeof v === "number" && Number.isFinite(v) && v >= 0
  )

  let debugMessage = ""
  if (status.mqtt === "disconnected") {
    debugMessage = "ကွန်ရက် အမှား- MQTT ဆာဗာသို့ ဆက်သွယ်၍မရပါ"
  } else if (status.wifi === "disconnected") {
    debugMessage = "ESP32 ချိတ်ဆက်မှုမရှိပါ — ဒေတာ မရောက်တာ စက္ကန့် ၃၀ ကျော်ပါပြီ"
  } else if (!hasValidReading) {
    debugMessage = "ESP32 ချိတ်ဆက်ထားပါသည် — အာရုံခံဖတ်မှု မအောင်မြင်ပါ (DHT ဝါယာစစ်ဆေးပါ)"
  }

  const connectingMessage =
    status.mqtt === "connecting" && !debugMessage ? "MQTT သို့ ချိတ်ဆက်နေသည်..." : ""

  return (
    <>
      {debugMessage && <div className="sw-alert sw-alert-error">{debugMessage}</div>}
      {connectingMessage && <div className="sw-alert">{connectingMessage}</div>}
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
