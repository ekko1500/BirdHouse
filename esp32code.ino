#include <WiFi.h>
#include <PubSubClient.h>
#include <DHT.h>
#include <HTTPClient.h>
#include <ArduinoJson.h>

// ===== Pin Definitions =====
#define HUMIDITY_SENSOR     32   // Single DHT11 sensor

#define PC817_PIN          26   // Left side D0 - Controls PC817 (S1 button simulation)
#define LED_OK             25   // Left side D1 (Green LED)
#define LED_LOW            14   // Left side D2 (Red LED)
#define BUZZER             27   // Left side D7
#define FAN_RELAY_PIN      12   // Fan control relay

// ===== DHT11 Configuration =====
#define DHTTYPE DHT11
DHT dht(HUMIDITY_SENSOR, DHTTYPE);

// ===== WiFi Configuration =====
const char* ssid = "aaa";
const char* password = "iiiiiiii";

// ===== MQTT Configuration (Free Public Server) =====
const char* mqtt_server = "broker.emqx.io";  // Free public MQTT broker
const int mqtt_port = 1883;
const char* mqtt_client_id = "ESP32_Humidifier_001";

// MQTT Topics
#define TOPIC_SENSOR_DATA   "home/humidifier/sensor_data"  // NEW: Combined sensor + thresholds
#define TOPIC_SENSOR_HUMIDITY "home/humidifier/humidity"
#define TOPIC_SENSOR_TEMPERATURE "home/humidifier/temperature"
#define TOPIC_MIST_STATUS   "home/humidifier/mist"
#define TOPIC_FAN_STATUS    "home/humidifier/fan"
#define TOPIC_COMMAND       "home/humidifier/command"
#define TOPIC_MODE          "home/humidifier/mode"
#define TOPIC_FAN_COMMAND   "home/humidifier/fan/command"
#define TOPIC_THRESHOLDS    "home/humidifier/thresholds"  // NEW: Threshold updates

// ===== Supabase Configuration =====
const char* supabase_url = "https://mucqsenzrnimyrpqylkt.supabase.co";
const char* supabase_key = "sb_publishable_-f_i1J9NkGE5z8gGWZOxMA_GCfXlOX6";
const char* supabase_table = "sensor_readings";
const char* supabase_config_table = "bird_house";

// ===== System Variables =====
WiFiClient espClient;
PubSubClient client(espClient);

float humidity = 0;
float temperature = 0;
bool mistState = false;
bool fanState = false;
bool manualMistState = false;
bool manualFanState = false;
String operationMode = "auto";
bool wifiConnected = false;

// Dynamic threshold variables
float thresholdHumidity = 35.0;    // Turn on mist below this (%)
float thresholdTemperature = 30.0;  // Turn on fan above this (°C)
float humidityHysteresis = 5.0;
float temperatureHysteresis = 2.0;

// Timing variables
unsigned long lastSensorRead = 0;
unsigned long lastSupabaseSend = 0;
unsigned long lastThresholdFetch = 0;
unsigned long lastWifiBlink = 0;
unsigned long lastButtonPress = 0;
int wifiBlinkState = 0;

// ===== Function Prototypes =====
void connectWiFi();
void connectMQTT();
void callback(char* topic, byte* payload, unsigned int length);
void readSensors();
void fetchThresholdsFromSupabase();
void controlMist();
void controlFan();
void pressS1Button();
void updateLEDs();
void publishData();           // UPDATED: Now sends thresholds too
void publishThresholds();     // NEW: Publish only thresholds
void sendToSupabase();

