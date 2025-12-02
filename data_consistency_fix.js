/**
 * Data Consistency Fix Script
 * Fixes warehouse-inventory synchronization issues
 */

class DataConsistencyFix {
    constructor() {
        this.analysisResults = {
            warehouseItems: [],
            inventoryItems: [],
            inconsistencies: [],
            fixes: []
        };
    }

    // Load and analyze current data
    analyzeData() {
        console.log('🔍 Starting data consistency analysis...');
        
        // Get warehouse data
        const warehouseData = localStorage.getItem('warehouseData');
        const warehouse = warehouseData ? JSON.parse(warehouseData) : { consignments: [] };
        
        // Get inventory data (check both keys)
        const inventoryData1 = localStorage.getItem('bridgeInventoryData');
        const inventoryData2 = localStorage.getItem('bridgeInventory');
        const inventory = inventoryData1 ? JSON.parse(inventoryData1) : 
                         (inventoryData2 ? JSON.parse(inventoryData2) : []);
        
        console.log('📦 Warehouse items:', warehouse.consignments?.length || 0);
        console.log('📋 Inventory items:', Array.isArray(inventory) ? inventory.length : 0);
        
        // Analyze warehouse items with "Inventory/Warehouse" status
        const warehouseInventoryItems = warehouse.consignments?.filter(c => c.status === 'Inventory/Warehouse') || [];
        this.analysisResults.warehouseItems = warehouseInventoryItems;
        
        // Get all inventory items
        this.analysisResults.inventoryItems = Array.isArray(inventory) ? inventory : [];
        
        console.log('🏭 Warehouse items with "Inventory/Warehouse" status:', warehouseInventoryItems.length);
        
        // Find inconsistencies
        this.findInconsistencies();
        
        return this.analysisResults;
    }

    // Find data inconsistencies between warehouse and inventory
    findInconsistencies() {
        const { warehouseItems, inventoryItems } = this.analysisResults;
        
        console.log('🔍 Analyzing inconsistencies...');
        
        warehouseItems.forEach(warehouseItem => {
            console.log(`Checking warehouse item: ${warehouseItem.id} (AWB: ${warehouseItem.awbNumber}, BL: ${warehouseItem.blNumber})`);
            
            // Find matching inventory item
            const matchingInventory = inventoryItems.find(inv => 
                (inv.awb === warehouseItem.awbNumber && inv.bl === warehouseItem.blNumber) ||
                inv.warehouseId === warehouseItem.id
            );
            
            if (matchingInventory) {
                console.log(`✓ Found matching inventory item: ${matchingInventory.id}`);
                
                // Check for data inconsistencies
                const inconsistencies = [];
                
                // Check shipper/consignee mismatch
                if (warehouseItem.shipper !== matchingInventory.pemilik) {
                    inconsistencies.push({
                        field: 'shipper/pemilik',
                        warehouse: warehouseItem.shipper,
                        inventory: matchingInventory.pemilik,
                        type: 'value_mismatch'
                    });
                }
                
                // Check description mismatch
                if (warehouseItem.keterangan !== matchingInventory.nama_barang) {
                    inconsistencies.push({
                        field: 'keterangan/nama_barang',
                        warehouse: warehouseItem.keterangan,
                        inventory: matchingInventory.nama_barang,
                        type: 'value_mismatch'
                    });
                }
                
                // Check missing critical fields in inventory
                const missingFields = [];
                if (!matchingInventory.pemilik) missingFields.push('pemilik');
                if (!matchingInventory.nama_barang) missingFields.push('nama_barang');
                if (!matchingInventory.area) missingFields.push('area');
                if (!matchingInventory.jumlah_masuk) missingFields.push('jumlah_masuk');
                
                if (missingFields.length > 0) {
                    inconsistencies.push({
                        field: 'missing_fields',
                        missingFields,
                        type: 'missing_data'
                    });
                }
                
                this.analysisResults.inconsistencies.push({
                    warehouseId: warehouseItem.id,
                    inventoryId: matchingInventory.id,
                    awb: warehouseItem.awbNumber,
                    bl: warehouseItem.blNumber,
                    inconsistencies
                });
                
            } else {
                console.log(`✗ NO MATCH for warehouse item: ${warehouseItem.id}`);
                this.analysisResults.inconsistencies.push({
                    warehouseId: warehouseItem.id,
                    inventoryId: null,
                    awb: warehouseItem.awbNumber,
                    bl: warehouseItem.blNumber,
                    type: 'missing_inventory_record',
                    severity: 'critical'
                });
            }
        });
        
        console.log('📊 Found inconsistencies:', this.analysisResults.inconsistencies.length);
    }

