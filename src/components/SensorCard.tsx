import { Card, CardContent, CardDescription, CardHeader, CardTitle } from './ui/card';
import { useMqtt } from '../lib/mqtt';
import { Droplets, Thermometer, Info } from 'lucide-react';
import { Progress } from './ui/progress';
import { Skeleton } from './ui/skeleton';

export function SensorCard() {
  const { sensors } = useMqtt();

  const getStatus = (val: number) => {
    if (val < 40) return { label: 'Low', color: 'text-red-500', bg: 'bg-red-500' };
    if (val > 60) return { label: 'High', color: 'text-blue-500', bg: 'bg-blue-500' };
    return { label: 'Normal', color: 'text-green-500', bg: 'bg-green-500' };
  };

  const s1Status = getStatus(sensors.sensor1);
  const s2Status = getStatus(sensors.sensor2);
  const avgStatus = getStatus(sensors.average);

  return (
    <Card className="h-full">
      <CardHeader>
        <div className="flex items-center justify-between">
          <div>
            <CardTitle className="text-xl">Humidity Sensors</CardTitle>
            <CardDescription>Real-time DHT22 Readings</CardDescription>
          </div>
          <Droplets className="h-5 w-5 text-blue-500" />
        </div>
      </CardHeader>
      <CardContent className="space-y-6">
        <div className="grid grid-cols-2 gap-8">
          {/* Sensor 1 */}
          <div className="space-y-3">
            <div className="flex justify-between items-end">
              <span className="text-sm font-medium">Sensor 1</span>
              {sensors.sensor1 > 0 ? (
                <span className={`text-xs font-bold ${s1Status.color}`}>{s1Status.label}</span>
              ) : (
                <Skeleton className="h-3 w-12" />
              )}
            </div>
            {sensors.sensor1 > 0 ? (
              <div className="text-3xl font-bold">{sensors.sensor1.toFixed(1)}%</div>
            ) : (
              <Skeleton className="h-9 w-20" />
            )}
            <Progress value={sensors.sensor1} className={`h-2 ${sensors.sensor1 > 0 ? s1Status.bg : ''}`} />
          </div>

          {/* Sensor 2 */}
          <div className="space-y-3">
            <div className="flex justify-between items-end">
              <span className="text-sm font-medium">Sensor 2</span>
              {sensors.sensor2 > 0 ? (
                <span className={`text-xs font-bold ${s2Status.color}`}>{s2Status.label}</span>
              ) : (
                <Skeleton className="h-3 w-12" />
              )}
            </div>
            {sensors.sensor2 > 0 ? (
              <div className="text-3xl font-bold">{sensors.sensor2.toFixed(1)}%</div>
            ) : (
              <Skeleton className="h-9 w-20" />
            )}
            <Progress value={sensors.sensor2} className={`h-2 ${sensors.sensor2 > 0 ? s2Status.bg : ''}`} />
          </div>
        </div>

        {/* Average */}
        <div className="pt-4 border-t">
          <div className="flex items-center justify-between mb-2">
            <div className="flex items-center gap-2">
              <Thermometer className="h-4 w-4 text-orange-500" />
              <span className="text-sm font-semibold">Average Humidity</span>
            </div>
            <span className={`text-sm font-bold ${avgStatus.color}`}>{sensors.average.toFixed(1)}%</span>
          </div>
          <Progress value={sensors.average} className={`h-3 ${avgStatus.bg}`} />
          <p className="text-[10px] text-muted-foreground mt-2 flex items-center gap-1">
            <Info className="h-3 w-3" /> Last updated: {sensors.timestamp}
          </p>
        </div>
      </CardContent>
    </Card>
  );
}
