import { useMemo, useState, useEffect } from "react";
import { useMqtt } from "../lib/mqtt";
import {
  LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend, Brush,
} from "recharts";

function fmt(v: number | null | undefined, unit: string) {
  if (v === null || v === undefined || !Number.isFinite(v) || v < 0) return "--";
  return `${v.toFixed(1)}${unit}`;
}

type FloorProps = {
  floor: "first" | "second";
  title: string;
  pin: string;
  temperature?: number | null;
  humidity?: number | null;
  hasControl: boolean;
};

export function FloorSection({ floor, title, pin, temperature, humidity, hasControl }: FloorProps) {
  const { status, sensors, thresholds, toggleMist, setMode, saveThresholds, chartData } = useMqtt() as any;
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(String(thresholds.humidity));
  const [saving, setSaving] = useState(false);

  useEffect(() => { if (!editing) setDraft(String(thresholds.humidity)); }, [thresholds.humidity, editing]);

  const isRelayOn = status.mist === "ON";
  const contactorOn = sensors.contactor === "ON";
  const isManual = status.mode === "manual";

  const data = useMemo(() => {
    const rows = (chartData as any[]).map((d) => {
      const t = floor === "first" ? d.dht2_temp : d.dht1_temp;
      const h = floor === "first" ? d.dht2_hum : d.dht1_hum;
      return {
        time: d.time || d.timestamp,
        temperature: typeof t === "number" && t >= 0 ? t : null,
        humidity: typeof h === "number" && h >= 0 ? h : null,
        mist: d.mist === "ON" ? 1 : 0,
        mistLabel: d.mist ?? "OFF",
      };
    });
    const keys = ["temperature", "humidity"] as const;
    for (const k of keys) {
      let lastIdx: number | null = null;
      for (let i = 0; i < rows.length; i++) {
        const v = rows[i][k];
        if (v !== null && v !== undefined) {
          if (lastIdx !== null && i - lastIdx > 1) {
            const a = rows[lastIdx][k] as number;
            const b = v as number;
            for (let j = lastIdx + 1; j < i; j++) {
              (rows[j] as any)[k] = +(a + ((b - a) * (j - lastIdx)) / (i - lastIdx)).toFixed(1);
              (rows[j] as any).interpolated = true;
            }
          }
          lastIdx = i;
        }
      }
    }
    return rows.slice(-120);
  }, [chartData, floor]);

  const exportCSV = () => {
    if (data.length === 0) return;
    const headers = ["time", "temperature_C", "humidity_%", ...(hasControl ? ["mist"] : [])];
    const rows = data.map((d: any) => [d.time, d.temperature ?? "", d.humidity ?? "", ...(hasControl ? [d.mistLabel] : [])]);
    const csv = [headers.join(","), ...rows.map((r: any[]) => r.join(","))].join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url; a.download = `${floor}_floor_${Date.now()}.csv`; a.click();
    URL.revokeObjectURL(url);
  };

  const saveHumidity = async (value: number) => {
    const v = Math.min(100, Math.max(30, Math.round(value)));
    setSaving(true);
    try { await saveThresholds({ ...thresholds, humidity: v }); setDraft(String(v)); setEditing(false); }
    finally { setSaving(false); }
  };

  return (
    <section className="sw-card sw-card-full" style={{ display: "grid", gap: 14 }}>
      <h2 style={{ marginBottom: 2 }}>{title} <span className="sw-pin">{pin}</span></h2>

      <div className="sw-card" style={{ margin: 0, padding: 18, boxShadow: "none", background: "#fcfdff" }}>
        <h2>တိုက်ရိုက် ဒေတာ <span className="sw-pin">Live</span></h2>
        <div className="sw-row">
          <div className="sw-metric">
            <div className="sw-label">အပူချိန်</div>
            <div className="sw-val sw-temp">{fmt(temperature, "°C")}</div>
          </div>
          <div className="sw-metric">
            <div className="sw-label">စိုထိုင်းဆ</div>
            <div className="sw-val sw-hum">{fmt(humidity, "%")}</div>
          </div>
        </div>
      </div>

      <div className="sw-card" style={{ margin: 0, padding: 18, boxShadow: "none", background: "#fcfdff" }}>
        <h2>ထိန်းချုပ်မှု <span className="sw-pin">{hasControl ? "relay + contactor" : "မတပ်ဆင်ရသေး"}</span></h2>
        {hasControl ? (
          <>
            <div className="sw-status">
              <span>အလိုအလျောက် (စိုထိုင်းဆ threshold)</span>
              <span className={`sw-badge ${!isManual ? "sw-on" : "sw-off"}`}>{!isManual ? "AUTO" : "MANUAL"}</span>
            </div>

            <div className="sw-status">
              <span>စိုထိုင်းဆ သတ်မှတ်ချက် (အောက်ထပ်)</span>
              {!editing ? (
                <button type="button" className="sw-btn sw-btn-outline" style={{ flex: "0 0 auto", padding: "8px 14px", fontSize: 14 }} onClick={() => setEditing(true)} aria-label="Edit threshold">
                  ✎ {thresholds.humidity.toFixed(0)}%
                </button>
              ) : null}
            </div>

            {!editing ? (
              <div className="sw-val sw-hum" style={{ fontSize: 28 }}>{thresholds.humidity.toFixed(0)}%</div>
            ) : (
              <div style={{ display: "grid", gap: 10 }}>
                <div className="sw-threshold">
                  <button type="button" className="sw-btn sw-step" disabled={saving} onClick={() => { const v = Math.max(30, (Number(draft)||0)-1); setDraft(String(v)); }}>−</button>
                  <input
                    value={draft}
                    onChange={(e) => setDraft(e.target.value)}
                    inputMode="numeric"
                  />
                  <button type="button" className="sw-btn sw-step" disabled={saving} onClick={() => { const v = Math.min(100, (Number(draft)||0)+1); setDraft(String(v)); }}>+</button>
                </div>
                <div className="sw-btns">
                  <button type="button" className="sw-btn sw-btn-on" disabled={saving} onClick={() => saveHumidity(Number(draft))}>Set</button>
                  <button type="button" className="sw-btn sw-btn-outline" disabled={saving} onClick={() => { setEditing(false); setDraft(String(thresholds.humidity)); }}>Cancel</button>
                </div>
              </div>
            )}

            <div className="sw-btns" style={{ marginTop: 10 }}>
              <button type="button" className={`sw-btn ${!isManual ? "sw-btn-active" : "sw-btn-outline"}`} onClick={() => setMode("auto")}>AUTO</button>
              <button type="button" className={`sw-btn ${isManual ? "sw-btn-active" : "sw-btn-outline"}`} onClick={() => setMode("manual")}>MANUAL</button>
            </div>

            {isManual && (
              <div className="sw-alert" style={{ marginTop: 10 }}>
                <strong style={{ display: "block", marginBottom: 4 }}>Manual mode သတိပေးချက်</strong>
                Manual mode တွင် relay ကို ကိုယ်တိုင်ထိန်းနေပါသည်။ စမ်းသပ်ပြီးပါက AUTO ပြန်ပြောင်းပါ။
              </div>
            )}

            <div className="sw-btns">
              <button type="button" onClick={() => toggleMist("ON")} className={`sw-btn ${isRelayOn ? "sw-btn-on" : "sw-btn-outline-on"}`}>ဖွင့်မည်</button>
              <button type="button" onClick={() => toggleMist("OFF")} className={`sw-btn ${!isRelayOn ? "sw-btn-off" : "sw-btn-outline-off"}`}>ပိတ်မည်</button>
            </div>

            <div className="sw-status">
              <span>ရေငွေ့စက် (relay) — အောက်ထပ်</span>
              <span className={`sw-badge ${isRelayOn ? "sw-on" : "sw-off"}`}>{status.mist}</span>
            </div>
            <div className="sw-status">
              <span>Magnetic contactor — အောက်ထပ်</span>
              <span className={`sw-badge ${contactorOn ? "sw-on" : "sw-off"}`}>{sensors.contactor ?? "--"}</span>
            </div>
          </>
        ) : (
          <div className="sw-alert" style={{ marginTop: 4 }}>
            <strong style={{ display: "block", marginBottom: 4 }}>ထိန်းချုပ်မှု မရရှိနိုင်သေးပါ</strong>
            အပေါ်ထပ် (GPIO4) အတွက် relay နှင့် magnetic contactor ကို မတပ်ဆင်ရသေးသောကြောင့် ထိန်းချုပ်မှု/contactor အခြေအနေ မရနိုင်ပါ။ Sensor data သာ ကြည့်နိုင်ပါသည်။
          </div>
        )}
      </div>

      <div className="sw-card" style={{ margin: 0, padding: 18, boxShadow: "none", background: "#fcfdff" }}>
        <h2>ဂရပ် <span className="sw-pin">{title}</span></h2>
        <div className="sw-btns">
          <button type="button" className="sw-btn sw-btn-outline" onClick={exportCSV} disabled={data.length===0}>CSV ထုတ်ယူမည်</button>
        </div>
        {data.length === 0 ? (
          <p className="sw-ap-text">မှတ်တမ်းမရှိသေးပါ။</p>
        ) : (
          <div style={{ width: "100%", height: 300 }}>
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={data}>
                <CartesianGrid strokeDasharray="3 4" vertical={false} stroke="#e2e8f0" />
                <XAxis dataKey="time" tick={{ fontSize: 11, fill: "#94a3b8" }} axisLine={false} tickLine={false} minTickGap={24} />
                <YAxis yAxisId="hum" domain={[0, 100]} tick={{ fontSize: 11, fill: "#94a3b8" }} axisLine={false} tickLine={false} unit="%" />
                <YAxis yAxisId="temp" orientation="right" domain={["dataMin - 2", "dataMax + 2"]} tick={{ fontSize: 11, fill: "#94a3b8" }} axisLine={false} tickLine={false} unit="°C" />
                {hasControl && <YAxis yAxisId="relay" orientation="right" domain={[0, 1]} ticks={[0,1]} hide />}
                <Tooltip contentStyle={{ borderRadius: 12, border: "1px solid #e2e8f0", boxShadow: "0 12px 28px -18px rgba(15,23,42,.3)", fontSize: 12 }} />
                <Legend wrapperStyle={{ fontSize: 12 }} />
                <Line yAxisId="hum" type="monotone" dataKey="humidity" name="စိုထိုင်းဆ" stroke="#3b82f6" dot={false} strokeWidth={2.5} activeDot={{ r: 4 }} connectNulls />
                <Line yAxisId="temp" type="monotone" dataKey="temperature" name="အပူချိန်" stroke="#f97316" dot={false} strokeWidth={2.5} activeDot={{ r: 4 }} connectNulls />
                {hasControl && <Line yAxisId="relay" type="stepAfter" dataKey="mist" name="Relay ON/OFF" stroke="#10b981" dot={false} strokeWidth={2} />}
                <Brush dataKey="time" height={26} travellerWidth={10} stroke="#cbd5e1" fill="#f8fafc" />
              </LineChart>
            </ResponsiveContainer>
          </div>
        )}
        <p className="sw-label" style={{ marginTop: 8 }}>အချိန်လိုင်းကို Brush (အောက်ဘား) ဖြင့် ဆွဲရွှေ့/zoom ကြည့်နိုင်ပါသည်။ DHT reset ဖြစ်ချိန်ကွက်လပ်များကို မတိုင်မီ/ပြီးနောက် တန်ဖိုးများဖြင့် interpolation ဖြည့်ထားပါသည်။</p>
      </div>
    </section>
  );
}
