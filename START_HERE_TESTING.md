# ⚡ Quick Start - Testing Warehouse Enhancements

## 🚀 Mulai Testing (5 Menit)

### Step 1: Refresh Browser
```
Press: Ctrl+Shift+R (atau Cmd+Shift+R di Mac)
```

### Step 2: Buka Warehouse Management
- Menu BRIDGE → Warehouse
- Tunggu tabel load

### Step 3: Test #1 - Tambah Entry dengan Waktu & Dokumen

```javascript
Isi form dengan:
AWB: TEST-001
BL: TEST-BL-001
Shipper: [Pilih dari dropdown]
Consignee: PT Test
Tanggal Masuk: 2024-11-29
Jam Masuk: 09:30          ← NEW FIELD
Tanggal Keluar: 2024-12-05
Jam Keluar: 16:45         ← NEW FIELD
Status: Baru Masuk
Lokasi: Warehouse A
Quantity Masuk: 100
Berat Masuk: 150

Scroll ke "Document Manager"
Click "Upload Dokumen"
Pilih file PDF atau JPG dari disk
File muncul di list? ✅
```

Click **SAVE** → Notification "Consignment berhasil dibuat!"

### Step 4: Test #2 - Lihat Data di Tabel

```
Tabel "Data Umum" harus menampilkan:
✅ Row baru dengan ID
✅ Shipper column
✅ Status
✅ Durasi warehouse (diitung otomatis)
```

### Step 5: Test #3 - Edit & Lihat Detail

```
Click row di tabel → Detail Dialog

Di detail view cek:
✅ Card "📅 Waktu Masuk" - tampil tanggal + jam
✅ Card "📅 Waktu Keluar" - tampil tanggal + jam
✅ Dokumen di bawah

Click "Edit" → Form buka lagi
Ubah: Jam Masuk ke 10:00
Click "Save"

Kembali ke detail → Waktu update ✅
```

### Step 6: Test #4 - Export Data

```
Di header toolbar cari 3 tombol:
[📄 PDF]  [📊 CSV]  [📋 Summary]

Click "📊 CSV" → File download: warehouse-filtered-{date}.csv
  Buka di Excel → Columns muncul ✅

Click "📋 Summary" → File download: warehouse-all-{date}.txt
  Buka di notepad → Data muncul ✅
```

---

## ✅ Checklist Sukses

Setelah testing, centang semua:

```
Form Edit:
  ☐ Label "Shipper / Penerima" ada (autocomplete)
  ☐ Label "Consignee (Uraian Barang)" ada
  ☐ Field "Jam Masuk" ada (time picker)
  ☐ Field "Jam Keluar" ada (time picker)
  ☐ Document upload section ada
  
Data Persisten:
  ☐ Entry disimpan setelah Save
  ☐ Reload page → Data masih ada
  
Detail View:
  ☐ "Waktu Masuk" card dengan jam
  ☐ "Waktu Keluar" card dengan jam
  ☐ Dokumen list muncul
  
Export:
  ☐ CSV download dengan data
  ☐ Summary download dengan semua data
  ☐ File bisa dibuka di Excel/Notepad
```

---

## 🎯 Expected Results

| Fitur | Before | After |
|-------|--------|-------|
| Shipper | String field | Autocomplete |
| Consignee | Mixed purpose | Clear label (Barang) |
| Waktu | Hanya tanggal | Tanggal + Jam |
| Document | Minimal | Upload enabled |
| Export | Tidak ada | 3 format (PDF/CSV/Summary) |

---

## 🐛 Jika Ada Masalah

### "Form tidak update"
```
1. Buka DevTools: F12 → Console
2. Cek untuk error messages
3. Reload: Ctrl+Shift+R
```

### "Dokumen tidak muncul setelah upload"
```
1. Check localStorage: Application → Storage → warehouseData
2. Pastikan file format: PDF/JPEG/PNG (bukan format lain)
3. Max file size: Browser default (usually 100MB+)
```

### "Export tombol tidak ada"
```
1. Scroll ke header paling atas
2. Harus terlihat: [📄 PDF] [📊 CSV] [📋 Summary]
3. Jika tidak, refresh browser
```

### "CSV file kosong"
```
1. Pastikan ada data di tabel
2. Clear search bar (jangan filter)
3. Coba "📋 Summary" untuk export semua data
```

---

## 💡 Tips

- **Time format**: 24-hour (09:30 bukan 9:30 AM)
- **File upload**: Drag-drop atau click select
- **Multiple files**: Bisa upload PDF + JPEG bersamaan
- **Export**: Auto-download (allow popup jika ditanya)
- **CSV**: Bisa dibuka di Excel, Google Sheets, LibreOffice
- **Summary**: Untuk send ke manager/audit

---

## 📞 Need Help?

Dokumentasi lengkap:
- `WAREHOUSE_ENHANCEMENT_SUMMARY_ID.md` - Ringkasan bahasa Indonesia
- `WAREHOUSE_TESTING_QUICK_GUIDE.md` - Detail testing steps
- `WAREHOUSE_FORM_ENHANCEMENT_REPORT.md` - Technical details

---

**Done! Happy Testing 🎉**

Hasil testing sudah siap di production?  
Share console output jika ada issue!

