<?php
// upload.php

if ($_SERVER["REQUEST_METHOD"] === "POST") {
    // Get sensor data from the POST request
    $mq2        = isset($_POST["mq2"]) ? $_POST["mq2"] : "";
    $mq135      = isset($_POST["mq135"]) ? $_POST["mq135"] : "";
    $temperature= isset($_POST["temperature"]) ? $_POST["temperature"] : "";
    $flame      = isset($_POST["flame"]) ? $_POST["flame"] : "";
    
    // Create a timestamp for the record
    $timestamp = date("Y-m-d H:i:s");
    
    // Format the data string (CSV format)
    $data = "$timestamp, $mq2, $mq135, $temperature, $flame\n";
    
    // Append the data to a text file (you could also use a database)
    file_put_contents("sensordata.txt", $data, FILE_APPEND);
    
    echo "Data received";
} else {
    echo "Only POST method allowed";
}
?>