    // Fix inconsistencies
    fixInconsistencies() {
        console.log('🔧 Starting data consistency fixes...');
        const fixes = [];
        
        this.analysisResults.inconsistencies.forEach(issue => {
            const warehouseItem = this.analysisResults.warehouseItems.find(w => w.id === issue.warehouseId);
            
            if (!warehouseItem) return;
            
            if (issue.type === 'missing_inventory_record') {
                // Create missing inventory record
                const newInventoryItem = this.createInventoryFromWarehouse(warehouseItem);
                this.addInventoryItem(newInventoryItem);
                fixes.push({
                    type: 'created_inventory_record',
                    warehouseId: warehouseItem.id,
                    inventoryId: newInventoryItem.id,
                    description: `Created inventory record for warehouse item ${warehouseItem.id}`
                });
                
            } else if (issue.inventoryId) {
                // Fix existing inventory record
                const updatedItem = this.updateInventoryFromWarehouse(issue.inventoryId, warehouseItem, issue.inconsistencies);
                if (updatedItem) {
                    fixes.push({
                        type: 'updated_inventory_record',
                        warehouseId: warehouseItem.id,
                        inventoryId: issue.inventoryId,
                        description: `Updated inventory record ${issue.inventoryId} with warehouse data`
                    });
                }
            }
        });
        
        this.analysisResults.fixes = fixes;
        console.log('✅ Applied fixes:', fixes.length);
        
        return fixes;
    }

    // Create inventory item from warehouse data
    createInventoryFromWarehouse(warehouseItem) {
        const now = new Date().toISOString();
        
        return {
            id: `INV-${Date.now()}-${Math.random().toString(36).substr(2, 6)}`,
            warehouseId: warehouseItem.id,
            no_dokumen: warehouseItem.noDokumen || `BBR-${new Date().toISOString().slice(0, 10).replace(/-/g, '')}-${Date.now().toString().slice(-4)}`,
            awb: warehouseItem.awbNumber || '',
            bl: warehouseItem.blNumber || '',
            kode_barang: this.extractHSCode(warehouseItem.keterangan),
            nama_barang: this.extractItemName(warehouseItem.keterangan),
            pemilik: warehouseItem.shipper || warehouseItem.consignee || '',
            shipper: warehouseItem.shipper || '',
            hs_code: this.extractHSCode(warehouseItem.keterangan),
            country_of_origin: warehouseItem.asalLokasi || '',
            fob_value: Number(warehouseItem.nilai || 0),
            cif_value: Number(warehouseItem.nilai || 0),
            jumlah_masuk: Number(warehouseItem.quantity?.masuk || 0),
            jumlah_keluar: Number(warehouseItem.quantity?.keluar || 0),
            jumlah_sisa: Number(warehouseItem.quantity?.masuk || 0) - Number(warehouseItem.quantity?.keluar || 0),
            status_barang: this.mapWarehouseStatusToInventory(warehouseItem.status),
            tanggal_status: warehouseItem.tanggalMasuk || new Date().toISOString().slice(0, 10),
            jam_status: warehouseItem.jamMasuk || new Date().toTimeString().slice(0, 5),
            pic_status: 'Auto-System',
            condition: 'baik',
            notes: `Created from warehouse ${warehouseItem.id}`,
            area: this.extractAreaFromLocation(warehouseItem.lokasi),
            row: this.extractRowFromLocation(warehouseItem.lokasi),
            rack: this.extractRackFromLocation(warehouseItem.lokasi),
            dimensi: warehouseItem.dimensi?.masuk || '',
            berat: Number(warehouseItem.berat?.masuk || 0),
            createdAt: now,
            updatedAt: now,
            syncHistory: [{
                type: 'auto_created_from_warehouse',
                timestamp: now,
                warehouseId: warehouseItem.id
            }]
        };
    }

