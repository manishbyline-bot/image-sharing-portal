#!/bin/bash

# MySQL Setup Script for Image Portal
# This script helps set up MySQL database for the Image Portal application

set -e

echo "🗄️  MySQL Setup for Image Portal"
echo "================================"

# Check if MySQL is installed
if ! command -v mysql &> /dev/null; then
    echo "❌ MySQL is not installed. Please install MySQL first."
    echo "   On Synology: Package Center → MySQL 8.0"
    exit 1
fi

# Get database configuration
echo "📝 Database Configuration"
echo "-------------------------"

read -p "MySQL Host [localhost]: " DB_HOST
DB_HOST=${DB_HOST:-localhost}

read -p "MySQL Port [3306]: " DB_PORT
DB_PORT=${DB_PORT:-3306}

read -p "MySQL Root Password: " -s DB_ROOT_PASSWORD
echo

read -p "Database Name [image_portal]: " DB_NAME
DB_NAME=${DB_NAME:-image_portal}

read -p "Database User [image_portal_user]: " DB_USER
DB_USER=${DB_USER:-image_portal_user}

read -p "Database User Password: " -s DB_PASSWORD
echo

# Create database and user
echo "🏗️  Creating database and user..."

mysql -h "$DB_HOST" -P "$DB_PORT" -u root -p"$DB_ROOT_PASSWORD" << EOF
CREATE DATABASE IF NOT EXISTS $DB_NAME CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
CREATE USER IF NOT EXISTS '$DB_USER'@'%' IDENTIFIED BY '$DB_PASSWORD';
GRANT ALL PRIVILEGES ON $DB_NAME.* TO '$DB_USER'@'%';
FLUSH PRIVILEGES;
EOF

echo "✅ Database and user created successfully"

# Import schema
echo "📋 Importing database schema..."

if [ -f "database/mysql-schema.sql" ]; then
    mysql -h "$DB_HOST" -P "$DB_PORT" -u "$DB_USER" -p"$DB_PASSWORD" "$DB_NAME" < database/mysql-schema.sql
    echo "✅ Database schema imported successfully"
else
    echo "❌ Schema file not found: database/mysql-schema.sql"
    exit 1
fi

# Create environment file
echo "⚙️  Creating environment configuration..."

cat > backend/.env << EOF
# Server Configuration
PORT=3001
NODE_ENV=production

# Frontend URL for CORS
FRONTEND_URL=http://localhost:3000

# JWT Secret (CHANGE THIS IN PRODUCTION!)
JWT_SECRET=$(openssl rand -base64 32)

# MySQL Database Configuration
DB_HOST=$DB_HOST
DB_PORT=$DB_PORT
DB_USER=$DB_USER
DB_PASSWORD=$DB_PASSWORD
DB_NAME=$DB_NAME

# Storage Configuration
NAS_STORAGE_PATH=/volume1/ImageLibrary

# Default Admin User
DEFAULT_ADMIN_PASSWORD=admin123

# Application Information
APP_NAME=Image Portal
APP_VERSION=1.0.0

# Security Settings
MAX_FILE_SIZE=52428800
ALLOWED_FILE_TYPES=image/jpeg,image/png,image/gif,image/svg+xml,image/tiff,application/postscript,application/pdf,application/x-photoshop,application/illustrator,application/x-indesign

# Thumbnail Settings
THUMBNAIL_SIZE=400
EOF

echo "✅ Environment file created: backend/.env"

# Install MySQL dependencies
echo "📦 Installing MySQL dependencies..."
cd backend
npm install mysql2

echo "✅ MySQL setup completed successfully!"
echo ""
echo "🌐 Next steps:"
echo "   1. Start the backend: npm start"
echo "   2. Test the API: curl http://localhost:3001/api/health"
echo "   3. Login with: admin / admin123"
echo ""
echo "⚠️  IMPORTANT: Change the default admin password after first login!"

