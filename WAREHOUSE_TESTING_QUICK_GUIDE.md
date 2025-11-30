# Quick Testing Guide - Warehouse Form Enhancements

## 🎯 Perubahan Utama (Summary)

### 1️⃣ Label Field
- **Shipper / Penerima**: Autocomplete dropdown dari vendor list
- **Consignee (Uraian Barang)**: Deskripsi/detail barang

### 2️⃣ Waktu (Time Fields)  
Sekarang form memiliki 4 field untuk tracking waktu:
- Tanggal Masuk + **Jam Masuk** (NEW)
- Tanggal Keluar + **Jam Keluar** (NEW)

### 3️⃣ Upload Dokumen
- Accept: PDF, JPEG, PNG
- View, Delete, Download masing-masing file
- Show: Nama, Ukuran, Tanggal Upload

### 4️⃣ Export Data
3 tombol export di header:
- **PDF**: Export filtered data as text
- **CSV**: Export filtered data as spreadsheet
- **Summary**: Export ALL data as report

---

## 🧪 Step-by-Step Testing

### TEST 1: Add Entry dengan Document Upload

1. **Refresh browser** (Ctrl+Shift+R)
2. Navigate ke **Warehouse Management**
3. Click **"Add New Entry"**
4. Isi form:
   ```
   AWB: AWB-001-TEST
   BL: BL-TEST-001
   Shipper: [Cari vendor dari dropdown]
   Consignee: PT Test Company
   Tanggal Masuk: 2024-11-29
   Jam Masuk: 09:30  ← NEW FIELD
   Tanggal Keluar: 2024-12-05
   Jam Keluar: 16:45  ← NEW FIELD
   Quantity Masuk: 100
   Dimensi Masuk: 120x80x60 cm
   Berat Masuk: 150
   ```

5. **Scroll ke Document Manager**
6. Click **"Upload Dokumen"**
7. Pilih file PDF/JPEG/PNG (dari disk)
8. File muncul di list?
   - ✅ Nama, ukuran, tanggal upload muncul?
   - ✅ Ada button "View" dan delete icon?

9. Click **"Save"**
10. ✅ Notif "Consignment berhasil dibuat!"
11. ✅ Data muncul di tabel "Data Umum"

---

### TEST 2: Edit Entry dan Verifikasi Waktu

1. Click pada row di tabel → Detail View muncul
2. Lihat apakah ada **2 card baru**:
   - "📅 Waktu Masuk" (Tanggal + Jam)
   - "📅 Waktu Keluar" (Tanggal + Jam)
3. ✅ Nilai waktu ditampilkan dengan benar?
4. Click **"Edit"**
5. Ubah waktu:
   ```
   Jam Masuk: 10:00
   Jam Keluar: 17:30
   ```
6. Scroll down, tambah dokumen baru
7. Click **"Save"**
8. ✅ Detail view update dengan waktu baru
9. ✅ Dokumen baru ada di list

---

### TEST 3: Export Data

#### A. Export Filtered (CSV)
1. Buka header toolbar
2. Lihat **3 tombol export**:
   - 📄 PDF
   - 📊 CSV
   - 📋 Summary

3. Di search bar, cari: "AWB-001"
4. Click **"📊 CSV"**
5. File download: `warehouse-filtered-2024-11-29.csv`
6. Buka file di Excel/Numbers
7. ✅ Columns: ID, AWB, BL, Shipper, Status, Qty, etc
8. ✅ Hanya data yang cocok dengan pencarian?

#### B. Export Summary (All Data)
1. Clear search bar (atau isi ulang)
2. Click **"📋 Summary"**
3. File download: `warehouse-all-2024-11-29.txt`
4. Buka di text editor
5. ✅ Header dengan timestamp & total records
6. ✅ Semua entries ditampilkan
7. ✅ Format readable (dashes separator)

#### C. Export PDF (as Text)
1. Click **"📄 PDF"**
2. File download: `warehouse-filtered-2024-11-29.txt`
3. Sama seperti CSV tapi in text format
4. ✅ Bisa dibuka di text editor/print

---

## 🔍 Detailed Verification Points

### Shipper / Consignee Labels
- [ ] Form punya 2 field terpisah
- [ ] Shipper adalah Autocomplete (vendor list muncul saat klik)
- [ ] Consignee untuk deskripsi barang
- [ ] Kedua field bisa independen (shipper bisa A, consignee bisa B)

