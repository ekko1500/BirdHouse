import { useState } from "react";
import { MqttProvider } from "./lib/mqtt";
import { Dashboard } from "./components/Dashboard";
import { ApTab } from "./components/ApTab";
import { Toaster } from "./components/ui/sonner";

type AppTab = "wifi" | "ap";

function App() {
  const [tab, setTab] = useState<AppTab>("wifi");

  return (
    <>
      <nav className="sw-tabs">
        <button
          type="button"
          onClick={() => setTab("wifi")}
          className={`sw-tab ${tab === "wifi" ? "sw-tab-active" : ""}`}
        >
          WiFi
        </button>
        <button
          type="button"
          onClick={() => setTab("ap")}
          className={`sw-tab ${tab === "ap" ? "sw-tab-active" : ""}`}
        >
          AP Mode
        </button>
      </nav>

      {tab === "wifi" ? (
        <MqttProvider>
          <Dashboard />
        </MqttProvider>
      ) : (
        <ApTab />
      )}

      <Toaster position="top-right" closeButton richColors />
    </>
  );
}

export default App;
