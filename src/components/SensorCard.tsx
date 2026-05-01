import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "./ui/card"
import { useMqtt } from "../lib/mqtt"
import { Droplets, Thermometer, Info, WifiOff, Target } from "lucide-react"
import { Progress } from "./ui/progress"
import { Skeleton } from "./ui/skeleton"
import { Badge } from "./ui/badge"

export function SensorCard() {
  const { sensors, status, thresholds } = useMqtt()

  const getHumidityStatus = (val: number) => {
    if (val < thresholds.humidity - 5)
      return { label: "Low", color: "text-red-500", bg: "bg-red-500" }
    if (val > thresholds.humidity + 5)
      return { label: "High", color: "text-blue-500", bg: "bg-blue-500" }
    return { label: "Normal", color: "text-green-500", bg: "bg-green-500" }
  }

  const getTemperatureStatus = (val: number) => {
    if (val > thresholds.temperature)
      return { label: "Hot", color: "text-red-500" }
    return { label: "Normal", color: "text-green-500" }
  }

  const hStatus = getHumidityStatus(sensors.humidity)
  const tStatus = getTemperatureStatus(sensors.temperature)

  if (status.wifi === 'disconnected') {
    return (
      <Card className="h-full">
        <CardHeader>
          <div className="flex items-center justify-between">
            <div>
              <CardTitle className="text-xl">Environment Sensors</CardTitle>
              <CardDescription>Real-time DHT22 Readings</CardDescription>
            </div>
            <WifiOff className="h-5 w-5 text-red-500" />
          </div>
        </CardHeader>
        <CardContent className="flex flex-col items-center justify-center py-10 space-y-4">
          <div className="bg-red-500/10 p-4 rounded-full animate-pulse">
             <WifiOff className="h-8 w-8 text-red-500" />
          </div>
          <div className="text-center">
            <h3 className="font-semibold text-lg">ESP32 Not Connected</h3>
            <p className="text-sm text-muted-foreground">Waiting for sensor data...</p>
          </div>
        </CardContent>
      </Card>
    )
  }

  return (
    <Card className="h-full">
      <CardHeader>
        <div className="flex items-center justify-between">
          <div>
            <CardTitle className="text-xl">Environment Sensors</CardTitle>
            <CardDescription>Real-time DHT22 Readings</CardDescription>
          </div>
          <Droplets className="h-5 w-5 text-blue-500" />
        </div>
      </CardHeader>
      <CardContent className="space-y-6">
        <div className="grid grid-cols-1 gap-8">
          {/* Humidity */}
          <div className="space-y-3">
            <div className="flex items-end justify-between">
              <div className="flex items-center gap-2">
                <Droplets className="h-4 w-4 text-blue-500" />
                <span className="text-sm font-medium">Humidity</span>
              </div>
              <div className="flex items-center gap-2">
                <Badge variant="outline" className="text-[10px] gap-1 px-1 py-0 h-5 border-blue-500/30 text-blue-600">
                  <Target className="h-2.5 w-2.5" /> {thresholds.humidity}%
                </Badge>
                {sensors.humidity > -1 ? (
                  <span className={`text-xs font-bold ${hStatus.color}`}>
                    {hStatus.label}
                  </span>
                ) : (
                  <Skeleton className="h-3 w-12" />
                )}
              </div>
            </div>
            {sensors.humidity > -1 ? (
              <div className="text-4xl font-bold">
                {sensors.humidity.toFixed(1)}%
              </div>
            ) : (
              <Skeleton className="h-9 w-20" />
            )}
            <Progress
              value={sensors.humidity}
              className={`h-3 ${sensors.humidity > 0 ? hStatus.bg : ""}`}
            />
          </div>

          {/* Temperature */}
          <div className="space-y-3 border-t pt-4">
            <div className="flex items-end justify-between">
              <div className="flex items-center gap-2">
                <Thermometer className="h-4 w-4 text-orange-500" />
                <span className="text-sm font-medium">Temperature</span>
              </div>
              <div className="flex items-center gap-2">
                <Badge variant="outline" className="text-[10px] gap-1 px-1 py-0 h-5 border-orange-500/30 text-orange-600">
                  <Target className="h-2.5 w-2.5" /> {thresholds.temperature}°C
                </Badge>
                {sensors.temperature > -1 && (
                   <span className={`text-xs font-bold ${tStatus.color}`}>
                    {tStatus.label}
                  </span>
                )}
              </div>
            </div>
            {sensors.temperature > -1 ? (
              <div className="text-4xl font-bold">
                {sensors.temperature.toFixed(1)}°C
              </div>
            ) : (
              <Skeleton className="h-9 w-20" />
            )}
          </div>
        </div>

        <div className="border-t pt-4">
          <p className="flex items-center gap-1 text-[10px] text-muted-foreground">
            <Info className="h-3 w-3" /> Last updated: {sensors.timestamp}
          </p>
        </div>
      </CardContent>
    </Card>
  )
}