### Time Fields
- [ ] Date picker untuk "Tanggal Masuk" & "Tanggal Keluar"
- [ ] Time picker untuk "Jam Masuk" & "Jam Keluar"
- [ ] Format waktu: HH:MM (24-hour)
- [ ] Waktu tersimpan di localStorage
- [ ] Di detail view, waktu tampil di card "Waktu Masuk" & "Waktu Keluar"

### Document Upload
- [ ] Input accept `.pdf,.jpg,.jpeg,.png` only
- [ ] Multiple upload dalam sekali click
- [ ] File icon berbeda (PDF icon, Image icon)
- [ ] File size di-format (KB, MB)
- [ ] Tanggal upload dalam format ID-ID
- [ ] Click "View" → file dibuka di tab baru
- [ ] Click delete icon → file hilang dari list
- [ ] Reload page → dokumen masih ada (persisted)

### Export
- [ ] Tombol export terlihat di header (3 buah)
- [ ] File download dengan nama pattern: `warehouse-{type}-{date}.{ext}`
- [ ] CSV format: comma-separated, quoted fields
- [ ] PDF/Text format: readable dengan separator
- [ ] Filtered vs All membedakan data
- [ ] Notification muncul setelah export

---

## 🐛 Troubleshooting

### "Document tidak muncul"
1. Buka DevTools → Console
2. Check apakah ada error
3. Periksa localStorage: `Application → Storage → warehouseData`
4. Jika tidak ada, refresh page dan add entry lagi

### "Export tombol tidak ada"
1. Check browser console → error?
2. Refresh page (Ctrl+Shift+R)
3. Scroll ke header section

### "Waktu tidak tersimpan"
1. Pastikan field `jamMasuk` & `jamKeluar` ada di form
2. Cek localStorage struktur:
   ```javascript
   localStorage.getItem('warehouseData')
   // Harus ada: "jamMasuk": "09:30", "jamKeluar": "16:45"
   ```

### "CSV export kosong"
1. Pastikan sudah ada data di tabel
2. Search term mungkin filter semua data
3. Clear search bar dan coba export lagi

---

## 📸 Expected Visual Flow

```
BEFORE (Old Form):
┌─────────────────────────────────┐
│ AWB        │ BL                 │
├─────────────────────────────────┤
│ Consignee (single field)        │
├─────────────────────────────────┤
│ Tgl Masuk  │ Tgl Keluar        │
├─────────────────────────────────┤
│ Quantity/Dimensi/Berat fields  │
├─────────────────────────────────┤
│ Documents (limited)             │
└─────────────────────────────────┘

AFTER (New Form):
┌─────────────────────────────────┐
│ AWB        │ BL                 │
├─────────────────────────────────┤
│ Shipper (Autocomplete) │ Consignee │
├─────────────────────────────────┤
│ Asal BC    │ Asal Lokasi        │
├─────────────────────────────────┤
│ Tgl M │ Jam M │ Tgl K │ Jam K  │  ← NEW TIME FIELDS
├─────────────────────────────────┤
│ Status    │ Lokasi              │
├─────────────────────────────────┤
│ Quantity/Dimensi/Berat fields  │
├─────────────────────────────────┤
│ 📎 Document Manager             │
│  [Upload] [List with actions]   │
├─────────────────────────────────┤
│ [Save] [Cancel]                 │
└─────────────────────────────────┘

HEADER TOOLBAR (New):
[Warehouse Management] [Add Entry] [📄PDF] [📊CSV] [📋Summary]
```

---

## 💡 Tips

1. **Browser DevTools**: Buka F12 → Console untuk debug
2. **localStorage**: Check `Application → Storage` untuk data
3. **File Upload**: Jangan lupa format harus PDF/JPEG/PNG
4. **Export**: Auto-download mungkin popup (allow jika ditanya)
5. **Time Format**: 24-hour format (09:30, bukan 9:30 AM)

---

## ✅ Sign-off Checklist

Setelah testing selesai, centang semua:

- [ ] Shipper & Consignee field berfungsi
- [ ] Jam Masuk & Jam Keluar tersimpan & ditampilkan
- [ ] Document upload menerima file yang benar
- [ ] Document view/delete berfungsi
- [ ] Export PDF/CSV/Summary berfungsi
- [ ] Data persists setelah reload
- [ ] Notifikasi success muncul

---

**Ready to Test? Let's Go! 🚀**

