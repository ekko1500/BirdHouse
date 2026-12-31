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
          <div className="sw-label">Temperature</div>
          <div className="sw-val sw-temp">{formatValue(temperature, "°C")}</div>
        </div>
        <div className="sw-metric">
          <div className="sw-label">Humidity</div>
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
      setMessage("Waiting for device at 192.168.4.1...");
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
    setMessage("Requesting WiFi permission...");
    try {
      if (!native) {
        throw new Error("Use the Android app to connect automatically.");
      }
      await WifiConnector.connect({ ssid: AP_SSID, password: AP_PASSWORD });
      await new Promise((resolve) => setTimeout(resolve, 600));
      setConnected(true);
      setMessage("Connected to " + AP_SSID);
    } catch (err) {
      const text = err instanceof Error ? err.message : String(err);
      setMessage("Could not connect: " + text);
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
      setMessage("Could not open WiFi settings: " + text);
    }
  };

  const sendAction = async (path: string) => {
    setBusy(true);
    try {
      await WifiConnector.httpGet({ url: AP_BASE + path });
      await refresh();
    } catch (err) {
      const text = err instanceof Error ? err.message : String(err);
      setMessage("Device command failed: " + text);
    } finally {
      setBusy(false);
    }
  };

  const isRelayOn = status?.mist === "ON";
  const isAuto = status?.mode === "auto";
  const contactorOn = status?.contactor === "ON";

  return (
    <div className="sw-ui">
      <div className="sw-wrap">
        <h1>Swiftlet House</h1>
        <p className="sw-sub">AP Mode — direct device connection</p>

        <div className="sw-grid">
          {!connected ? (
            <section className="sw-card sw-card-full">
              <h2>Connect to Device WiFi</h2>
              <p className="sw-ap-text">
                If the ESP32 cannot connect to your home WiFi, it creates its own WiFi hotspot.
              </p>
              <div className="sw-ap-info">
                <div>WiFi name: <strong>{AP_SSID}</strong></div>
                <div>Password: <strong>{AP_PASSWORD}</strong></div>
              </div>
              <button
                type="button"
                disabled={connecting}
                onClick={connect}
                className="sw-btn sw-btn-on sw-ap-btn"
              >
                {connecting ? "Connecting..." : "Connect Automatically"}
              </button>
              <button
                type="button"
                disabled={!native}
                onClick={openWifiSettings}
                className="sw-btn sw-btn-outline sw-ap-btn"
              >
                Open WiFi Settings
              </button>
              {message && <p className="sw-ap-msg">{message}</p>}
              <p className="sw-ap-text">
                After connecting, the device page is available at <strong>192.168.4.1</strong>.
              </p>
            </section>
          ) : (
            <>
              <section className="sw-card sw-card-full">
                <div className="sw-status">
                  <span>Device AP</span>
                  <span className="sw-badge sw-on">CONNECTED</span>
                </div>
                <div className="sw-btns">
                  <button type="button" onClick={disconnect} className="sw-btn sw-btn-outline">
                    Disconnect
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
                    <h2>Control</h2>

                    <div className="sw-btns">
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => sendAction("/relay/on")}
                        className={`sw-btn ${isRelayOn ? "sw-btn-on" : "sw-btn-outline-on"}`}
                      >
                        Turn ON
                      </button>
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => sendAction("/relay/off")}
                        className={`sw-btn ${!isRelayOn ? "sw-btn-off" : "sw-btn-outline-off"}`}
                      >
                        Turn OFF
                      </button>
                    </div>

                    <div className="sw-status">
                      <span>ရေငွေ့စက်</span>
                      <span className={`sw-badge ${contactorOn ? "sw-on" : "sw-off"}`}>
                        {status.contactor}
                      </span>
                    </div>

                    <div className="sw-status">
                      <span>Mode</span>
                      <span className="sw-badge sw-off">{status.mode.toUpperCase()}</span>
                    </div>
                    <div className="sw-btns">
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => sendAction("/mode/auto")}
                        className={`sw-btn ${isAuto ? "sw-btn-active" : "sw-btn-outline"}`}
                      >
                        AUTO
                      </button>
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => sendAction("/mode/manual")}
                        className={`sw-btn ${!isAuto ? "sw-btn-active" : "sw-btn-outline"}`}
                      >
                        MANUAL
                      </button>
                    </div>

                    <div className="sw-status">
                      <span>Temperature threshold</span>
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
                      <span>Reading interval</span>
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
                  <p className="sw-ap-text">Loading device data from 192.168.4.1...</p>
                </section>
              )}
            </>
          )}
        </div>
        <p className="sw-footer">Swiftlet House control • 192.168.4.1</p>
      </div>
    </div>
  );
}
