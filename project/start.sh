#!/bin/bash

# Image Portal Startup Script for Synology NAS
# This script helps set up and start the Image Portal application

set -e

echo "🚀 Image Portal Setup Script"
echo "=============================="

# Check if Docker is installed
if ! command -v docker &> /dev/null; then
    echo "❌ Docker is not installed. Please install Docker from Package Center."
    exit 1
fi

# Check if Docker Compose is available
if ! command -v docker-compose &> /dev/null; then
    echo "❌ Docker Compose is not available. Please install Docker Compose."
    exit 1
fi

# Create necessary directories
echo "📁 Creating directories..."
mkdir -p backend/data
mkdir -p backend/backups
mkdir -p storage/uploads
mkdir -p storage/thumbnails
mkdir -p storage/temp

# Set up environment file if it doesn't exist
if [ ! -f backend/.env ]; then
    echo "⚙️  Setting up environment configuration..."
    cp backend/env.example backend/.env
    
    # Generate a random JWT secret
    JWT_SECRET=$(openssl rand -base64 32)
    sed -i "s/your-super-secret-jwt-key-change-this-in-production/$JWT_SECRET/" backend/.env
    
    echo "✅ Environment file created with secure JWT secret"
    echo "🔑 Default admin password: admin123"
    echo "⚠️  Please change the admin password after first login!"
else
    echo "✅ Environment file already exists"
fi

# Set proper permissions
echo "🔐 Setting permissions..."
chmod 755 backend/data
chmod 755 backend/backups
chmod 755 storage

# Build and start containers
echo "🏗️  Building and starting containers..."
docker-compose down --remove-orphans
docker-compose build --no-cache
docker-compose up -d

# Wait for services to start
echo "⏳ Waiting for services to start..."
sleep 10

# Check if services are running
if docker-compose ps | grep -q "Up"; then
    echo "✅ Services started successfully!"
    echo ""
    echo "🌐 Access your application:"
    echo "   Frontend: http://$(hostname -I | awk '{print $1}'):3000"
    echo "   Backend API: http://$(hostname -I | awk '{print $1}'):3001"
    echo ""
    echo "👤 Default login credentials:"
    echo "   Username: admin"
    echo "   Password: admin123"
    echo ""
    echo "⚠️  IMPORTANT: Change the default password after first login!"
    echo ""
    echo "📋 Useful commands:"
    echo "   View logs: docker-compose logs -f"
    echo "   Stop services: docker-compose down"
    echo "   Restart services: docker-compose restart"
    echo "   Update services: docker-compose pull && docker-compose up -d"
else
    echo "❌ Failed to start services. Check logs with: docker-compose logs"
    exit 1
fi

