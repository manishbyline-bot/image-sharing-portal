@echo off
REM MySQL Setup Script for Image Portal (Windows)
REM This script helps set up MySQL database for the Image Portal application

echo 🗄️  MySQL Setup for Image Portal
echo ================================

REM Check if MySQL is installed
mysql --version >nul 2>&1
if %errorlevel% neq 0 (
    echo ❌ MySQL is not installed. Please install MySQL first.
    echo    Download from: https://dev.mysql.com/downloads/mysql/
    pause
    exit /b 1
)

echo ✅ MySQL is installed

REM Get database configuration
echo.
echo 📝 Database Configuration
echo -------------------------

set /p DB_HOST="MySQL Host [localhost]: "
if "%DB_HOST%"=="" set DB_HOST=localhost

set /p DB_PORT="MySQL Port [3306]: "
if "%DB_PORT%"=="" set DB_PORT=3306

set /p DB_ROOT_PASSWORD="MySQL Root Password: "

set /p DB_NAME="Database Name [image_portal]: "
if "%DB_NAME%"=="" set DB_NAME=image_portal

set /p DB_USER="Database User [image_portal_user]: "
if "%DB_USER%"=="" set DB_USER=image_portal_user

set /p DB_PASSWORD="Database User Password: "

REM Create database and user
echo.
echo 🏗️  Creating database and user...

mysql -h %DB_HOST% -P %DB_PORT% -u root -p%DB_ROOT_PASSWORD% -e "CREATE DATABASE IF NOT EXISTS %DB_NAME% CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci; CREATE USER IF NOT EXISTS '%DB_USER%'@'%%' IDENTIFIED BY '%DB_PASSWORD%'; GRANT ALL PRIVILEGES ON %DB_NAME%.* TO '%DB_USER%'@'%%'; FLUSH PRIVILEGES;"

if %errorlevel% neq 0 (
    echo ❌ Failed to create database and user
    pause
    exit /b 1
)

echo ✅ Database and user created successfully

REM Import schema
echo.
echo 📋 Importing database schema...

if exist "database\mysql-schema.sql" (
    mysql -h %DB_HOST% -P %DB_PORT% -u %DB_USER% -p%DB_PASSWORD% %DB_NAME% < database\mysql-schema.sql
    if %errorlevel% neq 0 (
        echo ❌ Failed to import schema
        pause
        exit /b 1
    )
    echo ✅ Database schema imported successfully
) else (
    echo ❌ Schema file not found: database\mysql-schema.sql
    pause
    exit /b 1
)

REM Create environment file
echo.
echo ⚙️  Creating environment configuration...

echo # Server Configuration > backend\.env
echo PORT=3001 >> backend\.env
echo NODE_ENV=production >> backend\.env
echo. >> backend\.env
echo # Frontend URL for CORS >> backend\.env
echo FRONTEND_URL=http://localhost:3000 >> backend\.env
echo. >> backend\.env
echo # JWT Secret (CHANGE THIS IN PRODUCTION!) >> backend\.env
echo JWT_SECRET=your-super-secret-jwt-key-change-this-in-production >> backend\.env
echo. >> backend\.env
echo # MySQL Database Configuration >> backend\.env
echo DB_HOST=%DB_HOST% >> backend\.env
echo DB_PORT=%DB_PORT% >> backend\.env
echo DB_USER=%DB_USER% >> backend\.env
echo DB_PASSWORD=%DB_PASSWORD% >> backend\.env
echo DB_NAME=%DB_NAME% >> backend\.env
echo. >> backend\.env
echo # Storage Configuration >> backend\.env
echo NAS_STORAGE_PATH=/volume1/ImageLibrary >> backend\.env
echo. >> backend\.env
echo # Default Admin User >> backend\.env
echo DEFAULT_ADMIN_PASSWORD=admin123 >> backend\.env
echo. >> backend\.env
echo # Application Information >> backend\.env
echo APP_NAME=Image Portal >> backend\.env
echo APP_VERSION=1.0.0 >> backend\.env
echo. >> backend\.env
echo # Security Settings >> backend\.env
echo MAX_FILE_SIZE=52428800 >> backend\.env
echo ALLOWED_FILE_TYPES=image/jpeg,image/png,image/gif,image/svg+xml,image/tiff,application/postscript,application/pdf,application/x-photoshop,application/illustrator,application/x-indesign >> backend\.env
echo. >> backend\.env
echo # Thumbnail Settings >> backend\.env
echo THUMBNAIL_SIZE=400 >> backend\.env

echo ✅ Environment file created: backend\.env

REM Install MySQL dependencies
echo.
echo 📦 Installing MySQL dependencies...
cd backend
npm install mysql2

if %errorlevel% neq 0 (
    echo ❌ Failed to install MySQL dependencies
    pause
    exit /b 1
)

echo ✅ MySQL setup completed successfully!
echo.
echo 🌐 Next steps:
echo    1. Start the backend: npm start
echo    2. Test the API: curl http://localhost:3001/api/health
echo    3. Login with: admin / admin123
echo.
echo ⚠️  IMPORTANT: Change the default admin password after first login!

pause

