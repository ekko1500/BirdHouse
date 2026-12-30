import { useEffect, useState } from "react";
import { Capacitor, registerPlugin } from "@capacitor/core";

interface WifiConnectorPlugin {
  connect(options: { ssid: string; password: string }): Promise<void>;
  disconnect(): Promise<void>;
  openWifiSettings(): Promise<void>;
}

const WifiConnector = registerPlugin<WifiConnectorPlugin>("WifiConnector");

const AP_SSID = "SwiftletHouseAP";
const AP_PASSWORD = "00000000";
const AP_URL = "http://192.168.4.1/";

export function ApTab() {
  const native = Capacitor.isNativePlatform();
  const [connected, setConnected] = useState(false);
  const [connecting, setConnecting] = useState(false);
  const [message, setMessage] = useState("");

  useEffect(() => {
    return () => {
      if (Capacitor.isNativePlatform()) {
        WifiConnector.disconnect().catch(() => {});
      }
    };
  }, []);

  const connect = async () => {
    setConnecting(true);
    setMessage("Requesting WiFi permission...");
    try {
      if (!native) {
        throw new Error("Automatic connecting works in the Android app. On a web browser, connect WiFi manually.");
      }
      await WifiConnector.connect({ ssid: AP_SSID, password: AP_PASSWORD });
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

  return (
    <div className="sw-ui">
      <div className="sw-wrap">
        <h1>Swiftlet House</h1>
        <p className="sw-sub">AP Mode — direct device connection</p>

        {!connected ? (
          <section className="sw-card">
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
          <section className="sw-card">
            <div className="sw-status">
              <span>Device AP</span>
              <span className="sw-badge sw-on">CONNECTED</span>
            </div>
            <div className="sw-btns">
              <button type="button" onClick={disconnect} className="sw-btn sw-btn-outline">
                Disconnect
              </button>
            </div>
            <iframe
              title="Swiftlet House Device Page"
              src={AP_URL}
              className="sw-ap-frame"
            />
            {message && <p className="sw-ap-msg">{message}</p>}
          </section>
        )}
      </div>
    </div>
  );
}
