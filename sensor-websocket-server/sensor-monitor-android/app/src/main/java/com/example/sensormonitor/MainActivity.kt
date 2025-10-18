package com.example.sensormonitor

import android.graphics.Color
import android.os.Bundle
import android.view.View
import androidx.appcompat.app.AppCompatActivity
import androidx.lifecycle.lifecycleScope
import com.example.sensormonitor.databinding.ActivityMainBinding
import com.github.mikephil.charting.data.Entry
import com.github.mikephil.charting.data.LineData
import com.github.mikephil.charting.data.LineDataSet
import com.google.gson.Gson
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.launch
import org.java_websocket.client.WebSocketClient
import org.java_websocket.handshake.ServerHandshake
import java.net.URI
import java.util.*

class MainActivity : AppCompatActivity() {
    private lateinit var binding: ActivityMainBinding
    private var webSocket: WebSocketClient? = null
    private val maxDataPoints = 20
    private val gson = Gson()

    // Thresholds for alerts
    private val vapeThreshold = 140f
    private val smokeThreshold = 300f

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        binding = ActivityMainBinding.inflate(layoutInflater)
        setContentView(binding.root)
        
        setSupportActionBar(binding.toolbar)
        
        setupCharts()
        connectWebSocket()
    }

    private fun setupCharts() {
        // MQ2 Chart
        binding.mq2Chart.apply {
            description.isEnabled = false
            setTouchEnabled(true)
            isDragEnabled = true
            setScaleEnabled(true)
            setPinchZoom(true)
            data = LineData()
        }

        // MQ135 Chart
        binding.mq135Chart.apply {
            description.isEnabled = false
            setTouchEnabled(true)
            isDragEnabled = true
            setScaleEnabled(true)
            setPinchZoom(true)
            data = LineData()
        }

        // Temperature Chart
        binding.temperatureChart.apply {
            description.isEnabled = false
            setTouchEnabled(true)
            isDragEnabled = true
            setScaleEnabled(true)
            setPinchZoom(true)
            data = LineData()
        }

        // Flame Chart
        binding.flameChart.apply {
            description.isEnabled = false
            setTouchEnabled(true)
            isDragEnabled = true
            setScaleEnabled(true)
            setPinchZoom(true)
            data = LineData()
        }
    }

    private fun connectWebSocket() {
        // Replace 192.168.X.X with your computer's IP address
        val serverUri = URI("ws://192.168.1.33:8080")  // Update this with your computer's IP address
        
        webSocket = object : WebSocketClient(serverUri) {
            override fun onOpen(handshakedata: ServerHandshake?) {
                lifecycleScope.launch(Dispatchers.Main) {
                    binding.connectionStatus.text = "Connected"
                    binding.connectionStatus.setTextColor(Color.GREEN)
                }
            }

            override fun onMessage(message: String?) {
                message?.let { handleMessage(it) }
            }

            override fun onClose(code: Int, reason: String?, remote: Boolean) {
                lifecycleScope.launch(Dispatchers.Main) {
                    binding.connectionStatus.text = "Disconnected"
                    binding.connectionStatus.setTextColor(Color.RED)
                }
            }

            override fun onError(ex: Exception?) {
                lifecycleScope.launch(Dispatchers.Main) {
                    binding.connectionStatus.text = "Error: ${ex?.message}"
                    binding.connectionStatus.setTextColor(Color.RED)
                }
            }
        }
        
        webSocket?.connect()
    }

    private fun handleMessage(message: String) {
        try {
            val data = gson.fromJson(message, WebSocketData::class.java)
            data.chart?.let { chartData ->
                lifecycleScope.launch(Dispatchers.Main) {
                    updateSensorValues(chartData)
                    updateCharts(chartData)
                    checkWarnings(chartData)
                }
            }
        } catch (e: Exception) {
            e.printStackTrace()
        }
    }

    private fun updateSensorValues(data: ChartData) {
        binding.mq2Value.text = data.mq2.toString()
        binding.mq135Value.text = data.mq135.toString()
        binding.temperatureValue.text = "${data.temperature}°C"
        binding.flameValue.text = data.flame.toString()
    }

    private fun updateCharts(data: ChartData) {
        // Update MQ2 Chart
        updateChart(binding.mq2Chart, data.mq2.toFloat(), "MQ2", Color.RED)
        
        // Update MQ135 Chart
        updateChart(binding.mq135Chart, data.mq135.toFloat(), "MQ135", Color.BLUE)
        
        // Update Temperature Chart
        updateChart(binding.temperatureChart, data.temperature.toFloat(), "Temperature", Color.GREEN)
        
        // Update Flame Chart
        updateChart(binding.flameChart, data.flame.toFloat(), "Flame", Color.YELLOW)
    }

    private fun updateChart(chart: com.github.mikephil.charting.charts.LineChart, value: Float, label: String, color: Int) {
        val data = chart.data ?: LineData()
        
        var dataSet = data.getDataSetByIndex(0) as? LineDataSet
        if (dataSet == null) {
            dataSet = LineDataSet(ArrayList(), label)
            dataSet.color = color
            dataSet.setDrawCircles(false)
            dataSet.setDrawValues(false)
            dataSet.lineWidth = 2f
            data.addDataSet(dataSet)
        }

        // Add new entry
        data.addEntry(Entry(dataSet.entryCount.toFloat(), value), 0)
        
        // Remove old entries if we exceed maxDataPoints
        if (dataSet.entryCount > maxDataPoints) {
            data.removeEntry(0, 0)
        }

        // Notify chart
        data.notifyDataChanged()
        chart.notifyDataSetChanged()
        chart.moveViewToX(data.entryCount.toFloat())
    }

    private fun checkWarnings(data: ChartData) {
        when {
            data.flame > 0 -> showWarning("Warning: Flame detected!")
            data.mq2 > smokeThreshold || data.mq135 > smokeThreshold -> showWarning("Warning: Smoke detected!")
            data.mq2 > vapeThreshold || data.mq135 > vapeThreshold -> showWarning("Warning: Vape detected!")
            else -> hideWarning()
        }
    }

    private fun showWarning(message: String) {
        binding.warningCard.visibility = View.VISIBLE
        binding.warningText.text = message
    }

    private fun hideWarning() {
        binding.warningCard.visibility = View.GONE
    }

    override fun onDestroy() {
        webSocket?.close()
        super.onDestroy()
    }
}

data class WebSocketData(
    val text: String?,
    val chart: ChartData?
)

data class ChartData(
    val type: String,
    val mq2: Double,
    val mq135: Double,
    val temperature: Double,
    val flame: Double,
    val timestamp: String
) 