/**
 * Warehouse-Inventory Auto-Sync Integration Test
 * 
 * Comprehensive test suite for the warehouse-to-inventory auto-trigger functionality
 * Tests all aspects of the integration including configuration, data mapping, and sync operations
 */

// Import the service (assuming it's available as a module)
const warehouseInventoryAutoTrigger = require('./src/services/warehouseInventoryAutoTrigger').default;

// Mock localStorage for testing
const mockLocalStorage = {
  data: {},
  getItem(key) {
    return this.data[key] || null;
  },
  setItem(key, value) {
    this.data[key] = value;
  },
  removeItem(key) {
    delete this.data[key];
  }
};

// Mock console methods for testing
const originalConsole = {
  log: console.log,
  warn: console.warn,
  error: console.error,
  info: console.info
};

console.log('🧪 Starting Warehouse-Inventory Auto-Sync Integration Tests...\n');

class AutoSyncTestSuite {
  constructor() {
    this.testResults = [];
    this.mockWarehouseData = {
      id: 'WH-1731234567001',
      awbNumber: 'AWB-001-2024',
      blNumber: 'BL-SIN-001',
      shipper: 'PT. Maju Jaya Tbk',
      keterangan: 'HS: 8517.62.00 - Electronics - Smartphone Components',
      tanggalMasuk: '2024-11-05',
      jamMasuk: '10:30',
      lokasi: 'Gudang A, Zona 1, Rack B-05',
      quantity: { masuk: 100, keluar: 0 },
      berat: { masuk: 150.5, keluar: 0 },
      dimensi: { masuk: '120x80x60 cm', keluar: '' },
      status: 'Inventory/Warehouse',
      nilai: 1000000,
      kurs: 'IDR'
    };
  }

  // Test helper methods
  log(message, type = 'info') {
    const prefix = {
      info: 'ℹ️',
      success: '✅',
      error: '❌',
      warn: '⚠️'
    }[type] || 'ℹ️';
    console.log(`${prefix} ${message}`);
  }

  async runTest(testName, testFunction) {
    try {
      this.log(`Running test: ${testName}`);
      const result = await testFunction();
      this.testResults.push({ name: testName, success: true, result });
      this.log(`✅ Test passed: ${testName}`, 'success');
      return true;
    } catch (error) {
      this.testResults.push({ name: testName, success: false, error: error.message });
      this.log(`❌ Test failed: ${testName} - ${error.message}`, 'error');
      return false;
    }
  }

  // Test 1: Configuration Management
  async testConfigurationManagement() {
    // Test default config loading
    const config = warehouseInventoryAutoTrigger.getConfig();
    if (!config.enabled) throw new Error('Auto-sync should be enabled by default');
    
    // Test config modification
    const newConfig = { ...config, triggerStatuses: ['Inventory/Warehouse'] };
    const saved = warehouseInventoryAutoTrigger.saveConfig(newConfig);
    if (!saved) throw new Error('Failed to save configuration');
    
    // Test config persistence
    const loadedConfig = warehouseInventoryAutoTrigger.getConfig();
    if (loadedConfig.triggerStatuses.length !== 1) throw new Error('Config not persisted correctly');
    
    return 'Configuration management working correctly';
  }

  // Test 2: Status Change Detection
  async testStatusChangeDetection() {
    const config = warehouseInventoryAutoTrigger.getConfig();
    
    // Test triggerable statuses
    const triggerableStatuses = ['Inventory/Warehouse', 'Selesai BC', 'Siap Keluar', 'Sudah Keluar'];
    for (const status of triggerableStatuses) {
      if (!warehouseInventoryAutoTrigger.shouldTriggerSync(status)) {
        throw new Error(`Status "${status}" should trigger sync but doesn't`);
      }
    }
    
    // Test non-triggerable status
    if (warehouseInventoryAutoTrigger.shouldTriggerSync('Proses BC')) {
      throw new Error('Status "Proses BC" should not trigger sync');
    }
    
    return 'Status change detection working correctly';
  }

