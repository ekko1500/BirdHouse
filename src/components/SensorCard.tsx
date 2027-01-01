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
  let debugTitle = ""

  if (status.mqtt === "disconnected") {
    debugTitle = "MQTT ဆာဗာ ချိတ်ဆက်မရပါ"
    debugMessage =
      "အက်ပ်က MQTT broker (broker.emqx.io) ကို မရောက်နိုင်ပါ။ ဖုန်း/ကွန်ပျူတာ အင်တာနက် စစ်ပါ။ (AP mode သုံးနေပါက WiFi tab မှာ ဒေတာ မပေါ်နိုင်ပါ)"
  } else if (status.mqtt === "connecting") {
    // Still connecting to broker — don't show ESP32/sensor errors yet.
    debugTitle = ""
    debugMessage = ""
  } else if (status.wifi === "disconnected") {
    // App is connected to MQTT broker, but no ESP32 sensor_data received.
    debugTitle = "ESP32 က MQTT မှ တုံ့ပြန်မနေပါ"
    debugMessage =
      "အက်ပ်က MQTT broker ကို ချိတ်ဆက်ထားပြီးပါပြီ၊ သို့သော် ESP32 ထံမှ sensor data မရောက်သေးပါ။ ESP32 ကို WiFi/Internet ရှိ router ချိတ်ထားရမည်။ AP mode သုံးနေပါက အပေါ်က AP Mode tab ကို သုံးပါ။"
  } else if (!hasValidReading) {
    // ESP32 is responding via MQTT, but sensor values are invalid.
    debugTitle = "အာရုံခံ (DHT) အမှား"
    debugMessage =
      "ESP32 က MQTT မှ တုံ့ပြန်နေပါသည်၊ သို့သော် အာရုံခံဖတ်မှု မမှန်ပါ (NaN)။ DHT ဝါယာ/ဆင်ဆာ စစ်ပါ။"
  }

  const connectingMessage =
    status.mqtt === "connecting" ? "MQTT ဆာဗာသို့ ချိတ်ဆက်နေသည်..." : ""

  return (
    <>
      {debugMessage && (
        <div className="sw-alert sw-alert-error">
          {debugTitle && <strong style={{ display: "block", marginBottom: 4 }}>{debugTitle}</strong>}
          <span>{debugMessage}</span>
        </div>
      )}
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
