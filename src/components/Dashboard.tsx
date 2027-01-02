import { FloorSection } from "./FloorSection"
import { useMqtt } from "../lib/mqtt"

export function Dashboard() {
  const { sensors, status } = useMqtt()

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

        <p className="sw-footer">Swiftlet House ထိန်းချုပ်မှုစနစ်</p>
      </div>
    </div>
  )
}
