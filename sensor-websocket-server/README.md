# Sensor Data Dashboard with MySQL Database

This project is a real-time sensor monitoring system that displays data from various environmental sensors (MQ2, MQ135, temperature, flame detector) and stores the data in a MySQL database using XAMPP.

## Prerequisites

- [XAMPP](https://www.apachefriends.org/index.html) installed on your computer
- [Node.js](https://nodejs.org/) (v14 or higher)
- npm (comes with Node.js)

## Setup Instructions

### 1. Install Dependencies

```bash
npm install
```

### 2. Set Up the Database

1. Start XAMPP Control Panel
2. Start the Apache and MySQL services
3. Run the database setup script:
   - Navigate to the `database` folder
   - Double-click on `create_database.bat` to run it
   - This will create the `sensor_data` database and required tables

Alternatively, you can manually set up the database:
1. Open phpMyAdmin (http://localhost/phpmyadmin)
2. Create a new database named `sensor_data`
3. Import the SQL file from `database/schema.sql`

### 3. Configure Environment Variables

The default configuration should work with a standard XAMPP installation. If you need to customize the database connection, edit the `.env` file:

```
# Database Configuration
DB_HOST=localhost
DB_USER=root
DB_PASSWORD=
DB_NAME=sensor_data
DB_PORT=3306

# Server Configuration
PORT=8080
```

### 4. Start the Server

```bash
node server.js
```

### 5. Access the Dashboard

Open your web browser and navigate to:
```
http://localhost:8080
```

## Features

- Real-time sensor data visualization
- Historical data storage in MySQL database
- Automatic alert generation for detected events (flame, smoke, vape)
- API endpoints for data retrieval

## API Endpoints

- `GET /api/sensor-data` - Get recent sensor readings (default: last 100)
- `GET /api/alerts` - Get unresolved alerts
- `POST /api/alerts/:id/resolve` - Mark an alert as resolved

## Database Schema

### sensor_readings Table
Stores all sensor data readings with timestamps.

### alerts Table
Stores alerts generated when sensor readings exceed thresholds.

### Views
- `latest_sensor_readings` - Shows the most recent sensor reading
- `unresolved_alerts` - Shows all unresolved alerts

## Troubleshooting

### Database Connection Issues
- Make sure XAMPP is running with MySQL service started
- Check that the database credentials in `.env` match your XAMPP configuration
- Verify that the `sensor_data` database exists

### Server Won't Start
- Check if port 8080 is already in use
- Verify that all dependencies are installed
- Check the console for error messages 