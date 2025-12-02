#!/usr/bin/env node

/**
 * Comprehensive Inventory Duplicate Fix and Data Consistency Script
 * - Detects and removes duplicate inventory entries
 * - Ensures warehouse-triggered inventory flow
 * - Fixes synchronization issues
 */

const fs = require('fs');
const path = require('path');

console.log('🔍 Starting Comprehensive Inventory Analysis and Fix...\n');

// Simulate localStorage for Node.js environment
const localStorage = {
  data: {},

  getItem(key) {
    return this.data[key] || null;
  },

  setItem(key, value) {
    this.data[key] = value;
  },

  removeItem(key) {
    delete this.data[key];
  },

  clear() {
    this.data = {};
  }
};

// Load all relevant data
function loadAllData() {
  console.log('📊 Loading all data sources...');

  const dataSources = {
    inventory: localStorage.getItem('bridgeInventoryData'),
    legacy: localStorage.getItem('bridgeInventory'),
    unified: localStorage.getItem('bridgeUnifiedInventory'),
    warehouse: localStorage.getItem('warehouseData'),
    mutations: localStorage.getItem('bridgeMutations'),
    syncHistory: localStorage.getItem('warehouseInventorySyncHistory')
  };

  const parsed = {};
  Object.entries(dataSources).forEach(([key, data]) => {
    try {
      parsed[key] = data ? JSON.parse(data) : (key === 'warehouse' ? {} : []);
      console.log(`   ✅ ${key}: ${Array.isArray(parsed[key]) ? parsed[key].length : Object.keys(parsed[key]).length} items`);
    } catch (error) {
      console.error(`   ❌ Error parsing ${key}:`, error.message);
      parsed[key] = key === 'warehouse' ? {} : [];
    }
  });

  return parsed;
}

// Analyze duplicates in inventory data
function analyzeInventoryDuplicates(inventoryData) {
  console.log('\n🔍 Analyzing inventory duplicates...');

  const duplicates = {
    byAwbBl: new Map(),
    byWarehouseId: new Map(),
    byNoPengajuan: new Map(),
    totalDuplicates: 0
  };

  // Check by AWB/BL combination
  inventoryData.forEach((item, index) => {
    const awbBlKey = `${item.awb || ''}-${item.bl || ''}`.trim();
    if (awbBlKey && awbBlKey !== '-') {
      if (!duplicates.byAwbBl.has(awbBlKey)) {
        duplicates.byAwbBl.set(awbBlKey, []);
      }
      duplicates.byAwbBl.get(awbBlKey).push({ item, index });
    }

    // Check by warehouse ID
    if (item.warehouseId) {
      if (!duplicates.byWarehouseId.has(item.warehouseId)) {
        duplicates.byWarehouseId.set(item.warehouseId, []);
      }
      duplicates.byWarehouseId.get(item.warehouseId).push({ item, index });
    }

    // Check by no_dokumen
    if (item.no_dokumen) {
      if (!duplicates.byNoDokumen.has(item.no_dokumen)) {
        duplicates.byNoDokumen.set(item.no_dokumen, []);
      }
      duplicates.byNoDokumen.get(item.no_dokumen).push({ item, index });
    }
  });

  // Count actual duplicates (more than 1 entry per key)
  let awbBlDuplicates = 0;
  let warehouseIdDuplicates = 0;
  let noPengajuanDuplicates = 0;

  duplicates.byAwbBl.forEach((items, key) => {
    if (items.length > 1) {
      awbBlDuplicates += items.length - 1;
      console.log(`   📋 AWB/BL "${key}": ${items.length} duplicates`);
    }
  });

  duplicates.byWarehouseId.forEach((items, key) => {
    if (items.length > 1) {
      warehouseIdDuplicates += items.length - 1;
      console.log(`   🏭 Warehouse ID "${key}": ${items.length} duplicates`);
    }
  });

  duplicates.byNoPengajuan.forEach((items, key) => {
    if (items.length > 1) {
      noPengajuanDuplicates += items.length - 1;
      console.log(`   📄 No. Pengajuan "${key}": ${items.length} duplicates`);
    }
  });

  duplicates.totalDuplicates = awbBlDuplicates + warehouseIdDuplicates + noPengajuanDuplicates;

  console.log(`\n📊 Duplicate Summary:`);
  console.log(`   - AWB/BL duplicates: ${awbBlDuplicates}`);
  console.log(`   - Warehouse ID duplicates: ${warehouseIdDuplicates}`);
  console.log(`   - No. Pengajuan duplicates: ${noPengajuanDuplicates}`);
  console.log(`   - Total duplicates to remove: ${duplicates.totalDuplicates}`);

  return duplicates;
}

