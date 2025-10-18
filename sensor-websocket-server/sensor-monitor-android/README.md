# Sensor Monitor Android App

This Android application connects to the Sensor Monitoring WebSocket server and displays real-time sensor data with charts.

## Features

- Real-time sensor data visualization
- Line charts for each sensor
- Warning notifications for detected events
- Material Design UI
- WebSocket connection status indicator

## Prerequisites

- Android Studio Arctic Fox or newer
- Android SDK 21 or higher
- Java Development Kit (JDK) 8 or higher

## Setup Instructions

1. Clone the repository
2. Open the project in Android Studio
3. Update the WebSocket server URL in `MainActivity.kt`:
   - For local testing with emulator: `ws://10.0.2.2:8080`
   - For real device: `ws://YOUR_SERVER_IP:8080`
4. Build and run the project

## Libraries Used

- [MPAndroidChart](https://github.com/PhilJay/MPAndroidChart) for charts
- [Java-WebSocket](https://github.com/TooTallNate/Java-WebSocket) for WebSocket client
- [Gson](https://github.com/google/gson) for JSON parsing
- Android Material Design components

## Configuration

The app includes several configurable thresholds for alerts:
- Vape detection: 140
- Smoke detection: 300
- Flame detection: Any value > 0

These can be adjusted in `MainActivity.kt`.

## Troubleshooting

1. Connection Issues
   - Make sure the WebSocket server is running
   - Verify the server IP address is correct
   - Check that the device has internet permission

2. Chart Issues
   - Clear app data if charts stop updating
   - Ensure sensor data format matches expected JSON structure

## Contributing

1. Fork the repository
2. Create a feature branch
3. Commit your changes
4. Push to the branch
5. Create a Pull Request 