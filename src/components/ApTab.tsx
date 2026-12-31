import { useCallback, useEffect, useState } from "react";
import { Capacitor, registerPlugin } from "@capacitor/core";

interface HttpResult {
  status: number;
  body: string;
}

interface WifiConnectorPlugin {
  connect(options: { ssid: string; password: string }): Promise<void>;
  disconnect(): Promise<void>;
  openWifiSettings(): Promise<void>;
  httpGet(options: { url: string }): Promise<HttpResult>;
}

interface ApStatus {
  dht1_temp: number | null;
  dht1_hum: number | null;
  dht2_temp: number | null;
  dht2_hum: number | null;
  temperature: number | null;
  humidity: number | null;
  threshold: number;
  interval: number;
  mode: string;
  mist: string;
  fan: string;
  contactor: string;
}

const WifiConnector = registerPlugin<WifiConnectorPlugin>("WifiConnector");

const AP_SSID = "SwiftletHouseAP";
const AP_PASSWORD = "00000000";
const AP_BASE = "http://192.168.4.1";

function formatValue(value: number | null | undefined, unit: string) {
  if (value === null || value === undefined || !Number.isFinite(value) || value < 0) return "--";
  return `${value.toFixed(1)}${unit}`;
}

function ApSensorCard({
  title,
  pin,
  temperature,
  humidity,
}: {
  title: string;
  pin: string;
  temperature: number | null;
  humidity: number | null;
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
  );
}