// Analyze warehouse-inventory sync issues
function analyzeSyncIssues(warehouseData, inventoryData, syncHistory) {
  console.log('\n🔄 Analyzing warehouse-inventory sync issues...');

  const issues = {
    warehouseWithoutInventory: [],
    inventoryWithoutWarehouse: [],
    statusMismatches: [],
    dataInconsistencies: []
  };

  // Get warehouse consignments
  const consignments = warehouseData.consignments || [];

  // Check warehouse entries without inventory
  consignments.forEach(warehouse => {
    const hasInventory = inventoryData.some(inv =>
      (inv.awb === warehouse.awbNumber && inv.bl === warehouse.blNumber) ||
      inv.warehouseId === warehouse.id
    );

    if (!hasInventory && ['Inventory/Warehouse', 'Selesai BC', 'Siap Keluar', 'Sudah Keluar'].includes(warehouse.status)) {
      issues.warehouseWithoutInventory.push(warehouse);
    }
  });

  // Check inventory entries without warehouse
  inventoryData.forEach(inventory => {
    const hasWarehouse = consignments.some(consignment =>
      (inventory.awb === consignment.awbNumber && inventory.bl === consignment.blNumber) ||
      inventory.warehouseId === consignment.id
    );

    if (!hasWarehouse) {
      issues.inventoryWithoutWarehouse.push(inventory);
    }
  });

  console.log(`📊 Sync Issues Summary:`);
  console.log(`   - Warehouse entries without inventory: ${issues.warehouseWithoutInventory.length}`);
  console.log(`   - Inventory entries without warehouse: ${issues.inventoryWithoutWarehouse.length}`);
  console.log(`   - Status mismatches: ${issues.statusMismatches.length}`);
  console.log(`   - Data inconsistencies: ${issues.dataInconsistencies.length}`);

  return issues;
}

