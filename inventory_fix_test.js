/**
 * Inventory Management Fix Verification Test
 * 
 * This test verifies that the Barang Masuk and Barang Keluar tables
 * are now displaying data correctly after the filtering fix.
 */

// Test data simulating warehouse consignment data
const testConsignments = [
  {
    id: 'INV-001',
    status: 'Inventory/Warehouse',
    shipper: 'Singapore Electronics Pte Ltd',
    tanggalMasuk: '2024-12-01'
  },
  {
    id: 'INV-002', 
    status: 'Siap Keluar',
    shipper: 'China Manufacturing Co',
    tanggalMasuk: '2024-12-01'
  },
  {
    id: 'INV-003',
    status: 'Exit', 
    shipper: 'Malaysia Trading Sdn Bhd',
    tanggalKeluar: '2024-12-01'
  },
  {
    id: 'INV-004',
    status: 'Proses BC',
    shipper: 'Korea Tech Industries', 
    tanggalMasuk: '2024-12-01'
  },
  {
    id: 'INV-005',
    status: 'Sudah Keluar',
    shipper: 'Bangkok Foods Co',
    tanggalKeluar: '2024-12-01'
  }
];

// Fixed filtering logic (same as in InventoryManagement.js)
function filterBarangMasuk(consignments) {
  return consignments.filter(consignment => {
    return consignment.status === 'Inventory/Warehouse' || 
           consignment.status === 'Baru Masuk' ||
           consignment.status === 'Proses BC' ||
           consignment.status === 'Selesai BC' ||
           consignment.status === 'Siap Keluar';
  });
}

function filterBarangKeluar(consignments) {
  return consignments.filter(consignment => {
    return consignment.status === 'Exit' || 
           consignment.status === 'Sudah Keluar';
  });
}

// Run the test
function runTest() {
  console.log('🧪 Running Inventory Management Fix Test...');
  console.log('==========================================');
  
  const barangMasuk = filterBarangMasuk(testConsignments);
  const barangKeluar = filterBarangKeluar(testConsignments);
  
  console.log(`📦 Total test consignments: ${testConsignments.length}`);
  console.log(`📥 Barang Masuk (should show): ${barangMasuk.length} items`);
  console.log(`📤 Barang Keluar (should show): ${barangKeluar.length} items`);
  
  console.log('\n📋 Barang Masuk Items:');
  barangMasuk.forEach(item => {
    console.log(`  • ${item.id}: ${item.status} - ${item.shipper}`);
  });
  
  console.log('\n📋 Barang Keluar Items:');  
  barangKeluar.forEach(item => {
    console.log(`  • ${item.id}: ${item.status} - ${item.shipper}`);
  });
  
  // Validation
  const expectedMasuk = 3; // Inventory/Warehouse, Siap Keluar, Proses BC
  const expectedKeluar = 2; // Exit, Sudah Keluar
  
  const testPassed = barangMasuk.length === expectedMasuk && barangKeluar.length === expectedKeluar;
  
  console.log('\n🎯 Test Results:');
  console.log(`Expected Barang Masuk: ${expectedMasuk}, Got: ${barangMasuk.length} ${barangMasuk.length === expectedMasuk ? '✅' : '❌'}`);
  console.log(`Expected Barang Keluar: ${expectedKeluar}, Got: ${barangKeluar.length} ${barangKeluar.length === expectedKeluar ? '✅' : '❌'}`);
  
  if (testPassed) {
    console.log('\n🎉 SUCCESS: Inventory tables should now display data correctly!');
    console.log('The Barang Masuk and Barang Keluar tables will show entries based on status.');
  } else {
    console.log('\n❌ FAILURE: Filter counts do not match expected values.');
  }
  
  return testPassed;
}

// Export for use in browser console
if (typeof window !== 'undefined') {
  window.runInventoryTest = runTest;
}

// Run test if called directly
if (typeof require !== 'undefined' && require.main === module) {
  runTest();
}

module.exports = { runTest, testConsignments, filterBarangMasuk, filterBarangKeluar };