  // Test 3: Data Mapping
  async testDataMapping() {
    const warehouseData = this.mockWarehouseData;
    
    // Test HS code extraction
    const hsCode = warehouseInventoryAutoTrigger.extractHSCode(warehouseData.keterangan);
    if (hsCode !== '8517.62.00') {
      throw new Error(`Expected HS code "8517.62.00", got "${hsCode}"`);
    }
    
    // Test status mapping
    const inventoryStatus = warehouseInventoryAutoTrigger.mapStatusToInventory('Inventory/Warehouse');
    if (inventoryStatus !== 'masuk warehouse') {
      throw new Error(`Expected inventory status "masuk warehouse", got "${inventoryStatus}"`);
    }
    
    // Test full data mapping
    const mappedData = warehouseInventoryAutoTrigger.mapWarehouseToInventory(warehouseData);
    
    // Verify critical mappings
    if (mappedData.awb !== warehouseData.awbNumber) {
      throw new Error('AWB mapping failed');
    }
    if (mappedData.bl !== warehouseData.blNumber) {
      throw new Error('BL mapping failed');
    }
    if (mappedData.kode_barang !== '8517.62.00') {
      throw new Error('HS code mapping failed');
    }
    if (mappedData.nama_barang !== warehouseData.keterangan) {
      throw new Error('Item name mapping failed');
    }
    
    return 'Data mapping working correctly';
  }

  // Test 4: Inventory Creation
  async testInventoryCreation() {
    const warehouseData = this.mockWarehouseData;
    
    // Test inventory creation
    const result = await warehouseInventoryAutoTrigger.createInventoryFromWarehouse(warehouseData);
    
    if (!result.success) {
      throw new Error(`Inventory creation failed: ${result.error}`);
    }
    
    if (!result.inventoryId) {
      throw new Error('No inventory ID returned');
    }
    
    if (result.action !== 'created') {
      throw new Error(`Expected action "created", got "${result.action}"`);
    }
    
    return 'Inventory creation working correctly';
  }

  // Test 5: Duplicate Detection
  async testDuplicateDetection() {
    const warehouseData = this.mockWarehouseData;
    
    // Create first record
    const firstResult = await warehouseInventoryAutoTrigger.createInventoryFromWarehouse(warehouseData);
    if (!firstResult.success) {
      throw new Error('First creation failed');
    }
    
    // Try to create duplicate
    const secondResult = await warehouseInventoryAutoTrigger.createInventoryFromWarehouse(warehouseData);
    
    if (!secondResult.success) {
      throw new Error('Duplicate detection failed - second creation should succeed but be identified as duplicate');
    }
    
    if (secondResult.action !== 'updated') {
      throw new Error(`Expected action "updated" for duplicate, got "${secondResult.action}"`);
    }
    
    if (secondResult.inventoryId !== firstResult.inventoryId) {
      throw new Error('Duplicate should return same inventory ID');
    }
    
    return 'Duplicate detection working correctly';
  }

  // Test 6: Status Change Handler
  async testStatusChangeHandler() {
    const warehouseData = this.mockWarehouseData;
    const newStatus = 'Inventory/Warehouse';
    
    const result = await warehouseInventoryAutoTrigger.handleWarehouseStatusChange(warehouseData, newStatus);
    
    if (!result.success && !result.skipped) {
      throw new Error(`Status change handler failed: ${result.error}`);
    }
    
    return 'Status change handler working correctly';
  }

  // Test 7: Manual Sync
  async testManualSync() {
    const warehouseData = this.mockWarehouseData;
    
    const result = await warehouseInventoryAutoTrigger.manualSync(warehouseData);
    
    if (!result.success && !result.skipped) {
      throw new Error(`Manual sync failed: ${result.error}`);
    }
    
    return 'Manual sync working correctly';
  }

  // Test 8: Sync Statistics
  async testSyncStatistics() {
    const stats = warehouseInventoryAutoTrigger.getSyncStats();
    
    // Verify stats structure
    if (typeof stats.total !== 'number') {
      throw new Error('Stats should contain numeric total');
    }
    if (typeof stats.successful !== 'number') {
      throw new Error('Stats should contain numeric successful');
    }
    if (typeof stats.failed !== 'number') {
      throw new Error('Stats should contain numeric failed');
    }
    if (typeof stats.successRate !== 'number') {
      throw new Error('Stats should contain numeric successRate');
    }
    
    // Verify stats consistency
    if (stats.total !== (stats.successful + stats.failed)) {
      throw new Error('Stats totals are inconsistent');
    }
    
    if (stats.successRate < 0 || stats.successRate > 100) {
      throw new Error('Success rate should be between 0 and 100');
    }
    
    return 'Sync statistics working correctly';
  }

