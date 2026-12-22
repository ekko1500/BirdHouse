import { MqttProvider } from './lib/mqtt';
import { Dashboard } from './components/Dashboard';
import { ThemeProvider } from './components/theme-provider';
import { Toaster } from './components/ui/sonner';

function App() {
  return (
    <ThemeProvider defaultTheme="dark" storageKey="vite-ui-theme">
      <MqttProvider>
        <Dashboard />
        <Toaster position="top-right" closeButton richColors />
      </MqttProvider>
    </ThemeProvider>
  );
}

export default App;
