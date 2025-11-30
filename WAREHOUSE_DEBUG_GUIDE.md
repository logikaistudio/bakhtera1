# Warehouse Data Sync - Debugging Guide

## 🔍 Langkah-langkah Debugging

### 1. Buka Browser Console
- Press **F12** pada keyboard
- Buka tab **Console**
- Jangan close sampai selesai testing

### 2. Cek localStorage
- Tab **Application** → Storage → Local Storage → http://localhost:3001
- Cari key `warehouseData`
- Jika tidak ada, berarti belum ada data disimpan

### 3. Test: Add New Entry

**Di console, sebelum klik Save, Anda akan melihat:**
```
Form handleSave called with formData: {...}
Consignment prop: null (karena new entry)
```

**Setelah klik Save, di console Anda akan melihat:**
```
Parent handleSave called with data: {...}
selectedConsignment: null
Creating new consignment
Before push - data.consignments length: 1
After push - data.consignments length: 2
Created consignment: {id: "WH-1732...", awbNumber: "...", ...}
Saved data: {consignments: Array(2)}
Triggering refresh
loadData called
Loaded data from service: {consignments: Array(2)}
Set consignments state to: Array(2)
```

### 4. Jika Data Tidak Muncul di Tabel

**Periksa:**
1. Lihat console - apakah ada error?
2. Lihat localStorage `warehouseData` - apakah data ada di sana?
3. Apakah `setConsignments` state berubah? (cek di React DevTools)

### 5. Test: Edit Entry

**Klik row di tabel untuk detail view → Edit**

Di console akan muncul:
```
Form handleSave called with formData: {...updated values...}
Consignment prop: {id: "WH-1732...", ...}
Parent handleSave called with data: {...}
selectedConsignment: {id: "WH-1732...", ...}
Updating consignment with ID: WH-1732...
Update - Found index: 0
Update - Current consignments: ["WH-1732..."]
Updated consignment: {...}
Saved data: {consignments: Array(1)}
Triggering refresh
```

## 🐛 Troubleshooting

### Masalah: "Consignment created tapi tidak muncul di tabel"
**Kemungkinan:**
- [ ] localStorage tidak di-save (cek di Application tab)
- [ ] `setConsignments` tidak di-trigger (cek console apakah ada "Set consignments state")
- [ ] `refreshTrigger` tidak berubah (cek apakah "loadData called" muncul)

**Solusi:**
```javascript
// Hardrefresh di browser: Ctrl+Shift+R (Windows) atau Cmd+Shift+R (Mac)
```

### Masalah: "Edit tapi data tidak berubah"
**Kemungkinan:**
- [ ] Index tidak ketemu (cek console "Found index: -1")
- [ ] Update gagal (cek localStorage apakah berubah)

**Debug:**
```javascript
// Di console, ketik:
localStorage.getItem('warehouseData')
// Copy output dan paste di JSON editor untuk cek struktur
```

## 📝 Expected Console Output untuk Successful Flow

### Create New:
```
✅ Form handleSave called with formData...
✅ Parent handleSave called with data...
✅ Before push - data.consignments length: 1
✅ After push - data.consignments length: 2
✅ Created consignment...
✅ Triggering refresh
✅ loadData called
✅ Set consignments state to: Array(2)
✅ Tabel update dengan entry baru
```

### Edit:
```
✅ Form handleSave called with formData...
✅ Parent handleSave called with data...
✅ Update - Found index: 0
✅ Updated consignment...
✅ Triggering refresh
✅ loadData called
✅ Set consignments state to: Array(1)
✅ Tabel update dengan nilai baru
```

---

**Petunjuk: Copy-paste console output dan share untuk analysis lebih lanjut!**

