#!/bin/bash

# 🚀 Railway Deployment Script for Website Sales CRM
# Run this script from your local machine

echo "🚀 Deploying Website Sales CRM to Railway..."

# Check if Railway CLI is installed
if ! command -v railway &> /dev/null; then
    echo "❌ Railway CLI not found. Installing..."
    npm install -g @railway/cli
else
    echo "✅ Railway CLI found"
fi

# Check if user is logged in
if ! railway whoami &> /dev/null; then
    echo "🔐 Please login to Railway (browser will open)..."
    railway login
fi

# Build the project locally first (optional check)
echo "🔨 Building project..."
npm run build

if [ $? -eq 0 ]; then
    echo "✅ Build successful"
else
    echo "❌ Build failed. Please fix errors before deploying."
    exit 1
fi

# Initialize Railway project (if not already done)
if [ ! -f "railway.toml" ]; then
    echo "🛤️ Initializing Railway project..."
    railway init
fi

# Deploy to Railway
echo "🚀 Deploying to Railway..."
railway up

echo "🎉 Deployment complete!"
echo "📋 Next steps:"
echo "   1. Railway will provide you with a URL like: https://your-app-name.up.railway.app"
echo "   2. Set environment variables in Railway dashboard if needed"
echo "   3. Your CRM is now live!"
echo ""
echo "📝 Default login credentials:"
echo "   Email: admin@websalescrm.com"
echo "   Password: admin123"