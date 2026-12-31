import { SensorCard } from "./SensorCard"
import { ControlCard } from "./ControlCard"
import { ChartCard } from "./ChartCard"

export function Dashboard() {
  return (
    <div className="sw-ui">
      <div className="sw-wrap">
        <h1>ငှက်သိုက်အိမ်</h1>
        <p className="sw-sub">တိုက်ရိုက် အာရုံခံ တိုင်းတာမှုများ</p>
        <div className="sw-grid">
          <SensorCard />
          <ControlCard />
          <ChartCard />
        </div>
        <p className="sw-footer">ငှက်သိုက်အိမ် ထိန်းချုပ်မှု</p>
      </div>
    </div>
  )
}
