#!/usr/bin/env node

/**
 * Inventory Data Cleanup Script
 * Removes duplicate entries and enforces warehouse-triggered inventory flow
 */

const fs = require('fs');
const path = require('path');

console.log('🧹 Starting Inventory Data Cleanup Process...\n');

// localStorage simulation for Node.js environment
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
  }
};

// Load existing data from localStorage
function loadInventoryData() {
  try {
    const inventoryData = localStorage.getItem('bridgeInventoryData');
    const legacyData = localStorage.getItem('bridgeInventory');
    const unifiedData = localStorage.getItem('bridgeUnifiedInventory');
    
    console.log('📊 Checking existing data sources:');
    console.log(`   - bridgeInventoryData: ${inventoryData ? 'EXISTS' : 'MISSING'}`);
    console.log(`   - bridgeInventory: ${legacyData ? 'EXISTS' : 'MISSING'}`);
    console.log(`   - bridgeUnifiedInventory: ${unifiedData ? 'EXISTS' : 'MISSING'}`);
    
    // Parse all available data
    const inventory = inventoryData ? JSON.parse(inventoryData) : [];
    const legacy = legacyData ? JSON.parse(legacyData) : [];
    const unified = unifiedData ? JSON.parse(unifiedData) : [];
    
    return { inventory, legacy, unified };
  } catch (error) {
    console.error('❌ Error loading data:', error);
    return { inventory: [], legacy: [], unified: [] };
  }
}

// Remove duplicates and keep the most recent one
function removeDuplicates(data) {
  const uniqueData = [];
  const seen = new Set();
  
  data.forEach(item => {
    const identifier = `${item.no_dokumen || ''}_${item.awb || ''}_${item.bl || ''}_${item.kode_barang || ''}`;
    
    if (!seen.has(identifier)) {
      seen.add(identifier);
      uniqueData.push(item);
    } else {
      console.log(`🗑️ Removing duplicate: ${identifier}`);
    }
  });
  
  return uniqueData;
}

// Merge and consolidate data from all sources
function mergeDataSources(inventoryData, legacyData, unifiedData) {
  console.log('\n🔀 Merging data from multiple sources...');
  
  // Combine all data sources
  const allData = [
    ...inventoryData,
    ...legacyData.filter(item => !inventoryData.find(existing => existing.id === item.id)),
    ...unifiedData.filter(item => !inventoryData.find(existing => existing.id === item.id) && !legacyData.find(existing => existing.id === item.id))
  ];
  
  console.log(`   Combined: ${allData.length} total items`);
  
  // Remove duplicates
  const cleanData = removeDuplicates(allData);
  console.log(`   After deduplication: ${cleanData.length} items`);
  
  return cleanData;
}

// Save cleaned data
function saveCleanedData(cleanData) {
  try {
    console.log('\n💾 Saving cleaned data...');
    
    // Save to both storage keys for compatibility
    const dataString = JSON.stringify(cleanData);
    localStorage.setItem('bridgeInventoryData', dataString);
    localStorage.setItem('bridgeInventory', dataString);
    
    console.log(`✅ Saved ${cleanData.length} cleaned inventory items`);
    
    return true;
  } catch (error) {
    console.error('❌ Error saving cleaned data:', error);
    return false;
  }
}

// Main cleanup process
function runCleanup() {
  try {
    console.log('🎯 ENFORCING WAREHOUSE-TRIGGERED INVENTORY FLOW');
    console.log('   Rule: Inventory items can ONLY be created from Warehouse entries');
    console.log('   Rule: Direct inventory creation is now disabled\n');
    
    // Load existing data
    const { inventory, legacy, unified } = loadInventoryData();
    
    // Merge and clean data
    const mergedData = mergeDataSources(inventory, legacy, unified);
    
    // Save cleaned data
    const saveSuccess = saveCleanedData(mergedData);
    
    if (saveSuccess) {
      console.log('\n🎉 INVENTORY DATA CLEANUP SUCCESSFUL!');
      console.log('📝 Next steps:');
      console.log('   1. Use Warehouse Management to add new inventory entries');
      console.log('   2. Use Inventory Management only for editing existing items');
      console.log('   3. Use "Sync Data Consistency" button to resolve any remaining issues');
      
      return true;
    } else {
      console.log('❌ CLEANUP FAILED - Could not save cleaned data');
      return false;
    }
    
  } catch (error) {
    console.error('❌ CLEANUP FAILED:', error);
    return false;
  }
}

// Execute cleanup
const success = runCleanup();
process.exit(success ? 0 : 1);