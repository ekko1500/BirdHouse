# 🏠 BirdHouse: Smart Humidifier Control System

A high-performance, real-time dashboard and ESP32-based hardware system for automated and manual humidity control. Built with React, Vite, shadcn/ui, and MQTT.

---

## 🌟 Features

- **Real-time Monitoring**: Live humidity data from multiple sensors.
- **Dual Mode Control**:
  - **Auto Mode**: Self-regulating based on humidity thresholds (40% - 60%).
  - **Manual Mode**: Direct control over the humidifier relay.
- **Multi-Platform**: Cross-platform support via Capacitor (Android/iOS) and Web.
- **Visual Status Indicators**: LED feedback and real-time dashboard status.
- **Interactive UI**: Beautifully designed dashboard with gauges and activity logs.

---

## 🛠️ Hardware Requirements

### Core Components
| # | Component | Quantity | Specification | Notes |
|---|-----------|----------|---------------|-------|
| 1 | ESP32 Development Board | 1 | ESP32 DEVKIT V1 - DOIT | Main Controller |
| 2 | Humidity Sensor | 2 | DHT22 (AM2302) | High accuracy (±2%) |
| 3 | Humidifier Kit | 1 | Type-C USB Mini Kit | Mist maker + driver |
| 4 | 1-Channel Relay Module | 1 | 5V, Optocoupler Isolated | Controls Humidifier Power |

### Indicators & Audio
| # | Component | Quantity | Specification | Notes |
|---|-----------|----------|---------------|-------|
| 5 | LED - Green | 1 | 5mm, Bright Green | Status/Mode Indicator |
| 6 | LED - Red | 1 | 5mm, Bright Red | WiFi/Error Indicator |
| 7 | Resistor | 2 | 220Ω - 330Ω | For LED Protection |
| 8 | Buzzer | 1 | 5V Active | Audio Alerts |

### Power & Wiring
- **Power Adapter**: 5V DC, 2A (USB wall charger).
- **Wiring**: Breadboard (400/800 pts) + Jumper wires (M-F & F-F).

---

## 📡 MQTT Communication API

### Publishing (Commands)
| Action | Topic | Message |
|--------|-------|---------|
| Switch to **AUTO** Mode | `home/humidifier/mode` | `auto` |
| Switch to **MANUAL** Mode | `home/humidifier/mode` | `manual` |
| Turn Relay **ON** (Manual) | `home/humidifier/command` | `ON` |
| Turn Relay **OFF** (Manual) | `home/humidifier/command` | `OFF` |

### Subscribing (Display Data)
| Data | Topic | Description |
|------|-------|-------------|
| Sensor 1 | `home/humidifier/sensor1` | Humidity value from sensor 1 |
| Sensor 2 | `home/humidifier/sensor2` | Humidity value from sensor 2 |
| Relay Status | `home/humidifier/relay` | `ON` or `OFF` |
| Current Mode | `home/humidifier/mode` | `auto` or `manual` |

---

## ⚙️ Operational Logic

### WiFi Connection
- **Red LED Blinking**: Connecting to WiFi.
- **Green LED Blinking Slow**: Connected, System in **Auto Mode**.
- **Green LED Solid**: Connected, System in **Manual Mode**.

### Auto Mode
- **Logic**: Average humidity of sensors is used.
- **Relay ON**: If Humidity < 40%.
- **Relay OFF**: If Humidity > 60%.
- **Feedback**: Green LED blinks slowly.

### Manual Mode
- **Logic**: Direct control via Dashboard buttons.
- **Feedback**: Green LED stays ON constantly.

---

## 💻 Software Setup

### Prerequisites
- [Node.js](https://nodejs.org/) (Latest LTS)
- [Android Studio](https://developer.android.com/studio) (for Android build)
- [Xcode](https://developer.apple.com/xcode/) (for iOS build - macOS only)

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

### Mobile Build
```bash
# Sync Capacitor
npm run mobile:sync

# Open in Android Studio
npm run mobile:android

# Open in Xcode
npm run mobile:ios
```

---

## 🎨 Tech Stack
- **Frontend**: React 19, TypeScript, Vite
- **Styling**: Tailwind CSS, shadcn/ui
- **Icons**: HugeIcons, Lucide
- **Charts**: Recharts
- **Communication**: MQTT.js
- **Mobile**: Capacitor
- **Backend**: Supabase (Auth/Database)

---

## 📄 License
MIT License. See `LICENSE` for more details.
