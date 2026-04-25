import { Card, CardContent, CardDescription, CardHeader, CardTitle } from './ui/card';
import { useMqtt } from '../lib/mqtt';
import { Switch } from './ui/switch';
import { Label } from './ui/label';
import { Button } from './ui/button';
import { Slider } from './ui/slider';
import { Power, Settings2, AlertTriangle, Cpu } from 'lucide-react';
import { Badge } from './ui/badge';

export function ControlCard() {
  const { status, thresholds, toggleMode, toggleRelay, updateThresholds } = useMqtt();

  const isAuto = status.mode === 'auto';
  const isRelayOn = status.relay === 'ON';

  return (
    <Card className="h-full">
      <CardHeader>
        <div className="flex items-center justify-between">
          <div>
            <CardTitle className="text-xl">Control Panel</CardTitle>
            <CardDescription>Mode & Relay Management</CardDescription>
          </div>
          <Cpu className={`h-5 w-5 ${isAuto ? 'text-blue-500' : 'text-orange-500'}`} />
        </div>
      </CardHeader>
      <CardContent className="space-y-6">
        {/* Mode Toggle */}
        <div className="flex items-center justify-between p-3 border rounded-lg bg-muted/30">
          <div className="space-y-0.5">
            <Label className="text-base">System Mode</Label>
            <p className="text-xs text-muted-foreground">
              {isAuto ? 'Automatic sensor-based control' : 'Manual override enabled'}
            </p>
          </div>
          <div className="flex items-center gap-2">
            <span className="text-xs font-medium uppercase">{status.mode}</span>
            <Switch checked={isAuto} onCheckedChange={toggleMode} />
          </div>
        </div>

        {/* Relay Status */}
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <Label className="text-sm font-semibold">Relay Status</Label>
            <Badge variant={isRelayOn ? 'destructive' : 'secondary'} className="px-3 py-1">
              <Power className="h-3 w-3 mr-1" /> {status.relay}
            </Badge>
          </div>
          
          <div className="flex gap-2">
            <Button
              variant={isRelayOn ? 'destructive' : 'outline'}
              className="flex-1 h-12"
              disabled={isAuto}
              onClick={() => toggleRelay('ON')}
            >
              TURN ON
            </Button>
            <Button
              variant={!isRelayOn ? 'secondary' : 'outline'}
              className="flex-1 h-12"
              disabled={isAuto}
              onClick={() => toggleRelay('OFF')}
            >
              TURN OFF
            </Button>
          </div>
          
          {isAuto && (
            <p className="text-[11px] text-center text-muted-foreground flex items-center justify-center gap-1">
              <Settings2 className="h-3 w-3" /> Auto-controlled by sensor thresholds
            </p>
          )}
          {!isAuto && (
            <div className="flex items-center gap-2 p-2 rounded bg-orange-500/10 border border-orange-500/20 text-orange-600 dark:text-orange-400 text-[11px]">
              <AlertTriangle className="h-3 w-3 shrink-0" />
              <span>Manual mode active. Auto-control is disabled!</span>
            </div>
          )}
        </div>

        {/* Threshold Settings */}
        <div className="pt-4 border-t space-y-4">
          <Label className="text-sm font-semibold flex items-center gap-2">
            <Settings2 className="h-4 w-4" /> Threshold Settings
          </Label>
          
          <div className="space-y-6 px-1">
            <div className="space-y-2">
              <div className="flex justify-between text-xs">
                <span>Min Humidity (ON)</span>
                <span className="font-bold">{thresholds.min}%</span>
              </div>
              <Slider
                value={[thresholds.min]}
                max={100}
                step={1}
                onValueChange={([val]) => updateThresholds({ ...thresholds, min: val })}
              />
            </div>
            
            <div className="space-y-2">
              <div className="flex justify-between text-xs">
                <span>Max Humidity (OFF)</span>
                <span className="font-bold">{thresholds.max}%</span>
              </div>
              <Slider
                value={[thresholds.max]}
                max={100}
                step={1}
                onValueChange={([val]) => updateThresholds({ ...thresholds, max: val })}
              />
            </div>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
