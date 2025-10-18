const mysql = require('mysql2/promise');
require('dotenv').config();

// Create a connection pool
const pool = mysql.createPool({
  host: process.env.DB_HOST || 'localhost',
  user: process.env.DB_USER || 'root',
  password: process.env.DB_PASSWORD || '',
  database: process.env.DB_NAME || 'sensor_db',
  port: process.env.DB_PORT || 3306,
  waitForConnections: true,
  connectionLimit: 10,
  queueLimit: 0
});

// Create tables if they don't exist
async function initializeTables() {
  const connection = await pool.getConnection();
  try {
    // First, create the database if it doesn't exist
    await connection.query(`CREATE DATABASE IF NOT EXISTS sensor_db`);
    await connection.query(`USE sensor_db`);

    console.log('Creating sensor_data table...');
    // Create sensor_data table
    await connection.query(`
      CREATE TABLE IF NOT EXISTS sensor_data (
        id INT AUTO_INCREMENT PRIMARY KEY,
        mq2 FLOAT,
        mq135 FLOAT,
        flame FLOAT,
        temperature FLOAT,
        timestamp TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      )
    `);

    console.log('Creating alerts table...');
    // Create alerts table
    await connection.query(`
      CREATE TABLE IF NOT EXISTS alerts (
        id INT AUTO_INCREMENT PRIMARY KEY,
        alert_type VARCHAR(50),
        severity VARCHAR(20),
        message TEXT,
        sensor_reading_id INT,
        resolved BOOLEAN DEFAULT FALSE,
        resolved_at TIMESTAMP NULL,
        timestamp TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      )
    `);

    console.log('Creating admin_users table...');
    // Create admin table
    await connection.query(`
      CREATE TABLE IF NOT EXISTS admin_users (
        id INT AUTO_INCREMENT PRIMARY KEY,
        username VARCHAR(50) UNIQUE NOT NULL,
        password_hash VARCHAR(255) NOT NULL,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      )
    `);

    // Check if admin user exists
    const [adminExists] = await connection.query(
      'SELECT * FROM admin_users WHERE username = ?',
      ['admin']
    );

    if (adminExists.length === 0) {
      console.log('Creating default admin user...');
      // Insert default admin user if not exists (password: admin123)
      const bcrypt = require('bcrypt');
      const hashedPassword = await bcrypt.hash('admin123', 10);
      await connection.query(`
        INSERT INTO admin_users (username, password_hash)
        VALUES (?, ?)
      `, ['admin', hashedPassword]);
      console.log('Default admin user created successfully');
    }

    console.log('Database tables initialized successfully');
  } catch (error) {
    console.error('Error initializing tables:', error);
    throw error;
  } finally {
    connection.release();
  }
}

// Verify admin credentials
async function verifyAdmin(username, password) {
  const connection = await pool.getConnection();
  try {
    console.log('Verifying admin credentials for username:', username);
    const [rows] = await connection.query(
      'SELECT * FROM admin_users WHERE username = ?',
      [username]
    );

    if (rows.length === 0) {
      console.log('User not found');
      return false;
    }

    const bcrypt = require('bcrypt');
    const isValid = await bcrypt.compare(password, rows[0].password_hash);
    console.log('Password verification result:', isValid);
    return isValid;
  } catch (error) {
    console.error('Error verifying admin:', error);
    return false;
  } finally {
    connection.release();
  }
}

// Test database connection
async function testConnection() {
  try {
    const connection = await pool.getConnection();
    console.log('Database connection established successfully');
    connection.release();
    return true;
  } catch (error) {
    console.error('Database connection failed:', error);
    return false;
  }
}

// Save sensor data to database
async function saveSensorData(sensorData) {
  try {
    const [result] = await pool.execute(
      'INSERT INTO sensor_data (mq2, mq135, temperature, flame) VALUES (?, ?, ?, ?)',
      [sensorData.mq2, sensorData.mq135, sensorData.temperature, sensorData.flame]
    );
    
    console.log(`Sensor data saved to database with ID: ${result.insertId}`);
    
    // Check for alert conditions and save alerts if needed
    await checkAndSaveAlerts(sensorData, result.insertId);
    
    return result.insertId;
  } catch (error) {
    console.error('Error saving sensor data:', error);
    return null;
  }
}

