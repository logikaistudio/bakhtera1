/**
 * Warehouse-Inventory Integration Test Suite
 * 
 * Comprehensive testing for the enhanced warehouse-inventory integration system
 * Tests data mapping, synchronization, error handling, and edge cases
 */

import enhancedWarehouseInventoryIntegration from '../services/enhancedWarehouseInventoryIntegration';
import dataSyncService from '../services/dataSync';

// Test data generators
const generateTestWarehouseData = (id = 1) => ({
  id: `TEST-WHS-${id}`,
  awbNumber: `AWB-TEST-${id}`,
  blNumber: `BL-TEST-${id}`,
  noDokumen: `DOC-TEST-${id}`,
  shipper: `Test Shipper ${id}`,
  consignee: `Test Consignee ${id}`,
  keterangan: `HS: 8517.62.00 - Test Electronics Item ${id}`,
  status: 'Inventory/Warehouse',
  tanggalMasuk: '2024-12-01',
  jamMasuk: '10:30',
  lokasi: `Warehouse Area ${id}`,
  row: `Row ${id}`,
  rack: `Rack ${id}`,
  quantity: {
    masuk: 100 + id,
    keluar: 0
  },
  dimensi: {
    masuk: `${50 + id}x${30 + id}x${20 + id} cm`,
    keluar: ''
  },
  berat: {
    masuk: 25.5 + id,
    keluar: 0
  },
  nilai: 1000000 + (id * 100000),
  kurs: 'IDR',
  asalBC: 'BC 2.3',
  tujuanBC: 'BC 2.5',
  asalLokasi: 'Singapore',
  tujuanLokasi: 'Jakarta',
  createdAt: new Date().toISOString(),
  updatedAt: new Date().toISOString()
});

const generateTestInventoryData = (id = 1) => ({
  id: `TEST-INV-${id}`,
  no_dokumen: `BBR-TEST-${id}`,
  awb: `AWB-TEST-${id}`,
  bl: `BL-TEST-${id}`,
  kode_barang: `ITEM-${id}`,
  nama_barang: `Test Item ${id}`,
  pemilik: `Test Owner ${id}`,
  shipper: `Test Shipper ${id}`,
  jumlah_masuk: 50 + id,
  jumlah_keluar: 0,
  jumlah_sisa: 50 + id,
  status_barang: 'masuk warehouse',
  tanggal_status: '2024-12-01',
  jam_status: '10:30',
  pic_status: 'Test PIC',
  area: `Inventory Area ${id}`,
  row: `Row ${id}`,
  rack: `Rack ${id}`,
  dimensi: `${40 + id}x${25 + id}x${15 + id} cm`,
  berat: 20.5 + id,
  condition: 'baik',
  fob_value: 750000 + (id * 75000),
  cif_value: 800000 + (id * 80000),
  currency: 'IDR',
  country_of_origin: 'Malaysia',
  origin: 'Kuala Lumpur',
  destinasi: 'Surabaya',
  createdAt: new Date().toISOString(),
  updatedAt: new Date().toISOString()
});

class WarehouseInventoryIntegrationTest {
  constructor() {
    this.testResults = [];
    this.passedTests = 0;
    this.failedTests = 0;
  }

  // Test utilities
  log(testName, message, type = 'info') {
    const timestamp = new Date().toISOString();
    console.log(`[${timestamp}] ${type.toUpperCase()}: ${testName} - ${message}`);
  }

  assert(condition, testName, errorMessage = 'Assertion failed') {
    if (condition) {
      this.log(testName, 'PASSED', 'success');
      this.passedTests++;
      this.testResults.push({ testName, status: 'PASSED', timestamp: new Date().toISOString() });
      return true;
    } else {
      this.log(testName, `FAILED: ${errorMessage}`, 'error');
      this.failedTests++;
      this.testResults.push({ testName, status: 'FAILED', error: errorMessage, timestamp: new Date().toISOString() });
      return false;
    }
  }

  // Setup and cleanup
  async setup() {
    this.log('Setup', 'Preparing test environment');
    
    // Clear existing data
    localStorage.removeItem('bridgeInventoryData');
    localStorage.removeItem('warehouseData');
    
    // Enable integration for testing
    enhancedWarehouseInventoryIntegration.setEnabled(true);
    
    this.log('Setup', 'Test environment ready');
  }

