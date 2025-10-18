<?php
// index.php
$data = "";
if (file_exists("sensordata.txt")) {
    $data = file_get_contents("sensordata.txt");
}
?>
<!DOCTYPE html>
<html>
<head>
    <title>Sensor Data</title>
    <style>
        body { font-family: Arial, sans-serif; margin: 20px; }
        pre { background-color: #f5f5f5; padding: 10px; border: 1px solid #ccc; }
    </style>
</head>
<body>
    <h1>Latest Sensor Data</h1>
    <pre><?php echo htmlspecialchars($data); ?></pre>
</body>
</html>