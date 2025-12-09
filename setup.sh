#!/bin/bash

# Quick Start Script for AI-Integrated Robotic Arm System
# Run this after cloning the repository

set -e

echo "🚀 Setting up AI-Integrated Robotic Arm Management System"
echo "========================================================="

# Step 1: Install Backend Dependencies
echo ""
echo "📦 Step 1/5: Installing backend dependencies..."
cd backend
npm install
echo "✅ Backend dependencies installed"

# Step 2: Install Frontend Dependencies
echo ""
echo "📦 Step 2/5: Installing frontend dependencies..."
cd ../frontend
npm install
echo "✅ Frontend dependencies installed"

# Step 3: Setup Python Orchestrator
echo ""
echo "🐍 Step 3/5: Setting up Python orchestrator..."
cd ../orchestrator

# Check if python3 is available
if ! command -v python3 &> /dev/null; then
    echo "❌ Python 3 is required but not installed"
    exit 1
fi

# Create virtual environment
python3 -m venv venv
echo "✅ Virtual environment created"

# Activate and install dependencies
source venv/bin/activate
pip install -r requirements.txt
echo "✅ Python dependencies installed"

# Copy environment file
if [ ! -f .env ]; then
    cp .env.example .env
    echo "✅ Created .env file - PLEASE CONFIGURE IT!"
    echo "⚠️  Edit orchestrator/.env with your:"
    echo "   - DATABASE_URL"
    echo "   - OPENAI_API_KEY"
    echo "   - BACKEND_API_URL"
fi

cd ..

# Step 4: Configure Backend
echo ""
echo "⚙️  Step 4/5: Checking backend configuration..."
if [ ! -f backend/.env ]; then
    echo "⚠️  backend/.env not found. Please create it with:"
    echo "   DATABASE_URL=postgresql://..."
    echo "   ORCHESTRATOR_HOST=localhost"
    echo "   ORCHESTRATOR_PORT=8009"
else
    echo "✅ Backend .env found"
fi

# Step 5: Database Migration
echo ""
echo "🗄️  Step 5/5: Running database migration..."
echo "⚠️  Make sure PostgreSQL is running and DATABASE_URL is configured"
read -p "Run migration now? (y/n) " -n 1 -r
echo
if [[ $REPLY =~ ^[Yy]$ ]]; then
    cd backend
    npx prisma migrate dev --name add_ai_control_and_knowledge_base
    npx prisma generate
    echo "✅ Database migration completed"
    cd ..
else
    echo "⏭️  Skipped migration - run manually with:"
    echo "   cd backend && npx prisma migrate dev"
fi

# Summary
echo ""
echo "========================================================="
echo "✅ Setup Complete!"
echo "========================================================="
echo ""
echo "📝 Next Steps:"
echo ""
echo "1. Configure environment files:"
echo "   - backend/.env (DATABASE_URL, etc.)"
echo "   - orchestrator/.env (OPENAI_API_KEY, DATABASE_URL)"
echo "   - frontend/.env.local (NEXT_PUBLIC_API_URL)"
echo ""
echo "2. Start the services in separate terminals:"
echo ""
echo "   Terminal 1 - Backend:"
echo "   $ cd backend && npm run start:dev"
echo ""
echo "   Terminal 2 - Orchestrator:"
echo "   $ cd orchestrator && source venv/bin/activate && python orchestrator.py"
echo ""
echo "   Terminal 3 - Frontend:"
echo "   $ cd frontend && npm run dev"
echo ""
echo "3. Access the application:"
echo "   Frontend: http://localhost:3000"
echo "   Backend API: http://localhost:3000/api"
echo "   Orchestrator: http://localhost:8009"
echo ""
echo "📚 Documentation:"
echo "   README_AI_INTEGRATION.md - Complete guide"
echo "   orchestrator/orchestrator.py - AI agent implementation"
echo "   backend/prisma/schema.prisma - Database schema"
echo ""
echo "🎉 Happy coding!"
