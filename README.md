# 🏠 AquaSmart ESP32: Smart Humidifier Control System

A high-performance, real-time dashboard and ESP32-based hardware system for automated and manual humidity control. Built with React, Vite, shadcn/ui, and MQTT.

---

## 🌟 Features

- **Real-time Monitoring**: Live humidity and temperature data.
- **Dual Device Control**: Separate control for Mist Maker and Fan.
- **Dual Mode Operation**:
  - **Auto Mode**: Self-regulating based on humidity thresholds (40% - 60%).
  - **Manual Mode**: Direct control over the mist and fan.
- **Progressive Web App (PWA)**: Installable on Android, iOS, and Desktop for a native app experience.
- **Visual Status Indicators**: LED feedback and real-time dashboard status.
- **Interactive UI**: Beautifully designed dashboard with gauges, charts, and activity logs.

---

## 🛠️ Hardware Requirements

### Core Components
| # | Component | Quantity | Specification | Notes |
|---|-----------|----------|---------------|-------|
| 1 | ESP32 Development Board | 1 | ESP32 DEVKIT V1 - DOIT | Main Controller |
| 2 | Humidity & Temp Sensor | 1 | DHT22 (AM2302) | High accuracy |
| 3 | Humidifier Kit | 1 | Type-C USB Mini Kit | Mist maker + driver |
| 4 | Fan | 1 | 5V DC Fan | Ventilation |
| 5 | Relay Module | 2 | 5V, Optocoupler Isolated | Controls Mist and Fan |

---

## 📡 MQTT Communication API

### Publishing (ESP32 → Broker)
| Data | Topic | Format | Example |
|------|-------|--------|---------|
| Humidity | `home/humidifier/sensor` | `"XX.X"` | `"45.2"` |
| Temperature | `home/humidifier/temperature` | `"XX.X"` | `"25.5"` |
| Mist Status | `home/humidifier/mist` | `"ON" / "OFF"` | `"ON"` |
| Fan Status | `home/humidifier/fan` | `"ON" / "OFF"` | `"OFF"` |
| Mode | `home/humidifier/mode` | `"auto" / "manual"` | `"auto"` |

### Subscribing (Broker → ESP32)
| Action | Topic | Message |
|--------|-------|---------|
| Change Mode | `home/humidifier/mode` | `auto` / `manual` |
| Control Mist | `home/humidifier/mist` | `ON` / `OFF` |
| Control Fan | `home/humidifier/fan` | `ON` / `OFF` |

---

## ⚙️ Operational Logic

### WiFi Connection
- **Red LED Blinking**: Connecting to WiFi.
- **Green LED Blinking Slow**: Connected, System in **Auto Mode**.
- **Green LED Solid**: Connected, System in **Manual Mode**.

### Auto Mode
- **Relay ON**: If Humidity < Min Threshold (Default 40%).
- **Relay OFF**: If Humidity > Max Threshold (Default 60%).

---

## 💻 Software Setup

### Prerequisites
- [Node.js](https://nodejs.org/) (Latest LTS)

### Installation
1. Clone the repository:
   ```bash
   git clone https://github.com/your-username/BirdHouse.git
   ```
2. Install dependencies:
   ```bash
   npm install
   ```
3. Setup environment variables:
   Create a `.env` file and add your MQTT/Supabase credentials.

### Development
```bash
npm run dev
```

### Build PWA
```bash
npm run build
```
The build artifacts will be in the `dist` folder, ready to be served as a PWA.

---

## 🎨 Tech Stack
- **Frontend**: React 19, TypeScript, Vite
- **Styling**: Tailwind CSS, shadcn/ui
- **Icons**: HugeIcons, Lucide
- **Charts**: Recharts
- **Communication**: MQTT.js
- **PWA**: vite-plugin-pwa
- **Backend**: Supabase (Auth/Database)

---

## 📄 License
MIT License. See `LICENSE` for more details.
