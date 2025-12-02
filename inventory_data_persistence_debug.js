/**
 * Inventory Data Persistence Debug Tool
 * This script helps diagnose and fix inventory data persistence issues
 * Run this in the browser console to check all data storage locations
 */

const inventoryPersistenceDebugger = {
  
  // Check all inventory-related localStorage keys
  checkAllStorageLocations() {
    console.log('🔍 INVENTORY DATA PERSISTENCE DIAGNOSTIC REPORT');
    console.log('=================================================');
    
    const inventoryKeys = [
      'bridgeInventoryData',
      'bridgeInventory', 
      'bridgeUnifiedInventory',
      'bridge_inventory_update',
      'bridgeMutations',
      'bridgePendingSync',
      'bridge_inventory_data_cache',
      'bridgeCustomers',
      'bridgeVendorData',
      'bridgePICList',
      'warehouseData'
    ];
    
    let foundData = false;
    let totalItems = 0;
    
    inventoryKeys.forEach(key => {
      const value = localStorage.getItem(key);
      if (value) {
        try {
          const parsed = JSON.parse(value);
          const itemCount = Array.isArray(parsed) ? parsed.length : 
                           (parsed.consignments ? parsed.consignments.length : 1);
          
          console.log(`📦 ${key}: ${itemCount} items`);
          if (itemCount > 0) {
            foundData = true;
            totalItems += itemCount;
            
            // Show sample data for first 2 items
            if (Array.isArray(parsed) && parsed.length > 0) {
              console.log(`   Sample items:`);
              parsed.slice(0, 2).forEach((item, idx) => {
                console.log(`   ${idx + 1}. ${item.nama_barang || item.item_name || item.keterangan || 'Unknown'} (${item.id || 'no-id'})`);
              });
              if (parsed.length > 2) {
                console.log(`   ... and ${parsed.length - 2} more items`);
              }
            } else if (parsed.consignments && parsed.consignments.length > 0) {
              console.log(`   Sample items:`);
              parsed.consignments.slice(0, 2).forEach((item, idx) => {
                console.log(`   ${idx + 1}. ${item.keterangan || item.consignee || 'Unknown'} (${item.id || 'no-id'})`);
              });
              if (parsed.consignments.length > 2) {
                console.log(`   ... and ${parsed.consignments.length - 2} more items`);
              }
            }
          }
        } catch (error) {
          console.log(`❌ ${key}: Error parsing data - ${error.message}`);
        }
      } else {
        console.log(`✅ ${key}: Empty`);
      }
    });
    
    console.log('=================================================');
    if (foundData) {
      console.log(`⚠️  FOUND DATA: ${totalItems} total items across storage locations`);
      console.log('💡 This explains why data still appears in inventory tables!');
    } else {
      console.log('✅ NO DATA FOUND: All storage locations are clean');
    }
    console.log('');
    
    return {
      foundData,
      totalItems,
      details: inventoryKeys.map(key => {
        const value = localStorage.getItem(key);
        return {
          key,
          hasData: !!value,
          itemCount: value ? (() => {
            try {
              const parsed = JSON.parse(value);
              return Array.isArray(parsed) ? parsed.length : 
                     (parsed.consignments ? parsed.consignments.length : 1);
            } catch {
              return 0;
            }
          })() : 0
        };
      })
    };
  },
  
  // Force clear all inventory data from all locations
  forceClearAllData() {
    console.log('🗑️ STARTING COMPREHENSIVE INVENTORY DATA CLEARING');
    console.log('=================================================');
    
    const inventoryKeys = [
      'bridgeInventoryData',
      'bridgeInventory', 
      'bridgeUnifiedInventory',
      'bridge_inventory_update',
      'bridgeMutations',
      'bridgePendingSync',
      'bridge_inventory_data_cache',
      'bridgeCustomers',
      'bridgeVendorData',
      'bridgePICList',
      'warehouseData'
    ];
    
    let clearedCount = 0;
    
    inventoryKeys.forEach(key => {
      const value = localStorage.getItem(key);
      if (value) {
        console.log(`🗑️ Clearing: ${key}`);
        localStorage.removeItem(key);
        clearedCount++;
      }
    });
    
    // Clear service layer data if available
    try {
      if (window.dataSyncService) {
        console.log('🗑️ Clearing service layer data...');
        window.dataSyncService.setInventoryData([]);
        window.dataSyncService.setCustomerData([]);
        window.dataSyncService.setVendorData([]);
      }
    } catch (error) {
      console.log('⚠️ Could not clear service layer data:', error.message);
    }
    
    // Clear unified inventory service data if available
    try {
      if (window.unifiedInventoryService && window.unifiedInventoryService.clearAllData) {
        console.log('🗑️ Clearing unified inventory service data...');
        window.unifiedInventoryService.clearAllData();
      }
    } catch (error) {
      console.log('⚠️ Could not clear unified inventory service:', error.message);
    }
    
    // Trigger sync events
    try {
      console.log('🔄 Triggering sync events...');
      localStorage.setItem('bridge_inventory_update', JSON.stringify({
        timestamp: new Date().toISOString(),
        action: 'debug_clear',
        count: 0,
        source: 'persistence_debugger'
      }));
      
      window.dispatchEvent(new CustomEvent('inventoryUpdate', {
        detail: { 
          action: 'debug_clear', 
          timestamp: new Date().toISOString(), 
          count: 0,
          source: 'persistence_debugger'
        }
      }));
    } catch (error) {
      console.log('⚠️ Could not trigger sync events:', error.message);
    }
    
    console.log('=================================================');
    console.log(`✅ CLEARED ${clearedCount} localStorage keys`);
    console.log('🔄 Please refresh the page to see the changes');
    console.log('');
    
    // Clean up the debug marker after a delay
    setTimeout(() => {
      localStorage.removeItem('bridge_inventory_update');
      console.log('🧹 Cleaned up debug markers');
    }, 1000);
  },
  
  // Check specific component data loading
  checkComponentDataLoading() {
    console.log('🔍 CHECKING COMPONENT DATA LOADING PATTERNS');
    console.log('============================================');
    
    // Check if components are using different services
    const components = [
      {
        name: 'BRidgeInventoryManagement',
        service: 'dataSyncService + localStorage',
        keys: ['bridgeInventoryData', 'bridgeInventory']
      },
      {
        name: 'BRidgeInventoryManagement-Enhanced', 
        service: 'unifiedInventoryService',
        keys: ['bridgeUnifiedInventory']
      },
      {
        name: 'InventoryManagement',
        service: 'warehouseService',
        keys: ['warehouseData']
      }
    ];
    
    components.forEach(component => {
      console.log(`\n📋 ${component.name}:`);
      console.log(`   Service: ${component.service}`);
      console.log(`   Storage keys: ${component.keys.join(', ')}`);
      
      let hasData = false;
      component.keys.forEach(key => {
        const value = localStorage.getItem(key);
        if (value) {
          try {
            const parsed = JSON.parse(value);
            const count = Array.isArray(parsed) ? parsed.length : 
                         (parsed.consignments ? parsed.consignments.length : 1);
            if (count > 0) {
              console.log(`   ⚠️  HAS DATA: ${count} items in ${key}`);
              hasData = true;
            }
          } catch (error) {
            console.log(`   ❌ Error reading ${key}: ${error.message}`);
          }
        }
      });
      
      if (!hasData) {
        console.log(`   ✅ No data found`);
      }
    });
    
    console.log('\n💡 SOLUTION: Use the forceClearAllData() function to clear all locations');
  }
};

// Make the debugger available globally
window.inventoryPersistenceDebugger = inventoryPersistenceDebugger;

// Log instructions
console.log('🛠️  INVENTORY PERSISTENCE DEBUGGER LOADED');
console.log('==========================================');
console.log('Available commands:');
console.log('• inventoryPersistenceDebugger.checkAllStorageLocations() - Check all data storage');
console.log('• inventoryPersistenceDebugger.forceClearAllData() - Clear all data');
console.log('• inventoryPersistenceDebugger.checkComponentDataLoading() - Check component patterns');
console.log('');
console.log('Use these commands in the browser console to debug data persistence issues.');