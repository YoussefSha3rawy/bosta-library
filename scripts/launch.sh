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

echo ""
echo "Choose an option:"
echo "1. 🐳 Start with Docker (Recommended for first-time setup)"
echo "2. 💻 Start locally (requires PostgreSQL and Redis)"
echo "3. 🧪 Run tests only"
echo "4. 📚 View API documentation"
echo ""

read -p "Enter your choice (1-4): " choice

case $choice in
    1)
        echo ""
        echo "🐳 Starting with Docker..."
        echo "This will start PostgreSQL, Redis, and the application"
        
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
        echo "🔑 Login credentials:"
        echo "   Admin: admin@library.com / admin123"
        echo "   Librarian: librarian@library.com / librarian123"
        echo ""
        echo "🛑 To stop: docker-compose down"
        ;;
        
    2)
        echo ""
        echo "💻 Starting locally..."
        
        # Check if Node.js is installed
        if ! command -v node &> /dev/null; then
            echo "❌ Node.js is not installed. Please install Node.js first."
            exit 1
        fi
        
        # Install dependencies if node_modules doesn't exist
        if [ ! -d "node_modules" ]; then
            echo "📦 Installing dependencies..."
            npm install
        fi
        
        echo "⚠️  Make sure PostgreSQL and Redis are running locally"
        echo "⚠️  Update .env file with your local database credentials"
        echo ""
        read -p "Press Enter to continue when ready..."
        
        # Start the application
        echo "🚀 Starting application..."
        npm run dev
        ;;
        
    3)
        echo ""
        echo "🧪 Running tests..."
        
        # Install dependencies if needed
        if [ ! -d "node_modules" ]; then
            echo "📦 Installing dependencies..."
            npm install
        fi
        
        # Run tests
        npm test
        ;;
        
    4)
        echo ""
        echo "📚 API Documentation will be available at:"
        echo "   http://localhost:3000/api-docs"
        echo ""
        echo "📝 You can also check out:"
        echo "   - README.md for detailed setup instructions"
        echo "   - docs/API_EXAMPLES.md for practical examples"
        ;;
        
    *)
        echo "❌ Invalid choice. Please run the script again."
        exit 1
        ;;
esac
