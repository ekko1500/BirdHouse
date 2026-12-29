import { useEffect, useState } from "react"
import { useMqtt } from "../lib/mqtt"

export function ControlCard() {
  const { status, sensors, thresholds, toggleMode, toggleMist, saveThresholds } = useMqtt()
  const [localThresholds, setLocalThresholds] = useState(thresholds)
  const [isSaving, setIsSaving] = useState(false)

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
    <section className="rounded-3xl border-2 border-slate-200 bg-white p-5 shadow-sm sm:col-span-2">
      <h2 className="text-2xl font-extrabold">Control</h2>

      <div className="mt-4 flex items-center justify-between text-2xl font-bold">
        <span>Relay</span>
        <span
          className={`rounded-full px-4 py-1 text-xl font-extrabold ${
            isRelayOn ? "bg-green-100 text-green-800" : "bg-slate-200 text-slate-700"
          }`}
        >
          {status.mist}
        </span>
      </div>

      <div className="mt-3 grid grid-cols-2 gap-3">
        <button
          type="button"
          onClick={() => toggleMist("ON")}
          className={`rounded-2xl border-2 px-4 py-4 text-2xl font-extrabold ${
            isRelayOn
              ? "border-green-600 bg-green-600 text-white"
              : "border-slate-300 bg-white text-slate-900"
          }`}
        >
          Turn ON
        </button>
        <button
          type="button"
          onClick={() => toggleMist("OFF")}
          className={`rounded-2xl border-2 px-4 py-4 text-2xl font-extrabold ${
            !isRelayOn
              ? "border-red-600 bg-red-600 text-white"
              : "border-slate-300 bg-white text-slate-900"
          }`}
        >
          Turn OFF
        </button>
      </div>

      <div className="mt-4 flex items-center justify-between text-2xl font-bold">
        <span>Contactor</span>
        <span
          className={`rounded-full px-4 py-1 text-xl font-extrabold ${
            contactorOn ? "bg-green-100 text-green-800" : "bg-slate-200 text-slate-700"
          }`}
        >
          {sensors.contactor ?? "--"}
        </span>
      </div>

      <div className="mt-5 flex items-center justify-between text-2xl font-bold">
        <span>Mode</span>
        <span className="text-xl">{status.mode.toUpperCase()}</span>
      </div>
      <div className="mt-3 grid grid-cols-2 gap-3">
        <button
          type="button"
          onClick={() => {
            if (!isAuto) toggleMode()
          }}
          className={`rounded-2xl border-2 px-4 py-4 text-2xl font-extrabold ${
            isAuto
              ? "border-slate-900 bg-slate-900 text-white"
              : "border-slate-300 bg-white text-slate-900"
          }`}
        >
          AUTO
        </button>
        <button
          type="button"
          onClick={() => {
            if (isAuto) toggleMode()
          }}
          className={`rounded-2xl border-2 px-4 py-4 text-2xl font-extrabold ${
            !isAuto
              ? "border-slate-900 bg-slate-900 text-white"
              : "border-slate-300 bg-white text-slate-900"
          }`}
        >
          MANUAL
        </button>
      </div>

      <div className="mt-5 text-2xl font-bold">Temperature threshold</div>
      <div className="mt-2 flex items-center gap-3">
        <button
          type="button"
          disabled={isSaving}
          onClick={() => adjustThreshold(-0.5)}
          className="h-16 w-20 rounded-2xl border-2 border-slate-300 bg-white text-4xl font-extrabold text-slate-900 disabled:opacity-50"
        >
          −
        </button>
        <div className="flex-1 text-center text-4xl font-extrabold text-orange-600">
          {localThresholds.temperature.toFixed(1)}°C
        </div>
        <button
          type="button"
          disabled={isSaving}
          onClick={() => adjustThreshold(0.5)}
          className="h-16 w-20 rounded-2xl border-2 border-slate-300 bg-white text-4xl font-extrabold text-slate-900 disabled:opacity-50"
        >
          +
        </button>
      </div>
      {isSaving && <p className="mt-2 text-lg text-slate-500">Saving...</p>}
    </section>
  )
}