// ===== Setup =====
void setup() {
  Serial.begin(115200);
  Serial.println("\n\nESP32 Smart Humidifier Starting...");
  
  // Initialize pins
  pinMode(PC817_PIN, OUTPUT);
  pinMode(LED_OK, OUTPUT);
  pinMode(LED_LOW, OUTPUT);
  pinMode(BUZZER, OUTPUT);
  pinMode(FAN_RELAY_PIN, OUTPUT);
  
  // Initial states
  digitalWrite(PC817_PIN, LOW);
  digitalWrite(LED_OK, LOW);
  digitalWrite(LED_LOW, LOW);
  digitalWrite(BUZZER, LOW);
  digitalWrite(FAN_RELAY_PIN, LOW);
  
  // Initialize sensor
  dht.begin();
  
  // Connect to WiFi
  connectWiFi();
  
  // Fetch thresholds from Supabase
  if (WiFi.status() == WL_CONNECTED) {
    fetchThresholdsFromSupabase();
  }
  
  // Setup MQTT
  client.setServer(mqtt_server, mqtt_port);
  client.setCallback(callback);
  
  // Short beep to indicate startup
  digitalWrite(BUZZER, HIGH);
  delay(200);
  digitalWrite(BUZZER, LOW);
  
  Serial.println("✅ System Ready!");
  printThresholds();
}

// ===== Main Loop =====
void loop() {
  if (WiFi.status() != WL_CONNECTED) {
    connectWiFi();
  }
  
  if (!client.connected()) {
    connectMQTT();
  }
  client.loop();
  
  // Fetch thresholds every 5 minutes
  if (millis() - lastThresholdFetch > 300000) {
    if (WiFi.status() == WL_CONNECTED) {
      fetchThresholdsFromSupabase();
    }
    lastThresholdFetch = millis();
  }
  
  // Read sensors every 6 seconds
  if (millis() - lastSensorRead > 6000) {
    readSensors();
    lastSensorRead = millis();
    
    // Publish ALL data (sensors + thresholds + states)
    publishData();
  }
  
  // Send to Supabase every 30 seconds
  if (millis() - lastSupabaseSend > 30000) {
    if (WiFi.status() == WL_CONNECTED) {
      sendToSupabase();
    }
    lastSupabaseSend = millis();
  }
  
  controlMist();
  controlFan();
  updateLEDs();
  
  delay(100);
}

// ===== Fetch Thresholds from Supabase =====
void fetchThresholdsFromSupabase() {
  if (WiFi.status() != WL_CONNECTED) {
    Serial.println("❌ Cannot fetch thresholds: WiFi not connected");
    return;
  }
  
  HTTPClient http;
  String url = String(supabase_url) + "/rest/v1/" + String(supabase_config_table) + "?select=threhold_for_temperature,threhold_for_humidity&limit=1";
  
  Serial.print("🔍 Fetching thresholds from Supabase...");
  
  http.begin(url);
  http.addHeader("apikey", supabase_key);
  http.addHeader("Authorization", String("Bearer ") + supabase_key);
  
  int httpResponseCode = http.GET();
  
  if (httpResponseCode == 200) {
    String response = http.getString();
    Serial.println(" ✅");
    
    StaticJsonDocument<200> doc;
    DeserializationError error = deserializeJson(doc, response);
    
    if (!error && doc.is<JsonArray>() && doc.size() > 0) {
      JsonObject record = doc[0];
      bool thresholdsChanged = false;
      
      if (record.containsKey("threhold_for_temperature")) {
        float newTempThreshold = record["threhold_for_temperature"];
        if (!isnan(newTempThreshold) && newTempThreshold > 0 && newTempThreshold != thresholdTemperature) {
          thresholdTemperature = newTempThreshold;
          thresholdsChanged = true;
          Serial.print("🌡️ Temperature threshold updated to: ");
          Serial.print(thresholdTemperature);
          Serial.println("°C");
        }
      }
      
      if (record.containsKey("threhold_for_humidity")) {
        float newHumThreshold = record["threhold_for_humidity"];
        if (!isnan(newHumThreshold) && newHumThreshold > 0 && newHumThreshold <= 100 && newHumThreshold != thresholdHumidity) {
          thresholdHumidity = newHumThreshold;
          thresholdsChanged = true;
          Serial.print("💧 Humidity threshold updated to: ");
          Serial.print(thresholdHumidity);
          Serial.println("%");
        }
      }
      
      // Publish new thresholds via MQTT if changed
      if (thresholdsChanged && client.connected()) {
        publishThresholds();
      }
    }
  } else {
    Serial.print(" ❌ Failed. HTTP: ");
    Serial.println(httpResponseCode);
  }
  
  http.end();
}

