import { useState } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from './ui/card';
import { Input } from './ui/input';
import { Label } from './ui/label';
import { Button } from './ui/button';
import { Badge } from './ui/badge';
import { useMqtt } from '../lib/mqtt';
import { Globe, Server, Hash, Wifi, Activity, RefreshCw } from 'lucide-react';

export function ConfigCard() {
  const { config, status, updateConfig, connect, disconnect } = useMqtt();
  const [localConfig, setLocalConfig] = useState(config);

  const handleConnect = () => {
    updateConfig(localConfig);
    connect();
  };

  return (
    <Card className="h-full">
      <CardHeader>
        <div className="flex items-center justify-between">
          <div>
            <CardTitle className="text-xl">System Connection</CardTitle>
            <CardDescription>MQTT Broker & ESP32 Status</CardDescription>
          </div>
          <Badge variant={status.mqtt === 'connected' ? 'success' : status.mqtt === 'connecting' ? 'warning' : 'destructive'}>
            {status.mqtt.toUpperCase()}
          </Badge>
        </div>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="grid grid-cols-2 gap-4">
          <div className="space-y-2">
            <Label htmlFor="broker">Broker</Label>
            <div className="relative">
              <Globe className="absolute left-2 top-2.5 h-4 w-4 text-muted-foreground" />
              <Input
                id="broker"
                className="pl-8"
                value={localConfig.broker}
                onChange={(e) => setLocalConfig({ ...localConfig, broker: e.target.value })}
              />
            </div>
          </div>
          <div className="space-y-2">
            <Label htmlFor="port">Port</Label>
            <div className="relative">
              <Hash className="absolute left-2 top-2.5 h-4 w-4 text-muted-foreground" />
              <Input
                id="port"
                type="number"
                className="pl-8"
                value={localConfig.port}
                onChange={(e) => setLocalConfig({ ...localConfig, port: parseInt(e.target.value) })}
              />
            </div>
          </div>
        </div>
        <div className="space-y-2">
          <Label htmlFor="clientId">Client ID</Label>
          <div className="relative">
            <Server className="absolute left-2 top-2.5 h-4 w-4 text-muted-foreground" />
            <Input
              id="clientId"
              className="pl-8"
              value={localConfig.clientId}
              onChange={(e) => setLocalConfig({ ...localConfig, clientId: e.target.value })}
            />
          </div>
        </div>

        <div className="flex gap-2 pt-2">
          {status.mqtt === 'disconnected' ? (
            <Button className="w-full" onClick={handleConnect}>Connect</Button>
          ) : (
            <div className="flex w-full gap-2">
              <Button variant="destructive" className="flex-1" onClick={disconnect}>Disconnect</Button>
              <Button variant="outline" size="icon" onClick={connect} title="Reconnect/Refresh">
                <RefreshCw className={`h-4 w-4 ${status.mqtt === 'connecting' ? 'animate-spin' : ''}`} />
              </Button>
            </div>
          )}
        </div>

        <div className="grid grid-cols-2 gap-4 pt-4 border-t">
          <div className="flex items-center gap-2">
            <Wifi className={`h-4 w-4 ${status.wifi === 'connected' ? 'text-green-500' : 'text-red-500'}`} />
            <div className="text-xs">
              <p className="font-semibold">ESP32 WiFi</p>
              <p className="text-muted-foreground capitalize">{status.wifi}</p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <Activity className="h-4 w-4 text-blue-500" />
            <div className="text-xs">
              <p className="font-semibold">Last Seen</p>
              <p className="text-muted-foreground truncate">{status.lastMessage || 'Never'}</p>
            </div>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
