import { Card, CardContent, CardHeader, CardTitle } from "./ui/card"
import { useMqtt } from "../lib/mqtt"
import { Droplets, Thermometer, WifiOff } from "lucide-react"

function SensorBlock({
  title,
  pin,
  temperature,
  humidity,
}: {
  title: string
  pin: string
  temperature?: number
  humidity?: number
}) {
  const hasTemp = temperature !== undefined && temperature >= 0
  const hasHum = humidity !== undefined && humidity >= 0
  return (
    <div className="rounded-lg border p-4 space-y-3">
      <p className="text-sm font-semibold">
        {title} <span className="text-xs font-normal text-muted-foreground">({pin})</span>
      </p>
      <div className="grid grid-cols-2 gap-3">
        <div className="space-y-1">
          <div className="flex items-center gap-1 text-xs text-muted-foreground">
            <Thermometer className="h-3.5 w-3.5 text-orange-500" /> Temperature
          </div>
          <div className="text-2xl font-bold">
            {hasTemp ? `${temperature.toFixed(1)}°C` : "--"}
          </div>
        </div>
        <div className="space-y-1">
          <div className="flex items-center gap-1 text-xs text-muted-foreground">
            <Droplets className="h-3.5 w-3.5 text-blue-500" /> Humidity
          </div>
          <div className="text-2xl font-bold">
            {hasHum ? `${humidity.toFixed(1)}%` : "--"}
          </div>
        </div>
      </div>
    </div>
  )
}

export function SensorCard() {
  const { sensors, status } = useMqtt()

  if (status.mqtt !== "connected") {
    return (
      <Card className="h-full">
        <CardHeader>
          <CardTitle className="text-xl">DHT22 Sensors</CardTitle>
        </CardHeader>
        <CardContent className="flex flex-col items-center justify-center py-10 space-y-4">
          <WifiOff className="h-8 w-8 text-red-500" />
          <p className="text-sm text-muted-foreground">Connecting to MQTT broker...</p>
        </CardContent>
      </Card>
    )
  }

  if (status.wifi === "disconnected") {
    return (
      <Card className="h-full">
        <CardHeader>
          <CardTitle className="text-xl">DHT22 Sensors</CardTitle>
        </CardHeader>
        <CardContent className="flex flex-col items-center justify-center py-10 space-y-4">
          <WifiOff className="h-8 w-8 text-red-500" />
          <p className="text-sm text-muted-foreground">MQTT connected — waiting for ESP32 sensor data...</p>
        </CardContent>
      </Card>
    )
  }

  return (
    <Card className="h-full">
      <CardHeader>
        <CardTitle className="text-xl">DHT22 Sensors</CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        <SensorBlock
          title="DHT22-1"
          pin="GPIO4"
          temperature={sensors.dht1_temp}
          humidity={sensors.dht1_hum}
        />
        <SensorBlock
          title="DHT22-2"
          pin="GPIO16"
          temperature={sensors.dht2_temp}
          humidity={sensors.dht2_hum}
        />
      </CardContent>
    </Card>
  )
}