  async cleanup() {
    this.log('Cleanup', 'Cleaning up test environment');
    
    // Clear test data
    localStorage.removeItem('bridgeInventoryData');
    localStorage.removeItem('warehouseData');
    
    this.log('Cleanup', 'Test environment cleaned');
  }

  // Test Suite 1: Data Mapping Tests
  async testDataMapping() {
    this.log('Data Mapping Tests', 'Starting data mapping tests');

    // Test 1.1: Warehouse to Inventory Mapping
    const warehouseData = generateTestWarehouseData(1);
    const inventoryData = enhancedWarehouseInventoryIntegration.mapWarehouseToInventory(warehouseData);
    
    this.assert(
      inventoryData !== null,
      'Warehouse to Inventory Mapping',
      'Mapping should not return null'
    );
    
    this.assert(
      inventoryData?.awb === warehouseData.awbNumber,
      'AWB Number Mapping',
      `Expected ${warehouseData.awbNumber}, got ${inventoryData?.awb}`
    );
    
    this.assert(
      inventoryData?.bl === warehouseData.blNumber,
      'BL Number Mapping',
      `Expected ${warehouseData.blNumber}, got ${inventoryData?.bl}`
    );
    
    this.assert(
      inventoryData?.kode_barang === '8517.62.00',
      'HS Code Extraction',
      'Should extract HS code from keterangan'
    );
    
    this.assert(
      inventoryData?.status_barang === 'masuk warehouse',
      'Status Mapping',
      'Should map warehouse status to inventory status'
    );
    
    this.assert(
      inventoryData?.jumlah_masuk === warehouseData.quantity.masuk,
      'Quantity Mapping',
      'Should map quantity correctly'
    );
    
    this.assert(
      inventoryData?.area === warehouseData.lokasi,
      'Location Mapping',
      'Should map location correctly'
    );
    
    this.assert(
      inventoryData?.fob_value === warehouseData.nilai,
      'Financial Data Mapping',
      'Should map financial data correctly'
    );

    // Test 1.2: Validation Tests
    const invalidWarehouseData = { ...warehouseData };
    delete invalidWarehouseData.awbNumber;
    delete invalidWarehouseData.blNumber;
    
    const invalidInventoryData = enhancedWarehouseInventoryIntegration.mapWarehouseToInventory(invalidWarehouseData);
    
    this.assert(
      invalidInventoryData === null,
      'Invalid Data Validation',
      'Should return null for invalid warehouse data'
    );

    // Test 1.3: Configuration Tests
    const config = enhancedWarehouseInventoryIntegration.getConfig();
    
    this.assert(
      config.enabled === true,
      'Integration Configuration',
      'Integration should be enabled by default'
    );
    
    this.assert(
      config.validateData === true,
      'Data Validation Configuration',
      'Data validation should be enabled'
    );
  }

  // Test Suite 2: Synchronization Tests
  async testSynchronization() {
    this.log('Synchronization Tests', 'Starting synchronization tests');

    // Test 2.1: Create New Inventory from Warehouse
    const warehouseData = generateTestWarehouseData(2);
    const syncResult = await enhancedWarehouseInventoryIntegration.syncWarehouseToInventory(warehouseData);
    
    this.assert(
      syncResult.success === true,
      'Warehouse to Inventory Sync',
      'Sync should succeed'
    );
    
    this.assert(
      syncResult.action === 'created',
      'New Record Creation',
      'Should create new inventory record'
    );
    
    this.assert(
      syncResult.inventoryId !== null,
      'Inventory ID Generation',
      'Should generate inventory ID'
    );

    // Test 2.2: Update Existing Inventory
    const warehouseDataUpdate = { ...warehouseData, keterangan: 'HS: 8517.62.00 - Updated Electronics' };
    const updateResult = await enhancedWarehouseInventoryIntegration.syncWarehouseToInventory(warehouseDataUpdate, true);
    
    this.assert(
      updateResult.success === true,
      'Inventory Update',
      'Should update existing inventory record'
    );
    
    this.assert(
      updateResult.action === 'updated',
      'Update Action Type',
      'Should indicate update action'
    );

    // Test 2.3: Duplicate Prevention
    const duplicateResult = await enhancedWarehouseInventoryIntegration.syncWarehouseToInventory(warehouseData);
    
    this.assert(
      duplicateResult.success === true,
      'Duplicate Handling',
      'Should handle duplicate gracefully'
    );

    // Test 2.4: Error Handling
    const errorWarehouseData = { ...warehouseData, id: null };
    const errorResult = await enhancedWarehouseInventoryIntegration.syncWarehouseToInventory(errorWarehouseData);
    
    this.assert(
      errorResult.success === false,
      'Error Handling',
      'Should handle errors gracefully'
    );
  }

