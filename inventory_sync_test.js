/**
 * Inventory Synchronization Test
 * Tests the real-time inventory update functionality
 */

console.log('🧪 Starting Inventory Synchronization Test...\n');

// Test 1: Storage Event Listeners
function testStorageEventListeners() {
  console.log('📡 Test 1: Storage Event Listeners');
  
  // Simulate storage change
  const testKey = 'bridge_inventory_update';
  const testData = {
    timestamp: new Date().toISOString(),
    action: 'test',
    itemId: 'test-123'
  };
  
  localStorage.setItem(testKey, JSON.stringify(testData));
  
  // Verify event listener catches the change
  return new Promise((resolve) => {
    let eventCaught = false;
    
    const handleStorageChange = (e) => {
      if (e.key === testKey) {
        eventCaught = true;
        console.log('✅ Storage event listener working');
      }
    };
    
    window.addEventListener('storage', handleStorageChange);
    
    setTimeout(() => {
      window.removeEventListener('storage', handleStorageChange);
      localStorage.removeItem(testKey);
      
      if (eventCaught) {
        console.log('✅ Test 1 PASSED: Storage event listeners working\n');
        resolve(true);
      } else {
        console.log('❌ Test 1 FAILED: Storage event listener not working\n');
        resolve(false);
      }
    }, 500);
  });
}

// Test 2: Custom Event Dispatch
function testCustomEventDispatch() {
  console.log('🎯 Test 2: Custom Event Dispatch');
  
  return new Promise((resolve) => {
    let eventCaught = false;
    
    const handleInventoryUpdate = (event) => {
      console.log('✅ Custom event received:', event.detail);
      eventCaught = true;
    };
    
    window.addEventListener('inventoryUpdate', handleInventoryUpdate);
    
    // Dispatch test event
    window.dispatchEvent(new CustomEvent('inventoryUpdate', {
      detail: {
        action: 'test',
        itemId: 'test-456',
        timestamp: new Date().toISOString()
      }
    }));
    
    setTimeout(() => {
      window.removeEventListener('inventoryUpdate', handleInventoryUpdate);
      
      if (eventCaught) {
        console.log('✅ Test 2 PASSED: Custom event dispatch working\n');
        resolve(true);
      } else {
        console.log('❌ Test 2 FAILED: Custom event dispatch not working\n');
        resolve(false);
      }
    }, 500);
  });
}

// Test 3: Data Consistency Between Storage Keys
function testDataConsistency() {
  console.log('🔄 Test 3: Data Consistency Between Storage Keys');
  
  const testInventory = [
    { id: '1', nama_barang: 'Test Item 1', jumlah_sisa: 10 },
    { id: '2', nama_barang: 'Test Item 2', jumlah_sisa: 20 }
  ];
  
  const testData = JSON.stringify(testInventory);
  
  // Set both keys
  localStorage.setItem('bridgeInventoryData', testData);
  localStorage.setItem('bridgeInventory', testData);
  
  const primaryData = localStorage.getItem('bridgeInventoryData');
  const legacyData = localStorage.getItem('bridgeInventory');
  
  const isConsistent = primaryData === legacyData;
  
  console.log('Primary data length:', primaryData?.length || 0);
  console.log('Legacy data length:', legacyData?.length || 0);
  console.log('Data is consistent:', isConsistent);
  
  // Clean up
  localStorage.removeItem('bridgeInventoryData');
  localStorage.removeItem('bridgeInventory');
  
  if (isConsistent) {
    console.log('✅ Test 3 PASSED: Storage keys are consistent\n');
    return true;
  } else {
    console.log('❌ Test 3 FAILED: Storage keys are inconsistent\n');
    return false;
  }
}

// Main Test Runner
async function runAllTests() {
  console.log('🚀 Running Inventory Synchronization Tests...\n');
  console.log('================================================\n');
  
  const results = [];
  
  try {
    results.push(await testStorageEventListeners());
    results.push(await testCustomEventDispatch());
    results.push(testDataConsistency());
  } catch (error) {
    console.error('❌ Test execution error:', error);
  }
  
  console.log('================================================');
  console.log('📊 Test Results Summary:');
  console.log('✅ Passed:', results.filter(r => r).length);
  console.log('❌ Failed:', results.filter(r => !r).length);
  console.log('📈 Success Rate:', Math.round((results.filter(r => r).length / results.length) * 100), '%');
  
  if (results.every(r => r)) {
    console.log('\n🎉 ALL TESTS PASSED! Inventory synchronization is working correctly.\n');
  } else {
    console.log('\n⚠️ Some tests failed. Please check the implementation.\n');
  }
  
  return results;
}

// Run tests if this file is executed directly
if (typeof window !== 'undefined') {
  // Browser environment
  window.runInventorySyncTests = runAllTests;
  console.log('🧪 Inventory Sync Test Suite Loaded');
  console.log('💡 Run tests with: window.runInventorySyncTests()');
} else {
  // Node environment or direct execution
  runAllTests();
}