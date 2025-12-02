const path = require('path');
const fs = require('fs');
const sqlite3 = require('sqlite3').verbose();

const DB_FILE = path.join(__dirname, 'kepabeanan.db');
const exists = fs.existsSync(DB_FILE);

const db = new sqlite3.Database(DB_FILE);

db.serialize(() => {
  // items table - master data for inventory
  db.run(`
    CREATE TABLE IF NOT EXISTS items (
      item_code TEXT PRIMARY KEY,
      item_name TEXT,
      unit TEXT,
      description TEXT
    )
  `);

  // locations table - optional warehouse locations
  db.run(`
    CREATE TABLE IF NOT EXISTS locations (
      id TEXT PRIMARY KEY,
      name TEXT,
      description TEXT
    )
  `);

  // movements table - extended for inventory management
  db.run(`
    CREATE TABLE IF NOT EXISTS movements (
      id TEXT PRIMARY KEY,
      doc_type TEXT,
      doc_number TEXT,
      doc_date TEXT,
      receipt_number TEXT,
      receipt_date TEXT,
      sender_name TEXT,
      item_code TEXT,
      item_name TEXT,
      qty REAL,
      unit TEXT,
      value_amount REAL,
      value_currency TEXT,
      movement_type TEXT,
      wip_stage TEXT,
      source TEXT,
      note TEXT,
      created_at TEXT,
      updated_at TEXT,
      -- Inventory management fields
      no_dokumen TEXT,
      no_peijinan_bea_cukai TEXT,
      kode_barang TEXT,
      nama_barang TEXT,
      jumlah_masuk REAL DEFAULT 0,
      jumlah_keluar REAL DEFAULT 0,
      jumlah_sisa REAL DEFAULT 0,
      status_barang TEXT,
      tanggal_status TEXT,
      jam_status TEXT,
      pic_status TEXT,
      nomor_dokumen_pendukung TEXT,
      jenis_dokumen_pendukung TEXT,
      area TEXT,
      row_field TEXT,
      rack TEXT,
      lokasi TEXT,
      dimensi TEXT,
      berat REAL DEFAULT 0,
      condition TEXT,
      -- Legacy fields
      warehouseEntryDate TEXT,
      bcInputType TEXT,
      quantity REAL DEFAULT 0,
      location TEXT,
      lot TEXT,
      consignee TEXT,
      shippingStatus TEXT,
      description TEXT,
      customsStatus TEXT,
      relatedDocuments TEXT,
      documentNumber TEXT,
      aju_number TEXT,
      aju_date TEXT,
      golongan TEXT,
      masuk_warehouse_date TEXT,
      event_date TEXT,
      re_export_date TEXT,
      -- TPPB fields
      tppb_number TEXT,
      tppb_date_start TEXT,
      tppb_date_end TEXT,
      manifest_number TEXT,
      manifest_line_no TEXT,
      hs_code TEXT,
      approval_by TEXT,
      approval_date TEXT,
      approval_status TEXT,
      -- Country & destination
      country_of_origin TEXT,
      export_destination TEXT,
      tppb_custodian TEXT,
      tppb_contact TEXT,
      -- Value & condition
      fob_value REAL DEFAULT 0,
      cif_value REAL DEFAULT 0,
      qty_condition_breakdown TEXT,
      inspections TEXT,
      -- Additional fields
      module TEXT,
      moduleType TEXT
    )
  `);

  // Add missing columns if table exists but doesn't have them
  const addColumnIfNotExists = (tableName, columnName, columnDefinition) => {
    db.run(`ALTER TABLE ${tableName} ADD COLUMN ${columnName} ${columnDefinition}`, (err) => {
      if (err && !err.message.includes('duplicate column name')) {
        console.log(`Error adding column ${columnName}:`, err.message);
      }
    });
  };

  // Add new columns to existing movements table
  addColumnIfNotExists('movements', 'updated_at', 'TEXT');
  addColumnIfNotExists('movements', 'no_dokumen', 'TEXT');
  addColumnIfNotExists('movements', 'no_peijinan_bea_cukai', 'TEXT');
  addColumnIfNotExists('movements', 'kode_barang', 'TEXT');
  addColumnIfNotExists('movements', 'nama_barang', 'TEXT');
  addColumnIfNotExists('movements', 'jumlah_masuk', 'REAL DEFAULT 0');
  addColumnIfNotExists('movements', 'jumlah_keluar', 'REAL DEFAULT 0');
  addColumnIfNotExists('movements', 'jumlah_sisa', 'REAL DEFAULT 0');
  addColumnIfNotExists('movements', 'status_barang', 'TEXT');
  addColumnIfNotExists('movements', 'tanggal_status', 'TEXT');
  addColumnIfNotExists('movements', 'jam_status', 'TEXT');
  addColumnIfNotExists('movements', 'pic_status', 'TEXT');
  addColumnIfNotExists('movements', 'nomor_dokumen_pendukung', 'TEXT');
  addColumnIfNotExists('movements', 'jenis_dokumen_pendukung', 'TEXT');
  addColumnIfNotExists('movements', 'area', 'TEXT');
  addColumnIfNotExists('movements', 'row_field', 'TEXT');
  addColumnIfNotExists('movements', 'rack', 'TEXT');
  addColumnIfNotExists('movements', 'dimensi', 'TEXT');
  addColumnIfNotExists('movements', 'berat', 'REAL DEFAULT 0');
  addColumnIfNotExists('movements', 'condition', 'TEXT');
  addColumnIfNotExists('movements', 'tppb_number', 'TEXT');
  addColumnIfNotExists('movements', 'hs_code', 'TEXT');
  addColumnIfNotExists('movements', 'country_of_origin', 'TEXT');
  addColumnIfNotExists('movements', 'fob_value', 'REAL DEFAULT 0');
  addColumnIfNotExists('movements', 'cif_value', 'REAL DEFAULT 0');
  addColumnIfNotExists('movements', 'lokasi', 'TEXT');
  addColumnIfNotExists('movements', 'pemilik', 'TEXT');
  addColumnIfNotExists('movements', 'notes', 'TEXT');

  // stock_opname table
  db.run(`
    CREATE TABLE IF NOT EXISTS stock_opname (
      id TEXT PRIMARY KEY,
      opname_date TEXT,
      item_code TEXT,
      counted_qty REAL,
      unit TEXT,
      note TEXT,
      created_at TEXT
    )
  `);

  // seed some sample items (only if items table empty)
  db.get('SELECT COUNT(1) as c FROM items', (err, row) => {
    if (!err && row && row.c === 0) {
      const stmt = db.prepare('INSERT INTO items (item_code, item_name, unit, description) VALUES (?, ?, ?, ?)');
      stmt.run('ABC-001', 'Bahan X', 'KG', 'Bahan baku X');
      stmt.run('DEF-010', 'Bahan Y', 'PCS', 'Bahan baku Y');
      stmt.finalize();
    }
  });
});

module.exports = db;
