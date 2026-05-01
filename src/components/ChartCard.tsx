import { Card, CardContent, CardDescription, CardHeader, CardTitle } from './ui/card';
import { useMqtt } from '../lib/mqtt';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend } from 'recharts';
import { Button } from './ui/button';
import { Trash2, Download } from 'lucide-react';

export function ChartCard() {
  const { chartData, clearChart } = useMqtt();

  const exportCSV = () => {
    if (chartData.length === 0) return;
    
    const headers = ['Time', 'Humidity (%)', 'Temperature (°C)'];
    const rows = chartData.map(d => [d.time, d.humidity, d.temperature]);
    
    const csvContent = [
      headers.join(','),
      ...rows.map(e => e.join(','))
    ].join('\n');
    
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.setAttribute('href', url);
    link.setAttribute('download', `environment_data_${new Date().getTime()}.csv`);
    link.style.visibility = 'hidden';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <Card className="col-span-full xl:col-span-2">
      <CardHeader>
        <div className="flex items-center justify-between">
          <div>
            <CardTitle className="text-xl">Environment Trends</CardTitle>
            <CardDescription>Real-time data visualization (Last 20 readings)</CardDescription>
          </div>
          <div className="flex gap-2">
            <Button variant="outline" size="sm" onClick={exportCSV} disabled={chartData.length === 0}>
              <Download className="h-4 w-4 mr-2" /> Export CSV
            </Button>
            <Button variant="outline" size="sm" onClick={clearChart}>
              <Trash2 className="h-4 w-4 mr-2" /> Clear
            </Button>
          </div>
        </div>
      </CardHeader>
      <CardContent>
        <div className="h-[300px] w-full">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={chartData}>
              <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="hsl(var(--muted-foreground))" opacity={0.2} />
              <XAxis 
                dataKey="time" 
                tick={{fontSize: 12}} 
                tickLine={false}
                axisLine={false}
              />
              <YAxis 
                yAxisId="left"
                domain={[0, 100]} 
                tick={{fontSize: 12}}
                tickLine={false}
                axisLine={false}
                unit="%"
              />
              <YAxis 
                yAxisId="right"
                orientation="right"
                domain={[0, 50]} 
                tick={{fontSize: 12}}
                tickLine={false}
                axisLine={false}
                unit="°C"
              />
              <Tooltip 
                contentStyle={{ 
                  backgroundColor: 'hsl(var(--background))', 
                  borderColor: 'hsl(var(--border))',
                  borderRadius: '8px'
                }}
              />
              <Legend verticalAlign="top" height={36}/>
              <Line 
                yAxisId="left"
                type="monotone" 
                dataKey="humidity" 
                name="Humidity" 
                stroke="#3b82f6" 
                strokeWidth={3} 
                dot={false}
                activeDot={{ r: 6 }}
              />
              <Line 
                yAxisId="right"
                type="monotone" 
                dataKey="temperature" 
                name="Temperature" 
                stroke="#f59e0b" 
                strokeWidth={3} 
                dot={false}
                activeDot={{ r: 6 }}
              />
            </LineChart>
          </ResponsiveContainer>
        </div>
      </CardContent>
    </Card>
  );
}
