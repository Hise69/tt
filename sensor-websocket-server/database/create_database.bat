@echo off
echo Creating sensor_data database and tables...

REM Path to MySQL executable in XAMPP
set MYSQL_PATH=C:\xampp\mysql\bin\mysql.exe

REM Database credentials
set DB_USER=root
set DB_PASSWORD=

REM Check if MySQL executable exists
if not exist "%MYSQL_PATH%" (
    echo MySQL executable not found at %MYSQL_PATH%
    echo Please make sure XAMPP is installed and update the path if necessary.
    pause
    exit /b 1
)

REM Execute the SQL script
echo Executing SQL script...
"%MYSQL_PATH%" -u %DB_USER% --password=%DB_PASSWORD% < "%~dp0schema.sql"

if %ERRORLEVEL% NEQ 0 (
    echo Failed to create database. Make sure XAMPP MySQL service is running.
    echo Start MySQL from the XAMPP Control Panel and try again.
    pause
    exit /b 1
)

echo Database setup complete!
pause 