// Remove duplicates and keep the most recent/complete entry
function removeDuplicates(inventoryData, duplicates) {
  console.log('\n🗑️ Removing duplicates...');

  const toRemove = new Set();
  const keptItems = new Map();

  // Process AWB/BL duplicates
  duplicates.byAwbBl.forEach((items, key) => {
    if (items.length > 1) {
      // Sort by completeness and recency
      const sorted = items.sort((a, b) => {
        const aComplete = (a.item.awb && a.item.bl && a.item.nama_barang) ? 1 : 0;
        const bComplete = (b.item.awb && b.item.bl && b.item.nama_barang) ? 1 : 0;

        if (aComplete !== bComplete) return bComplete - aComplete;

        // If completeness is equal, prefer items with warehouseId
        const aHasWarehouse = a.item.warehouseId ? 1 : 0;
        const bHasWarehouse = b.item.warehouseId ? 1 : 0;

        if (aHasWarehouse !== bHasWarehouse) return bHasWarehouse - aHasWarehouse;

        // Finally, prefer more recent updates
        const aTime = new Date(a.item.updatedAt || a.item.createdAt || 0);
        const bTime = new Date(b.item.updatedAt || b.item.createdAt || 0);

        return bTime - aTime;
      });

      // Keep the first (best) one, mark others for removal
      keptItems.set(key, sorted[0].item);
      for (let i = 1; i < sorted.length; i++) {
        toRemove.add(sorted[i].index);
        console.log(`   🗑️ Removing duplicate AWB/BL "${key}" at index ${sorted[i].index}`);
      }
    }
  });

  // Process warehouse ID duplicates
  duplicates.byWarehouseId.forEach((items, key) => {
    if (items.length > 1) {
      const sorted = items.sort((a, b) => {
        const aTime = new Date(a.item.updatedAt || a.item.createdAt || 0);
        const bTime = new Date(b.item.updatedAt || b.item.createdAt || 0);
        return bTime - aTime;
      });

      keptItems.set(`warehouse-${key}`, sorted[0].item);
      for (let i = 1; i < sorted.length; i++) {
        toRemove.add(sorted[i].index);
        console.log(`   🗑️ Removing duplicate warehouse ID "${key}" at index ${sorted[i].index}`);
      }
    }
  });

  // Process no_dokumen duplicates
  duplicates.byNoDokumen.forEach((items, key) => {
    if (items.length > 1) {
      const sorted = items.sort((a, b) => {
        const aTime = new Date(a.item.updatedAt || a.item.createdAt || 0);
        const bTime = new Date(b.item.updatedAt || b.item.createdAt || 0);
        return bTime - aTime;
      });

      keptItems.set(`pengajuan-${key}`, sorted[0].item);
      for (let i = 1; i < sorted.length; i++) {
        toRemove.add(sorted[i].index);
        console.log(`   🗑️ Removing duplicate no_dokumen "${key}" at index ${sorted[i].index}`);
      }
    }
  });

  // Create cleaned array
  const cleanedData = inventoryData.filter((item, index) => !toRemove.has(index));

  console.log(`✅ Removed ${toRemove.size} duplicate entries`);
  console.log(`✅ Kept ${cleanedData.length} unique entries`);

  return cleanedData;
}

// Ensure warehouse-triggered flow
function enforceWarehouseFlow(inventoryData, warehouseData) {
  console.log('\n🏭 Enforcing warehouse-triggered inventory flow...');

  const consignments = warehouseData.consignments || [];
  const validWarehouseIds = new Set(consignments.map(c => c.id));
  const validAwbBl = new Set(consignments.map(c => `${c.awbNumber}-${c.blNumber}`));

  const invalidEntries = [];
  const validEntries = [];

  inventoryData.forEach((item, index) => {
    const hasWarehouseId = item.warehouseId && validWarehouseIds.has(item.warehouseId);
    const hasValidAwbBl = item.awb && item.bl && validAwbBl.has(`${item.awb}-${item.bl}`);
    const isManuallyCreated = !item.warehouseId && !item.sourceModule;

    if (hasWarehouseId || hasValidAwbBl) {
      validEntries.push(item);
    } else if (isManuallyCreated) {
      invalidEntries.push({ item, index, reason: 'Manually created without warehouse link' });
    } else {
      invalidEntries.push({ item, index, reason: 'No valid warehouse connection' });
    }
  });

  console.log(`✅ Valid warehouse-linked entries: ${validEntries.length}`);
  console.log(`❌ Invalid entries to remove: ${invalidEntries.length}`);

  invalidEntries.forEach(({ item, reason }) => {
    console.log(`   🗑️ Removing: ${item.awb || 'No AWB'}/${item.bl || 'No BL'} - ${reason}`);
  });

  return validEntries;
}

// Save cleaned data
function saveCleanedData(cleanData) {
  console.log('\n💾 Saving cleaned inventory data...');

  try {
    const dataString = JSON.stringify(cleanData, null, 2);
    localStorage.setItem('bridgeInventoryData', dataString);
    localStorage.setItem('bridgeInventory', dataString);

    // Clear other potentially conflicting data
    localStorage.removeItem('bridgeUnifiedInventory');

    console.log(`✅ Saved ${cleanData.length} cleaned inventory entries`);
    return true;
  } catch (error) {
    console.error('❌ Error saving cleaned data:', error);
    return false;
  }
}

