import { useMemo } from "react";
import { useMqtt } from "../lib/mqtt";
import {
  AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Brush,
} from "recharts";

type MistRow = {
  time: string;
  mist: number;
  mistLabel: string;
  contactor: number;
};

export function MistLogger() {
  const { chartData, status, sensors } = useMqtt();

  const data = useMemo<MistRow[]>(() => {
    return (chartData as any[])
      .filter((d: any) => d.time)
      .map((d: any) => ({
        time: d.time,
        mist: d.mist === "ON" ? 1 : 0,
        mistLabel: d.mist === "ON" ? "ON" : "OFF",
        contactor: d.contactor === "ON" ? 1 : 0,
      }))
      .slice(-240);
  }, [chartData]);

  const stats = useMemo(() => {
    const onSamples = data.filter((d) => d.mist === 1).length;
    let cycles = 0;
    for (let i = 1; i < data.length; i++) {
      if (data[i].mist === 1 && data[i - 1].mist === 0) cycles++;
    }
    return { onSamples, cycles, total: data.length };
  }, [data]);

  const isOn = status.mist === "ON";
  const contactorOn = sensors.contactor === "ON";

  const exportCSV = () => {
    if (data.length === 0) return;
    const csv = ["time, mist, contactor", ...data.map((d) => `${d.time},${d.mistLabel},${d.contactor ? "ON" : "OFF"}`)].join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `mist_logger_${Date.now()}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <section className="sw-card sw-card-full">
      <h2>ရေငွေ့စက် မှတ်တမ်း <span className="sw-pin">Mist machine data logger • အောက်ထပ် (relay + contactor)</span></h2>

      <div className="sw-stat-row">
        <div className="sw-chip">
          <span className="sw-label">လက်ရှိ အခြေအနေ</span>
          <span className={`sw-badge ${isOn ? "sw-on" : "sw-off"}`} style={{ marginTop: 6 }}>{status.mist}</span>
        </div>
        <div className="sw-chip">
          <span className="sw-label">Magnetic contactor</span>
          <span className={`sw-badge ${contactorOn ? "sw-on" : "sw-off"}`} style={{ marginTop: 6 }}>{sensors.contactor ?? "--"}</span>
        </div>
        <div className="sw-chip">
          <span className="sw-label">ဖွင့်ချိန် (ON samples)</span>
          <span className="sw-chip-val sw-on-text">{stats.onSamples}</span>
        </div>
        <div className="sw-chip">
          <span className="sw-label">ဖွင့်ကြိမ် (ON cycles)</span>
          <span className="sw-chip-val">{stats.cycles}</span>
        </div>
      </div>

      <div className="sw-btns" style={{ marginTop: 12 }}>
        <button type="button" className="sw-btn sw-btn-outline" onClick={exportCSV} disabled={data.length === 0}>CSV ထုတ်ယူမည်</button>
      </div>

      {data.length === 0 ? (
        <p className="sw-ap-text">မှတ်တမ်းမရှိသေးပါ။</p>
      ) : (
        <div style={{ width: "100%", height: 220, marginTop: 8 }}>
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={data}>
              <defs>
                <linearGradient id="mistFill" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#10b981" stopOpacity={0.35} />
                  <stop offset="100%" stopColor="#10b981" stopOpacity={0.02} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 4" vertical={false} stroke="#e2e8f0" />
              <XAxis dataKey="time" tick={{ fontSize: 11, fill: "#94a3b8" }} axisLine={false} tickLine={false} minTickGap={24} />
              <YAxis domain={[0, 1]} ticks={[0, 1]} tickFormatter={(v) => (v === 1 ? "ON" : "OFF")} tick={{ fontSize: 11, fill: "#94a3b8" }} axisLine={false} tickLine={false} width={44} />
              <Tooltip
                formatter={(v: any) => [v === 1 ? "ON" : "OFF", "ရေငွေ့စက်"]}
                contentStyle={{ borderRadius: 12, border: "1px solid #e2e8f0", boxShadow: "0 12px 28px -18px rgba(15,23,42,.3)", fontSize: 12 }}
              />
              <Area type="stepAfter" dataKey="mist" stroke="#10b981" strokeWidth={2.5} fill="url(#mistFill)" isAnimationActive={false} />
              <Brush dataKey="time" height={26} travellerWidth={10} stroke="#cbd5e1" fill="#f8fafc" />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      )}
      <p className="sw-label" style={{ marginTop: 8, textTransform: "none", letterSpacing: 0 }}>
        အချိန်လိုင်းကို Brush (အောက်ဘား) ဖြင့် ဆွဲရွှေ့/zoom ကြည့်နိုင်ပါသည်။ ရေငွေ့စက် (relay) နှင့် magnetic contactor တို့ကို အောက်ထပ်တွင်သာ တပ်ဆင်ထားပါသည်။
      </p>
    </section>
  );
}