// Check for alert conditions and save alerts
async function checkAndSaveAlerts(sensorData, sensorReadingId) {
  try {
    // Define thresholds (these should match the ones in your frontend)
    const vapeThreshold = 300;
    const smokeThreshold = 300;
    
    // Check for flame
    if (sensorData.flame > 0) {
      await saveAlert('flame', 'high', 'Flame detected!', sensorReadingId);
    }
    // Check for smoke
    else if (sensorData.mq2 > smokeThreshold || sensorData.mq135 > smokeThreshold) {
      await saveAlert('smoke', 'high', 'Smoke detected!', sensorReadingId);
    }
    // Check for vape
    else if (sensorData.mq2 > vapeThreshold || sensorData.mq135 > vapeThreshold) {
      await saveAlert('vape', 'medium', 'Vape detected!', sensorReadingId);
    }
  } catch (error) {
    console.error('Error checking and saving alerts:', error);
  }
}

// Save alert to database
async function saveAlert(alertType, severity, message, sensorReadingId) {
  try {
    // Insert the alert (table is created during initialization)
    const [result] = await pool.execute(
      'INSERT INTO alerts (alert_type, severity, message, sensor_reading_id) VALUES (?, ?, ?, ?)',
      [alertType, severity, message, sensorReadingId]
    );
    
    console.log(`Alert saved to database with ID: ${result.insertId}`);
    return result.insertId;
  } catch (error) {
    console.error('Error saving alert:', error);
    return null;
  }
}

// Get recent sensor readings
async function getRecentSensorReadings(limit = 100) {
  try {
    const [rows] = await pool.execute(
      'SELECT * FROM sensor_data ORDER BY timestamp DESC LIMIT ?',
      [limit]
    );
    return rows;
  } catch (error) {
    console.error('Error getting recent sensor readings:', error);
    return [];
  }
}

// Get unresolved alerts
async function getUnresolvedAlerts() {
  try {
    const [rows] = await pool.execute(
      'SELECT * FROM alerts WHERE resolved = FALSE ORDER BY timestamp DESC'
    );
    return rows;
  } catch (error) {
    console.error('Error getting unresolved alerts:', error);
    return [];
  }
}

// Resolve an alert
async function resolveAlert(alertId) {
  try {
    const [result] = await pool.execute(
      'UPDATE alerts SET resolved = TRUE, resolved_at = CURRENT_TIMESTAMP WHERE id = ?',
      [alertId]
    );
    return result.affectedRows > 0;
  } catch (error) {
    console.error('Error resolving alert:', error);
    return false;
  }
}

// Get sensor data with date filter
async function getSensorDataByDateRange(startDate, endDate) {
  const connection = await pool.getConnection();
  try {
    console.log('Fetching data between:', startDate, 'and', endDate); // Debug log
    
    // If no dates provided, return all data
    if (!startDate || !endDate) {
      const [rows] = await connection.query(
        'SELECT * FROM sensor_data ORDER BY timestamp DESC'
      );
      console.log('Found rows:', rows.length); // Debug log
      return rows;
    }
    
    // Convert dates to MySQL format
    const formattedStartDate = new Date(startDate).toISOString().slice(0, 10);
    const formattedEndDate = new Date(endDate).toISOString().slice(0, 10);
    
    console.log('Formatted dates:', { formattedStartDate, formattedEndDate }); // Debug log
    
    const [rows] = await connection.query(
      'SELECT * FROM sensor_data WHERE DATE(timestamp) >= DATE(?) AND DATE(timestamp) <= DATE(?) ORDER BY timestamp DESC',
      [formattedStartDate, formattedEndDate]
    );
    
    console.log('Found rows:', rows.length); // Debug log
    return rows;
  } catch (error) {
    console.error('Error fetching sensor data by date range:', error);
    throw error;
  } finally {
    connection.release();
  }
}

module.exports = {
  pool,
  testConnection,
  initializeTables,
  saveSensorData,
  getRecentSensorReadings,
  getUnresolvedAlerts,
  resolveAlert,
  verifyAdmin,
  getSensorDataByDateRange
}; 