// ===== NEW: Publish Thresholds to MQTT =====
void publishThresholds() {
  if (!client.connected()) return;
  
  // Create JSON payload with thresholds
  StaticJsonDocument<128> doc;
  doc["humidity_threshold"] = thresholdHumidity;
  doc["temperature_threshold"] = thresholdTemperature;
  doc["humidity_hysteresis"] = humidityHysteresis;
  doc["temperature_hysteresis"] = temperatureHysteresis;
  doc["timestamp"] = millis();
  
  char jsonBuffer[256];
  serializeJson(doc, jsonBuffer);
  
  client.publish(TOPIC_THRESHOLDS, jsonBuffer);
  
  Serial.print("📤 Published thresholds: ");
  Serial.println(jsonBuffer);
}

// ===== Read Sensor =====
void readSensors() {
  float h = dht.readHumidity();
  float t = dht.readTemperature();
  
  if (!isnan(h)) humidity = h;
  if (!isnan(t)) temperature = t;
  
  Serial.print("🌡️ Sensor: ");
  Serial.print(humidity);
  Serial.print("% / ");
  Serial.print(temperature);
  Serial.println("°C");
}

// ===== UPDATED: Publish All Data (Sensors + Thresholds + States) =====
void publishData() {
  if (!client.connected()) return;
  
  // OPTION 1: Send as separate JSON messages (Recommended)
  StaticJsonDocument<256> fullDoc;
  fullDoc["humidity"] = humidity;
  fullDoc["temperature"] = temperature;
  fullDoc["mist_state"] = mistState ? "ON" : "OFF";
  fullDoc["fan_state"] = fanState ? "ON" : "OFF";
  fullDoc["mode"] = operationMode;
  fullDoc["humidity_threshold"] = thresholdHumidity;
  fullDoc["temperature_threshold"] = thresholdTemperature;
  fullDoc["humidity_hysteresis"] = humidityHysteresis;
  fullDoc["temperature_hysteresis"] = temperatureHysteresis;
  
  char jsonBuffer[512];
  serializeJson(fullDoc, jsonBuffer);
  
  // Publish combined data
  client.publish(TOPIC_SENSOR_DATA, jsonBuffer);
  
  // OPTION 2: Also keep simple individual topics for backward compatibility
  char humStr[10], tempStr[10];
  dtostrf(humidity, 4, 1, humStr);
  dtostrf(temperature, 4, 1, tempStr);
  client.publish(TOPIC_SENSOR_HUMIDITY, humStr);
  client.publish(TOPIC_SENSOR_TEMPERATURE, tempStr);
  
  Serial.print("📤 Published complete data: ");
  Serial.println(jsonBuffer);
}

// ===== Control Mist Maker =====
void controlMist() {
  static bool lastMistState = false;
  
  if (operationMode == "auto") {
    float offThreshold = thresholdHumidity + humidityHysteresis;
    
    if (humidity < thresholdHumidity && !mistState) {
      Serial.print("💨 Auto: Humidity ");
      Serial.print(humidity);
      Serial.print("% < ");
      Serial.print(thresholdHumidity);
      Serial.println("% -> Turning mist ON");
      pressS1Button();
    } 
    else if (humidity > offThreshold && mistState) {
      Serial.print("💨 Auto: Humidity ");
      Serial.print(humidity);
      Serial.print("% > ");
      Serial.print(offThreshold);
      Serial.println("% -> Turning mist OFF");
      pressS1Button();
    }
  } 
  else if (operationMode == "manual") {
    if (manualMistState != mistState) {
      Serial.print("🕹️ Manual: Setting mist to ");
      Serial.println(manualMistState ? "ON" : "OFF");
      pressS1Button();
    }
  }
  
  static unsigned long lastPublish = 0;
  if (millis() - lastPublish > 5000 || lastMistState != mistState) {
    client.publish(TOPIC_MIST_STATUS, mistState ? "ON" : "OFF");
    lastPublish = millis();
    lastMistState = mistState;
  }
}

