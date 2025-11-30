#!/bin/bash

# ============================================
# Bakhtera Bridge Inventory System
# Setup & Testing Guide
# ============================================

set -e

echo "🚀 Setup Bridge Inventory System"
echo "=================================="
echo ""

# 1. Kill any existing processes on ports 4000 and 5000
echo "📋 Cleaning up existing processes..."
lsof -ti:4000 | xargs kill -9 2>/dev/null || echo "  Port 4000 is free"
lsof -ti:5000 | xargs kill -9 2>/dev/null || echo "  Port 5000 is free"
sleep 2

# 2. Install local_storage_server dependencies
echo "📦 Installing local_storage_server dependencies..."
cd /Users/hoeltz/Documents/GitHub/Master_Bakhtera1/local_storage_server
npm install --silent 2>&1 | grep -E "added|up to date" || echo "  Dependencies up to date"

# 3. Install server (kepabeanan-api.js) dependencies
echo "📦 Installing kepabeanan API dependencies..."
cd /Users/hoeltz/Documents/GitHub/Master_Bakhtera1/server
npm install --silent 2>&1 | grep -E "added|up to date" || echo "  Dependencies up to date"

# 4. Start local_storage_server (port 4000)
echo ""
echo "🔄 Starting local_storage_server (port 4000)..."
cd /Users/hoeltz/Documents/GitHub/Master_Bakhtera1/local_storage_server
node index.js > /tmp/local_server.log 2>&1 &
LOCAL_PID=$!
sleep 2

# 5. Start kepabeanan API (port 5000)
echo "🔄 Starting kepabeanan API (port 5000)..."
cd /Users/hoeltz/Documents/GitHub/Master_Bakhtera1/server
node kepabeanan-api.js > /tmp/kepabeanan_api.log 2>&1 &
KEPABEANAN_PID=$!
sleep 2

# 6. Test APIs
echo ""
echo "🧪 Testing APIs..."
echo ""

echo "✅ Test 1: Local Storage Server Health"
curl -s http://localhost:4000 | jq '.message' || echo "❌ Failed"

echo ""
echo "✅ Test 2: Create Customer"
CUSTOMER_RESULT=$(curl -s -X POST http://localhost:4000/api/customers \
  -H "Content-Type: application/json" \
  -d '{
    "companyName": "PT Test Inventory",
    "contactPerson": "Budi",
    "email": "budi@test.com",
    "status": "Active"
  }')
echo "$CUSTOMER_RESULT" | jq '.customer.companyName' || echo "❌ Failed"

echo ""
echo "✅ Test 3: Create Vendor"
VENDOR_RESULT=$(curl -s -X POST http://localhost:4000/api/vendors \
  -H "Content-Type: application/json" \
  -d '{
    "companyName": "PT Logistics Test",
    "contactPerson": "Ahmad",
    "email": "ahmad@logistics.com",
    "status": "Active"
  }')
echo "$VENDOR_RESULT" | jq '.vendor.companyName' || echo "❌ Failed"

echo ""
echo "✅ Test 4: Create Inventory Movement (with no_pengajuan)"
MOVEMENT_RESULT=$(curl -s -X POST http://localhost:5000/api/kepabeanan/movements \
  -H "Content-Type: application/json" \
  -d '{
    "doc_type": "BRIDGE",
    "doc_number": "BL-TEST-001",
    "doc_date": "2025-11-27",
    "receipt_number": "AWB-TEST-001",
    "sender_name": "PT Supplier",
    "item_code": "TEST-001",
    "item_name": "Test Product",
    "qty": 100,
    "unit": "PCS",
    "movement_type": "IN",
    "source": "BRIDGE",
    "no_pengajuan": "NOP-2025-TEST-001",
    "status_barang": "masuk warehouse",
    "jumlah_masuk": 100,
    "jumlah_sisa": 100
  }')
echo "$MOVEMENT_RESULT" | jq '.id' || echo "❌ Failed"

echo ""
echo "✅ Test 5: Fetch Inventory Movements"
curl -s "http://localhost:5000/api/inventory/movements" | jq '.rows | length' || echo "❌ Failed"

echo ""
echo "=================================="
echo "✅ Setup Complete!"
echo ""
echo "📊 API Endpoints:"
echo "  • Local Storage Server: http://localhost:4000"
echo "    - Customers:  POST /api/customers"
echo "    - Vendors:    POST /api/vendors"
echo ""
echo "  • Kepabeanan API: http://localhost:5000"
echo "    - Movements:  POST /api/kepabeanan/movements"
echo "    - Movements:  GET  /api/inventory/movements"
echo ""
echo "🌐 React App: http://localhost:3000"
echo ""
echo "📝 Process IDs:"
echo "  • Local Server: $LOCAL_PID"
echo "  • Kepabeanan API: $KEPABEANAN_PID"
echo ""
echo "To stop servers:"
echo "  kill $LOCAL_PID $KEPABEANAN_PID"
echo ""
