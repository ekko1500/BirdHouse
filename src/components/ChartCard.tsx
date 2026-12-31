import { useMqtt } from "../lib/mqtt"
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Legend,
} from "recharts"

export function ChartCard() {
  const { chartData, clearChart, refreshChart } = useMqtt()

  const exportCSV = () => {
    if (chartData.length === 0) return
    const headers = ["အချိန်", "စိုထိုင်းဆ (%)", "အပူချိန် (°C)"]
    const rows = chartData.map((d) => [d.time, d.humidity, d.temperature])
    const csvContent = [headers.join(","), ...rows.map((e) => e.join(","))].join("\n")
    const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" })
    const url = URL.createObjectURL(blob)
    const link = document.createElement("a")
    link.setAttribute("href", url)
    link.setAttribute("download", `environment_data_${Date.now()}.csv`)
    link.style.visibility = "hidden"
    document.body.appendChild(link)
    link.click()
    document.body.removeChild(link)
  }

  return (
    <section className="sw-card sw-card-full">
      <h2>
        ဒေတာမှတ်တမ်း <span className="sw-pin">မှတ်တမ်း</span>
      </h2>

      <div className="sw-btns">
        <button
          type="button"
          className="sw-btn sw-btn-outline"
          onClick={refreshChart}
        >
          ပြန်စစ်မည်
        </button>
        <button
          type="button"
          className="sw-btn sw-btn-outline"
          onClick={exportCSV}
          disabled={chartData.length === 0}
        >
          CSV ထုတ်ယူမည်
        </button>
        <button
          type="button"
          className="sw-btn sw-btn-outline"
          onClick={clearChart}
          disabled={chartData.length === 0}
        >
          ရှင်းလင်းမည်
        </button>
      </div>

      {chartData.length === 0 ? (
        <p className="sw-ap-text">မှတ်တမ်းမရှိသေးပါ။ တိုင်းတာမှုများ ပေါ်လာပါမည်။</p>
      ) : (
        <div style={{ height: 280, width: "100%" }}>
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={chartData}>
              <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e5e7eb" />
              <XAxis
                dataKey="time"
                tick={{ fontSize: 12 }}
                tickLine={false}
                axisLine={false}
              />
              <YAxis
                yAxisId="left"
                domain={[0, 100]}
                tick={{ fontSize: 12 }}
                tickLine={false}
                axisLine={false}
                unit="%"
              />
              <YAxis
                yAxisId="right"
                orientation="right"
                domain={["dataMin - 2", "dataMax + 2"]}
                tick={{ fontSize: 12 }}
                tickLine={false}
                axisLine={false}
                unit="°C"
              />
              <Tooltip contentStyle={{ borderRadius: 8 }} />
              <Legend verticalAlign="top" height={30} />
              <Line
                yAxisId="left"
                type="monotone"
                dataKey="humidity"
                name="စိုထိုင်းဆ"
                stroke="#2563eb"
                strokeWidth={2.5}
                dot={false}
                activeDot={{ r: 5 }}
              />
              <Line
                yAxisId="right"
                type="monotone"
                dataKey="temperature"
                name="အပူချိန်"
                stroke="#ea580c"
                strokeWidth={2.5}
                dot={false}
                activeDot={{ r: 5 }}
              />
            </LineChart>
          </ResponsiveContainer>
        </div>
      )}
    </section>
  )
}
