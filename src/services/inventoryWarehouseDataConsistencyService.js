/**
 * Inventory-Warehouse Data Consistency Service
 * 
 * Addresses data synchronization gaps between inventory and data warehouse
 * Ensures consistency for dimensions, quantity, size, and other physical properties
 */

import dataSyncService from './dataSync';
import syncService from './RealTimeSyncService';
import mutationTrackingService from './mutationTrackingService';

const CONSISTENCY_CONFIG_KEY = 'inventoryWarehouseDataConsistencyConfig';

const DEFAULT_CONFIG = {
  enabled: true,
  autoSync: true,
  validateData: true,
  syncMissingFields: true,
  conflictResolution: 'warehouse_wins',
  syncInterval: 30000,
  notifyOnSync: true,
  fieldMapping: {
    warehouseToInventory: {
      'awbNumber': 'awb',
      'blNumber': 'bl',
      'noDokumen': 'no_dokumen',
      'keterangan': 'nama_barang',
      'hsCode': 'kode_barang',
      'quantity.masuk': 'jumlah_masuk',
      'quantity.keluar': 'jumlah_keluar',
      'berat.masuk': 'berat',
      'berat.keluar': 'berat',
      'dimensi.masuk': 'dimensi',
      'dimensi.keluar': 'dimensi',
      'ukuran': 'ukuran',
      'panjang': 'panjang',
      'lebar': 'lebar',
      'tinggi': 'tinggi',
      'volume': 'volume',
      'lokasi': 'area',
      'row': 'row',
      'rack': 'rack',
      'shipper': 'pemilik',
      'tanggalMasuk': 'tanggal_status',
      'jamMasuk': 'jam_status'
    }
  }
};

class InventoryWarehouseDataConsistencyService {
  constructor() {
    this.config = this.loadConfig();
    this.syncInProgress = new Set();
  }

  loadConfig() {
    try {
      const saved = localStorage.getItem(CONSISTENCY_CONFIG_KEY);
      if (saved) {
        return { ...DEFAULT_CONFIG, ...JSON.parse(saved) };
      }
    } catch (error) {
      console.warn('Failed to load consistency config:', error);
    }
    return { ...DEFAULT_CONFIG };
  }

  saveConfig(newConfig) {
    try {
      this.config = { ...this.config, ...newConfig };
      localStorage.setItem(CONSISTENCY_CONFIG_KEY, JSON.stringify(this.config));
      return true;
    } catch (error) {
      console.error('Failed to save consistency config:', error);
      return false;
    }
  }

  /**
   * Validate data consistency between warehouse and inventory
   */
  async validateDataConsistency(warehouseId, inventoryId) {
    try {
      const warehouseData = this.getWarehouseRecord(warehouseId);
      const inventoryData = this.getInventoryRecord(inventoryId);
      
      if (!warehouseData || !inventoryData) {
        throw new Error('Missing warehouse or inventory data');
      }

      const inconsistencies = [];
      const mapping = this.config.fieldMapping.warehouseToInventory;

      // Check each mapped field for consistency
      for (const [warehouseField, inventoryField] of Object.entries(mapping)) {
        const warehouseValue = this.getNestedValue(warehouseData, warehouseField);
        const inventoryValue = this.getNestedValue(inventoryData, inventoryField);
        
        if (warehouseValue !== undefined && inventoryValue !== undefined) {
          const normalizedWarehouse = this.normalizeValue(warehouseValue);
          const normalizedInventory = this.normalizeValue(inventoryValue);
          
          if (normalizedWarehouse !== normalizedInventory) {
            inconsistencies.push({
              field: { warehouse: warehouseField, inventory: inventoryField },
              warehouse: warehouseValue,
              inventory: inventoryValue,
              difference: this.calculateDifference(normalizedWarehouse, normalizedInventory)
            });
          }
        }
      }

      return {
        isConsistent: inconsistencies.length === 0,
        inconsistencies,
        timestamp: new Date().toISOString()
      };
    } catch (error) {
      console.error('Data consistency validation failed:', error);
      return {
        isConsistent: false,
        inconsistencies: [],
        error: error.message,
        timestamp: new Date().toISOString()
      };
    }
  }

