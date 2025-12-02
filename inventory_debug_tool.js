/**
 * Comprehensive Inventory Debug Tool
 * Provides detailed analysis of inventory data flow and synchronization
 */

console.log('🔍 Inventory Debug Tool Loaded');

// Global debug state
const InventoryDebugger = {
  log: [],
  apiCalls: [],
  storageOps: [],
  stateChanges: [],
  
  // Add log entry
  log(message, type = 'info', data = null) {
    const entry = {
      timestamp: new Date().toISOString(),
      message,
      type,
      data
    };
    this.log.push(entry);
    console.log(`[INVENTORY-DEBUG] ${type.toUpperCase()}: ${message}`, data || '');
    return entry;
  },
  
  // Record API call
  recordApiCall(method, url, status, response, error = null) {
    this.apiCalls.push({
      timestamp: new Date().toISOString(),
      method,
      url,
      status,
      response: response ? 'received' : 'none',
      error: error ? error.message : null
    });
    
    this.log(`API ${method} ${url}`, status >= 200 && status < 300 ? 'success' : 'error', {
      status,
      hasResponse: !!response,
      error: error?.message
    });
  },
  
  // Record storage operation
  recordStorage(key, operation, value, success = true) {
    this.storageOps.push({
      timestamp: new Date().toISOString(),
      key,
      operation,
      valueLength: value ? JSON.stringify(value).length : 0,
      success
    });
    
    this.log(`Storage ${operation} on ${key}`, success ? 'success' : 'error', {
      key,
      operation,
      valueLength: value ? JSON.stringify(value).length : 0
    });
  },
  
  // Record state change
  recordStateChange(component, state, oldValue, newValue) {
    this.stateChanges.push({
      timestamp: new Date().toISOString(),
      component,
      state,
      oldValue: oldValue ? JSON.stringify(oldValue) : 'undefined',
      newValue: newValue ? JSON.stringify(newValue) : 'undefined'
    });
    
    this.log(`State change in ${component}.${state}`, 'info', {
      oldLength: oldValue?.length || 0,
      newLength: newValue?.length || 0
    });
  },
  
  // Check storage consistency
  checkStorageConsistency() {
    const primaryData = localStorage.getItem('bridgeInventoryData');
    const legacyData = localStorage.getItem('bridgeInventory');
    const syncData = localStorage.getItem('bridge_inventory_update');
    
    const consistency = {
      primaryExists: !!primaryData,
      legacyExists: !!legacyData,
      syncExists: !!syncData,
      dataMatch: primaryData === legacyData,
      primaryLength: primaryData ? JSON.parse(primaryData).length : 0,
      legacyLength: legacyData ? JSON.parse(legacyData).length : 0
    };
    
    this.log('Storage consistency check', 'info', consistency);
    return consistency;
  },
  
  // Test data persistence
  testDataPersistence() {
    const testData = [
      { 
        id: 'debug-test-1', 
        nama_barang: 'Debug Test Item', 
        jumlah_sisa: 99,
        debug_timestamp: new Date().toISOString()
      }
    ];
    
    this.log('Starting data persistence test', 'info', testData[0]);
    
    try {
      // Test localStorage
      const serialized = JSON.stringify(testData);
      localStorage.setItem('bridgeInventoryData', serialized);
      localStorage.setItem('bridgeInventory', serialized);
      this.recordStorage('bridgeInventoryData', 'set', testData, true);
      this.recordStorage('bridgeInventory', 'set', testData, true);
      
      // Retrieve and verify
      const retrieved = JSON.parse(localStorage.getItem('bridgeInventoryData'));
      const matches = JSON.stringify(retrieved) === serialized;
      
      this.log('Data persistence test result', matches ? 'success' : 'error', {
        sent: testData.length,
        retrieved: retrieved.length,
        matches
      });
      
      // Cleanup
      localStorage.removeItem('bridgeInventoryData');
      localStorage.removeItem('bridgeInventory');
      
      return matches;
    } catch (error) {
      this.log('Data persistence test failed', 'error', error.message);
      return false;
    }
  },
  
  // Test API connectivity
  testApiConnectivity() {
    this.log('Testing API connectivity', 'info');
    
    return fetch('http://localhost:4000/api/inventory/movements')
      .then(response => {
        this.recordApiCall('GET', '/api/inventory/movements', response.status, response.ok);
        return response.json();
      })
      .then(data => {
        this.log('API connectivity test successful', 'success', {
          itemsCount: data.rows?.length || 0,
          totalCount: data.count || 0
        });
        return { success: true, data };
      })
      .catch(error => {
        this.recordApiCall('GET', '/api/inventory/movements', 0, false, error);
        this.log('API connectivity test failed', 'error', error.message);
        return { success: false, error };
      });
  },
  
  // Create test inventory item
  async createTestItem() {
    const testItem = {
      doc_type: 'DEBUG-TEST',
      doc_number: `DEBUG-${Date.now()}`,
      doc_date: new Date().toISOString().slice(0, 10),
      sender_name: 'Debug Test Consignee',
      item_code: `DEBUG-${Date.now()}`,
      item_name: 'Debug Test Item',
      qty: 5,
      unit: 'unit',
      movement_type: 'IN',
      source: 'DEBUG',
      note: 'Created by debug tool'
    };
    
    this.log('Creating test inventory item', 'info', testItem);
    
    try {
      const response = await fetch('http://localhost:4000/api/inventory/movements', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(testItem)
      });
      
      this.recordApiCall('POST', '/api/inventory/movements', response.status, response.ok);
      
      if (response.ok) {
        const result = await response.json();
        this.log('Test item created successfully', 'success', result);
        return { success: true, data: result };
      } else {
        throw new Error(`HTTP ${response.status}`);
      }
    } catch (error) {
      this.recordApiCall('POST', '/api/inventory/movements', 0, false, error);
      this.log('Test item creation failed', 'error', error.message);
      return { success: false, error };
    }
  },
  
  // Generate comprehensive report
  generateReport() {
    const report = {
      timestamp: new Date().toISOString(),
      summary: {
        totalLogs: this.log.length,
        totalApiCalls: this.apiCalls.length,
        totalStorageOps: this.storageOps.length,
        totalStateChanges: this.stateChanges.length
      },
      storageConsistency: this.checkStorageConsistency(),
      apiCalls: this.apiCalls,
      storageOps: this.storageOps,
      stateChanges: this.stateChanges,
      recentLogs: this.log.slice(-10)
    };
    
    console.log('📊 INVENTORY DEBUG REPORT');
    console.log('========================');
    console.log(`Timestamp: ${report.timestamp}`);
    console.log(`Total Logs: ${report.summary.totalLogs}`);
    console.log(`Total API Calls: ${report.summary.totalApiCalls}`);
    console.log(`Total Storage Ops: ${report.summary.totalStorageOps}`);
    console.log(`Total State Changes: ${report.summary.totalStateChanges}`);
    console.log('\nStorage Consistency:', report.storageConsistency);
    
    if (report.apiCalls.length > 0) {
      console.log('\nRecent API Calls:');
      report.apiCalls.slice(-5).forEach(call => {
        console.log(`  ${call.method} ${call.url} - ${call.status} ${call.error ? '(ERROR)' : '(OK)'}`);
      });
    }
    
    if (report.storageOps.length > 0) {
      console.log('\nRecent Storage Operations:');
      report.storageOps.slice(-5).forEach(op => {
        console.log(`  ${op.operation} ${op.key} - ${op.success ? 'OK' : 'ERROR'} (${op.valueLength} bytes)`);
      });
    }
    
    console.log('\nRecent Logs:');
    report.recentLogs.forEach(log => {
      console.log(`  [${log.timestamp}] ${log.type.toUpperCase()}: ${log.message}`);
    });
    
    return report;
  },
  
  // Clear all logs
  clear() {
    this.log = [];
    this.apiCalls = [];
    this.storageOps = [];
    this.stateChanges = [];
    this.log('Debug logs cleared', 'info');
  }
};

// Export for global use
window.InventoryDebugger = InventoryDebugger;

// Add to global scope for easy access
if (typeof window !== 'undefined') {
  window.debugInventory = () => InventoryDebugger.generateReport();
  window.testInventorySync = () => {
    console.log('🧪 Running comprehensive inventory sync test...');
    return InventoryDebugger.testDataPersistence()
      .then(() => InventoryDebugger.testApiConnectivity())
      .then(() => InventoryDebugger.createTestItem())
      .then(() => InventoryDebugger.generateReport());
  };
  window.clearInventoryDebug = () => InventoryDebugger.clear();
}

console.log('✅ Inventory Debug Tool ready!');
console.log('💡 Available commands:');
console.log('  - debugInventory() - Generate debug report');
console.log('  - testInventorySync() - Run comprehensive sync test');
console.log('  - clearInventoryDebug() - Clear debug logs');