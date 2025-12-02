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
  MenuItem,
} from '@mui/material';
import {
  Download as DownloadIcon,
  Search as SearchIcon,
  FilterList as FilterIcon,
  ErrorOutline as RejectIcon,
  Warning as WarningIcon,
  Assessment as AssessmentIcon,
  TrendingDown as TrendingDownIcon,
  Sync as SyncIcon,
} from '@mui/icons-material';
import BRidgeKepabeananLayout, { kepabeananModernStyles } from '../BRidgeKepabeananLayout';
import { fetchRejectData } from '../../services/kepabeananService';

export default function RejectReport() {
  const [filters, setFilters] = useState({ startDate: '', endDate: '', rejectType: '' });
  const [rows, setRows] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [summary, setSummary] = useState(null);
  const [dataSource, setDataSource] = useState('api'); // 'api' or 'bridge'

  useEffect(() => {
    const now = new Date();
    const prior = new Date(now);
    prior.setMonth(prior.getMonth() - 1);
    setFilters((f) => ({ ...f, startDate: prior.toISOString().slice(0, 10), endDate: now.toISOString().slice(0, 10) }));
    handleSearch();
    // eslint-disable-next-line
  }, []);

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
        // Filter for reject items (items with reject status or related mutations)
        const rejectItems = inventory.filter(item => {
          const isReject = item.status_barang?.toLowerCase().includes('reject') ||
                          item.mutationHistory?.some(m => 
                            m.jenis === 'Reject' || 
                            m.jenis === 'Scrap' || 
                            m.jenis === 'Return'
                          ) ||
                          item.reject_reason ||
                          item.reject_type;
          
          // Apply date filter if set
          if (filters.startDate && item.tanggal_status) {
            if (new Date(item.tanggal_status) < new Date(filters.startDate)) return false;
          }
          if (filters.endDate && item.tanggal_status) {
            if (new Date(item.tanggal_status) > new Date(filters.endDate)) return false;
          }
          
          // Apply reject type filter if set
          if (filters.rejectType && item.reject_type) {
            if (item.reject_type.toLowerCase() !== filters.rejectType.toLowerCase()) return false;
          }
          
          return isReject;
        });
        
        // Map to report format with warehouse data enrichment
        const mappedRows = rejectItems.map((item, idx) => {
          // Find matching warehouse entry for enrichment
          const whEntry = findWarehouseEntry(item);
          
          return {
            date: item.tanggal_status || whEntry?.tanggalMasuk || '-',
            reject_no: `RJT-${String(idx + 1).padStart(4, '0')}`,
            item_code: item.kode_barang || '-',
            // Priority: inventory nama_barang -> inventory namaBarang -> warehouse namaBarang -> keterangan
            item_name: item.nama_barang || item.namaBarang || whEntry?.namaBarang || whEntry?.keterangan || '-',
            quantity: Number(item.quantity) || Number(item.jumlah_sisa) || 0,
            unit: item.unit || item.satuan || 'PCS',
            reject_reason: item.reject_reason || item.mutationHistory?.find(m => 
              m.jenis === 'Reject' || m.jenis === 'Scrap'
            )?.keterangan || 'Quality issue',
            reject_type: item.reject_type || item.mutationHistory?.find(m => 
              m.jenis === 'Reject' || m.jenis === 'Scrap'
            )?.jenis || 'Quality',
            disposition: item.disposition || 'Pending',
            notes: item.notes || '-',
          };
        });
        
        // Calculate summary
        const totalReject = mappedRows.length;
        const totalQuantity = mappedRows.reduce((sum, r) => sum + (r.quantity || 0), 0);
        const byType = {};
        mappedRows.forEach(r => {
          const type = r.reject_type || 'Unknown';
          byType[type] = (byType[type] || 0) + 1;
        });
        
        setRows(mappedRows);
        setSummary({
          total: totalReject,
          totalQuantity,
          byType,
        });
        setDataSource('bridge');
        return true;
      }
    } catch (e) {
      console.warn('Failed to load from Bridge inventory:', e);
    }
    return false;
  }, [filters]);

  async function handleSearch() {
    setLoading(true);
    setError('');
    try {
      const resp = await fetchRejectData(filters);
      if (resp.rows && resp.rows.length > 0) {
        setRows(resp.rows || []);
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
      console.warn('API fetch failed, using Bridge inventory:', e);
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
  }

  function exportCSV() {
    if (!rows || rows.length === 0) return;
    const headers = ['No', 'Tanggal', 'No. Reject', 'Kode Barang', 'Nama Barang', 'Jumlah', 'Satuan', 'Alasan Reject', 'Tipe', 'Disposisi', 'Keterangan'];
    const lines = rows.map((r, idx) =>
      [
        idx + 1,
        r.date,
        r.reject_no,
        r.item_code,
        r.item_name,
        r.quantity || 0,
        r.unit,
        r.reject_reason,
        r.reject_type,
        r.disposition,
        r.notes || ''
      ]
        .map(v => csvSafe(String(v || '')))
        .join(',')
    );
    const csv = [headers.join(','), ...lines].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `reject-report-${new Date().toISOString().slice(0, 19)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  }

  function csvSafe(v) {
    if (v.includes(',') || v.includes('"') || v.includes('\n')) {
      return `"${v.replace(/\"/g, '""')}"`;
    }
    return v;
  }

  // Calculate aggregated stats from rows
  const stats = React.useMemo(() => {
    if (!rows || rows.length === 0) return null;
    const byType = {};
    rows.forEach(r => {
      const type = r.reject_type || 'Unknown';
      byType[type] = (byType[type] || 0) + 1;
    });
    const totalQty = rows.reduce((sum, r) => sum + (r.quantity || 0), 0);
    return {
      total: rows.length,
      totalQuantity: totalQty,
      byType,
    };
  }, [rows]);

  const getDispositionColor = (disposition) => {
    switch (disposition) {
      case 'Rework': return '#2196f3';
      case 'Scrap': return '#f44336';
      case 'Return to Supplier': return '#ff9800';
      case 'Downgrade': return '#9c27b0';
      default: return '#9e9e9e';
    }
  };

  const getDispositionBgColor = (disposition) => {
    switch (disposition) {
      case 'Rework': return 'rgba(33, 150, 243, 0.1)';
      case 'Scrap': return 'rgba(244, 67, 54, 0.1)';
      case 'Return to Supplier': return 'rgba(255, 152, 0, 0.1)';
      case 'Downgrade': return 'rgba(156, 39, 176, 0.1)';
      default: return 'rgba(158, 158, 158, 0.1)';
    }
  };

  const rejectTypes = [
    { value: '', label: 'Semua Tipe' },
    { value: 'Material', label: 'Material' },
    { value: 'Process', label: 'Process' },
    { value: 'Quality', label: 'Quality' },
    { value: 'Handling', label: 'Handling' },
  ];

  // Listen for Bridge inventory updates
  useEffect(() => {
    const handleInventoryUpdate = () => {
      console.log('📊 RejectReport: Bridge inventory updated, refreshing...');
      loadFromBridgeInventory();
    };

    const handleStorageChange = (event) => {
      if (event.key === 'bridgeInventoryData' || event.key === 'bridgeInventory') {
        console.log('📊 RejectReport: Storage changed, refreshing...');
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

  return (
    <BRidgeKepabeananLayout
      title="Laporan Barang Reject"
      subtitle="Tracking Barang Reject/Tidak Sesuai Standar dan Disposisinya"
      breadcrumbs={['Portal Kepabeanan', 'Reject Report']}
      actions={
        <Box sx={{ display: 'flex', gap: 1.5 }}>
          <Button
            variant="contained"
            startIcon={<DownloadIcon />}
            onClick={exportCSV}
            disabled={!rows.length}
            sx={kepabeananModernStyles.exportButtonContained}
          >
            Export CSV
          </Button>
        </Box>
      }
    >
      {/* Modern Filter Card */}
      <Card sx={kepabeananModernStyles.filterCard}>
        <Box sx={{
          ...kepabeananModernStyles.filterCardHeader,
          borderImage: 'linear-gradient(90deg, #f44336, #ef5350, transparent) 1',
        }}>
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
              Tentukan periode dan kriteria pencarian barang reject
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
              select
              label="Tipe Reject"
              value={filters.rejectType}
              onChange={(e) => setFilters({ ...filters, rejectType: e.target.value })}
              size="small"
              sx={kepabeananModernStyles.textField}
            >
              {rejectTypes.map(opt => (
                <MenuItem key={opt.value} value={opt.value}>{opt.label}</MenuItem>
              ))}
            </TextField>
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

      {/* Modern Summary Cards */}
      {stats && (
        <Grid container spacing={2.5} sx={{ mb: 3 }}>
          <Grid item xs={12} sm={6} md={3}>
            <Card sx={kepabeananModernStyles.summaryCard('linear-gradient(135deg, #f44336 0%, #ef5350 100%)')}>
              <CardContent sx={kepabeananModernStyles.summaryCardContent}>
                <Box sx={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between' }}>
                  <Box>
                    <Typography sx={kepabeananModernStyles.summaryCardLabel}>
                      Total Kejadian
                    </Typography>
                    <Typography sx={kepabeananModernStyles.summaryCardValue}>
                      {stats.total}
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
                    <RejectIcon sx={{ fontSize: 24 }} />
                  </Box>
                </Box>
              </CardContent>
            </Card>
          </Grid>
          <Grid item xs={12} sm={6} md={3}>
            <Card sx={kepabeananModernStyles.summaryCard(kepabeananModernStyles.gradients.orange)}>
              <CardContent sx={kepabeananModernStyles.summaryCardContent}>
                <Box sx={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between' }}>
                  <Box>
                    <Typography sx={kepabeananModernStyles.summaryCardLabel}>
                      Total Qty Reject
                    </Typography>
                    <Typography sx={kepabeananModernStyles.summaryCardValue}>
                      {stats.totalQuantity.toLocaleString()}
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
          <Grid item xs={12} sm={6} md={3}>
            <Card sx={kepabeananModernStyles.summaryCard(kepabeananModernStyles.gradients.purple)}>
              <CardContent sx={kepabeananModernStyles.summaryCardContent}>
                <Box sx={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between' }}>
                  <Box>
                    <Typography sx={kepabeananModernStyles.summaryCardLabel}>
                      Tipe Berbeda
                    </Typography>
                    <Typography sx={kepabeananModernStyles.summaryCardValue}>
                      {Object.keys(stats.byType).length}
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
                    <AssessmentIcon sx={{ fontSize: 24 }} />
                  </Box>
                </Box>
              </CardContent>
            </Card>
          </Grid>
          <Grid item xs={12} sm={6} md={3}>
            <Card sx={kepabeananModernStyles.summaryCard(kepabeananModernStyles.gradients.blue)}>
              <CardContent sx={kepabeananModernStyles.summaryCardContent}>
                <Box sx={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between' }}>
                  <Box>
                    <Typography sx={kepabeananModernStyles.summaryCardLabel}>
                      Perlu Perhatian
                    </Typography>
                    <Typography sx={{ ...kepabeananModernStyles.summaryCardValue, fontSize: 24 }}>
                      ⚠️ Review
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
                    <WarningIcon sx={{ fontSize: 24 }} />
                  </Box>
                </Box>
              </CardContent>
            </Card>
          </Grid>
        </Grid>
      )}

      {/* Modern Table */}
      <TableContainer component={Paper} sx={{
        ...kepabeananModernStyles.tableContainer,
        overflowX: 'auto',
        '& .MuiTable-root': {
          tableLayout: 'auto',
        }
      }}>
        <Table sx={{ minWidth: 1100 }}>
          <TableHead>
            <TableRow sx={{
              background: 'linear-gradient(135deg, #f44336 0%, #ef5350 100%)',
            }}>
              <TableCell sx={{ ...kepabeananModernStyles.tableHeaderCell, width: 40, textAlign: 'center', fontSize: '0.65rem', py: 1.5 }}>No</TableCell>
              <TableCell sx={{ ...kepabeananModernStyles.tableHeaderCell, minWidth: 80, fontSize: '0.65rem', py: 1.5 }}>Tanggal</TableCell>
              <TableCell sx={{ ...kepabeananModernStyles.tableHeaderCell, minWidth: 90, fontSize: '0.65rem', py: 1.5 }}>No. Reject</TableCell>
              <TableCell sx={{ ...kepabeananModernStyles.tableHeaderCell, minWidth: 80, fontSize: '0.65rem', py: 1.5 }}>Kode</TableCell>
              <TableCell sx={{ ...kepabeananModernStyles.tableHeaderCell, minWidth: 110, fontSize: '0.65rem', py: 1.5 }}>Nama Barang</TableCell>
              <TableCell sx={{ ...kepabeananModernStyles.tableHeaderCell, minWidth: 60, textAlign: 'right', fontSize: '0.65rem', py: 1.5 }}>Qty</TableCell>
              <TableCell sx={{ ...kepabeananModernStyles.tableHeaderCell, width: 50, fontSize: '0.65rem', py: 1.5 }}>Sat</TableCell>
              <TableCell sx={{ ...kepabeananModernStyles.tableHeaderCell, minWidth: 100, fontSize: '0.65rem', py: 1.5 }}>Alasan</TableCell>
              <TableCell sx={{ ...kepabeananModernStyles.tableHeaderCell, minWidth: 70, textAlign: 'center', fontSize: '0.65rem', py: 1.5 }}>Tipe</TableCell>
              <TableCell sx={{ ...kepabeananModernStyles.tableHeaderCell, minWidth: 90, textAlign: 'center', fontSize: '0.65rem', py: 1.5 }}>Disposisi</TableCell>
              <TableCell sx={{ ...kepabeananModernStyles.tableHeaderCell, minWidth: 90, fontSize: '0.65rem', py: 1.5 }}>Ket</TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {rows.length === 0 && !loading ? (
              <TableRow>
                <TableCell colSpan={11} sx={kepabeananModernStyles.tableNoData}>
                  <Box sx={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 1 }}>
                    <RejectIcon sx={{ fontSize: 48, color: 'text.disabled' }} />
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
                    {row.date || '-'}
                  </TableCell>
                  <TableCell sx={kepabeananModernStyles.tableCellMono}>
                    {row.reject_no || '-'}
                  </TableCell>
                  <TableCell sx={kepabeananModernStyles.tableCellMono}>
                    {row.item_code || '-'}
                  </TableCell>
                  <TableCell sx={kepabeananModernStyles.tableCell}>
                    {row.item_name || '-'}
                  </TableCell>
                  <TableCell sx={{ 
                    ...kepabeananModernStyles.tableCellBold, 
                    textAlign: 'right', 
                    color: '#f44336' 
                  }}>
                    {(row.quantity || 0).toLocaleString()}
                  </TableCell>
                  <TableCell sx={kepabeananModernStyles.tableCell}>
                    {row.unit || '-'}
                  </TableCell>
                  <TableCell sx={kepabeananModernStyles.tableCell}>
                    {row.reject_reason || '-'}
                  </TableCell>
                  <TableCell sx={{ textAlign: 'center' }}>
                    <Chip 
                      label={row.reject_type || 'Unknown'} 
                      size="small"
                      sx={{
                        fontWeight: 600,
                        bgcolor: 'rgba(244, 67, 54, 0.1)',
                        color: '#f44336',
                        borderRadius: 1,
                      }}
                    />
                  </TableCell>
                  <TableCell sx={{ textAlign: 'center' }}>
                    <Chip 
                      label={row.disposition || 'Pending'} 
                      size="small"
                      sx={{
                        fontWeight: 600,
                        bgcolor: getDispositionBgColor(row.disposition),
                        color: getDispositionColor(row.disposition),
                        borderRadius: 1,
                      }}
                    />
                  </TableCell>
                  <TableCell sx={kepabeananModernStyles.tableCell}>
                    {row.notes || '-'}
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