  /**
   * Synchronize missing fields between warehouse and inventory
   */
  async syncMissingFields(warehouseId, inventoryId, direction = 'both') {
    const startTime = Date.now();
    
    try {
      const warehouseData = this.getWarehouseRecord(warehouseId);
      const inventoryData = this.getInventoryRecord(inventoryId);
      
      if (!warehouseData || !inventoryData) {
        throw new Error('Missing warehouse or inventory data');
      }

      const syncResults = [];

      // Warehouse to Inventory sync
      if (direction === 'warehouse_to_inventory' || direction === 'both') {
        const warehouseToInventoryFields = this.syncFieldsFromWarehouse(warehouseData, inventoryData);
        if (warehouseToInventoryFields.length > 0) {
          const result = await this.updateInventoryFromWarehouse(inventoryId, warehouseData, warehouseToInventoryFields);
          syncResults.push({ direction: 'warehouse_to_inventory', ...result });
        }
      }

      const processingTime = Date.now() - startTime;
      
      return {
        success: true,
        syncResults,
        processedFields: syncResults.flatMap(r => r.fields || []).length,
        processingTime
      };

    } catch (error) {
      const processingTime = Date.now() - startTime;
      console.error('Missing fields sync failed:', error);
      
      return {
        success: false,
        error: error.message,
        processingTime
      };
    }
  }

  /**
   * Sync fields from warehouse to inventory
   */
  syncFieldsFromWarehouse(warehouseData, inventoryData) {
    const mapping = this.config.fieldMapping.warehouseToInventory;
    const fieldsToSync = [];

    for (const [warehouseField, inventoryField] of Object.entries(mapping)) {
      const warehouseValue = this.getNestedValue(warehouseData, warehouseField);
      
      const inventoryValue = this.getNestedValue(inventoryData, inventoryField);
      const shouldSync = !inventoryValue || inventoryValue === '' || inventoryValue === 0;
      
      // Always sync critical physical properties
      const isCriticalField = ['dimensi', 'berat', 'ukuran', 'panjang', 'lebar', 'tinggi'].includes(inventoryField);
      
      if ((shouldSync || isCriticalField) && warehouseValue !== undefined && warehouseValue !== null) {
        fieldsToSync.push({
          warehouseField,
          inventoryField,
          value: warehouseValue,
          type: this.detectFieldType(warehouseValue)
        });
      }
    }

    return fieldsToSync;
  }

  /**
   * Update inventory record with warehouse data
   */
  async updateInventoryFromWarehouse(inventoryId, warehouseData, fieldsToSync) {
    try {
      const currentInventory = dataSyncService.getInventoryData() || [];
      const inventoryIndex = currentInventory.findIndex(item => item.id === inventoryId);
      
      if (inventoryIndex === -1) {
        throw new Error('Inventory record not found');
      }

      const updatedInventory = { ...currentInventory[inventoryIndex] };
      
      // Apply field updates
      fieldsToSync.forEach(field => {
        this.setNestedValue(updatedInventory, field.inventoryField, field.value);
      });

      // Update metadata
      updatedInventory.lastSyncedFromWarehouse = warehouseData.id;
      updatedInventory.updatedAt = new Date().toISOString();
      updatedInventory.syncHistory = updatedInventory.syncHistory || [];
      updatedInventory.syncHistory.push({
        type: 'consistency_sync',
        timestamp: new Date().toISOString(),
        fields: fieldsToSync.map(f => f.inventoryField)
      });

      // Save updated inventory
      currentInventory[inventoryIndex] = updatedInventory;
      dataSyncService.setInventoryData(currentInventory);

      // Trigger real-time sync
      syncService.queueSyncEvent('inventory', 'update', updatedInventory, inventoryId);

      // Create mutation record for critical changes
      const criticalFields = fieldsToSync.filter(f => 
        ['dimensi', 'berat', 'ukuran', 'panjang', 'lebar', 'tinggi'].includes(f.inventoryField)
      );
      
      if (criticalFields.length > 0) {
        const mutationData = {
          mutationType: 'CONSISTENCY_SYNC',
          awb: updatedInventory.awb,
          bl: updatedInventory.bl,
          itemCode: updatedInventory.kode_barang,
          itemName: updatedInventory.nama_barang,
          quantity: updatedInventory.jumlah_masuk,
          pic: 'Auto-System',
          condition: updatedInventory.condition || 'baik',
          notes: `Data consistency sync from warehouse ${warehouseData.id} - Fields: ${criticalFields.map(f => f.inventoryField).join(', ')}`,
          location: updatedInventory.area
        };

        mutationTrackingService.createMutationWithDashboard(mutationData, true);
      }

      return {
        success: true,
        updatedFields: fieldsToSync.map(f => f.inventoryField),
        data: updatedInventory
      };

    } catch (error) {
      console.error('Failed to update inventory from warehouse:', error);
      throw error;
    }
  }