    // Update existing inventory item with warehouse data
    updateInventoryFromWarehouse(inventoryId, warehouseItem, inconsistencies) {
        const inventoryData1 = localStorage.getItem('bridgeInventoryData');
        const inventoryData2 = localStorage.getItem('bridgeInventory');
        const inventory = inventoryData1 ? JSON.parse(inventoryData1) : 
                         (inventoryData2 ? JSON.parse(inventoryData2) : []);
        
        const index = inventory.findIndex(item => item.id === inventoryId);
        if (index === -1) return null;
        
        const updatedItem = { ...inventory[index] };
        const now = new Date().toISOString();
        
        // Apply fixes based on inconsistencies
        inconsistencies.forEach(inconsistency => {
            switch (inconsistency.type) {
                case 'value_mismatch':
                    if (inconsistency.field === 'shipper/pemilik') {
                        updatedItem.pemilik = warehouseItem.shipper || warehouseItem.consignee || '';
                    } else if (inconsistency.field === 'keterangan/nama_barang') {
                        updatedItem.nama_barang = warehouseItem.keterangan || '';
                    }
                    break;
                    
                case 'missing_data':
                    inconsistency.missingFields.forEach(field => {
                        switch (field) {
                            case 'pemilik':
                                updatedItem.pemilik = warehouseItem.shipper || warehouseItem.consignee || '';
                                break;
                            case 'nama_barang':
                                updatedItem.nama_barang = warehouseItem.keterangan || '';
                                break;
                            case 'area':
                                updatedItem.area = this.extractAreaFromLocation(warehouseItem.lokasi);
                                break;
                            case 'jumlah_masuk':
                                updatedItem.jumlah_masuk = Number(warehouseItem.quantity?.masuk || 0);
                                updatedItem.jumlah_sisa = updatedItem.jumlah_masuk - (updatedItem.jumlah_keluar || 0);
                                break;
                        }
                    });
                    break;
            }
        });
        
        updatedItem.updatedAt = now;
        updatedItem.syncHistory = updatedItem.syncHistory || [];
        updatedItem.syncHistory.push({
            type: 'consistency_fix',
            timestamp: now,
            warehouseId: warehouseItem.id,
            fixedFields: inconsistencies.map(i => i.field).filter(Boolean)
        });
        
        // Save updated inventory
        inventory[index] = updatedItem;
        localStorage.setItem('bridgeInventoryData', JSON.stringify(inventory));
        localStorage.setItem('bridgeInventory', JSON.stringify(inventory));
        
        return updatedItem;
    }

    // Add new inventory item
    addInventoryItem(newItem) {
        const inventoryData1 = localStorage.getItem('bridgeInventoryData');
        const inventoryData2 = localStorage.getItem('bridgeInventory');
        const inventory = inventoryData1 ? JSON.parse(inventoryData1) : 
                         (inventoryData2 ? JSON.parse(inventoryData2) : []);
        
        inventory.push(newItem);
        
        localStorage.setItem('bridgeInventoryData', JSON.stringify(inventory));
        localStorage.setItem('bridgeInventory', JSON.stringify(inventory));
        
        console.log('✅ Added new inventory item:', newItem.id);
    }

    // Helper methods
    extractHSCode(keterangan) {
        if (!keterangan) return '';
        const match = keterangan.match(/HS:\s*([0-9.]+)/);
        return match ? match[1] : '';
    }

