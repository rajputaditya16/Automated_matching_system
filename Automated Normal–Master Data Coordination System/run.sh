#!/bin/bash

# Configuration
VENV_DIR=".venv"
BACKEND_PORT=8000
FRONTEND_PORT=3000

echo "=================================================="
echo "   Automated Data Coordination System"
echo "=================================================="

# 1. Check Python
if ! command -v python3 &> /dev/null; then
    echo "❌ Error: Python 3 could not be found."
    exit 1
fi

# 2. Setup Virtual Environment
if [ ! -d "$VENV_DIR" ]; then
    echo "📦 Creating virtual environment..."
    python3 -m venv $VENV_DIR
fi

# 3. Activate Venv & Install Deps
echo "mg Installing dependencies..."
source $VENV_DIR/bin/activate
pip install -r backend/requirements.txt --disable-pip-version-check
if [ $? -ne 0 ]; then
    echo "❌ Failed to install dependencies."
    exit 1
fi

# Function to Cleanup
cleanup() {
    echo ""
    echo "🛑 Shutting down servers..."
    kill $BACKEND_PID 2>/dev/null
    kill $FRONTEND_PID 2>/dev/null
    deactivate
    exit
}
trap cleanup SIGINT

# 4. Start Backend
echo "🚀 Starting Backend (Port $BACKEND_PORT)..."
uvicorn backend.main:app --reload --port $BACKEND_PORT &
BACKEND_PID=$!
sleep 2

# 5. Start Frontend
echo "🌐 Starting Frontend (Port $FRONTEND_PORT)..."
cd frontend
python3 -m http.server $FRONTEND_PORT &
FRONTEND_PID=$!
cd ..

echo "=================================================="
echo "   ✅ SYSTEM IS LIVE!"
echo "   👉 http://localhost:$FRONTEND_PORT"
echo "   (Press Ctrl+C to stop)"
echo "=================================================="

# Keep script running
wait
