import { AuthProvider, useAuth } from './lib/auth';
import { MqttProvider } from './lib/mqtt';
import { Dashboard } from './components/Dashboard';
import { LoginPage } from './components/LoginPage';
import { ThemeProvider } from './components/theme-provider';
import { Toaster } from './components/ui/sonner';
import { Loader2 } from 'lucide-react';

function AppContent() {
  const { user, loading } = useAuth();

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <Loader2 className="h-10 w-10 animate-spin text-blue-600" />
      </div>
    );
  }

  return user ? (
    <MqttProvider>
      <Dashboard />
    </MqttProvider>
  ) : (
    <LoginPage />
  );
}

function App() {
  return (
    <ThemeProvider defaultTheme="dark" storageKey="vite-ui-theme">
      <AuthProvider>
        <AppContent />
        <Toaster position="top-right" closeButton richColors />
      </AuthProvider>
    </ThemeProvider>
  );
}

export default App;
