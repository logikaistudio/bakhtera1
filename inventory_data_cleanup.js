/**
 * Inventory Data Cleanup Utility
 * Cleans up leftover data in inventory management system
 */

const fs = require('fs');
const path = require('path');

const DATA_FILE = path.join(__dirname, 'local_storage_server', 'data.json');

function cleanupInventoryData() {
    console.log('🧹 Starting inventory data cleanup...');
    
    try {
        // Read current data
        const rawData = fs.readFileSync(DATA_FILE, 'utf8');
        const data = JSON.parse(rawData);
        
        console.log('📊 Current data status:');
        console.log(`- Inventory items: ${data.inventory?.length || 0}`);
        console.log(`- Movements: ${data.movements?.length || 0}`);
        console.log(`- Consignments: ${data.consignments?.length || 0}`);
        
        // Clean up consignments with dispatchedToInventory = false
        const originalConsignments = data.consignments?.length || 0;
        data.consignments = (data.consignments || []).filter(consignment => 
            consignment.dispatchedToInventory !== false
        );
        const cleanedConsignments = data.consignments.length;
        const removedConsignments = originalConsignments - cleanedConsignments;
        
        if (removedConsignments > 0) {
            console.log(`🗑️ Removed ${removedConsignments} undispatched consignments`);
        }
        
        // Clean up movements that have no corresponding inventory
        const originalMovements = data.movements?.length || 0;
        if (data.movements && data.inventory) {
            const inventoryIds = new Set(data.inventory.map(item => item.id));
            data.movements = data.movements.filter(movement => 
                inventoryIds.has(movement.id) || !movement.id
            );
        }
        const cleanedMovements = data.movements?.length || 0;
        const removedMovements = originalMovements - cleanedMovements;
        
        if (removedMovements > 0) {
            console.log(`🗑️ Removed ${removedMovements} orphaned movements`);
        }
        
        // Clean up duplicate quotations
        const originalQuotations = data.quotations?.length || 0;
        const seenQuotationIds = new Set();
        data.quotations = (data.quotations || []).filter(quotation => {
            if (seenQuotationIds.has(quotation.id)) {
                return false; // Skip duplicate
            }
            seenQuotationIds.add(quotation.id);
            return true;
        });
        const cleanedQuotations = data.quotations.length;
        const removedQuotations = originalQuotations - cleanedQuotations;
        
        if (removedQuotations > 0) {
            console.log(`🗑️ Removed ${removedQuotations} duplicate quotations`);
        }
        
        // Clean up duplicate sales orders
        const originalSalesOrders = data.salesOrders?.length || 0;
        const seenSalesOrderIds = new Set();
        data.salesOrders = (data.salesOrders || []).filter(order => {
            if (seenSalesOrderIds.has(order.id)) {
                return false; // Skip duplicate
            }
            seenSalesOrderIds.add(order.id);
            return true;
        });
        const cleanedSalesOrders = data.salesOrders.length;
        const removedSalesOrders = originalSalesOrders - cleanedSalesOrders;
        
        if (removedSalesOrders > 0) {
            console.log(`🗑️ Removed ${removedSalesOrders} duplicate sales orders`);
        }
        
        // Clean up orphaned invoices (without valid sales orders)
        const originalInvoices = data.invoices?.length || 0;
        const validSalesOrderIds = new Set(data.salesOrders?.map(order => order.id) || []);
        data.invoices = (data.invoices || []).filter(invoice => 
            validSalesOrderIds.has(invoice.salesOrderId) || !invoice.salesOrderId
        );
        const cleanedInvoices = data.invoices.length;
        const removedInvoices = originalInvoices - cleanedInvoices;
        
        if (removedInvoices > 0) {
            console.log(`🗑️ Removed ${removedInvoices} orphaned invoices`);
        }
        
        // Reset idempotency keys to prevent conflicts
        data._idempotency = {};
        
        // Save cleaned data
        fs.writeFileSync(DATA_FILE, JSON.stringify(data, null, 2));
        
        console.log('✅ Inventory data cleanup completed successfully!');
        console.log('📊 Final data status:');
        console.log(`- Inventory items: ${data.inventory?.length || 0}`);
        console.log(`- Movements: ${data.movements?.length || 0}`);
        console.log(`- Consignments: ${data.consignments?.length || 0}`);
        console.log(`- Quotations: ${data.quotations?.length || 0}`);
        console.log(`- Sales Orders: ${data.salesOrders?.length || 0}`);
        console.log(`- Invoices: ${data.invoices?.length || 0}`);
        console.log(`- Customers: ${data.customers?.length || 0}`);
        console.log(`- Vendors: ${data.vendors?.length || 0}`);
        
        return {
            success: true,
            removed: {
                consignments: removedConsignments,
                movements: removedMovements,
                quotations: removedQuotations,
                salesOrders: removedSalesOrders,
                invoices: removedInvoices
            },
            final: {
                inventory: data.inventory?.length || 0,
                movements: data.movements?.length || 0,
                consignments: data.consignments?.length || 0,
                quotations: data.quotations?.length || 0,
                salesOrders: data.salesOrders?.length || 0,
                invoices: data.invoices?.length || 0
            }
        };
        
    } catch (error) {
        console.error('❌ Error during cleanup:', error.message);
        return {
            success: false,
            error: error.message
        };
    }
}

// Run cleanup if called directly
if (require.main === module) {
    const result = cleanupInventoryData();
    console.log('\n🎯 Cleanup Summary:', result);
}

module.exports = { cleanupInventoryData };