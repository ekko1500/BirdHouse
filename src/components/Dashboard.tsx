import { SensorCard } from "./SensorCard"
import { ControlCard } from "./ControlCard"

export function Dashboard() {
  return (
    <div className="min-h-screen bg-slate-100 p-4 text-slate-900 sm:p-6">
      <div className="mx-auto w-full max-w-5xl">
        <header className="mb-5">
          <h1 className="text-4xl font-extrabold leading-tight tracking-tight sm:text-5xl">
            Swiftlet House
          </h1>
          <p className="mt-1 text-xl text-slate-600">Live sensor readings</p>
        </header>
        <div className="grid gap-4 sm:grid-cols-2">
          <SensorCard />
          <ControlCard />
        </div>
        <p className="mt-4 text-center text-lg text-slate-500">Swiftlet House control</p>
      </div>
    </div>
  )
}
