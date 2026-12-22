import { SensorCard } from "./SensorCard"

export function Dashboard() {
  return (
    <div className="min-h-screen bg-background text-foreground flex items-center justify-center p-4">
      <div className="w-full max-w-md">
        <SensorCard />
      </div>
    </div>
  )
}
