#!/bin/bash

# Library Management System Launch Script
# This script helps you get started with the Library Management System

echo "🚀 Library Management System Setup"
echo "=================================="

# Check if Docker is installed
if ! command -v docker &> /dev/null; then
    echo "❌ Docker is not installed. Please install Docker first."
    exit 1
fi

# Check if Docker Compose is installed
if ! command -v docker-compose &> /dev/null; then
    echo "❌ Docker Compose is not installed. Please install Docker Compose first."
    exit 1
fi

# Check if .env file exists
if [ ! -f .env ]; then
    echo "📋 Creating .env file from template..."
    cp .env.example .env
    echo "✅ .env file created. Please review and update if needed."
fi

# Build and start containers
docker-compose up -d

# Wait for services to be ready
echo "⏳ Waiting for services to start..."
sleep 10

# Seed the database
echo "🌱 Seeding database with sample data..."
docker-compose exec app npm run db:seed

echo ""
echo "🎉 Setup complete!"
echo "📍 Application: http://localhost:3000"
echo "📖 API Docs: http://localhost:3000/api-docs"
echo "💓 Health Check: http://localhost:3000/health"
echo ""
;;

esac
