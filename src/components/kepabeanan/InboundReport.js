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
  Print as PrintIcon,
  Search as SearchIcon,
  FilterList as FilterIcon,
  Input as InputIcon,
  Description as DocIcon,
  TrendingUp as TrendingIcon,
  AttachMoney as MoneyIcon,
  Sync as SyncIcon,
} from '@mui/icons-material';
import BRidgeKepabeananLayout, { kepabeananModernStyles } from '../BRidgeKepabeananLayout';
import { fetchInbound } from '../../services/kepabeananService';

export default function InboundReport() {
  const [filters, setFilters] = useState({ startDate: '', endDate: '', docType: '', item: '' });
  const [rows, setRows] = useState([]);
  const [summary, setSummary] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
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
        // Filter for inbound items (items with jumlah_masuk > 0 or status 'masuk warehouse')
        const inboundItems = inventory.filter(item => {
          const hasInbound = (item.jumlah_masuk && item.jumlah_masuk > 0) ||
                            item.status_barang?.toLowerCase() === 'masuk warehouse' ||
                            item.movement_type === 'IN';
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
          return hasInbound;
        });
        
        // Map to report format with warehouse data enrichment
        const mappedRows = inboundItems.map((item, idx) => {
          // Find matching warehouse entry for enrichment
          const whEntry = findWarehouseEntry(item);
          
          return {
            no: idx + 1,
            // Priority: inventory jenisDokumenPabean -> warehouse jenisDokumenPabean -> inventory bcInputType -> fallback
            doc_type: item.jenisDokumenPabean || whEntry?.jenisDokumenPabean || item.bcInputType || 'BRIDGE',
            // Priority: inventory noPabean -> warehouse noPabean -> inventory no_dokumen
            doc_number: item.noPabean || whEntry?.noPabean || item.no_dokumen || '-',
            doc_date: item.tanggal_status || whEntry?.tanggalMasuk || item.warehouseEntryDate || '-',
            receipt_number: item.awb || item.bl || whEntry?.awbNumber || whEntry?.blNumber || '-',
            receipt_date: item.tanggal_status || '-',
            // Priority: shipper from inventory -> shipper from warehouse (NOT pemilik)
            sender_name: item.shipper || whEntry?.shipper || '-',
            item_code: item.kode_barang || '-',
            // Priority: inventory nama_barang -> inventory namaBarang -> warehouse namaBarang -> keterangan
            item_name: item.nama_barang || item.namaBarang || whEntry?.namaBarang || whEntry?.keterangan || '-',
            qty: Number(item.jumlah_masuk) || Number(item.quantity) || 0,
            unit: item.unit || item.satuan || 'PCS',
            value_amount: item.cif_value || item.fob_value || (whEntry?.nilai ? Number(whEntry.nilai) : 0) || 0,
            value_currency: whEntry?.kurs || 'IDR',
          };
        });
        
        // Calculate summary
        const totalQtyIn = mappedRows.reduce((sum, r) => sum + (r.qty || 0), 0);
        const totalValueIDR = mappedRows.reduce((sum, r) => sum + (r.value_amount || 0), 0);
        
        setRows(mappedRows);
        setSummary({
          totalRows: mappedRows.length,
          totalQtyIn,
          totalValueIDR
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
    setError('');
    try {
      const resp = await fetchInbound(filters);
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
    } catch (e) {
      console.warn('API fetch failed, using Bridge inventory:', e.message);
      // Fallback to Bridge inventory data
      const loaded = loadFromBridgeInventory();
      if (!loaded) {
        setError('Data tidak ditemukan. Pastikan ada data di Bridge Inventory.');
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
      console.log('📊 InboundReport: Bridge inventory updated, refreshing...');
      loadFromBridgeInventory();
    };

    const handleStorageChange = (event) => {
      if (event.key === 'bridgeInventoryData' || event.key === 'bridgeInventory') {
        console.log('📊 InboundReport: Storage changed, refreshing...');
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

  function csvColumns() {
    return [
      { key: 'no', label: 'No' },
      { key: 'doc_type', label: 'Jenis Dokumen Pabean' },
      { key: 'doc_number', label: 'Nomor Dokumen' },
      { key: 'doc_date', label: 'Tanggal Dokumen' },
      { key: 'receipt_number', label: 'Nomor Bukti Penerimaan' },
      { key: 'receipt_date', label: 'Tanggal Penerimaan' },
      { key: 'sender_name', label: 'Pengirim Barang' },
      { key: 'item_code', label: 'Kode Barang' },
      { key: 'item_name', label: 'Nama Barang' },
      { key: 'qty', label: 'Jumlah' },
      { key: 'unit', label: 'Satuan' },
      { key: 'value_amount', label: 'Nilai' },
      { key: 'value_currency', label: 'Mata Uang' },
    ];
  }

  function exportCSV() {
    if (!rows || rows.length === 0) return;
    const cols = csvColumns();
    const header = cols.map((c) => c.label).join(',');
    const lines = rows.map((r) => cols.map((c) => csvSafe(String(r[c.key] ?? ''))).join(','));
    const csv = [header, ...lines].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `kepabeanan-inbound-${new Date().toISOString().slice(0, 19)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  }

  function csvSafe(v) {
    if (v.includes(',') || v.includes('"') || v.includes('\n')) {
      return `"${v.replace(/\"/g, '""')}"`;
    }
    return v;
  }

  function printTable() {
    const cols = csvColumns();
    const htmlRows = rows
      .map((r) => `<tr>${cols.map((c) => `<td style="padding:8px 12px;border:1px solid #e2e8f0;font-size:12px">${escapeHtml(r[c.key] ?? '')}</td>`).join('')}</tr>`)
      .join('');
    const headerRow = `<tr>${cols.map((c) => `<th style="padding:10px 12px;border:1px solid #e2e8f0;background:linear-gradient(135deg, #1976d2 0%, #42a5f5 100%);color:white;font-weight:600;font-size:12px">${escapeHtml(c.label)}</th>`).join('')}</tr>`;
    const title = `Laporan Pemasukan Barang - ${filters.startDate || ''} s/d ${filters.endDate || ''}`;
    const win = window.open('', '_blank', 'width=1200,height=800');
    win.document.write(`
      <html>
        <head>
          <title>${escapeHtml(title)}</title>
          <style>
            body { font-family: 'Segoe UI', Arial, sans-serif; padding: 20px; color: #1e293b; }
            h3 { color: #1976d2; margin-bottom: 20px; }
            table { border-collapse: collapse; width: 100%; box-shadow: 0 4px 12px rgba(0,0,0,0.1); border-radius: 8px; overflow: hidden; }
            .summary { display: flex; gap: 20px; margin-bottom: 20px; }
            .summary-card { background: linear-gradient(135deg, #1976d2 0%, #42a5f5 100%); color: white; padding: 15px 20px; border-radius: 8px; }
            .summary-label { font-size: 12px; opacity: 0.9; }
            .summary-value { font-size: 24px; font-weight: bold; }
          </style>
        </head>
        <body>
          <h3>📋 ${escapeHtml(title)}</h3>
          ${summary ? `
            <div class="summary">
              <div class="summary-card"><div class="summary-label">Total Dokumen</div><div class="summary-value">${summary.totalRows || 0}</div></div>
              <div class="summary-card" style="background:linear-gradient(135deg, #43e97b 0%, #38f9d7 100%)"><div class="summary-label">Total Qty Masuk</div><div class="summary-value">${(summary.totalQtyIn || 0).toLocaleString()}</div></div>
              <div class="summary-card" style="background:linear-gradient(135deg, #f093fb 0%, #f5576c 100%)"><div class="summary-label">Total Nilai (IDR)</div><div class="summary-value">${(summary.totalValueIDR || 0).toLocaleString()}</div></div>
            </div>
          ` : ''}
          <table>${headerRow}${htmlRows}</table>
          <p style="margin-top:20px;font-size:12px;color:#64748b">Generated: ${new Date().toLocaleString()}</p>
        </body>
      </html>
    `);
    win.document.close();
    win.focus();
    setTimeout(() => win.print(), 500);
  }

  function escapeHtml(text) {
    return String(text)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  return (
    <BRidgeKepabeananLayout
      title="Laporan Pemasukan Barang"
      subtitle="Laporan Penerimaan dan Pemasukan Barang ke Gudang (PIB)"
      breadcrumbs={['Portal Kepabeanan', 'Pemasukan']}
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
            startIcon={<PrintIcon />}
            onClick={printTable}
            disabled={!rows.length}
            sx={kepabeananModernStyles.exportButtonContained}
          >
            Print
          </Button>
        </Box>
      }
    >
      {/* Modern Filter Card */}
      <Card sx={kepabeananModernStyles.filterCard}>
        <Box sx={kepabeananModernStyles.filterCardHeader}>
          <Box sx={kepabeananModernStyles.filterIconBox}>
            <FilterIcon sx={{ color: 'white', fontSize: 22 }} />
          </Box>
          <Box>
            <Typography variant="h6" sx={kepabeananModernStyles.filterTitle}>
              Filter Data
            </Typography>
            <Typography variant="body2" sx={{ color: 'text.secondary' }}>
              Tentukan periode dan kriteria pencarian
            </Typography>
          </Box>
        </Box>
        <Grid container spacing={2.5}>
          <Grid item xs={12} sm={6} md={2.4}>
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
          <Grid item xs={12} sm={6} md={2.4}>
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
          <Grid item xs={12} sm={6} md={2.4}>
            <TextField
              fullWidth
              label="Jenis Dokumen"
              value={filters.docType}
              onChange={(e) => setFilters({ ...filters, docType: e.target.value })}
              placeholder="PIB / Lainnya"
              size="small"
              sx={kepabeananModernStyles.textField}
            />
          </Grid>
          <Grid item xs={12} sm={6} md={2.4}>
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
          <Grid item xs={12} sm={6} md={2.4}>
            <Button
              fullWidth
              variant="contained"
              onClick={handleSearch}
              disabled={loading}
              startIcon={loading ? <CircularProgress size={18} color="inherit" /> : <SearchIcon />}
              sx={kepabeananModernStyles.searchButton}
            >
              {loading ? 'Mencari...' : 'Cari Data'}
            </Button>
          </Grid>
        </Grid>
      </Card>

      {/* Error Alert */}
      {error && (
        <Alert 
          severity="error" 
          sx={{ 
            mb: 3, 
            borderRadius: 2,
            boxShadow: '0 4px 12px rgba(244, 67, 54, 0.15)',
          }}
        >
          {error}
        </Alert>
      )}

      {/* Modern Summary Cards */}
      {summary && (
        <Grid container spacing={2.5} sx={{ mb: 3 }}>
          <Grid item xs={12} sm={6} md={4}>
            <Card sx={kepabeananModernStyles.summaryCard(kepabeananModernStyles.gradients.blue)}>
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
          <Grid item xs={12} sm={6} md={4}>
            <Card sx={kepabeananModernStyles.summaryCard(kepabeananModernStyles.gradients.green)}>
              <CardContent sx={kepabeananModernStyles.summaryCardContent}>
                <Box sx={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between' }}>
                  <Box>
                    <Typography sx={kepabeananModernStyles.summaryCardLabel}>
                      Total Jumlah Masuk
                    </Typography>
                    <Typography sx={kepabeananModernStyles.summaryCardValue}>
                      {(summary.totalQtyIn || 0).toLocaleString()}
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
                    <TrendingIcon sx={{ fontSize: 24 }} />
                  </Box>
                </Box>
              </CardContent>
            </Card>
          </Grid>
          <Grid item xs={12} sm={6} md={4}>
            <Card sx={kepabeananModernStyles.summaryCard(kepabeananModernStyles.gradients.pink)}>
              <CardContent sx={kepabeananModernStyles.summaryCardContent}>
                <Box sx={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between' }}>
                  <Box>
                    <Typography sx={kepabeananModernStyles.summaryCardLabel}>
                      Total Nilai (IDR)
                    </Typography>
                    <Typography sx={kepabeananModernStyles.summaryCardValue}>
                      {(summary.totalValueIDR || 0).toLocaleString()}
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
                    <MoneyIcon sx={{ fontSize: 24 }} />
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
            <TableRow sx={kepabeananModernStyles.tableHeader}>
              <TableCell sx={{ ...kepabeananModernStyles.tableHeaderCell, width: 40, textAlign: 'center', fontSize: '0.65rem', py: 1.5 }}>No</TableCell>
              <TableCell sx={{ ...kepabeananModernStyles.tableHeaderCell, minWidth: 100, fontSize: '0.65rem', py: 1.5 }}>Jenis Dok</TableCell>
              <TableCell sx={{ ...kepabeananModernStyles.tableHeaderCell, minWidth: 110, fontSize: '0.65rem', py: 1.5 }}>No. Dokumen</TableCell>
              <TableCell sx={{ ...kepabeananModernStyles.tableHeaderCell, minWidth: 90, fontSize: '0.65rem', py: 1.5 }}>Tgl Dok</TableCell>
              <TableCell sx={{ ...kepabeananModernStyles.tableHeaderCell, minWidth: 110, fontSize: '0.65rem', py: 1.5 }}>No. Bukti</TableCell>
              <TableCell sx={{ ...kepabeananModernStyles.tableHeaderCell, minWidth: 90, fontSize: '0.65rem', py: 1.5 }}>Tgl Terima</TableCell>
              <TableCell sx={{ ...kepabeananModernStyles.tableHeaderCell, minWidth: 120, fontSize: '0.65rem', py: 1.5 }}>Pengirim</TableCell>
              <TableCell sx={{ ...kepabeananModernStyles.tableHeaderCell, minWidth: 90, fontSize: '0.65rem', py: 1.5 }}>Kode</TableCell>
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
                    <InputIcon sx={{ fontSize: 48, color: 'text.disabled' }} />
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
                  <TableCell sx={{ ...kepabeananModernStyles.tableCellBold, textAlign: 'center', color: '#1976d2' }}>
                    {idx + 1}
                  </TableCell>
                  <TableCell sx={kepabeananModernStyles.tableCell}>
                    <Chip 
                      label={row.doc_type || '-'} 
                      size="small" 
                      sx={{ 
                        fontWeight: 500,
                        bgcolor: 'rgba(25, 118, 210, 0.08)',
                        color: '#1976d2',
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
                    {row.sender_name || '-'}
                  </TableCell>
                  <TableCell sx={kepabeananModernStyles.tableCellBold}>
                    {row.item_code || '-'}
                  </TableCell>
                  <TableCell sx={kepabeananModernStyles.tableCell}>
                    {row.item_name || '-'}
                  </TableCell>
                  <TableCell sx={{ ...kepabeananModernStyles.tableCellBold, textAlign: 'right', color: '#4caf50' }}>
                    {(row.qty || 0).toLocaleString()}
                  </TableCell>
                  <TableCell sx={kepabeananModernStyles.tableCell}>
                    {row.unit || '-'}
                  </TableCell>
                  <TableCell sx={{ ...kepabeananModernStyles.tableCell, textAlign: 'right' }}>
                    {(row.value_amount || 0).toLocaleString()}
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
