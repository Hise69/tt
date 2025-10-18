const express = require('express');
const http = require('http');
const WebSocket = require('ws');
const session = require('express-session');
require('dotenv').config();

// Import database module
const db = require('./database/db');

const app = express();
const port = process.env.PORT || 8080;

// Session middleware with updated configuration
app.use(session({
  secret: process.env.SESSION_SECRET || 'your-secret-key',
  resave: false,
  saveUninitialized: false,
  cookie: { 
    secure: false,
    maxAge: 24 * 60 * 60 * 1000, // 24 hours
    httpOnly: true
  }
}));

// Add no-cache headers to avoid showing cached pages on back navigation
app.use((req, res, next) => {
  res.set('Cache-Control', 'no-store, no-cache, must-revalidate, private');
  res.set('Pragma', 'no-cache');
  res.set('Expires', '0');
  next();
});

// Middleware to parse JSON bodies
app.use(express.json());

// Authentication middleware
function requireAuth(req, res, next) {
  if (req.session && req.session.authenticated) {
    next();
  } else {
    if (req.xhr || req.path.startsWith('/api/')) {
      res.status(401).json({ error: 'Unauthorized' });
    } else if (req.path === '/login.html') {
      next();
    } else {
      res.redirect('/login.html');
    }
  }
}

// Protected routes
app.use(['/index.html', '/admin.html', '/alert-history.html'], requireAuth);
app.use('/api/sensor-data', requireAuth);

// Protect root path and redirect to index
app.get('/', requireAuth, (req, res) => {
  res.redirect('/index.html');
});

// Check authentication status
app.get('/api/check-auth', (req, res) => {
  res.json({ authenticated: !!(req.session && req.session.authenticated) });
});

// Login route
app.post('/api/login', async (req, res) => {
  const { username, password } = req.body;
  
  try {
    const isValid = await db.verifyAdmin(username, password);
    if (isValid) {
      req.session.authenticated = true;
      req.session.username = username;
      res.json({ success: true });
    } else {
      res.status(401).json({ message: 'Invalid username or password' });
    }
  } catch (error) {
    console.error('Login error:', error);
    res.status(500).json({ message: 'Internal server error' });
  }
});

// Logout route
app.post('/api/logout', (req, res) => {
  req.session.destroy((err) => {
    if (err) {
      console.error('Error destroying session:', err);
      res.status(500).json({ message: 'Error logging out' });
    } else {
      res.clearCookie('connect.sid');
      res.json({ success: true });
    }
  });
});

// Route for getting sensor data by date range
app.get('/api/sensor-data', async (req, res) => {
  try {
    const { startDate, endDate } = req.query;
    console.log('Received date range request:', { startDate, endDate }); // Debug log
    
    if (!startDate || !endDate) {
      console.log('No date range provided, returning recent data');
      const data = await db.getRecentSensorReadings(100);
      return res.json(data);
    }

    // Parse and validate dates
    const start = new Date(startDate);
    const end = new Date(endDate);
    
    if (isNaN(start.getTime()) || isNaN(end.getTime())) {
      console.error('Invalid date format received');
      return res.status(400).json({ error: 'Invalid date format' });
    }

    console.log('Parsed dates:', { 
      start: start.toISOString(), 
      end: end.toISOString() 
    });
    
    const data = await db.getSensorDataByDateRange(
      start.toISOString().split('T')[0] + ' 00:00:00',
      end.toISOString().split('T')[0] + ' 23:59:59'
    );
    
    console.log(`Found ${data.length} records`);
    res.json(data);
  } catch (error) {
    console.error('Error fetching sensor data:', error);
    res.status(500).json({ error: 'Failed to fetch sensor data' });
  }
});

app.get('/api/alerts', requireAuth, async (req, res) => {
  try {
    const alerts = await db.getUnresolvedAlerts();
    res.json(alerts);
  } catch (error) {
    console.error('Error fetching alerts:', error);
    res.status(500).json({ error: 'Failed to fetch alerts' });
  }
});

app.post('/api/alerts/:id/resolve', requireAuth, express.json(), async (req, res) => {
  try {
    const alertId = parseInt(req.params.id);
    const success = await db.resolveAlert(alertId);
    if (success) {
      res.json({ success: true, message: 'Alert resolved successfully' });
    } else {
      res.status(404).json({ success: false, message: 'Alert not found or already resolved' });
    }
  } catch (error) {
    console.error('Error resolving alert:', error);
    res.status(500).json({ error: 'Failed to resolve alert' });
  }
});

// Finally, serve static files (after route protections)
app.use(express.static('public'));

const server = http.createServer(app);
const wss = new WebSocket.Server({ server });

// When a WebSocket client connects...
wss.on('connection', (ws) => {
  console.log('New WebSocket client connected');

  // When a message is received from a client (e.g., the ESP32)
  ws.on('message', async (message) => {
    console.log('Raw message received:', message.toString());
    
    try {
      // Parse the incoming message as JSON
      const sensorData = JSON.parse(message);
      
      // Log sensor readings
      console.log('Received sensor data:');
      console.log('MQ2:', sensorData.mq2);
      console.log('MQ135:', sensorData.mq135);
      console.log('Flame:', sensorData.flame);
      console.log('Temperature:', sensorData.temperature);

      // Prepare data for clients immediately
      const textData = `MQ2: ${sensorData.mq2}\nMQ135: ${sensorData.mq135}\nFlame: ${sensorData.flame}\nTemperature: ${sensorData.temperature}°C`;
      const chartData = {
        type: 'chartData',
        mq2: sensorData.mq2,
        mq135: sensorData.mq135,
        flame: sensorData.flame,
        temperature: sensorData.temperature,
        timestamp: new Date().toLocaleTimeString()
      };
      const dataToSend = JSON.stringify({ text: textData, chart: chartData });

      // Broadcast to all connected clients without waiting on DB
      wss.clients.forEach((client) => {
        if (client.readyState === WebSocket.OPEN) {
          client.send(dataToSend);
        }
      });
      console.log('Broadcasted to clients:', dataToSend);

      // Save sensor data to database asynchronously (non-blocking)
      db.saveSensorData(sensorData).catch((err) => {
        console.error('Async saveSensorData error:', err);
      });
    } catch (error) {
      console.error('Error processing sensor data:', error);
      console.error('Failed message content:', message.toString());
    }
  });

  // Handle client disconnection
  ws.on('close', () => {
    console.log('Client disconnected');
  });

  // Handle errors
  ws.on('error', (error) => {
    console.error('WebSocket error:', error);
  });
});

// Initialize database tables and start server
db.initializeTables()
  .then(() => {
    return db.testConnection();
  })
  .then((connected) => {
    if (connected) {
      server.listen(port, '0.0.0.0', () => {
        console.log(`Server is listening on http://localhost:${port}`);
      });
    } else {
      console.error('Failed to connect to the database. Please check your database configuration.');
      console.error('Make sure XAMPP MySQL service is running.');
    }
  })
  .catch((error) => {
    console.error('Error initializing server:', error);
  });
