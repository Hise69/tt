// Maximum number of data points per chart
const maxDataPoints = 20;

// Define thresholds for vape/smoke detection
const vapeThreshold = 300;
const smokeThreshold = 300;

// DOM elements
const statusIndicator = document.querySelector('.status-indicator');
const connectionText = document.getElementById('connection-text');
const warningElement = document.getElementById('warning');

// Function to create a new line chart using Chart.js
function createChart(ctx, label, borderColor) {
  return new Chart(ctx, {
    type: 'line',
    data: {
      labels: [],
      datasets: [{
        label: label,
        data: [],
        borderColor: borderColor,
        backgroundColor: borderColor + '20', // semi-transparent fill
        fill: true,
        tension: 0.4,
        pointRadius: 3,
        pointBackgroundColor: borderColor
      }]
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      plugins: {
        legend: { display: false },
        tooltip: { mode: 'index', intersect: false }
      },
      scales: {
        x: { grid: { display: false } },
        y: { beginAtZero: true, grid: { color: '#f0f0f0' } }
      }
    }
  });
}

// Helper function to update a chart with new data
function updateChart(chart, label, value) {
  chart.data.labels.push(label);
  chart.data.datasets[0].data.push(value);
  if (chart.data.labels.length > maxDataPoints) {
    chart.data.labels.shift();
    chart.data.datasets[0].data.shift();
  }
  chart.update();
} 

// Function to update warning messages based on sensor readings
function updateWarnings(mq2, mq135, flame) {
  if (flame > 0) {
    warningElement.style.display = 'block';
    warningElement.innerText = 'Warning: Flame detected!';
  } else if (mq2 > smokeThreshold || mq135 > smokeThreshold) {
    warningElement.style.display = 'block';
    warningElement.innerText = 'Warning: Smoke detected!';
  } else if (mq2 > vapeThreshold || mq135 > vapeThreshold) {
    warningElement.style.display = 'block';
    warningElement.innerText = 'Warning: Vape detected!';
  } else {
    warningElement.style.display = 'none';
  }
}

document.addEventListener('DOMContentLoaded', () => {
  console.log('Page loaded, initializing charts...');
  
  // Get canvas contexts
  const mq2Ctx = document.getElementById('mq2Chart').getContext('2d');
  const mq135Ctx = document.getElementById('mq135Chart').getContext('2d');
  const temperatureCtx = document.getElementById('temperatureChart').getContext('2d');
  const flameCtx = document.getElementById('flameChart').getContext('2d');

  // Create charts for each sensor
  const mq2Chart = createChart(mq2Ctx, 'MQ2', '#e74c3c');
  const mq135Chart = createChart(mq135Ctx, 'MQ135', '#3498db');
  const temperatureChart = createChart(temperatureCtx, 'Temperature (°C)', '#2ecc71');
  const flameChart = createChart(flameCtx, 'Flame', '#f39c12');

  console.log('Charts created, connecting to WebSocket...');

  // Setup WebSocket connection
  const ws = new WebSocket(`ws://${window.location.host}`);

  ws.onopen = () => {
    console.log('Connected to WebSocket server.');
    statusIndicator.style.backgroundColor = '#27ae60';
    connectionText.textContent = 'Connected';
  };

  ws.onmessage = (event) => {
    console.log('Received WebSocket message:', event.data);
    
    let sensorData = null;

    // Attempt to parse incoming data as JSON
    try {
      const parsed = JSON.parse(event.data);
      console.log('Parsed data:', parsed);
      
      if (parsed.chart) {
        sensorData = parsed.chart;
        console.log('Using chart data:', sensorData);
      }
    } catch (error) {
      console.warn("Received non-JSON message, trying to parse as plain text");
      console.log('Raw message:', event.data);
      
      sensorData = {};
      const lines = event.data.split('\n');
      lines.forEach(line => {
        const parts = line.split(': ');
        if (parts.length === 2) {
          const key = parts[0].trim().toLowerCase();
          let value = parts[1].trim().replace('°C', '');
          sensorData[key] = value;
        }
      });
      sensorData.timestamp = new Date().toLocaleTimeString();
      console.log('Parsed plain text data:', sensorData);
    }

    if (!sensorData || !sensorData.timestamp) {
      console.error("Could not parse sensor data", event.data);
      return;
    }
    
    // Parse sensor values
    const timestamp = sensorData.timestamp;
    const mq2 = parseFloat(sensorData.mq2);
    const mq135 = parseFloat(sensorData.mq135);
    const temperature = parseFloat(sensorData.temperature);
    const flame = parseFloat(sensorData.flame);

    console.log('Processed values:', {
      timestamp,
      mq2,
      mq135,
      temperature,
      flame
    });

    // Update numeric displays
    document.getElementById('mq2-value').textContent = mq2;
    document.getElementById('mq135-value').textContent = mq135;
    document.getElementById('temperature-value').textContent = temperature + '°C';
    document.getElementById('flame-value').textContent = flame;

    // Update charts with new data
    updateChart(mq2Chart, timestamp, mq2);
    updateChart(mq135Chart, timestamp, mq135);
    updateChart(temperatureChart, timestamp, temperature);
    updateChart(flameChart, timestamp, flame);

    // Update warnings based on sensor thresholds
    updateWarnings(mq2, mq135, flame);
  };

  ws.onerror = (error) => {
    console.error("WebSocket error:", error);
    statusIndicator.style.backgroundColor = '#e74c3c';
    connectionText.textContent = 'Disconnected';
  };

  ws.onclose = () => {
    console.log("WebSocket connection closed.");
    statusIndicator.style.backgroundColor = '#e74c3c';
    connectionText.textContent = 'Disconnected';
  };
});
