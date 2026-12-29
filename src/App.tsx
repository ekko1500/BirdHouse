import { MqttProvider } from './lib/mqtt';
import { Dashboard } from './components/Dashboard';
import { Toaster } from './components/ui/sonner';

function App() {
  return (
    <MqttProvider>
      <Dashboard />
      <Toaster position="top-right" closeButton richColors />
    </MqttProvider>
  );
}

export default App;
