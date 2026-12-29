import { SensorCard } from "./SensorCard"
import { ControlCard } from "./ControlCard"

export function Dashboard() {
  return (
    <div className="sw-ui">
      <div className="sw-wrap">
        <h1>Swiftlet House</h1>
        <p className="sw-sub">Live sensor readings</p>
        <div className="sw-grid">
          <SensorCard />
          <ControlCard />
        </div>
        <p className="sw-footer">Swiftlet House control</p>
      </div>
    </div>
  )
}