  // Test Suite 3: Integration Statistics Tests
  async testIntegrationStatistics() {
    this.log('Integration Statistics Tests', 'Starting statistics tests');

    const stats = enhancedWarehouseInventoryIntegration.getIntegrationStats();
    
    this.assert(
      stats.enabled === true,
      'Integration Enabled Stats',
      'Statistics should show integration as enabled'
    );
    
    this.assert(
      typeof stats.totalMappings === 'number',
      'Total Mappings Stat',
      'Should provide total mappings count'
    );
    
    this.assert(
      typeof stats.syncTypes === 'number',
      'Sync Types Stat',
      'Should provide sync types count'
    );
  }

  // Test Suite 4: Configuration Tests
  async testConfiguration() {
    this.log('Configuration Tests', 'Starting configuration tests');

    // Test 4.1: Enable/Disable Integration
    enhancedWarehouseInventoryIntegration.setEnabled(false);
    let config = enhancedWarehouseInventoryIntegration.getConfig();
    
    this.assert(
      config.enabled === false,
      'Integration Disable',
      'Should disable integration'
    );
    
    enhancedWarehouseInventoryIntegration.setEnabled(true);
    config = enhancedWarehouseInventoryIntegration.getConfig();
    
    this.assert(
      config.enabled === true,
      'Integration Enable',
      'Should enable integration'
    );

    // Test 4.2: Configuration Persistence
    const testConfig = {
      enabled: true,
      bidirectionalSync: false,
      autoCreateRecords: false
    };
    
    const saveResult = enhancedWarehouseInventoryIntegration.saveConfig(testConfig);
    
    this.assert(
      saveResult === true,
      'Configuration Save',
      'Should save configuration successfully'
    );

    // Test 4.3: Load Configuration
    const loadedConfig = enhancedWarehouseInventoryIntegration.getConfig();
    
    this.assert(
      loadedConfig.bidirectionalSync === false,
      'Configuration Load',
      'Should load saved configuration'
    );
  }

  // Test Suite 5: Edge Cases Tests
  async testEdgeCases() {
    this.log('Edge Cases Tests', 'Starting edge cases tests');

    // Test 5.1: Null/Undefined Data
    const nullResult = enhancedWarehouseInventoryIntegration.mapWarehouseToInventory(null);
    
    this.assert(
      nullResult === null,
      'Null Data Handling',
      'Should handle null data gracefully'
    );

    // Test 5.2: Empty Data
    const emptyResult = enhancedWarehouseInventoryIntegration.mapWarehouseToInventory({});
    
    this.assert(
      emptyResult === null,
      'Empty Data Handling',
      'Should handle empty data gracefully'
    );

    // Test 5.3: Partial Data
    const partialData = {
      id: 'PARTIAL-1',
      awbNumber: 'AWB-PARTIAL-1'
    };
    
    const partialResult = enhancedWarehouseInventoryIntegration.mapWarehouseToInventory(partialData);
    
    this.assert(
      partialResult !== null,
      'Partial Data Handling',
      'Should handle partial data'
    );
    
    this.assert(
      partialResult.awb === 'AWB-PARTIAL-1',
      'Partial Data Mapping',
      'Should map available fields'
    );

    // Test 5.4: Special Characters
    const specialCharData = generateTestWarehouseData(99);
    specialCharData.keterangan = 'HS: 1234.56.78 - Item with émojis 🚀 and spëcial çhars';
    
    const specialResult = enhancedWarehouseInventoryIntegration.mapWarehouseToInventory(specialCharData);
    
    this.assert(
      specialResult !== null,
      'Special Characters Handling',
      'Should handle special characters'
    );
  }