export function ApTab() {
  const native = Capacitor.isNativePlatform();
  const [connected, setConnected] = useState(false);
  const [connecting, setConnecting] = useState(false);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [status, setStatus] = useState<ApStatus | null>(null);

  const refresh = useCallback(async () => {
    try {
      const result = await WifiConnector.httpGet({ url: AP_BASE + "/api/status" });
      if (result.status === 200) {
        setStatus(JSON.parse(result.body));
        setMessage("");
      }
    } catch {
      setMessage("192.168.4.1 တွင် စက်ကို စောင့်ဆိုင်းနေသည်...");
    }
  }, []);

  useEffect(() => {
    return () => {
      if (Capacitor.isNativePlatform()) {
        WifiConnector.disconnect().catch(() => {});
      }
    };
  }, []);

  useEffect(() => {
    if (!connected) return;
    refresh();
    const timer = setInterval(refresh, 1500);
    return () => clearInterval(timer);
  }, [connected, refresh]);

  const connect = async () => {
    setConnecting(true);
    setMessage("WiFi ခွင့်ပြုချက် တောင်းဆိုနေသည်...");
    try {
      if (!native) {
        throw new Error("အလိုအလျောက်ချိတ်ဆက်ရန် Android အက်ပ်ကို သုံးပါ။");
      }
      await WifiConnector.connect({ ssid: AP_SSID, password: AP_PASSWORD });
      await new Promise((resolve) => setTimeout(resolve, 600));
      setConnected(true);
      setMessage("ချိတ်ဆက်ပြီး " + AP_SSID);
    } catch (err) {
      const text = err instanceof Error ? err.message : String(err);
      setMessage("မချိတ်ဆက်နိုင်ပါ: " + text);
    } finally {
      setConnecting(false);
    }
  };

  const disconnect = async () => {
    try {
      if (native) await WifiConnector.disconnect();
    } catch {
      // ignore
    }
    setConnected(false);
    setStatus(null);
    setMessage("");
  };

  const openWifiSettings = async () => {
    if (!native) return;
    try {
      await WifiConnector.openWifiSettings();
    } catch (err) {
      const text = err instanceof Error ? err.message : String(err);
      setMessage("WiFi ဆက်တင်ကို မဖွင့်နိုင်ပါ: " + text);
    }
  };

  const sendAction = async (path: string) => {
    setBusy(true);
    try {
      await WifiConnector.httpGet({ url: AP_BASE + path });
      await refresh();
    } catch (err) {
      const text = err instanceof Error ? err.message : String(err);
      setMessage("စက် အမိန့်ပေးမှု မအောင်မြင်ပါ: " + text);
    } finally {
      setBusy(false);
    }
  };

  const isRelayOn = status?.mist === "ON";
  const contactorOn = status?.contactor === "ON";

  return (
    <div className="sw-ui">
      <div className="sw-wrap">
        <h1>ငှက်သိုက်အိမ်</h1>
        <p className="sw-sub">AP မုဒ် — စက်နှင့် တိုက်ရိုက်ချိတ်ဆက်</p>

        <div className="sw-grid">
          {!connected ? (
            <section className="sw-card sw-card-full">
              <h2>စက် WiFi သို့ ချိတ်ဆက်ပါ</h2>
              <p className="sw-ap-text">
                ESP32 သည် အိမ် WiFi သို့ မချိတ်ဆက်နိုင်ပါက ၎င်း၏ကိုယ်ပိုင် WiFi hotspot တစ်ခု ဖန်တီးပါသည်။
              </p>
              <div className="sw-ap-info">
                <div>WiFi အမည်: <strong>{AP_SSID}</strong></div>
                <div>စကားဝှက်: <strong>{AP_PASSWORD}</strong></div>
              </div>
              <button
                type="button"
                disabled={connecting}
                onClick={connect}
                className="sw-btn sw-btn-on sw-ap-btn"
              >
                {connecting ? "ချိတ်ဆက်နေသည်..." : "အလိုအလျောက် ချိတ်ဆက်မည်"}
              </button>
              <button
                type="button"
                disabled={!native}
                onClick={openWifiSettings}
                className="sw-btn sw-btn-outline sw-ap-btn"
              >
                WiFi ဆက်တင် ဖွင့်မည်
              </button>
              {message && <p className="sw-ap-msg">{message}</p>}
              <p className="sw-ap-text">
                ချိတ်ဆက်ပြီးပါက စက်၏ စာမျက်နှာကို <strong>192.168.4.1</strong> တွင် ကြည့်ရှုနိုင်ပါသည်။
              </p>
            </section>
          ) : (
            <>
              <section className="sw-card sw-card-full">
                <div className="sw-status">
                  <span>စက် AP</span>
                  <span className="sw-badge sw-on">ချိတ်ဆက်ပြီး</span>
                </div>
                <div className="sw-btns">
                  <button type="button" onClick={disconnect} className="sw-btn sw-btn-outline">
                    ချိတ်ဆက်မှု ဖြုတ်မည်
                  </button>
                </div>
                {message && <p className="sw-ap-msg">{message}</p>}
              </section>

              {status ? (
                <>
                  <ApSensorCard
                    title="အပေါ်ထပ်"
                    pin="GPIO4"
                    temperature={status.dht1_temp}
                    humidity={status.dht1_hum}
                  />
                  <ApSensorCard
                    title="အောက်ထပ်"
                    pin="GPIO16"
                    temperature={status.dht2_temp}
                    humidity={status.dht2_hum}
                  />

                  <section className="sw-card sw-card-full">
                    <h2>ထိန်းချုပ်မှု</h2>

                    <div className="sw-btns">
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => sendAction("/relay/on")}
                        className={`sw-btn ${isRelayOn ? "sw-btn-on" : "sw-btn-outline-on"}`}
                      >
                        ဖွင့်မည်
                      </button>
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => sendAction("/relay/off")}
                        className={`sw-btn ${!isRelayOn ? "sw-btn-off" : "sw-btn-outline-off"}`}
                      >
                        ပိတ်မည်
                      </button>
                    </div>

                    <div className="sw-status">
                      <span>ရေငွေ့စက်</span>
                      <span className={`sw-badge ${contactorOn ? "sw-on" : "sw-off"}`}>
                        {status.contactor}
                      </span>
                    </div>

                    <div className="sw-status">
                      <span>အပူချိန် သတ်မှတ်ချက်</span>
                    </div>
                    <div className="sw-threshold">
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => sendAction("/threshold/down")}
                        className="sw-btn sw-step"
                      >
                        −
                      </button>
                      <div className="sw-val sw-temp">{status.threshold.toFixed(1)}°C</div>
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => sendAction("/threshold/up")}
                        className="sw-btn sw-step"
                      >
                        +
                      </button>
                    </div>

                    <div className="sw-status">
                      <span>ဖတ်ချိန် ကြားကာလ</span>
                    </div>
                    <div className="sw-threshold">
                      <button
                        type="button"
                        disabled={busy || status.interval <= 5}
                        onClick={() => sendAction("/interval/down")}
                        className="sw-btn sw-step"
                      >
                        −
                      </button>
                      <div className="sw-val">{status.interval}s</div>
                      <button
                        type="button"
                        disabled={busy || status.interval >= 30}
                        onClick={() => sendAction("/interval/up")}
                        className="sw-btn sw-step"
                      >
                        +
                      </button>
                    </div>
                  </section>
                </>
              ) : (
                <section className="sw-card sw-card-full">
                  <p className="sw-ap-text">192.168.4.1 မှ စက်ဒေတာများ ဖတ်နေသည်...</p>
                </section>
              )}
            </>
          )}
        </div>
        <p className="sw-footer">ငှက်သိုက်အိမ် ထိန်းချုပ်မှု • 192.168.4.1</p>
      </div>
    </div>
  );
}
