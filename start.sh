#!/bin/bash

echo "🚀 Starting Website Sales CRM..."

# Check if MongoDB is running
if ! pgrep -x "mongod" > /dev/null; then
    echo "⚠️  MongoDB is not running. Please start MongoDB first:"
    echo "   sudo systemctl start mongod"
    echo "   OR"
    echo "   mongod --dbpath /path/to/your/db"
    exit 1
fi

# Check if Node.js is installed
if ! command -v node &> /dev/null; then
    echo "❌ Node.js is not installed. Please install Node.js 18+ first."
    exit 1
fi

# Check if npm dependencies are installed
if [ ! -d "node_modules" ]; then
    echo "📦 Installing dependencies..."
    npm install
fi

# Build the application
echo "🔨 Building the application..."
npm run build

# Start the application
echo "✅ Starting the CRM server..."
echo "🌐 Frontend will be available at: http://localhost:5173"
echo "🔌 API will be available at: http://localhost:3001"
echo ""
echo "📱 Mobile-optimized interface included"
echo "🗺️  Interactive map for territory management"
echo "📊 DAO-powered analytics and visualization"
echo ""
echo "Press Ctrl+C to stop the server"
echo ""

npm run dev