// ===== Control Fan =====
void controlFan() {
  static bool lastFanState = false;
  
  if (operationMode == "auto") {
    float offThreshold = thresholdTemperature - temperatureHysteresis;
    
    if (temperature > thresholdTemperature && !fanState) {
      Serial.print("🌡️ Auto: Temperature ");
      Serial.print(temperature);
      Serial.print("°C > ");
      Serial.print(thresholdTemperature);
      Serial.println("°C -> Turning fan ON");
      digitalWrite(FAN_RELAY_PIN, HIGH);
      fanState = true;
    } 
    else if (temperature < offThreshold && fanState) {
      Serial.print("🌡️ Auto: Temperature ");
      Serial.print(temperature);
      Serial.print("°C < ");
      Serial.print(offThreshold);
      Serial.println("°C -> Turning fan OFF");
      digitalWrite(FAN_RELAY_PIN, LOW);
      fanState = false;
    }
  } 
  else if (operationMode == "manual") {
    if (manualFanState != fanState) {
      Serial.print("🕹️ Manual: Setting fan to ");
      Serial.println(manualFanState ? "ON" : "OFF");
      digitalWrite(FAN_RELAY_PIN, manualFanState ? HIGH : LOW);
      fanState = manualFanState;
    }
  }
  
  static unsigned long lastFanPublish = 0;
  if (millis() - lastFanPublish > 5000 || lastFanState != fanState) {
    client.publish(TOPIC_FAN_STATUS, fanState ? "ON" : "OFF");
    lastFanPublish = millis();
    lastFanState = fanState;
  }
}

// ===== Simulate S1 Button Press =====
void pressS1Button() {
  if (millis() - lastButtonPress < 500) {
    Serial.println("⚠️ Button press too fast, ignoring");
    return;
  }
  
  Serial.println("🔘 Simulating S1 button press");
  digitalWrite(PC817_PIN, HIGH);
  delay(100);
  digitalWrite(PC817_PIN, LOW);
  lastButtonPress = millis();
  mistState = !mistState;
  
  Serial.print("💨 Mist maker is now: ");
  Serial.println(mistState ? "ON" : "OFF");
}

// ===== MQTT Callback =====
void callback(char* topic, byte* payload, unsigned int length) {
  String message;
  for (int i = 0; i < length; i++) message += (char)payload[i];
  
  Serial.print("📨 MQTT: ");
  Serial.print(topic);
  Serial.print(" -> ");
  Serial.println(message);
  
  if (String(topic) == TOPIC_MODE) {
    operationMode = (message == "auto") ? "auto" : "manual";
    Serial.print("🔄 Mode: ");
    Serial.println(operationMode);
  }
  
  if (String(topic) == TOPIC_COMMAND && operationMode == "manual") {
    manualMistState = (message == "ON");
    Serial.print("💡 Mist command: ");
    Serial.println(manualMistState ? "ON" : "OFF");
  }
  
  if (String(topic) == TOPIC_FAN_COMMAND && operationMode == "manual") {
    manualFanState = (message == "ON");
    Serial.print("💡 Fan command: ");
    Serial.println(manualFanState ? "ON" : "OFF");
  }

  if (String(topic) == TOPIC_THRESHOLDS) {
    StaticJsonDocument<256> doc;
    DeserializationError error = deserializeJson(doc, message);
    
    if (!error) {
      bool updated = false;
      if (doc.containsKey("humidity_threshold")) {
        thresholdHumidity = doc["humidity_threshold"];
        updated = true;
      }
      if (doc.containsKey("temperature_threshold")) {
        thresholdTemperature = doc["temperature_threshold"];
        updated = true;
      }
      
      if (updated) {
        Serial.println("✅ Thresholds updated instantly via MQTT!");
        printThresholds();
      }
    } else {
      Serial.println("❌ Failed to parse threshold JSON from MQTT");
    }
  }
}

