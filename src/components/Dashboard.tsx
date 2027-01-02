import { FloorSection } from "./FloorSection"
import { MistLogger } from "./MistLogger"
import { useMqtt } from "../lib/mqtt"

export function Dashboard() {
  const { sensors, status, sensorEvents } = useMqtt()

  const readings = [sensors.dht1_temp, sensors.dht1_hum, sensors.dht2_temp, sensors.dht2_hum]
  const hasValidReading = readings.some((v) => typeof v === "number" && Number.isFinite(v) && (v as number) >= 0)

  let debugMessage = ""
  let debugTitle = ""
  if (status.mqtt === "disconnected") {
    debugTitle = "MQTT ဆာဗာ ချိတ်ဆက်မရပါ"
    debugMessage = "အက်ပ်က MQTT broker (broker.emqx.io) ကို မရောက်နိုင်ပါ။ ဖုန်း/ကွန်ပျူတာ အင်တာနက် စစ်ပါ။ (AP mode သုံးနေပါက WiFi tab မှာ ဒေတာ မပေါ်နိုင်ပါ)"
  } else if (status.mqtt === "connecting") {
    debugTitle = ""; debugMessage = ""
  } else if (status.wifi === "disconnected") {
    debugTitle = "ESP32 က MQTT မှ တုံ့ပြန်မနေပါ"
    debugMessage = "အက်ပ်က MQTT broker ကို ချိတ်ဆက်ထားပြီးပါပြီ၊ သို့သော် ESP32 ထံမှ sensor data မရောက်သေးပါ။ ESP32 ကို WiFi/Internet ရှိ router ချိတ်ထားရမည်။ AP mode သုံးနေပါက အပေါ်က AP Mode tab ကို သုံးပါ။"
  } else if (!hasValidReading) {
    debugTitle = "အာရုံခံ (DHT) အမှား"
    debugMessage = "ESP32 က MQTT မှ တုံ့ပြန်နေပါသည်၊ သို့သော် အာရုံခံဖတ်မှု မမှန်ပါ (NaN)။ DHT ဝါယာ/ဆင်ဆာ စစ်ပါ။ reset လုပ်နေချိန်တွင် ဒေတာ ခေတ္တပျောက်နိုင်ပြီး ဂရပ်တွင် interpolation ဖြင့် ပြထားမည်။"
  }
  const connectingMessage = status.mqtt === "connecting" ? "MQTT ဆာဗာသို့ ချိတ်ဆက်နေသည်..." : ""

  return (
    <div className="sw-ui">
      <div className="sw-wrap">
        <h1>Swiftlet House</h1>
        <p className="sw-sub">အထပ်တစ်ထပ်စီအတွက် Live data / ထိန်းချုပ်မှု / ဂရပ်</p>

        <div className="sw-grid">
          {debugMessage && (
            <div className="sw-alert sw-alert-error">
              {debugTitle && <strong style={{ display: "block", marginBottom: 4 }}>{debugTitle}</strong>}
              <span>{debugMessage}</span>
            </div>
          )}
          {connectingMessage && <div className="sw-alert">{connectingMessage}</div>}

          <FloorSection
            floor="first"
            title="အောက်ထပ်"
            pin="GPIO16 (DHT2) — relay/contactor တပ်ဆင်ပြီး"
            temperature={sensors.dht2_temp}
            humidity={sensors.dht2_hum}
            hasControl={true}
          />

          <FloorSection
            floor="second"
            title="အပေါ်ထပ်"
            pin="GPIO4 (DHT1) — sensor သာ"
            temperature={sensors.dht1_temp}
            humidity={sensors.dht1_hum}
            hasControl={false}
          />
        </div>

        <div style={{ marginTop: 18 }}>
          <MistLogger />
        </div>

        {sensorEvents.length > 0 && (
          <div className="sw-card" style={{ marginTop: 16 }}>
            <h3>Sensor power reset log (D26)</h3>
            <p className="sw-muted">ပျောက်ဆုံးချိန်တွင် မည်သည့် sensor ပျက်ကြောင်းနှင့် D26 power reset အချိန်များကို မှတ်ထားသည်။ ဂရပ်တွင် ကွက်လပ်ကို interpolation ဖြင့် ဖြည့်ထားသည်။</p>
            <ul className="sw-event-list">
              {[...sensorEvents].reverse().slice(0, 10).map((ev) => (
                <li key={ev.id}>
                  <strong>{ev.time}</strong> — {ev.event === "power_reset"
                    ? `Power OFF/ON reset${ev.failed && ev.failed.length ? ` (ပျက်သည်: ${ev.failed.join(", ")})` : ""}`
                    : "Sensors ပြန်လည်အလုပ်လုပ်သည်"}
                </li>
              ))}
            </ul>
          </div>
        )}

        <p className="sw-footer">Swiftlet House ထိန်းချုပ်မှုစနစ်</p>
      </div>
    </div>
  )
}
