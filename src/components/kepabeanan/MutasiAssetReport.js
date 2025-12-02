import React, { useState, useEffect } from 'react';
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
  BusinessCenter as AssetIcon,
  TrendingUp as TrendingUpIcon,
  TrendingDown as TrendingDownIcon,
  Balance as BalanceIcon,
} from '@mui/icons-material';
import BRidgeKepabeananLayout, { kepabeananModernStyles } from '../BRidgeKepabeananLayout';
import { fetchMutasiAggregation } from '../../services/kepabeananService';

export default function MutasiAssetReport() {
  const [filters, setFilters] = useState({ startDate: '', endDate: '', item: '' });
  const [rows, setRows] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [summary, setSummary] = useState(null);

  useEffect(() => {
    const now = new Date();
    const prior = new Date(now);
    prior.setMonth(prior.getMonth() - 1);
    setFilters((f) => ({ ...f, startDate: prior.toISOString().slice(0, 10), endDate: now.toISOString().slice(0, 10) }));
    handleSearch();
    // eslint-disable-next-line
  }, []);

  async function handleSearch() {
    setLoading(true);
    setError('');
    try {
      const resp = await fetchMutasiAggregation('asset', filters);
      setRows(resp.rows || []);
      setSummary(resp.summary || null);
    } catch (e) {
      setError(e.message || 'Error fetching data');
      setRows([]);
      setSummary(null);
    } finally {
      setLoading(false);
    }
  }

  function exportCSV() {
    if (!rows || rows.length === 0) return;
    const headers = ['No', 'Kode Asset', 'Nama Asset', 'Satuan', 'Saldo Awal', 'Pemasukan', 'Pengeluaran', 'Penyesuaian', 'Saldo Buku', 'Stock Opname', 'Selisih', 'Nilai', 'Keterangan'];
    const lines = rows.map((r, idx) =>
      [
        idx + 1,
        r.item_code,
        r.item_name,
        r.unit,
        r.opening_balance || 0,
        r.inbound || 0,
        r.outbound || 0,
        r.adjustment || 0,
        r.book_balance || 0,
        r.physical_opname || 0,
        r.variance || 0,
        r.value || 0,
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
    a.download = `mutasi-asset-${new Date().toISOString().slice(0, 19)}.csv`;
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
    return {
      totalInbound: rows.reduce((sum, r) => sum + (r.inbound || 0), 0),
      totalOutbound: rows.reduce((sum, r) => sum + (r.outbound || 0), 0),
      totalVariance: rows.reduce((sum, r) => sum + (r.variance || 0), 0),
      totalValue: rows.reduce((sum, r) => sum + (r.value || 0), 0),
    };
  }, [rows]);

  return (
    <BRidgeKepabeananLayout
      title="Laporan Mutasi Barang Modal"
      subtitle="Laporan Agregasi Mutasi Asset/Barang Modal dengan Reconciliation dan Nilai"
      breadcrumbs={['Portal Kepabeanan', 'Mutasi Asset']}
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
          borderImage: 'linear-gradient(90deg, #9c27b0, #ba68c8, transparent) 1',
        }}>
          <Box sx={{
            ...kepabeananModernStyles.filterIconBox,
            background: 'linear-gradient(135deg, #9c27b0 0%, #ba68c8 100%)',
          }}>
            <FilterIcon sx={{ color: 'white', fontSize: 22 }} />
          </Box>
          <Box>
            <Typography variant="h6" sx={kepabeananModernStyles.filterTitle}>
              Filter Data
            </Typography>
            <Typography variant="body2" sx={{ color: 'text.secondary' }}>
              Tentukan periode dan kriteria pencarian mutasi asset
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
              label="Kode/Nama Asset"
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
                background: 'linear-gradient(135deg, #9c27b0 0%, #ba68c8 100%)',
                '&:hover': {
                  background: 'linear-gradient(135deg, #7b1fa2 0%, #9c27b0 100%)',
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

      {/* Modern Summary Cards */}
      {(summary || stats) && (
        <Grid container spacing={2.5} sx={{ mb: 3 }}>
          <Grid item xs={12} sm={6} md={3}>
            <Card sx={kepabeananModernStyles.summaryCard(kepabeananModernStyles.gradients.purple)}>
              <CardContent sx={kepabeananModernStyles.summaryCardContent}>
                <Box sx={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between' }}>
                  <Box>
                    <Typography sx={kepabeananModernStyles.summaryCardLabel}>
                      Total Item Asset
                    </Typography>
                    <Typography sx={kepabeananModernStyles.summaryCardValue}>
                      {summary?.totalRows || rows.length || 0}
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
                    <AssetIcon sx={{ fontSize: 24 }} />
                  </Box>
                </Box>
              </CardContent>
            </Card>
          </Grid>
          <Grid item xs={12} sm={6} md={3}>
            <Card sx={kepabeananModernStyles.summaryCard(kepabeananModernStyles.gradients.green)}>
              <CardContent sx={kepabeananModernStyles.summaryCardContent}>
                <Box sx={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between' }}>
                  <Box>
                    <Typography sx={kepabeananModernStyles.summaryCardLabel}>
                      Total Pemasukan
                    </Typography>
                    <Typography sx={kepabeananModernStyles.summaryCardValue}>
                      +{(stats?.totalInbound || 0).toLocaleString()}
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
                    <TrendingUpIcon sx={{ fontSize: 24 }} />
                  </Box>
                </Box>
              </CardContent>
            </Card>
          </Grid>
          <Grid item xs={12} sm={6} md={3}>
            <Card sx={kepabeananModernStyles.summaryCard('linear-gradient(135deg, #f44336 0%, #ef5350 100%)')}>
              <CardContent sx={kepabeananModernStyles.summaryCardContent}>
                <Box sx={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between' }}>
                  <Box>
                    <Typography sx={kepabeananModernStyles.summaryCardLabel}>
                      Total Pengeluaran
                    </Typography>
                    <Typography sx={kepabeananModernStyles.summaryCardValue}>
                      -{(stats?.totalOutbound || 0).toLocaleString()}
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
            <Card sx={kepabeananModernStyles.summaryCard(kepabeananModernStyles.gradients.blue)}>
              <CardContent sx={kepabeananModernStyles.summaryCardContent}>
                <Box sx={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between' }}>
                  <Box>
                    <Typography sx={kepabeananModernStyles.summaryCardLabel}>
                      Total Nilai Asset
                    </Typography>
                    <Typography sx={kepabeananModernStyles.summaryCardValue}>
                      {(stats?.totalValue || 0).toLocaleString('id-ID', { style: 'currency', currency: 'IDR', minimumFractionDigits: 0 })}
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
                    <BalanceIcon sx={{ fontSize: 24 }} />
                  </Box>
                </Box>
              </CardContent>
            </Card>
          </Grid>
        </Grid>
      )}

      {/* Modern Table */}
      <TableContainer component={Paper} sx={kepabeananModernStyles.tableContainer}>
        <Table sx={{ minWidth: 1400 }}>
          <TableHead>
            <TableRow sx={{
              background: 'linear-gradient(135deg, #9c27b0 0%, #ba68c8 100%)',
            }}>
              <TableCell sx={{ ...kepabeananModernStyles.tableHeaderCell, width: 50, textAlign: 'center' }}>No</TableCell>
              <TableCell sx={{ ...kepabeananModernStyles.tableHeaderCell, minWidth: 100 }}>Kode Asset</TableCell>
              <TableCell sx={{ ...kepabeananModernStyles.tableHeaderCell, minWidth: 150 }}>Nama Asset</TableCell>
              <TableCell sx={{ ...kepabeananModernStyles.tableHeaderCell, width: 70 }}>Satuan</TableCell>
              <TableCell sx={{ ...kepabeananModernStyles.tableHeaderCell, minWidth: 80, textAlign: 'right' }}>Saldo Awal</TableCell>
              <TableCell sx={{ ...kepabeananModernStyles.tableHeaderCell, minWidth: 70, textAlign: 'right', bgcolor: 'rgba(76, 175, 80, 0.3)' }}>Pemasukan</TableCell>
              <TableCell sx={{ ...kepabeananModernStyles.tableHeaderCell, minWidth: 70, textAlign: 'right', bgcolor: 'rgba(244, 67, 54, 0.3)' }}>Pengeluaran</TableCell>
              <TableCell sx={{ ...kepabeananModernStyles.tableHeaderCell, minWidth: 80, textAlign: 'right' }}>Penyesuaian</TableCell>
              <TableCell sx={{ ...kepabeananModernStyles.tableHeaderCell, minWidth: 80, textAlign: 'right', bgcolor: 'rgba(156, 39, 176, 0.3)' }}>Saldo Buku</TableCell>
              <TableCell sx={{ ...kepabeananModernStyles.tableHeaderCell, minWidth: 80, textAlign: 'right', bgcolor: 'rgba(156, 39, 176, 0.3)' }}>Opname Fisik</TableCell>
              <TableCell sx={{ ...kepabeananModernStyles.tableHeaderCell, minWidth: 70, textAlign: 'right' }}>Selisih</TableCell>
              <TableCell sx={{ ...kepabeananModernStyles.tableHeaderCell, minWidth: 110, textAlign: 'right' }}>Nilai (IDR)</TableCell>
              <TableCell sx={{ ...kepabeananModernStyles.tableHeaderCell, minWidth: 100 }}>Keterangan</TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {rows.length === 0 && !loading ? (
              <TableRow>
                <TableCell colSpan={13} sx={kepabeananModernStyles.tableNoData}>
                  <Box sx={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 1 }}>
                    <AssetIcon sx={{ fontSize: 48, color: 'text.disabled' }} />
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
              rows.map((row, idx) => {
                const variance = (row.variance || 0);
                const varianceColor = variance > 0 ? '#4caf50' : variance < 0 ? '#f44336' : '#9e9e9e';
                return (
                  <TableRow key={idx} sx={kepabeananModernStyles.tableRow}>
                    <TableCell sx={{ ...kepabeananModernStyles.tableCellBold, textAlign: 'center', color: '#9c27b0' }}>
                      {idx + 1}
                    </TableCell>
                    <TableCell sx={kepabeananModernStyles.tableCellMono}>
                      {row.item_code || '-'}
                    </TableCell>
                    <TableCell sx={kepabeananModernStyles.tableCell}>
                      {row.item_name || '-'}
                    </TableCell>
                    <TableCell sx={kepabeananModernStyles.tableCell}>
                      {row.unit || '-'}
                    </TableCell>
                    <TableCell sx={{ ...kepabeananModernStyles.tableCellBold, textAlign: 'right' }}>
                      {(row.opening_balance || 0).toLocaleString()}
                    </TableCell>
                    <TableCell sx={{ 
                      ...kepabeananModernStyles.tableCellBold, 
                      textAlign: 'right', 
                      color: '#4caf50',
                      bgcolor: 'rgba(76, 175, 80, 0.04)',
                    }}>
                      +{(row.inbound || 0).toLocaleString()}
                    </TableCell>
                    <TableCell sx={{ 
                      ...kepabeananModernStyles.tableCellBold, 
                      textAlign: 'right', 
                      color: '#f44336',
                      bgcolor: 'rgba(244, 67, 54, 0.04)',
                    }}>
                      -{(row.outbound || 0).toLocaleString()}
                    </TableCell>
                    <TableCell sx={{ ...kepabeananModernStyles.tableCellBold, textAlign: 'right' }}>
                      {(row.adjustment || 0).toLocaleString()}
                    </TableCell>
                    <TableCell sx={{ 
                      ...kepabeananModernStyles.tableCellBold, 
                      textAlign: 'right', 
                      color: '#9c27b0',
                      bgcolor: 'rgba(156, 39, 176, 0.04)',
                    }}>
                      {(row.book_balance || 0).toLocaleString()}
                    </TableCell>
                    <TableCell sx={{ 
                      ...kepabeananModernStyles.tableCellBold, 
                      textAlign: 'right', 
                      color: '#9c27b0',
                      bgcolor: 'rgba(156, 39, 176, 0.04)',
                    }}>
                      {(row.physical_opname || 0).toLocaleString()}
                    </TableCell>
                    <TableCell sx={{ ...kepabeananModernStyles.tableCellBold, textAlign: 'right', color: varianceColor }}>
                      <Chip 
                        label={variance.toLocaleString()} 
                        size="small"
                        sx={{
                          fontWeight: 600,
                          bgcolor: variance > 0 ? 'rgba(76, 175, 80, 0.1)' : variance < 0 ? 'rgba(244, 67, 54, 0.1)' : 'rgba(158, 158, 158, 0.1)',
                          color: varianceColor,
                        }}
                      />
                    </TableCell>
                    <TableCell sx={{ ...kepabeananModernStyles.tableCellBold, textAlign: 'right', color: '#1976d2' }}>
                      {(row.value || 0).toLocaleString('id-ID')}
                    </TableCell>
                    <TableCell sx={kepabeananModernStyles.tableCell}>
                      {row.notes || '-'}
                    </TableCell>
                  </TableRow>
                );
              })
            )}
          </TableBody>
        </Table>
      </TableContainer>
    </BRidgeKepabeananLayout>
  );
}