  // Test 9: Sync History
  async testSyncHistory() {
    const history = warehouseInventoryAutoTrigger.getSyncHistory();
    
    // Should be an array
    if (!Array.isArray(history)) {
      throw new Error('Sync history should be an array');
    }
    
    // Test history entry structure (if history exists)
    if (history.length > 0) {
      const entry = history[0];
      const requiredFields = ['id', 'warehouseId', 'warehouseStatus', 'timestamp', 'success'];
      
      for (const field of requiredFields) {
        if (!(field in entry)) {
          throw new Error(`History entry missing required field: ${field}`);
        }
      }
    }
    
    return 'Sync history working correctly';
  }

  // Test 10: Configuration Reset
  async testConfigurationReset() {
    // Save a custom config first
    const customConfig = { enabled: false, triggerStatuses: ['Test'] };
    warehouseInventoryAutoTrigger.saveConfig(customConfig);
    
    // Reset to defaults
    const resetResult = warehouseInventoryAutoTrigger.resetConfig();
    if (!resetResult) {
      throw new Error('Configuration reset failed');
    }
    
    // Verify reset worked
    const config = warehouseInventoryAutoTrigger.getConfig();
    if (config.enabled !== true) {
      throw new Error('Configuration not reset to defaults');
    }
    
    return 'Configuration reset working correctly';
  }

  // Main test runner
  async runAllTests() {
    this.log('🚀 Starting comprehensive auto-sync integration tests...\n');
    
    const tests = [
      ['Configuration Management', () => this.testConfigurationManagement()],
      ['Status Change Detection', () => this.testStatusChangeDetection()],
      ['Data Mapping', () => this.testDataMapping()],
      ['Inventory Creation', () => this.testInventoryCreation()],
      ['Duplicate Detection', () => this.testDuplicateDetection()],
      ['Status Change Handler', () => this.testStatusChangeHandler()],
      ['Manual Sync', () => this.testManualSync()],
      ['Sync Statistics', () => this.testSyncStatistics()],
      ['Sync History', () => this.testSyncHistory()],
      ['Configuration Reset', () => this.testConfigurationReset()]
    ];
    
    let passedTests = 0;
    let totalTests = tests.length;
    
    for (const [testName, testFunction] of tests) {
      const success = await this.runTest(testName, testFunction);
      if (success) passedTests++;
      console.log(''); // Empty line for readability
    }
    
    // Print summary
    console.log('📊 TEST SUMMARY');
    console.log('================');
    console.log(`Total Tests: ${totalTests}`);
    console.log(`Passed: ${passedTests} ✅`);
    console.log(`Failed: ${totalTests - passedTests} ❌`);
    console.log(`Success Rate: ${Math.round((passedTests / totalTests) * 100)}%`);
    
    if (passedTests === totalTests) {
      console.log('\n🎉 ALL TESTS PASSED! Auto-sync integration is working correctly.');
    } else {
      console.log('\n⚠️ Some tests failed. Please check the implementation.');
    }
    
    // Print detailed results
    console.log('\n📋 DETAILED RESULTS');
    console.log('===================');
    this.testResults.forEach((result, index) => {
      const status = result.success ? '✅ PASS' : '❌ FAIL';
      console.log(`${index + 1}. ${status} - ${result.name}`);
      if (!result.success) {
        console.log(`   Error: ${result.error}`);
      }
    });
    
    return {
      total: totalTests,
      passed: passedTests,
      failed: totalTests - passedTests,
      successRate: Math.round((passedTests / totalTests) * 100),
      results: this.testResults
    };
  }
}

// Mock dataSyncService for testing
const mockDataSyncService = {
  getInventoryData: () => [],
  setInventoryData: (data) => { mockLocalStorage.setItem('bridgeInventoryData', JSON.stringify(data)); }
};

// Mock other dependencies
window.localStorage = mockLocalStorage;

// Run the tests
if (typeof module !== 'undefined' && module.exports) {
  // Node.js environment
  module.exports = { AutoSyncTestSuite };
} else {
  // Browser environment - run tests immediately
  const testSuite = new AutoSyncTestSuite();
  testSuite.runAllTests().then(results => {
    console.log('\n✨ Test suite completed with results:', results);
  });
}