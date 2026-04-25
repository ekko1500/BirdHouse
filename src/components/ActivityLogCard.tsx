import { Card, CardContent, CardDescription, CardHeader, CardTitle } from './ui/card';
import { useMqtt } from '../lib/mqtt';
import { ScrollArea } from './ui/scroll-area';
import { Info, AlertCircle, Zap, ShieldAlert, Wifi, RefreshCw } from 'lucide-react';
import { Button } from './ui/button';

export function ActivityLogCard() {
  const { logs, clearLogs } = useMqtt();

  const getIcon = (type: string) => {
    switch (type) {
      case 'mode': return <ShieldAlert className="h-4 w-4" />;
      case 'relay': return <Zap className="h-4 w-4" />;
      case 'sensor': return <AlertCircle className="h-4 w-4" />;
      case 'connection': return <Wifi className="h-4 w-4" />;
      case 'command': return <RefreshCw className="h-4 w-4" />;
      default: return <Info className="h-4 w-4" />;
    }
  };

  const getSeverityColor = (severity: string) => {
    switch (severity) {
      case 'alert': return 'text-red-500 bg-red-500/10 border-red-500/20';
      case 'warning': return 'text-orange-500 bg-orange-500/10 border-orange-500/20';
      default: return 'text-blue-500 bg-blue-500/10 border-blue-500/20';
    }
  };

  return (
    <Card className="col-span-full">
      <CardHeader>
        <div className="flex items-center justify-between">
          <div>
            <CardTitle className="text-xl">Recent Activity</CardTitle>
            <CardDescription>System events and historical logs</CardDescription>
          </div>
          <Button variant="ghost" size="sm" onClick={clearLogs}>Clear Logs</Button>
        </div>
      </CardHeader>
      <CardContent>
        <ScrollArea className="h-[250px] pr-4">
          <div className="space-y-3">
            {logs.length === 0 ? (
              <div className="text-center py-10 text-muted-foreground italic">
                No activity recorded yet...
              </div>
            ) : (
              logs.map((log) => (
                <div key={log.id} className={`flex items-start gap-3 p-3 rounded-lg border ${getSeverityColor(log.severity)}`}>
                  <div className="mt-0.5">
                    {getIcon(log.type)}
                  </div>
                  <div className="flex-1 space-y-1">
                    <p className="text-sm font-medium leading-tight">{log.message}</p>
                    <div className="flex items-center gap-2">
                      <span className="text-[10px] opacity-70 uppercase font-semibold">{log.type}</span>
                      <span className="text-[10px] opacity-70">•</span>
                      <span className="text-[10px] opacity-70">{log.timestamp}</span>
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>
        </ScrollArea>
      </CardContent>
    </Card>
  );
}
