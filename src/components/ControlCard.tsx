import { useState, useEffect, useRef } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from './ui/card';
import { useMqtt } from '../lib/mqtt';
import { Switch } from './ui/switch';
import { Label } from './ui/label';
import { Button } from './ui/button';
import { Slider } from './ui/slider';
import { Power, Settings2, AlertTriangle, Cpu, Wind, Droplets, Thermometer, CloudUpload } from 'lucide-react';
import { Badge } from './ui/badge';

export function ControlCard() {
  const { status, thresholds, toggleMode, toggleMist, toggleFan, saveThresholds } = useMqtt();
  const [isSaving, setIsSaving] = useState(false);
  
  // Local state to prevent slider snapping
  const [localThresholds, setLocalThresholds] = useState(thresholds);
  const isDraggingRef = useRef(false);

  useEffect(() => {
    if (!isDraggingRef.current) {
      setLocalThresholds(thresholds);
    }
  }, [thresholds]);

  const isAuto = status.mode === 'auto';
  const isMistOn = status.mist === 'ON';
  const isFanOn = status.fan === 'ON';

  const handleSaveToCloud = async () => {
    setIsSaving(true);
    await saveThresholds(localThresholds);
    setIsSaving(false);
  };

  return (
    <Card className="h-full">
      <CardHeader>
        <div className="flex items-center justify-between">
          <div>
            <CardTitle className="text-xl">Control Panel</CardTitle>
            <CardDescription>Mode & Device Management</CardDescription>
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

        {/* Mist Control */}
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <Label className="text-sm font-semibold flex items-center gap-2">
              <Droplets className="h-4 w-4 text-blue-500" /> Mist Maker
            </Label>
            <Badge variant={isMistOn ? 'destructive' : 'secondary'} className="px-3 py-1">
              <Power className="h-3 w-3 mr-1" /> {status.mist}
            </Badge>
          </div>
          
          <div className="flex gap-2">
            <Button
              variant={isMistOn ? 'destructive' : 'outline'}
              className="flex-1 h-10"
              disabled={isAuto}
              onClick={() => toggleMist('ON')}
            >
              ON
            </Button>
            <Button
              variant={!isMistOn ? 'secondary' : 'outline'}
              className="flex-1 h-10"
              disabled={isAuto}
              onClick={() => toggleMist('OFF')}
            >
              OFF
            </Button>
          </div>
        </div>

        {/* Fan Control */}
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <Label className="text-sm font-semibold flex items-center gap-2">
              <Wind className="h-4 w-4 text-green-500" /> Fan
            </Label>
            <Badge variant={isFanOn ? 'destructive' : 'secondary'} className="px-3 py-1">
              <Power className="h-3 w-3 mr-1" /> {status.fan}
            </Badge>
          </div>
          
          <div className="flex gap-2">
            <Button
              variant={isFanOn ? 'destructive' : 'outline'}
              className="flex-1 h-10"
              disabled={isAuto}
              onClick={() => toggleFan('ON')}
            >
              ON
            </Button>
            <Button
              variant={!isFanOn ? 'secondary' : 'outline'}
              className="flex-1 h-10"
              disabled={isAuto}
              onClick={() => toggleFan('OFF')}
            >
              OFF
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
          <div className="flex items-center justify-between">
            <Label className="text-sm font-semibold flex items-center gap-2">
              <Settings2 className="h-4 w-4" /> Threshold Settings
            </Label>
            <Button 
              variant="outline" 
              size="sm" 
              className="h-8 text-xs gap-2" 
              onClick={handleSaveToCloud}
              disabled={isSaving}
            >
              <CloudUpload className={`h-3 w-3 ${isSaving ? 'animate-bounce' : ''}`} />
              {isSaving ? 'Saving...' : 'Save to Cloud'}
            </Button>
          </div>
          
          <div className="space-y-6 px-1">
            <div className="space-y-2">
              <div className="flex justify-between text-xs">
                <span className="flex items-center gap-1"><Droplets className="h-3 w-3" /> Humidity Threshold</span>
                <span className="font-bold">{localThresholds.humidity}%</span>
              </div>
              <Slider
                value={[localThresholds.humidity]}
                max={100}
                min={0}
                step={1}
                onValueChange={([val]) => {
                  isDraggingRef.current = true;
                  setLocalThresholds(prev => ({ ...prev, humidity: val }));
                }}
                onValueCommit={() => {
                  isDraggingRef.current = false;
                }}
              />
            </div>
            
            <div className="space-y-2">
              <div className="flex justify-between text-xs">
                <span className="flex items-center gap-1"><Thermometer className="h-3 w-3" /> Temp Threshold</span>
                <span className="font-bold">{localThresholds.temperature}°C</span>
              </div>
              <Slider
                value={[localThresholds.temperature]}
                max={50}
                min={0}
                step={0.5}
                onValueChange={([val]) => {
                  isDraggingRef.current = true;
                  setLocalThresholds(prev => ({ ...prev, temperature: val }));
                }}
                onValueCommit={() => {
                  isDraggingRef.current = false;
                }}
              />
            </div>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
