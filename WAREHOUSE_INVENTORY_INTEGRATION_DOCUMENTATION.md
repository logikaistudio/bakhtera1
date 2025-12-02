# Warehouse-Inventory Integration Documentation

## Overview

This document provides comprehensive documentation for the integrated warehouse and inventory management system in the BRidge platform. The integration enables seamless data synchronization between Warehouse Management and Bridge-Inventory Management modules.

## Table of Contents

1. [Architecture Overview](#architecture-overview)
2. [Data Mapping](#data-mapping)
3. [Status Synchronization](#status-synchronization)
4. [Integration Services](#integration-services)
5. [Configuration](#configuration)
6. [API Reference](#api-reference)
7. [Testing](#testing)
8. [Error Handling](#error-handling)
9. [Best Practices](#best-practices)
10. [Troubleshooting](#troubleshooting)

## Architecture Overview

### System Components

```
┌─────────────────────────────────────────────────────────────────┐
│                    BRidge Platform                              │
├─────────────────────────────────────────────────────────────────┤
│  Warehouse Management     │     Bridge-Inventory Management    │
│  ──────────────────────   │     ───────────────────────────   │
│  • Consignments           │     • Inventory Items              │
│  • Status Tracking        │     • Mutation Tracking            │
│  • Document Management    │     • Status Management            │
│  • Location Management    │     • Location Tracking            │
├─────────────────────────────────────────────────────────────────┤
│              Integration Layer                                  │
│  • enhancedWarehouseInventoryIntegration                        │
│  • warehouseInventoryAutoTrigger                                │
│  • Data Mapping & Synchronization                               │
│  • Real-time Updates                                             │
├─────────────────────────────────────────────────────────────────┤
│              Data Services                                      │
│  • dataSyncService                                               │
│  • syncService                                                   │
│  • mutationTrackingService                                       │
└─────────────────────────────────────────────────────────────────┘
```

### Data Flow

1. **Warehouse → Inventory Sync**: When warehouse status changes, data is automatically mapped and synced to inventory
2. **Inventory → Warehouse Sync**: Bidirectional sync for inventory changes back to warehouse
3. **Real-time Updates**: Automatic synchronization using event-driven architecture
4. **Conflict Resolution**: Intelligent handling of data conflicts

## Data Mapping

### Field Mapping Table

| Warehouse Field | Inventory Field | Type | Description |
|----------------|-----------------|------|-------------|
| `awbNumber` | `awb` | String | Air Waybill number |
| `blNumber` | `bl` | String | Bill of Lading number |
| `noDokumen` | `no_pengajuan` | String | Document submission number |
| `keterangan` | `nama_barang` | String | Item description/name |
| `shipper` | `pemilik` | String | Shipper/Owner information |
| `tanggalMasuk` | `tanggal_status` | Date | Entry date |
| `jamMasuk` | `jam_status` | Time | Entry time |
| `lokasi` | `area` | String | Warehouse location |
| `quantity.masuk` | `jumlah_masuk` | Number | Entry quantity |
| `dimensi.masuk` | `dimensi` | String | Physical dimensions |
| `berat.masuk` | `berat` | Number | Weight in kg |
| `nilai` | `fob_value` | Number | Financial value |
| `kurs` | `currency` | String | Currency code |

### HS Code Extraction

The system automatically extracts HS codes from warehouse descriptions:

```javascript
// Input: "HS: 8517.62.00 - Electronics"
const hsCode = extractHSCode("HS: 8517.62.00 - Electronics");
// Output: "8517.62.00"
```

### Quantity Extraction

Automatic quantity extraction from various warehouse data formats:

```javascript
// Priority order:
1. warehouseData.quantity.masuk
2. warehouseData.berat.masuk  
3. Default: 1
```

## Status Synchronization

### Status Mapping

#### Warehouse Status → Inventory Status

| Warehouse Status | Inventory Status | Trigger |
|------------------|------------------|---------|
| `Baru Masuk` | `event` | New entry |
| `Proses BC` | `event` | Customs processing |
| `Selesai BC` | `event` | Customs completed |
| `Inventory/Warehouse` | `masuk warehouse` | **Primary trigger** |
| `Siap Keluar` | `event` | Ready for exit |
| `Sudah Keluar` | `penjualan dalam negeri` | Domestic sales |
| `Exit` | `re export` | Export |

#### Inventory Status → Warehouse Status

| Inventory Status | Warehouse Status | Action |
|------------------|------------------|---------|
| `masuk warehouse` | `Inventory/Warehouse` | Standard warehouse |
| `event` | `Proses BC` | Processing |
| `mutasi antar tppB` | `Siap Keluar` | Ready for transfer |
| `penjualan dalam negeri` | `Sudah Keluar` | Domestic sales |
| `import` | `Baru Masuk` | New import |
| `re export` | `Exit` | Re-export |

## Integration Services

### Enhanced Warehouse-Inventory Integration Service

#### Key Features

- **Bidirectional Synchronization**: Warehouse ↔ Inventory
- **Data Validation**: Ensures data integrity during sync
- **Conflict Resolution**: Automatic handling of data conflicts
- **Real-time Updates**: Immediate synchronization on changes
- **Error Handling**: Comprehensive error management
- **Logging**: Detailed operation logging for debugging

#### Core Methods

```javascript
// Main synchronization methods
await syncWarehouseToInventory(warehouseData, forceUpdate)
await syncInventoryToWarehouse(inventoryData, forceUpdate)

// Data mapping methods
mapWarehouseToInventory(warehouseData)
mapInventoryToWarehouse(inventoryData)

// Configuration management
getConfig()
saveConfig(newConfig)
setEnabled(enabled)

// Statistics and monitoring
getIntegrationStats()
getIntegrationLogs()
```

### Auto-Trigger Service

The `warehouseInventoryAutoTrigger` service provides:

- **Automatic Status Monitoring**: Watches for status changes
- **Configurable Triggers**: Customize which status changes trigger sync
- **Queue Management**: Prevents duplicate operations
- **Notification System**: User notifications for sync events
- **Retry Logic**: Automatic retry for failed operations

## Configuration

### Integration Configuration

```javascript
const config = {
  enabled: true,                    // Enable/disable integration
  bidirectionalSync: true,          // Enable bidirectional sync
  autoCreateRecords: true,          // Auto-create missing records
  conflictResolution: 'warehouse_wins', // Conflict resolution strategy
  validateData: true,               // Enable data validation
  logOperations: true,              // Enable operation logging
  notifyOnSync: true,               // Show sync notifications
  retryFailedSyncs: true,           // Retry failed syncs
  maxRetries: 3,                    // Maximum retry attempts
  syncInterval: 30000               // Sync interval in ms
};
```

### Field Mappings Configuration

```javascript
const fieldMappings = {
  warehouseToInventory: {
    awbNumber: 'awb',
    blNumber: 'bl',
    noDokumen: 'no_pengajuan',
    keterangan: 'nama_barang',
    // ... more mappings
  },
  statusMapping: {
    warehouseToInventory: {
      'Inventory/Warehouse': 'masuk warehouse',
      // ... more mappings
    }
  }
};
```

### Setting Configuration

```javascript
// Enable/disable integration
enhancedWarehouseInventoryIntegration.setEnabled(true);

// Update configuration
const newConfig = {
  bidirectionalSync: false,
  autoCreateRecords: false
};
enhancedWarehouseInventoryIntegration.saveConfig(newConfig);

// Get current configuration
const config = enhancedWarehouseInventoryIntegration.getConfig();
```

## API Reference

### Integration Service API

#### `syncWarehouseToInventory(warehouseData, forceUpdate = false)`

Synchronizes warehouse data to inventory format.

**Parameters:**
- `warehouseData` (Object): Warehouse consignment data
- `forceUpdate` (Boolean): Force update existing records

**Returns:**
```javascript
{
  success: true|false,
  inventoryId: "INV-123...",
  action: "created"|"updated",
  data: { /* inventory data */ },
  message: "Success message",
  error: "Error message if failed"
}
```

**Example:**
```javascript
const warehouseData = {
  id: "WH-001",
  awbNumber: "AWB-TEST-001",
  blNumber: "BL-TEST-001",
  status: "Inventory/Warehouse",
  // ... other fields
};

const result = await enhancedWarehouseInventoryIntegration.syncWarehouseToInventory(warehouseData);
console.log(result);
```

#### `mapWarehouseToInventory(warehouseData)`

Maps warehouse data to inventory format without creating records.

**Parameters:**
- `warehouseData` (Object): Warehouse consignment data

**Returns:**
- `Object|null`: Mapped inventory data or null if mapping fails

#### `checkExistingRecords(warehouseData, inventoryData)`

Checks for existing records to prevent duplicates.

**Returns:**
```javascript
{
  inventory: { /* existing inventory record */ },
  warehouse: { /* existing warehouse record */ },
  hasConflict: true|false
}
```

### Event System

The integration fires custom events for external systems:

```javascript
// Listen for integration events
window.addEventListener('warehouseDataChanged', (event) => {
  console.log('Warehouse data changed:', event.detail);
});

// Listen for inventory changes
window.addEventListener('inventoryDataChanged', (event) => {
  console.log('Inventory data changed:', event.detail);
});
```

## Testing

### Test Suite

Run the comprehensive test suite:

```javascript
import { WarehouseInventoryIntegrationTest } from './test_warehouse_inventory_integration';

const tester = new WarehouseInventoryIntegrationTest();
const results = await tester.runAllTests();
console.log('Test Results:', results);
```

### Test Categories

1. **Data Mapping Tests**
   - Field mapping validation
   - HS code extraction
   - Status mapping
   - Data validation

2. **Synchronization Tests**
   - Create operations
   - Update operations
   - Duplicate handling
   - Error scenarios

3. **Configuration Tests**
   - Enable/disable functionality
   - Configuration persistence
   - Settings validation

4. **Edge Cases Tests**
   - Null/undefined data
   - Empty objects
   - Special characters
   - Large datasets

### Manual Testing

For manual testing, add the test button to any page:

```html
<!-- The test suite automatically adds a test button in browser environment -->
<!-- Or manually trigger tests -->
<script>
  // Run tests in browser console
  const tester = new WarehouseInventoryIntegrationTest();
  tester.runAllTests();
</script>
```

## Error Handling

### Error Types

1. **Validation Errors**: Invalid or missing required data
2. **Sync Errors**: Failures during synchronization
3. **Network Errors**: Issues with data persistence
4. **Conflict Errors**: Data conflicts between systems

### Error Handling Strategy

```javascript
try {
  const result = await syncWarehouseToInventory(warehouseData);
  
  if (!result.success) {
    // Handle sync failure
    console.error('Sync failed:', result.error);
    
    // Retry logic
    if (result.retryable) {
      // Retry after delay
      setTimeout(() => {
        syncWarehouseToInventory(warehouseData, true);
      }, 5000);
    }
  }
} catch (error) {
  // Handle unexpected errors
  console.error('Unexpected error:', error);
}
```

### Logging and Monitoring

The system provides comprehensive logging:

```javascript
// Enable detailed logging
const config = enhancedWarehouseInventoryIntegration.getConfig();
config.logOperations = true;
enhancedWarehouseInventoryIntegration.saveConfig(config);

// View integration logs
const logs = enhancedWarehouseInventoryIntegration.getIntegrationLogs();
console.log('Integration History:', logs);

// Get statistics
const stats = enhancedWarehouseInventoryIntegration.getIntegrationStats();
console.log('Sync Statistics:', stats);
```

## Best Practices

### 1. Data Validation

Always validate data before synchronization:

```javascript
// Validate required fields
function validateWarehouseData(data) {
  const required = ['awbNumber', 'blNumber', 'status'];
  const missing = required.filter(field => !data[field]);
  
  if (missing.length > 0) {
    throw new Error(`Missing required fields: ${missing.join(', ')}`);
  }
  
  return true;
}

// Validate before sync
try {
  validateWarehouseData(warehouseData);
  const result = await syncWarehouseToInventory(warehouseData);
} catch (error) {
  console.error('Validation failed:', error);
}
```

### 2. Conflict Resolution

Implement proper conflict resolution:

```javascript
// Check for conflicts before sync
const existing = await checkExistingRecords(warehouseData);

if (existing.hasConflict) {
  // Implement conflict resolution strategy
  const resolution = await resolveConflict(existing);
  
  if (resolution === 'force_update') {
    const result = await syncWarehouseToInventory(warehouseData, true);
  } else if (resolution === 'skip') {
    console.log('Sync skipped due to conflict');
  }
}
```

### 3. Performance Optimization

- **Batch Operations**: Use bulk sync for multiple records
- **Lazy Loading**: Load data only when needed
- **Caching**: Cache frequently accessed data
- **Debouncing**: Prevent excessive sync operations

```javascript
// Bulk synchronization
const operations = warehouseDataList.map(data => ({
  type: 'warehouse_to_inventory',
  data: data,
  forceUpdate: false
}));

const results = await enhancedWarehouseInventoryIntegration.bulkIntegration(operations);
```

### 4. Error Recovery

Implement proper error recovery mechanisms:

```javascript
class IntegrationErrorHandler {
  static async handleSyncError(error, warehouseData) {
    // Log error
    console.error('Sync error:', error);
    
    // Determine if retryable
    if (this.isRetryableError(error)) {
      // Exponential backoff retry
      for (let i = 0; i < 3; i++) {
        await new Promise(resolve => setTimeout(resolve, Math.pow(2, i) * 1000));
        
        try {
          const result = await syncWarehouseToInventory(warehouseData, true);
          if (result.success) {
            console.log('Retry successful');
            return result;
          }
        } catch (retryError) {
          console.log(`Retry ${i + 1} failed:`, retryError);
        }
      }
    }
    
    // Fallback: Manual intervention required
    await this.queueForManualReview(warehouseData, error);
  }
  
  static isRetryableError(error) {
    const retryableErrors = ['network', 'timeout', 'temporary'];
    return retryableErrors.some(type => error.message.toLowerCase().includes(type));
  }
}
```

## Troubleshooting

### Common Issues

#### 1. Sync Not Triggering

**Symptoms:**
- Warehouse status changes but inventory not updated
- No error messages

**Solutions:**
- Check if integration is enabled: `enhancedWarehouseInventoryIntegration.getConfig().enabled`
- Verify status is in trigger list
- Check browser console for errors
- Validate warehouse data format

#### 2. Data Mapping Issues

**Symptoms:**
- Incorrect field values in inventory
- Missing data after sync

**Solutions:**
- Verify field mappings in configuration
- Check data types (String, Number, Date)
- Validate HS code extraction
- Ensure required fields are present

#### 3. Duplicate Records

**Symptoms:**
- Multiple inventory records for same warehouse item
- Conflicts during sync

**Solutions:**
- Implement proper conflict resolution
- Use AWB/BL combination for matching
- Enable duplicate checking: `checkExistingRecords()`
- Use force update sparingly

#### 4. Performance Issues

**Symptoms:**
- Slow sync operations
- Browser freezing during bulk operations

**Solutions:**
- Implement batch processing
- Add delays between operations
- Use pagination for large datasets
- Optimize data structures

### Debug Mode

Enable debug mode for detailed logging:

```javascript
// Enable debug logging
localStorage.setItem('warehouseInventoryDebug', 'true');

// Check debug status
const isDebug = localStorage.getItem('warehouseInventoryDebug') === 'true';

if (isDebug) {
  console.log('Debug mode enabled');
  // Additional debug logging will be active
}
```

### Diagnostic Tools

```javascript
// Run diagnostic check
const diagnostic = {
  config: enhancedWarehouseInventoryIntegration.getConfig(),
  stats: enhancedWarehouseInventoryIntegration.getIntegrationStats(),
  logs: enhancedWarehouseInventoryIntegration.getIntegrationLogs(),
  warehouseData: JSON.parse(localStorage.getItem('warehouseData') || '{}'),
  inventoryData: dataSyncService.getInventoryData()
};

console.log('System Diagnostic:', diagnostic);
```

## Conclusion

The warehouse-inventory integration system provides a robust, scalable solution for synchronizing data between warehouse operations and inventory management. With comprehensive testing, error handling, and documentation, the system ensures reliable data flow and maintains data integrity across the BRidge platform.

For additional support or questions, refer to the test suite examples and integration statistics for troubleshooting specific issues.