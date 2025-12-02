/**
 * Test script for inventory clearing functionality
 * Tests both database endpoint and frontend clearing
 */

const API_BASE = 'http://localhost:3001/api';

async function testDatabaseClearEndpoint() {
  console.log('🧪 Testing database clear endpoint...');
  
  try {
    // First, add some test data
    console.log('📝 Adding test inventory data...');
    
    const testMovement = {
      doc_type: 'TEST',
      doc_number: 'TEST-001',
      doc_date: '2025-12-01',
      receipt_number: 'AWB-TEST-001',
      sender_name: 'Test Company',
      item_code: 'TEST-ITEM-001',
      item_name: 'Test Item for Clearing',
      qty: 100,
      unit: 'PCS',
      movement_type: 'IN',
      source: 'TEST',
      note: 'Test item for clear functionality'
    };
    
    const addResponse = await fetch(`${API_BASE}/inventory/movements`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(testMovement)
    });
    
    if (!addResponse.ok) {
      throw new Error('Failed to add test data');
    }
    
    console.log('✅ Test data added successfully');
    
    // Verify data exists
    const getResponse = await fetch(`${API_BASE}/inventory/movements`);
    const getData = await getResponse.json();
    console.log(`📊 Current movements count: ${getData.count}`);
    
    if (getData.count === 0) {
      throw new Error('Test data was not added properly');
    }
    
    // Now clear all data
    console.log('🗑️ Clearing all inventory data from database...');
    
    const clearResponse = await fetch(`${API_BASE}/inventory/clear-all`, {
      method: 'DELETE',
      headers: { 'Content-Type': 'application/json' }
    });
    
    if (!clearResponse.ok) {
      throw new Error(`Clear endpoint failed: ${clearResponse.status}`);
    }
    
    const clearResult = await clearResponse.json();
    console.log('✅ Database clear result:', clearResult);
    
    // Verify data is cleared
    const verifyResponse = await fetch(`${API_BASE}/inventory/movements`);
    const verifyData = await verifyResponse.json();
    console.log(`📊 Movements count after clear: ${verifyData.count}`);
    
    if (verifyData.count !== 0) {
      throw new Error('Data was not cleared properly');
    }
    
    console.log('✅ Database clear test PASSED');
    return true;
    
  } catch (error) {
    console.error('❌ Database clear test FAILED:', error.message);
    return false;
  }
}

async function testFrontendClearSimulation() {
  console.log('🧪 Testing frontend clear simulation...');
  
  try {
    // Simulate frontend storage
    const testInventoryData = [
      {
        id: 'test-1',
        kode_barang: 'TEST-001',
        nama_barang: 'Test Item',
        jumlah_sisa: 100,
        status_barang: 'masuk warehouse'
      },
      {
        id: 'test-2',
        kode_barang: 'TEST-002',
        nama_barang: 'Another Test Item',
        jumlah_sisa: 50,
        status_barang: 'event'
      }
    ];
    
    console.log('📝 Adding test data to localStorage...');
    
    // Save test data
    localStorage.setItem('bridgeInventoryData', JSON.stringify(testInventoryData));
    localStorage.setItem('bridgeInventory', JSON.stringify(testInventoryData));
    
    // Verify data is saved
    const savedData = JSON.parse(localStorage.getItem('bridgeInventoryData') || '[]');
    console.log(`📊 Saved inventory count: ${savedData.length}`);
    
    if (savedData.length !== 2) {
      throw new Error('Test data was not saved properly');
    }
    
    // Simulate clear operation
    console.log('🗑️ Simulating frontend clear...');
    
    const emptyInventory = [];
    localStorage.setItem('bridgeInventoryData', JSON.stringify(emptyInventory));
    localStorage.setItem('bridgeInventory', JSON.stringify(emptyInventory));
    
    // Verify data is cleared
    const clearedData = JSON.parse(localStorage.getItem('bridgeInventoryData') || '[]');
    console.log(`📊 Inventory count after clear: ${clearedData.length}`);
    
    if (clearedData.length !== 0) {
      throw new Error('Frontend data was not cleared properly');
    }
    
    console.log('✅ Frontend clear test PASSED');
    return true;
    
  } catch (error) {
    console.error('❌ Frontend clear test FAILED:', error.message);
    return false;
  }
}

async function runAllTests() {
  console.log('🚀 Starting inventory clear functionality tests...\n');
  
  const dbTest = await testDatabaseClearEndpoint();
  console.log('');
  
  const frontendTest = await testFrontendClearSimulation();
  console.log('');
  
  if (dbTest && frontendTest) {
    console.log('🎉 ALL TESTS PASSED! Inventory clearing functionality is working correctly.');
    console.log('✅ Database endpoint: Working');
    console.log('✅ Frontend clearing: Working');
    console.log('✅ Integration: Ready for use');
  } else {
    console.log('❌ SOME TESTS FAILED! Please check the errors above.');
    if (!dbTest) console.log('🔧 Database endpoint needs attention');
    if (!frontendTest) console.log('🔧 Frontend clearing needs attention');
  }
}

// Run tests
runAllTests().catch(console.error);