  /**
   * Get all inconsistent records
   */
  getAllInconsistentRecords() {
    try {
      const warehouseRecords = this.getWarehouseRecords();
      const inventoryRecords = dataSyncService.getInventoryData() || [];
      const inconsistencies = [];

      warehouseRecords.forEach(warehouse => {
        const matchingInventory = inventoryRecords.find(inv => 
          (inv.awb === warehouse.awbNumber && inv.bl === warehouse.blNumber) ||
          inv.warehouseId === warehouse.id
        );

        if (matchingInventory) {
          const validation = this.validateDataConsistency(warehouse.id, matchingInventory.id);
          
          if (!validation.isConsistent) {
            inconsistencies.push({
              warehouseId: warehouse.id,
              inventoryId: matchingInventory.id,
              warehouseAwb: warehouse.awbNumber,
              warehouseBl: warehouse.blNumber,
              inventoryItem: matchingInventory.nama_barang,
              inconsistencies: validation.inconsistencies
            });
          }
        }
      });

      return inconsistencies;
    } catch (error) {
      console.error('Error getting inconsistent records:', error);
      return [];
    }
  }

  /**
   * Batch sync all inconsistent records
   */
  async batchSyncInconsistentRecords() {
    const inconsistentRecords = this.getAllInconsistentRecords();
    const results = [];

    console.log(`Starting batch sync for ${inconsistentRecords.length} inconsistent records`);

    for (const record of inconsistentRecords) {
      try {
        const result = await this.syncMissingFields(record.warehouseId, record.inventoryId, 'both');
        results.push({
          warehouseId: record.warehouseId,
          inventoryId: record.inventoryId,
          ...result
        });

        // Small delay to prevent overwhelming the system
        await new Promise(resolve => setTimeout(resolve, 200));

      } catch (error) {
        console.error('Batch sync error for record:', record.warehouseId, error);
        results.push({
          warehouseId: record.warehouseId,
          inventoryId: record.inventoryId,
          success: false,
          error: error.message
        });
      }
    }

    return results;
  }

  /**
   * Helper methods
   */
  getNestedValue(obj, path) {
    return path.split('.').reduce((current, key) => current && current[key], obj);
  }

  setNestedValue(obj, path, value) {
    const keys = path.split('.');
    const lastKey = keys.pop();
    const target = keys.reduce((current, key) => {
      if (!current[key]) current[key] = {};
      return current[key];
    }, obj);
    target[lastKey] = value;
  }

  normalizeValue(value) {
    if (typeof value === 'string') {
      return value.trim().toLowerCase();
    }
    if (typeof value === 'number') {
      return Math.round(value * 100) / 100;
    }
    return value;
  }

  calculateDifference(val1, val2) {
    if (typeof val1 === 'number' && typeof val2 === 'number') {
      return Math.abs(val1 - val2);
    }
    return val1 !== val2;
  }

  detectFieldType(value) {
    if (typeof value === 'number') return 'number';
    if (typeof value === 'boolean') return 'boolean';
    if (value instanceof Date) return 'date';
    return 'string';
  }

  getWarehouseRecord(warehouseId) {
    const records = this.getWarehouseRecords();
    return records.find(r => r.id === warehouseId);
  }

  getInventoryRecord(inventoryId) {
    const records = dataSyncService.getInventoryData() || [];
    return records.find(r => r.id === inventoryId);
  }

  getWarehouseRecords() {
    try {
      const data = localStorage.getItem('warehouseData');
      return data ? JSON.parse(data).consignments || [] : [];
    } catch (error) {
      console.error('Error getting warehouse records:', error);
      return [];
    }
  }
}

// Export singleton instance
const inventoryWarehouseDataConsistencyService = new InventoryWarehouseDataConsistencyService();

export default inventoryWarehouseDataConsistencyService;

export { InventoryWarehouseDataConsistencyService };