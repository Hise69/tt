-- Create the database if it doesn't exist
CREATE DATABASE IF NOT EXISTS sensor_data;

-- Use the sensor_data database
USE sensor_data;

-- Create a table for sensor readings
CREATE TABLE IF NOT EXISTS sensor_readings (
    id INT AUTO_INCREMENT PRIMARY KEY,
    timestamp DATETIME DEFAULT CURRENT_TIMESTAMP,
    mq2 FLOAT NOT NULL COMMENT 'MQ2 Gas Sensor reading',
    mq135 FLOAT NOT NULL COMMENT 'MQ135 Air Quality reading',
    temperature FLOAT NOT NULL COMMENT 'Temperature in Celsius',
    flame FLOAT NOT NULL COMMENT 'Flame detector reading',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Create a table for alerts/warnings
CREATE TABLE IF NOT EXISTS alerts (
    id INT AUTO_INCREMENT PRIMARY KEY,
    timestamp DATETIME DEFAULT CURRENT_TIMESTAMP,
    alert_type ENUM('flame', 'smoke', 'vape') NOT NULL,
    severity ENUM('low', 'medium', 'high') NOT NULL,
    message TEXT NOT NULL,
    sensor_reading_id INT,
    resolved BOOLEAN DEFAULT FALSE,
    resolved_at DATETIME,
    FOREIGN KEY (sensor_reading_id) REFERENCES sensor_readings(id)
);

-- Create indexes for better query performance
CREATE INDEX idx_sensor_readings_timestamp ON sensor_readings(timestamp);
CREATE INDEX idx_alerts_timestamp ON alerts(timestamp);
CREATE INDEX idx_alerts_type ON alerts(alert_type);

-- Create a view for the latest sensor readings
CREATE OR REPLACE VIEW latest_sensor_readings AS
SELECT * FROM sensor_readings
ORDER BY timestamp DESC
LIMIT 1;

-- Create a view for unresolved alerts
CREATE OR REPLACE VIEW unresolved_alerts AS
SELECT * FROM alerts
WHERE resolved = FALSE
ORDER BY timestamp DESC; 