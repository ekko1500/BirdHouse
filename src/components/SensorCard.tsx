import { Card, CardContent, CardHeader, CardTitle } from "./ui/card"
import { useMqtt } from "../lib/mqtt"
import { Droplets, Thermometer, WifiOff } from "lucide-react"

export function SensorCard() {
  const { sensors, status } = useMqtt()

  if (status.wifi === "disconnected") {
    return (
      <Card className="h-full">
        <CardHeader>
          <CardTitle className="text-xl">Temperature & Humidity</CardTitle>
        </CardHeader>
        <CardContent className="flex flex-col items-center justify-center py-10 space-y-4">
          <WifiOff className="h-8 w-8 text-red-500" />
          <p className="text-sm text-muted-foreground">Waiting for sensor data...</p>
        </CardContent>
      </Card>
    )
  }

  return (
    <Card className="h-full">
      <CardHeader>
        <CardTitle className="text-xl">Temperature & Humidity</CardTitle>
      </CardHeader>
      <CardContent className="space-y-8">
        <div className="space-y-2">
          <div className="flex items-center gap-2 text-sm font-medium">
            <Droplets className="h-4 w-4 text-blue-500" />
            <span>Humidity</span>
          </div>
          <div className="text-4xl font-bold">
            {sensors.humidity > -1 ? `${sensors.humidity.toFixed(1)}%` : "--"}
          </div>
        </div>

        <div className="space-y-2">
          <div className="flex items-center gap-2 text-sm font-medium">
            <Thermometer className="h-4 w-4 text-orange-500" />
            <span>Temperature</span>
          </div>
          <div className="text-4xl font-bold">
            {sensors.temperature > -1 ? `${sensors.temperature.toFixed(1)}°C` : "--"}
          </div>
        </div>
      </CardContent>
    </Card>
  )
}