    extractItemName(keterangan) {
        if (!keterangan) return '';
        const match = keterangan.match(/HS:\s*[0-9.]+\s*-\s*(.+)/);
        return match ? match[1].trim() : keterangan;
    }

    extractAreaFromLocation(lokasi) {
        if (!lokasi) return 'A';
        const match = lokasi.match(/Gudang\s+([A-Z])/i);
        return match ? match[1].toUpperCase() : 'A';
    }

    extractRowFromLocation(lokasi) {
        if (!lokasi) return '01';
        const match = lokasi.match(/Zona\s+(\d+)/i);
        return match ? match[1].padStart(2, '0') : '01';
    }

    extractRackFromLocation(lokasi) {
        if (!lokasi) return '01';
        const match = lokasi.match(/Rack\s+([A-Z]-\d+)/i);
        return match ? match[1] : '01';
    }

    mapWarehouseStatusToInventory(warehouseStatus) {
        const statusMap = {
            'Inventory/Warehouse': 'masuk warehouse',
            'Proses BC': 'event',
            'Selesai BC': 'event',
            'Siap Keluar': 'event',
            'Sudah Keluar': 'penjualan dalam negeri',
            'Exit': 'penjualan dalam negeri'
        };
        return statusMap[warehouseStatus] || 'event';
    }

    // Generate analysis report
    generateReport() {
        const { warehouseItems, inventoryItems, inconsistencies, fixes } = this.analysisResults;
        
        let report = '\n=== DATA CONSISTENCY ANALYSIS REPORT ===\n\n';
        
        report += `📦 Warehouse Items with "Inventory/Warehouse" status: ${warehouseItems.length}\n`;
        report += `📋 Total Inventory Items: ${inventoryItems.length}\n`;
        report += `⚠️ Inconsistencies Found: ${inconsistencies.length}\n`;
        report += `🔧 Fixes Applied: ${fixes.length}\n\n`;
        
        if (inconsistencies.length > 0) {
            report += '=== INCONSISTENCIES DETAILS ===\n\n';
            
            inconsistencies.forEach((issue, index) => {
                report += `${index + 1}. Warehouse ID: ${issue.warehouseId}\n`;
                report += `   AWB: ${issue.awb || 'N/A'}, BL: ${issue.bl || 'N/A'}\n`;
                
                if (issue.type === 'missing_inventory_record') {
                    report += `   ❌ CRITICAL: Missing inventory record\n`;
                } else if (issue.inconsistencies) {
                    issue.inconsistencies.forEach(inconsistency => {
                        if (inconsistency.type === 'value_mismatch') {
                            report += `   ⚠️  ${inconsistency.field} mismatch\n`;
                            report += `      Warehouse: "${inconsistency.warehouse}"\n`;
                            report += `      Inventory: "${inconsistency.inventory}"\n`;
                        } else if (inconsistency.type === 'missing_data') {
                            report += `   ⚠️  Missing fields: ${inconsistency.missingFields.join(', ')}\n`;
                        }
                    });
                }
                report += '\n';
            });
        }
        
        if (fixes.length > 0) {
            report += '=== FIXES APPLIED ===\n\n';
            fixes.forEach((fix, index) => {
                report += `${index + 1}. ${fix.description}\n`;
            });
        }
        
        report += '\n=== RECOMMENDATIONS ===\n\n';
        report += '1. Always sync warehouse data to inventory when status changes to "Inventory/Warehouse"\n';
        report += '2. Implement bidirectional sync to keep data consistent\n';
        report += '3. Add validation to prevent orphaned records\n';
        report += '4. Set up automatic consistency checks\n';
        
        return report;
    }
}

// Export for use in browser console
if (typeof window !== 'undefined') {
    window.DataConsistencyFix = DataConsistencyFix;
}

// For Node.js environment
if (typeof module !== 'undefined' && module.exports) {
    module.exports = DataConsistencyFix;
}