  // Test Suite 6: Integration with Existing Services
  async testServiceIntegration() {
    this.log('Service Integration Tests', 'Starting service integration tests');

    // Test 6.1: Data Sync Service Integration
    const warehouseData = generateTestWarehouseData(6);
    await enhancedWarehouseInventoryIntegration.syncWarehouseToInventory(warehouseData);
    
    const inventoryData = dataSyncService.getInventoryData();
    
    this.assert(
      Array.isArray(inventoryData),
      'Inventory Data Structure',
      'Should integrate with data sync service'
    );
    
    this.assert(
      inventoryData.length > 0,
      'Inventory Data Population',
      'Should populate inventory data'
    );

    // Test 6.2: Mutation Tracking Integration
    // This would be verified by checking if mutation records are created
    const mutationRecords = JSON.parse(localStorage.getItem('bridgeMutationData') || '[]');
    
    // Note: Actual mutation tracking would be tested with real mutation service
    this.assert(
      typeof mutationRecords === 'array',
      'Mutation Tracking Integration',
      'Should integrate with mutation tracking'
    );
  }

  // Main test runner
  async runAllTests() {
    console.log('🚀 Starting Warehouse-Inventory Integration Test Suite');
    console.log('=' .repeat(60));

    try {
      await this.setup();

      // Run all test suites
      await this.testDataMapping();
      await this.testSynchronization();
      await this.testIntegrationStatistics();
      await this.testConfiguration();
      await this.testEdgeCases();
      await this.testServiceIntegration();

      await this.cleanup();

      // Print summary
      console.log('=' .repeat(60));
      console.log('📊 TEST SUITE SUMMARY');
      console.log(`✅ Passed: ${this.passedTests}`);
      console.log(`❌ Failed: ${this.failedTests}`);
      console.log(`📈 Success Rate: ${((this.passedTests / (this.passedTests + this.failedTests)) * 100).toFixed(1)}%`);
      
      if (this.failedTests === 0) {
        console.log('🎉 ALL TESTS PASSED!');
      } else {
        console.log('⚠️ Some tests failed. Check the logs above.');
      }

      return {
        passed: this.passedTests,
        failed: this.failedTests,
        total: this.passedTests + this.failedTests,
        successRate: (this.passedTests / (this.passedTests + this.failedTests)) * 100,
        results: this.testResults
      };

    } catch (error) {
      console.error('💥 Test suite failed with error:', error);
      return {
        error: error.message,
        passed: this.passedTests,
        failed: this.failedTests,
        total: this.passedTests + this.failedTests
      };
    }
  }

  // Generate test report
  generateTestReport() {
    const report = {
      testSuite: 'Warehouse-Inventory Integration',
      timestamp: new Date().toISOString(),
      summary: {
        total: this.passedTests + this.failedTests,
        passed: this.passedTests,
        failed: this.failedTests,
        successRate: (this.passedTests / (this.passedTests + this.failedTests)) * 100
      },
      testResults: this.testResults,
      configuration: enhancedWarehouseInventoryIntegration.getConfig(),
      integrationStats: enhancedWarehouseInventoryIntegration.getIntegrationStats()
    };

    return report;
  }
}

// Export test runner
export { WarehouseInventoryIntegrationTest, generateTestWarehouseData, generateTestInventoryData };

// Auto-run tests if this file is executed directly
if (typeof window !== 'undefined' && window.location) {
  // Browser environment - add test button to page
  const testButton = document.createElement('button');
  testButton.textContent = '🧪 Run Integration Tests';
  testButton.style.cssText = `
    position: fixed;
    top: 20px;
    right: 20px;
    z-index: 9999;
    padding: 10px 20px;
    background: #4CAF50;
    color: white;
    border: none;
    border-radius: 5px;
    cursor: pointer;
    font-weight: bold;
  `;
  
  testButton.onclick = async () => {
    testButton.disabled = true;
    testButton.textContent = '🧪 Running Tests...';
    
    const tester = new WarehouseInventoryIntegrationTest();
    const results = await tester.runAllTests();
    
    testButton.disabled = false;
    testButton.textContent = '🧪 Run Integration Tests';
    
    console.log('Final Test Report:', results);
  };
  
  if (document.body) {
    document.body.appendChild(testButton);
  }
}

export default WarehouseInventoryIntegrationTest;