import { useEffect, useState } from "react"
import { useMqtt } from "../lib/mqtt"

export function ControlCard() {
  const { status, sensors, thresholds, toggleMode, toggleMist, saveThresholds, adjustInterval } = useMqtt()
  const [localThresholds, setLocalThresholds] = useState(thresholds)
  const [isSaving, setIsSaving] = useState(false)

  const readingInterval = sensors.interval ?? 5

  useEffect(() => {
    setLocalThresholds(thresholds)
  }, [thresholds])

  const isAuto = status.mode === "auto"
  const isRelayOn = status.mist === "ON"
  const contactorOn = sensors.contactor === "ON"

  const adjustThreshold = async (delta: number) => {
    const nextTemp = Math.min(50, Math.max(0, Math.round((localThresholds.temperature + delta) * 2) / 2))
    const next = { ...localThresholds, temperature: nextTemp }
    setLocalThresholds(next)
    setIsSaving(true)
    try {
      await saveThresholds(next)
    } finally {
      setIsSaving(false)
    }
  }

  return (
    <section className="sw-card sw-card-full">
      <h2>Control</h2>

      <div className="sw-btns">
        <button
          type="button"
          onClick={() => toggleMist("ON")}
          className={`sw-btn ${isRelayOn ? "sw-btn-on" : "sw-btn-outline-on"}`}
        >
          Turn ON
        </button>
        <button
          type="button"
          onClick={() => toggleMist("OFF")}
          className={`sw-btn ${!isRelayOn ? "sw-btn-off" : "sw-btn-outline-off"}`}
        >
          Turn OFF
        </button>
      </div>

      <div className="sw-status">
        <span>ရေငွေ့စက်</span>
        <span className={`sw-badge ${contactorOn ? "sw-on" : "sw-off"}`}>
          {sensors.contactor ?? "--"}
        </span>
      </div>

      <div className="sw-status">
        <span>Mode</span>
        <span className="sw-badge sw-off">{status.mode.toUpperCase()}</span>
      </div>

      <div className="sw-btns">
        <button
          type="button"
          onClick={() => {
            if (!isAuto) toggleMode()
          }}
          className={`sw-btn ${isAuto ? "sw-btn-active" : "sw-btn-outline"}`}
        >
          AUTO
        </button>
        <button
          type="button"
          onClick={() => {
            if (isAuto) toggleMode()
          }}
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
          disabled={isSaving}
          onClick={() => adjustThreshold(-0.5)}
          className="sw-btn sw-step"
        >
          −
        </button>
        <div className="sw-val sw-temp">{localThresholds.temperature.toFixed(1)}°C</div>
        <button
          type="button"
          disabled={isSaving}
          onClick={() => adjustThreshold(0.5)}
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
          disabled={readingInterval <= 5}
          onClick={() => adjustInterval(readingInterval - 1)}
          className="sw-btn sw-step"
        >
          −
        </button>
        <div className="sw-val">{readingInterval}s</div>
        <button
          type="button"
          disabled={readingInterval >= 30}
          onClick={() => adjustInterval(readingInterval + 1)}
          className="sw-btn sw-step"
        >
          +
        </button>
      </div>

      {isSaving && <p className="sw-label">Saving...</p>}
    </section>
  )
}
