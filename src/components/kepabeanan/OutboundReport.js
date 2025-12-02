import React, { useState, useEffect, useCallback } from 'react';
import {
  Box,
  Paper,
  Button,
  TextField,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Typography,
  Grid,
  Card,
  CardContent,
  Alert,
  CircularProgress,
  Chip,
} from '@mui/material';
import {
  Download as DownloadIcon,
  Search as SearchIcon,
  FilterList as FilterIcon,
  Output as OutputIcon,
  Description as DocIcon,
  TrendingDown as TrendingDownIcon,
  PictureAsPdf as PdfIcon,
  Sync as SyncIcon,
} from '@mui/icons-material';
import jsPDF from 'jspdf';
import 'jspdf-autotable';
import BRidgeKepabeananLayout, { kepabeananModernStyles } from '../BRidgeKepabeananLayout';
import { fetchOutbound } from '../../services/kepabeananService';

export default function OutboundReport() {
  const [filters, setFilters] = useState({ startDate: '', endDate: '', item: '' });
  const [rows, setRows] = useState([]);
  const [loading, setLoading] = useState(false);
  const [summary, setSummary] = useState(null);
  const [dataSource, setDataSource] = useState('api'); // 'api' or 'bridge'

  // Load data from Bridge inventory and Warehouse (localStorage fallback)
  const loadFromBridgeInventory = useCallback(() => {
    try {
      const bridgeData = localStorage.getItem('bridgeInventoryData') || localStorage.getItem('bridgeInventory');
      const warehouseRaw = localStorage.getItem('warehouseData');
      
      // Parse warehouse data for cross-reference
      let warehouseMap = {};
      if (warehouseRaw) {
        try {
          const warehouseData = JSON.parse(warehouseRaw);
          const consignments = warehouseData.consignments || [];
          consignments.forEach(wh => {
            // Index by id, awbNumber, and blNumber for quick lookup
            if (wh.id) warehouseMap[wh.id] = wh;
            if (wh.awbNumber) warehouseMap[`awb_${wh.awbNumber}`] = wh;
            if (wh.blNumber) warehouseMap[`bl_${wh.blNumber}`] = wh;
          });
        } catch (e) {
          console.warn('Failed to parse warehouse data:', e);
        }
      }
      
      // Helper to find matching warehouse entry
      const findWarehouseEntry = (item) => {
        if (item.warehouseId && warehouseMap[item.warehouseId]) {
          return warehouseMap[item.warehouseId];
        }
        if (item.awb && warehouseMap[`awb_${item.awb}`]) {
          return warehouseMap[`awb_${item.awb}`];
        }
        if (item.bl && warehouseMap[`bl_${item.bl}`]) {
          return warehouseMap[`bl_${item.bl}`];
        }
        return null;
      };
      
      if (bridgeData) {
        const inventory = JSON.parse(bridgeData);
        // Filter for outbound items (items with jumlah_keluar > 0 or Exit/Event status)
        const outboundItems = inventory.filter(item => {
          const hasOutbound = (item.jumlah_keluar && item.jumlah_keluar > 0) ||
                             item.status_barang?.toLowerCase() === 're export' ||
                             item.status_barang?.toLowerCase() === 'exit' ||
                             item.status_barang?.toLowerCase() === 'penjualan dalam negeri' ||
                             item.movement_type === 'OUT' ||
                             item.mutationHistory?.some(m => m.jenis === 'Exit' || m.jenis === 'Event');
          // Apply date filter if set
          if (filters.startDate && item.tanggal_status) {
            if (new Date(item.tanggal_status) < new Date(filters.startDate)) return false;
          }
          if (filters.endDate && item.tanggal_status) {
            if (new Date(item.tanggal_status) > new Date(filters.endDate)) return false;
          }
          // Apply item filter
          if (filters.item) {
            const searchLower = filters.item.toLowerCase();
            const namaBarang = item.nama_barang || item.namaBarang || '';
            if (!item.kode_barang?.toLowerCase().includes(searchLower) &&
                !namaBarang.toLowerCase().includes(searchLower)) return false;
          }
          return hasOutbound;
        });
        
        // Map to report format with warehouse data enrichment
        const mappedRows = outboundItems.map((item, idx) => {
          // Find matching warehouse entry for enrichment
          const whEntry = findWarehouseEntry(item);
          
          return {
            no: idx + 1,
            // Priority: inventory jenisDokumenPabean -> warehouse jenisDokumenPabean -> inventory bcInputType -> fallback
            doc_type: item.jenisDokumenPabean || whEntry?.jenisDokumenPabean || item.bcInputType || 'BRIDGE-OUT',
            // Priority: inventory noPabean -> warehouse noPabean -> inventory no_dokumen
            doc_number: item.noPabean || whEntry?.noPabean || item.no_dokumen || '-',
            doc_date: item.tanggal_status || whEntry?.tanggalKeluar || '-',
            receipt_number: item.awb || item.bl || whEntry?.awbNumber || whEntry?.blNumber || '-',
            receipt_date: item.tanggal_status || '-',
            // Priority: inventory pemilik -> warehouse consignee/destinasi (NOT shipper for outbound)
            recipient_name: item.pemilik || item.destinasi || whEntry?.consignee || whEntry?.tujuanLokasi || '-',
            item_code: item.kode_barang || '-',
            // Priority: inventory nama_barang -> inventory namaBarang -> warehouse namaBarang -> keterangan
            item_name: item.nama_barang || item.namaBarang || whEntry?.namaBarang || whEntry?.keterangan || '-',
            qty: Number(item.jumlah_keluar) || 0,
            unit: item.unit || item.satuan || 'PCS',
            value_amount: item.cif_value || item.fob_value || (whEntry?.nilai ? Number(whEntry.nilai) : 0) || 0,
            value_currency: whEntry?.kurs || 'IDR',
          };
        });
        
        // Calculate summary
        const totalQtyOut = mappedRows.reduce((sum, r) => sum + (r.qty || 0), 0);
        
        setRows(mappedRows);
        setSummary({
          totalRows: mappedRows.length,
          totalQtyOut
        });
        setDataSource('bridge');
        return true;
      }
    } catch (e) {
      console.warn('Failed to load from Bridge inventory:', e);
    }
    return false;
  }, [filters]);

  // Handle search with API fallback to localStorage
  const handleSearch = useCallback(async () => {
    setLoading(true);
    try {
      const resp = await fetchOutbound(filters);
      if (resp.rows && resp.rows.length > 0) {
        setRows(resp.rows);
        setSummary(resp.summary || null);
        setDataSource('api');
      } else {
        // Fallback to Bridge inventory data
        const loaded = loadFromBridgeInventory();
        if (!loaded) {
          setRows([]);
          setSummary(null);
        }
      }
    } catch (err) {
      console.warn('API fetch failed, using Bridge inventory:', err);
      // Fallback to Bridge inventory data
      const loaded = loadFromBridgeInventory();
      if (!loaded) {
        setRows([]);
        setSummary(null);
      }
    } finally {
      setLoading(false);
    }
  }, [filters, loadFromBridgeInventory]);

  // Initial load
  useEffect(() => {
    const now = new Date();
    const prior = new Date(now);
    prior.setDate(prior.getDate() - 30);
    setFilters((f) => ({ ...f, startDate: prior.toISOString().slice(0, 10), endDate: now.toISOString().slice(0, 10) }));
  }, []);

  // Load data when filters change or on mount
  useEffect(() => {
    if (filters.startDate && filters.endDate) {
      handleSearch();
    }
    // eslint-disable-next-line
  }, []);

  // Listen for Bridge inventory updates
  useEffect(() => {
    const handleInventoryUpdate = () => {
      console.log('📊 OutboundReport: Bridge inventory updated, refreshing...');
      loadFromBridgeInventory();
    };

    const handleStorageChange = (event) => {
      if (event.key === 'bridgeInventoryData' || event.key === 'bridgeInventory') {
        console.log('📊 OutboundReport: Storage changed, refreshing...');
        loadFromBridgeInventory();
      }
    };

    window.addEventListener('inventoryUpdate', handleInventoryUpdate);
    window.addEventListener('warehouseInventorySync', handleInventoryUpdate);
    window.addEventListener('storage', handleStorageChange);

    return () => {
      window.removeEventListener('inventoryUpdate', handleInventoryUpdate);
      window.removeEventListener('warehouseInventorySync', handleInventoryUpdate);
      window.removeEventListener('storage', handleStorageChange);
    };
  }, [loadFromBridgeInventory]);

  function exportPDF() {
    if (!rows || rows.length === 0) return;
    const doc = new jsPDF('landscape');
    
    // Title
    doc.setFontSize(16);
    doc.setTextColor(25, 118, 210);
    doc.text('Laporan Pengeluaran Barang', 14, 16);
    
    doc.setFontSize(10);
    doc.setTextColor(100);
    doc.text(`Periode: ${filters.startDate} s/d ${filters.endDate}`, 14, 24);
    doc.text(`Generated: ${new Date().toLocaleString()}`, 14, 30);

    const head = [['No', 'Jenis Dok', 'Nomor', 'Tanggal', 'Bukti Keluar', 'Tgl Keluar', 'Penerima', 'Kode', 'Nama Barang', 'Jumlah', 'Satuan', 'Nilai', 'Currency']];
    const body = rows.map((r, idx) => [
      idx + 1,
      r.doc_type || '-',
      r.doc_number || '-',
      r.doc_date || '-',
      r.receipt_number || '-',
      r.receipt_date || '-',
      r.recipient_name || '-',
      r.item_code || '-',
      r.item_name || '-',
      (r.qty || 0).toLocaleString(),
      r.unit || '-',
      r.value_amount ? r.value_amount.toLocaleString() : '-',
      r.value_currency || '-'
    ]);

    doc.autoTable({
      head,
      body,
      startY: 36,
      theme: 'grid',
      headStyles: {
        fillColor: [25, 118, 210],
        textColor: 255,
        fontStyle: 'bold',
        fontSize: 8,
      },
      bodyStyles: {
        fontSize: 8,
      },
      alternateRowStyles: {
        fillColor: [248, 250, 252],
      },
    });

    // Summary footer
    if (summary) {
      const finalY = doc.lastAutoTable.finalY + 10;
      doc.setFontSize(10);
      doc.setTextColor(33, 33, 33);
      doc.text(`Total Dokumen: ${summary.totalRows || 0}`, 14, finalY);
      doc.text(`Total Qty Keluar: ${(summary.totalQtyOut || 0).toLocaleString()}`, 14, finalY + 6);
    }

    doc.save(`kepabeanan-outbound-${new Date().toISOString().slice(0, 19)}.pdf`);
  }

  function exportCSV() {
    if (!rows || rows.length === 0) return;
    const header = ['No', 'Jenis Dok', 'Nomor', 'Tanggal', 'Bukti Keluar', 'Tgl Keluar', 'Penerima', 'Kode Barang', 'Nama Barang', 'Jumlah', 'Satuan', 'Nilai', 'Currency'];
    const lines = rows.map((r, idx) => [
      idx + 1,
      r.doc_type,
      r.doc_number,
      r.doc_date,
      r.receipt_number,
      r.receipt_date,
      r.recipient_name,
      r.item_code,
      r.item_name,
      r.qty,
      r.unit,
      r.value_amount,
      r.value_currency
    ].map(v => csvSafe(String(v || ''))).join(','));
    const csv = [header.join(','), ...lines].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `kepabeanan-outbound-${new Date().toISOString().slice(0, 19)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  }

  function csvSafe(v) {
    if (v.includes(',') || v.includes('"') || v.includes('\n')) {
      return `"${v.replace(/\"/g, '""')}"`;
    }
    return v;
  }

  return (
    <BRidgeKepabeananLayout
      title="Laporan Pengeluaran Barang"
      subtitle="Laporan Pengeluaran Barang Dari Gudang (DO/Invoice)"
      breadcrumbs={['Portal Kepabeanan', 'Pengeluaran']}
      actions={
        <Box sx={{ display: 'flex', gap: 1.5 }}>
          <Button
            variant="outlined"
            startIcon={<DownloadIcon />}
            onClick={exportCSV}
            disabled={!rows.length}
            sx={kepabeananModernStyles.exportButton}
          >
            Export CSV
          </Button>
          <Button
            variant="contained"
            startIcon={<PdfIcon />}
            onClick={exportPDF}
            disabled={!rows.length}
            sx={kepabeananModernStyles.exportButtonContained}
          >
            Export PDF
          </Button>
        </Box>
      }
    >
      {/* Modern Filter Card */}
      <Card sx={kepabeananModernStyles.filterCard}>
        <Box sx={kepabeananModernStyles.filterCardHeader}>
          <Box sx={{
            ...kepabeananModernStyles.filterIconBox,
            background: 'linear-gradient(135deg, #f44336 0%, #ef5350 100%)',
          }}>
            <FilterIcon sx={{ color: 'white', fontSize: 22 }} />
          </Box>
          <Box>
            <Typography variant="h6" sx={kepabeananModernStyles.filterTitle}>
              Filter Data
            </Typography>
            <Typography variant="body2" sx={{ color: 'text.secondary' }}>
              Tentukan periode dan kriteria pencarian pengeluaran
            </Typography>
          </Box>
        </Box>
        <Grid container spacing={2.5}>
          <Grid item xs={12} sm={6} md={3}>
            <TextField
              fullWidth
              label="Tanggal Mulai"
              type="date"
              value={filters.startDate}
              onChange={(e) => setFilters({ ...filters, startDate: e.target.value })}
              InputLabelProps={{ shrink: true }}
              size="small"
              sx={kepabeananModernStyles.textField}
            />
          </Grid>
          <Grid item xs={12} sm={6} md={3}>
            <TextField
              fullWidth
              label="Tanggal Akhir"
              type="date"
              value={filters.endDate}
              onChange={(e) => setFilters({ ...filters, endDate: e.target.value })}
              InputLabelProps={{ shrink: true }}
              size="small"
              sx={kepabeananModernStyles.textField}
            />
          </Grid>
          <Grid item xs={12} sm={6} md={3}>
            <TextField
              fullWidth
              label="Kode/Nama Barang"
              value={filters.item}
              onChange={(e) => setFilters({ ...filters, item: e.target.value })}
              placeholder="Cari..."
              size="small"
              sx={kepabeananModernStyles.textField}
            />
          </Grid>
          <Grid item xs={12} sm={6} md={3}>
            <Button
              fullWidth
              variant="contained"
              onClick={handleSearch}
              disabled={loading}
              startIcon={loading ? <CircularProgress size={18} color="inherit" /> : <SearchIcon />}
              sx={{
                ...kepabeananModernStyles.searchButton,
                background: 'linear-gradient(135deg, #f44336 0%, #ef5350 100%)',
                '&:hover': {
                  background: 'linear-gradient(135deg, #d32f2f 0%, #f44336 100%)',
                },
              }}
            >
              {loading ? 'Mencari...' : 'Cari Data'}
            </Button>
          </Grid>
        </Grid>
      </Card>

      {/* Modern Summary Cards */}
      {summary && (
        <Grid container spacing={2.5} sx={{ mb: 3 }}>
          <Grid item xs={12} sm={6}>
            <Card sx={kepabeananModernStyles.summaryCard('linear-gradient(135deg, #f44336 0%, #ef5350 100%)')}>
              <CardContent sx={kepabeananModernStyles.summaryCardContent}>
                <Box sx={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between' }}>
                  <Box>
                    <Typography sx={kepabeananModernStyles.summaryCardLabel}>
                      Total Dokumen
                    </Typography>
                    <Typography sx={kepabeananModernStyles.summaryCardValue}>
                      {summary.totalRows || 0}
                    </Typography>
                  </Box>
                  <Box sx={{
                    width: 44,
                    height: 44,
                    borderRadius: 2,
                    bgcolor: 'rgba(255,255,255,0.2)',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                  }}>
                    <DocIcon sx={{ fontSize: 24 }} />
                  </Box>
                </Box>
              </CardContent>
            </Card>
          </Grid>
          <Grid item xs={12} sm={6}>
            <Card sx={kepabeananModernStyles.summaryCard(kepabeananModernStyles.gradients.orange)}>
              <CardContent sx={kepabeananModernStyles.summaryCardContent}>
                <Box sx={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between' }}>
                  <Box>
                    <Typography sx={kepabeananModernStyles.summaryCardLabel}>
                      Total Jumlah Keluar
                    </Typography>
                    <Typography sx={kepabeananModernStyles.summaryCardValue}>
                      {(summary.totalQtyOut || 0).toLocaleString()}
                    </Typography>
                  </Box>
                  <Box sx={{
                    width: 44,
                    height: 44,
                    borderRadius: 2,
                    bgcolor: 'rgba(255,255,255,0.2)',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                  }}>
                    <TrendingDownIcon sx={{ fontSize: 24 }} />
                  </Box>
                </Box>
              </CardContent>
            </Card>
          </Grid>
        </Grid>
      )}

      {/* Data Source Indicator */}
      {dataSource === 'bridge' && rows.length > 0 && (
        <Alert
          severity="info"
          icon={<SyncIcon />}
          sx={{ mb: 2, borderRadius: 2 }}
        >
          Data ditampilkan dari Bridge Inventory (auto-sync aktif)
        </Alert>
      )}

      {/* Modern Table */}
      <TableContainer component={Paper} sx={{
        ...kepabeananModernStyles.tableContainer,
        overflowX: 'auto',
        '& .MuiTable-root': {
          tableLayout: 'auto',
        }
      }}>
        <Table sx={{ minWidth: 1200 }}>
          <TableHead>
            <TableRow sx={{
              background: 'linear-gradient(135deg, #f44336 0%, #ef5350 100%)',
            }}>
              <TableCell sx={{ ...kepabeananModernStyles.tableHeaderCell, width: 40, textAlign: 'center', fontSize: '0.65rem', py: 1.5 }}>No</TableCell>
              <TableCell sx={{ ...kepabeananModernStyles.tableHeaderCell, minWidth: 90, fontSize: '0.65rem', py: 1.5 }}>Jenis Dok</TableCell>
              <TableCell sx={{ ...kepabeananModernStyles.tableHeaderCell, minWidth: 100, fontSize: '0.65rem', py: 1.5 }}>No. Dokumen</TableCell>
              <TableCell sx={{ ...kepabeananModernStyles.tableHeaderCell, minWidth: 80, fontSize: '0.65rem', py: 1.5 }}>Tgl Dok</TableCell>
              <TableCell sx={{ ...kepabeananModernStyles.tableHeaderCell, minWidth: 100, fontSize: '0.65rem', py: 1.5 }}>Bukti Keluar</TableCell>
              <TableCell sx={{ ...kepabeananModernStyles.tableHeaderCell, minWidth: 80, fontSize: '0.65rem', py: 1.5 }}>Tgl Keluar</TableCell>
              <TableCell sx={{ ...kepabeananModernStyles.tableHeaderCell, minWidth: 110, fontSize: '0.65rem', py: 1.5 }}>Penerima</TableCell>
              <TableCell sx={{ ...kepabeananModernStyles.tableHeaderCell, minWidth: 80, fontSize: '0.65rem', py: 1.5 }}>Kode</TableCell>
              <TableCell sx={{ ...kepabeananModernStyles.tableHeaderCell, minWidth: 130, fontSize: '0.65rem', py: 1.5 }}>Nama Barang</TableCell>
              <TableCell sx={{ ...kepabeananModernStyles.tableHeaderCell, minWidth: 60, textAlign: 'right', fontSize: '0.65rem', py: 1.5 }}>Qty</TableCell>
              <TableCell sx={{ ...kepabeananModernStyles.tableHeaderCell, width: 50, fontSize: '0.65rem', py: 1.5 }}>Sat</TableCell>
              <TableCell sx={{ ...kepabeananModernStyles.tableHeaderCell, minWidth: 80, textAlign: 'right', fontSize: '0.65rem', py: 1.5 }}>Nilai</TableCell>
              <TableCell sx={{ ...kepabeananModernStyles.tableHeaderCell, width: 50, fontSize: '0.65rem', py: 1.5 }}>Curr</TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {rows.length === 0 && !loading ? (
              <TableRow>
                <TableCell colSpan={13} sx={kepabeananModernStyles.tableNoData}>
                  <Box sx={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 1 }}>
                    <OutputIcon sx={{ fontSize: 48, color: 'text.disabled' }} />
                    <Typography variant="body1" color="textSecondary">
                      Tidak ada data ditemukan
                    </Typography>
                    <Typography variant="caption" color="textSecondary">
                      Coba ubah filter pencarian Anda
                    </Typography>
                  </Box>
                </TableCell>
              </TableRow>
            ) : (
              rows.map((row, idx) => (
                <TableRow key={idx} sx={kepabeananModernStyles.tableRow}>
                  <TableCell sx={{ ...kepabeananModernStyles.tableCellBold, textAlign: 'center', color: '#f44336' }}>
                    {idx + 1}
                  </TableCell>
                  <TableCell sx={kepabeananModernStyles.tableCell}>
                    <Chip 
                      label={row.doc_type || '-'} 
                      size="small" 
                      sx={{ 
                        fontWeight: 500,
                        bgcolor: 'rgba(244, 67, 54, 0.08)',
                        color: '#f44336',
                      }} 
                    />
                  </TableCell>
                  <TableCell sx={kepabeananModernStyles.tableCellMono}>
                    {row.doc_number || '-'}
                  </TableCell>
                  <TableCell sx={kepabeananModernStyles.tableCell}>
                    {row.doc_date || '-'}
                  </TableCell>
                  <TableCell sx={kepabeananModernStyles.tableCellMono}>
                    {row.receipt_number || '-'}
                  </TableCell>
                  <TableCell sx={kepabeananModernStyles.tableCell}>
                    {row.receipt_date || '-'}
                  </TableCell>
                  <TableCell sx={kepabeananModernStyles.tableCell}>
                    {row.recipient_name || '-'}
                  </TableCell>
                  <TableCell sx={kepabeananModernStyles.tableCellBold}>
                    {row.item_code || '-'}
                  </TableCell>
                  <TableCell sx={kepabeananModernStyles.tableCell}>
                    {row.item_name || '-'}
                  </TableCell>
                  <TableCell sx={{ ...kepabeananModernStyles.tableCellBold, textAlign: 'right', color: '#f44336' }}>
                    {(row.qty || 0).toLocaleString()}
                  </TableCell>
                  <TableCell sx={kepabeananModernStyles.tableCell}>
                    {row.unit || '-'}
                  </TableCell>
                  <TableCell sx={{ ...kepabeananModernStyles.tableCell, textAlign: 'right' }}>
                    {row.value_amount ? row.value_amount.toLocaleString() : '-'}
                  </TableCell>
                  <TableCell sx={kepabeananModernStyles.tableCell}>
                    {row.value_currency || '-'}
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </TableContainer>
    </BRidgeKepabeananLayout>
  );
}
