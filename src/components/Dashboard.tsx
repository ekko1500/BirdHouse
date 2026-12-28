import { SensorCard } from "./SensorCard"
import { ControlCard } from "./ControlCard"

export function Dashboard() {
  return (
    <div className="min-h-screen bg-background text-foreground flex items-center justify-center p-4">
      <div className="w-full max-w-4xl grid gap-4 md:grid-cols-2">
        <SensorCard />
        <ControlCard />
      </div>
    </div>
  )
}
