#!/bin/bash

# Colors for output
GREEN='\033[0;32m'
RED='\033[0;31m'
YELLOW='\033[1;33m'
NC='\033[0m' # No Color

echo "🚀 Testing Bridge Module APIs..."
echo ""

# Test Customers API
echo "${YELLOW}Testing Customer API endpoints:${NC}"
echo "1. Creating a test customer..."
curl -X POST http://localhost:4000/api/customers \
  -H "Content-Type: application/json" \
  -d '{
    "companyName": "PT Test Jaya",
    "legalName": "PT Test Jaya Indonesia",
    "contactPerson": "John Doe",
    "email": "john@testjaya.com",
    "phone": "+62-21-555-1234",
    "city": "Jakarta",
    "country": "Indonesia",
    "status": "Active"
  }' 2>/dev/null | jq '.' && echo ""

echo "2. Fetching all customers..."
curl -X GET http://localhost:4000/api/customers 2>/dev/null | jq '.customers | length' && echo ""

# Test Vendors API
echo "${YELLOW}Testing Vendor API endpoints:${NC}"
echo "1. Creating a test vendor..."
curl -X POST http://localhost:4000/api/vendors \
  -H "Content-Type: application/json" \
  -d '{
    "companyName": "PT Vendor Indonesia",
    "legalName": "PT Vendor Indonesia",
    "contactPerson": "Jane Smith",
    "email": "jane@vendor.com",
    "phone": "+62-21-555-5678",
    "serviceType": "Shipping",
    "status": "Active"
  }' 2>/dev/null | jq '.' && echo ""

echo "2. Fetching all vendors..."
curl -X GET http://localhost:4000/api/vendors 2>/dev/null | jq '.vendors | length' && echo ""

# Test Inventory API
echo "${YELLOW}Testing Inventory Movement API:${NC}"
echo "1. Creating a test inventory movement..."
curl -X POST http://localhost:4000/api/kepabeanan/movements \
  -H "Content-Type: application/json" \
  -d '{
    "doc_type": "BRIDGE",
    "doc_number": "TEST-001",
    "doc_date": "2025-11-27",
    "receipt_number": "AWB-TEST-001",
    "sender_name": "PT Test Supplier",
    "item_code": "TEST-001",
    "item_name": "Test Item",
    "qty": 100,
    "unit": "PCS",
    "movement_type": "IN",
    "source": "BRIDGE",
    "no_pengajuan": "NOP-2025-001",
    "status_barang": "masuk warehouse"
  }' 2>/dev/null | jq '.' && echo ""

echo "${GREEN}✅ API Testing Complete!${NC}"