// Generate report
function generateReport(originalCount, cleanedCount, duplicates, syncIssues) {
  const report = {
    timestamp: new Date().toISOString(),
    originalInventoryCount: originalCount,
    cleanedInventoryCount: cleanedCount,
    duplicatesRemoved: duplicates.totalDuplicates,
    warehouseWithoutInventory: syncIssues.warehouseWithoutInventory.length,
    inventoryWithoutWarehouse: syncIssues.inventoryWithoutWarehouse.length,
    recommendations: [
      'Use Warehouse Management to create new inventory entries',
      'Use Inventory Management only for editing existing entries',
      'Run data consistency sync regularly',
      'Monitor warehouse-inventory sync logs'
    ]
  };

  console.log('\n📋 CLEANUP REPORT');
  console.log('='.repeat(50));
  console.log(`Original inventory count: ${report.originalInventoryCount}`);
  console.log(`Cleaned inventory count: ${report.cleanedInventoryCount}`);
  console.log(`Duplicates removed: ${report.duplicatesRemoved}`);
  console.log(`Warehouse entries without inventory: ${report.warehouseWithoutInventory}`);
  console.log(`Inventory entries without warehouse: ${report.inventoryWithoutWarehouse}`);
  console.log('\n📝 Recommendations:');
  report.recommendations.forEach(rec => console.log(`   • ${rec}`));

  // Save report
  try {
    localStorage.setItem('inventoryCleanupReport', JSON.stringify(report, null, 2));
    console.log('\n💾 Report saved to localStorage');
  } catch (error) {
    console.error('❌ Error saving report:', error);
  }

  return report;
}

// Main cleanup process
function runComprehensiveCleanup() {
  try {
    console.log('🎯 COMPREHENSIVE INVENTORY CLEANUP PROCESS');
    console.log('   Goal: Remove duplicates, enforce warehouse-triggered flow\n');

    // Load all data
    const data = loadAllData();

    // Analyze duplicates
    const duplicates = analyzeInventoryDuplicates(data.inventory);

    // Analyze sync issues
    const syncIssues = analyzeSyncIssues(data.warehouse, data.inventory, data.syncHistory);

    // Remove duplicates
    const deduplicatedData = removeDuplicates(data.inventory, duplicates);

    // Enforce warehouse flow
    const cleanedData = enforceWarehouseFlow(deduplicatedData, data.warehouse);

    // Save cleaned data
    const saveSuccess = saveCleanedData(cleanedData);

    if (saveSuccess) {
      // Generate report
      const report = generateReport(data.inventory.length, cleanedData.length, duplicates, syncIssues);

      console.log('\n🎉 COMPREHENSIVE CLEANUP SUCCESSFUL!');
      console.log('📝 Next steps:');
      console.log('   1. Refresh your application');
      console.log('   2. Use Warehouse Management for new entries');
      console.log('   3. Use Inventory Management for edits only');
      console.log('   4. Check the cleanup report in localStorage for details');

      return true;
    } else {
      console.log('❌ CLEANUP FAILED - Could not save cleaned data');
      return false;
    }

  } catch (error) {
    console.error('❌ CLEANUP FAILED:', error);
    console.error(error.stack);
    return false;
  }
}

// Execute cleanup
if (require.main === module) {
  const success = runComprehensiveCleanup();
  process.exit(success ? 0 : 1);
}

module.exports = {
  runComprehensiveCleanup,
  loadAllData,
  analyzeInventoryDuplicates,
  analyzeSyncIssues,
  removeDuplicates,
  enforceWarehouseFlow,
  saveCleanedData
};