// ===== Send to Supabase =====
void sendToSupabase() {
  if (WiFi.status() != WL_CONNECTED) {
    Serial.println("❌ Cannot send to Supabase: WiFi not connected");
    return;
  }
  
  HTTPClient http;
  String url = String(supabase_url) + "/rest/v1/" + String(supabase_table);
  
  StaticJsonDocument<256> doc;
  doc["humidity"] = humidity;
  doc["temperature"] = temperature;
  doc["mist_state"] = mistState ? "ON" : "OFF";
  doc["fan_state"] = fanState ? "ON" : "OFF";
  doc["operation_mode"] = operationMode;
  doc["humidity_threshold"] = thresholdHumidity;
  doc["temperature_threshold"] = thresholdTemperature;
  
  String jsonPayload;
  serializeJson(doc, jsonPayload);
  
  http.begin(url);
  http.addHeader("Content-Type", "application/json");
  http.addHeader("apikey", supabase_key);
  http.addHeader("Authorization", String("Bearer ") + supabase_key);
  http.addHeader("Prefer", "return=minimal");
  
  int httpResponseCode = http.POST(jsonPayload);
  
  if (httpResponseCode > 0) {
    Serial.print("✅ Supabase: ");
    Serial.println(httpResponseCode);
  } else {
    Serial.print("❌ Supabase error: ");
    Serial.println(httpResponseCode);
  }
  
  http.end();
}

// ===== Helper Functions =====
void printThresholds() {
  Serial.println("=== Current Thresholds ===");
  Serial.print("💧 Mist ON when humidity < ");
  Serial.print(thresholdHumidity);
  Serial.println("%");
  Serial.print("💧 Mist OFF when humidity > ");
  Serial.print(thresholdHumidity + humidityHysteresis);
  Serial.println("%");
  Serial.print("🌡️ Fan ON when temperature > ");
  Serial.print(thresholdTemperature);
  Serial.println("°C");
  Serial.print("🌡️ Fan OFF when temperature < ");
  Serial.print(thresholdTemperature - temperatureHysteresis);
  Serial.println("°C");
  Serial.println("==========================");
}

void connectWiFi() {
  Serial.print("Connecting to WiFi");
  WiFi.begin(ssid, password);
  
  int attempts = 0;
  while (WiFi.status() != WL_CONNECTED && attempts < 40) {
    delay(500);
    Serial.print(".");
    attempts++;
  }
  
  if (WiFi.status() == WL_CONNECTED) {
    Serial.println("\n✅ WiFi Connected!");
    wifiConnected = true;
  } else {
    Serial.println("\n❌ WiFi Failed to Connect!");
    wifiConnected = false;
  }
}

void connectMQTT() {
  while (!client.connected()) {
    Serial.print("Connecting to MQTT...");
    if (client.connect(mqtt_client_id)) {
      Serial.println("✅ Connected!");
      client.subscribe(TOPIC_COMMAND);
      client.subscribe(TOPIC_MODE);
      client.subscribe(TOPIC_FAN_COMMAND);
      client.subscribe(TOPIC_THRESHOLDS);
    } else {
      Serial.print("❌ Failed, rc=");
      Serial.print(client.state());
      delay(5000);
    }
  }
}

void updateLEDs() {
  if (!wifiConnected || WiFi.status() != WL_CONNECTED) {
    if (millis() - lastWifiBlink > 500) {
      wifiBlinkState = !wifiBlinkState;
      digitalWrite(LED_LOW, wifiBlinkState);
      lastWifiBlink = millis();
    }
  } else {
    digitalWrite(LED_LOW, LOW);
  }
  
  if (operationMode == "auto") {
    if (millis() - lastWifiBlink > 1000) {
      static int autoBlink = 0;
      autoBlink = !autoBlink;
      digitalWrite(LED_OK, autoBlink);
      lastWifiBlink = millis();
    }
  } else {
    digitalWrite(LED_OK, HIGH);
  }
}