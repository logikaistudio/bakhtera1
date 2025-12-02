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
  LinearProgress,
} from '@mui/material';
import {
  Download as DownloadIcon,
  Search as SearchIcon,
  FilterList as FilterIcon,
  Engineering as WipIcon,
  PlayArrow as StartIcon,
  CheckCircle as CompleteIcon,
  Timelapse as PendingIcon,
} from '@mui/icons-material';
import BRidgeKepabeananLayout, { kepabeananModernStyles } from '../BRidgeKepabeananLayout';
import { fetchWip } from '../../services/kepabeananService';

export default function WipReport() {
  const [filters, setFilters] = useState({ startDate: '', endDate: '', workOrder: '' });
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
      const resp = await fetchWip(filters);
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
    const headers = ['No', 'Work Order', 'Produk', 'Tanggal Mulai', 'Target Selesai', 'Status', 'Progress', 'Bahan Digunakan', 'Output', 'Keterangan'];
    const lines = rows.map((r, idx) =>
      [
        idx + 1,
        r.work_order,
        r.product_name,
        r.start_date,
        r.target_date,
        r.status,
        r.progress || 0,
        r.material_used || 0,
        r.output || 0,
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
    a.download = `wip-report-${new Date().toISOString().slice(0, 19)}.csv`;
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
    const inProgress = rows.filter(r => r.status === 'In Progress').length;
    const completed = rows.filter(r => r.status === 'Completed').length;
    const pending = rows.filter(r => r.status === 'Pending').length;
    const avgProgress = rows.reduce((sum, r) => sum + (r.progress || 0), 0) / rows.length;
    return {
      total: rows.length,
      inProgress,
      completed,
      pending,
      avgProgress: Math.round(avgProgress),
    };
  }, [rows]);

  const getStatusColor = (status) => {
    switch (status) {
      case 'Completed': return '#4caf50';
      case 'In Progress': return '#2196f3';
      case 'Pending': return '#ff9800';
      default: return '#9e9e9e';
    }
  };

  const getStatusBgColor = (status) => {
    switch (status) {
      case 'Completed': return 'rgba(76, 175, 80, 0.1)';
      case 'In Progress': return 'rgba(33, 150, 243, 0.1)';
      case 'Pending': return 'rgba(255, 152, 0, 0.1)';
      default: return 'rgba(158, 158, 158, 0.1)';
    }
  };

  return (
    <BRidgeKepabeananLayout
      title="Laporan Work in Progress (WIP)"
      subtitle="Monitoring Proses Produksi dan Barang dalam Pengerjaan"
      breadcrumbs={['Portal Kepabeanan', 'WIP Report']}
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
          borderImage: 'linear-gradient(90deg, #00bcd4, #4dd0e1, transparent) 1',
        }}>
          <Box sx={{
            ...kepabeananModernStyles.filterIconBox,
            background: 'linear-gradient(135deg, #00bcd4 0%, #4dd0e1 100%)',
          }}>
            <FilterIcon sx={{ color: 'white', fontSize: 22 }} />
          </Box>
          <Box>
            <Typography variant="h6" sx={kepabeananModernStyles.filterTitle}>
              Filter Data
            </Typography>
            <Typography variant="body2" sx={{ color: 'text.secondary' }}>
              Tentukan periode dan kriteria pencarian WIP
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
              label="No. Work Order"
              value={filters.workOrder}
              onChange={(e) => setFilters({ ...filters, workOrder: e.target.value })}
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
                background: 'linear-gradient(135deg, #00bcd4 0%, #4dd0e1 100%)',
                '&:hover': {
                  background: 'linear-gradient(135deg, #00acc1 0%, #00bcd4 100%)',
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
      {stats && (
        <Grid container spacing={2.5} sx={{ mb: 3 }}>
          <Grid item xs={12} sm={6} md={3}>
            <Card sx={kepabeananModernStyles.summaryCard('linear-gradient(135deg, #00bcd4 0%, #4dd0e1 100%)')}>
              <CardContent sx={kepabeananModernStyles.summaryCardContent}>
                <Box sx={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between' }}>
                  <Box>
                    <Typography sx={kepabeananModernStyles.summaryCardLabel}>
                      Total Work Order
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
                    <WipIcon sx={{ fontSize: 24 }} />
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
                      Sedang Proses
                    </Typography>
                    <Typography sx={kepabeananModernStyles.summaryCardValue}>
                      {stats.inProgress}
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
                    <StartIcon sx={{ fontSize: 24 }} />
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
                      Selesai
                    </Typography>
                    <Typography sx={kepabeananModernStyles.summaryCardValue}>
                      {stats.completed}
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
                    <CompleteIcon sx={{ fontSize: 24 }} />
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
                      Pending
                    </Typography>
                    <Typography sx={kepabeananModernStyles.summaryCardValue}>
                      {stats.pending}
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
                    <PendingIcon sx={{ fontSize: 24 }} />
                  </Box>
                </Box>
              </CardContent>
            </Card>
          </Grid>
        </Grid>
      )}

      {/* Modern Table */}
      <TableContainer component={Paper} sx={kepabeananModernStyles.tableContainer}>
        <Table sx={{ minWidth: 1200 }}>
          <TableHead>
            <TableRow sx={{
              background: 'linear-gradient(135deg, #00bcd4 0%, #4dd0e1 100%)',
            }}>
              <TableCell sx={{ ...kepabeananModernStyles.tableHeaderCell, width: 50, textAlign: 'center' }}>No</TableCell>
              <TableCell sx={{ ...kepabeananModernStyles.tableHeaderCell, minWidth: 120 }}>Work Order</TableCell>
              <TableCell sx={{ ...kepabeananModernStyles.tableHeaderCell, minWidth: 150 }}>Produk</TableCell>
              <TableCell sx={{ ...kepabeananModernStyles.tableHeaderCell, minWidth: 100 }}>Tgl Mulai</TableCell>
              <TableCell sx={{ ...kepabeananModernStyles.tableHeaderCell, minWidth: 100 }}>Target Selesai</TableCell>
              <TableCell sx={{ ...kepabeananModernStyles.tableHeaderCell, minWidth: 100, textAlign: 'center' }}>Status</TableCell>
              <TableCell sx={{ ...kepabeananModernStyles.tableHeaderCell, minWidth: 150 }}>Progress</TableCell>
              <TableCell sx={{ ...kepabeananModernStyles.tableHeaderCell, minWidth: 90, textAlign: 'right' }}>Bahan</TableCell>
              <TableCell sx={{ ...kepabeananModernStyles.tableHeaderCell, minWidth: 80, textAlign: 'right' }}>Output</TableCell>
              <TableCell sx={{ ...kepabeananModernStyles.tableHeaderCell, minWidth: 100 }}>Keterangan</TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {rows.length === 0 && !loading ? (
              <TableRow>
                <TableCell colSpan={10} sx={kepabeananModernStyles.tableNoData}>
                  <Box sx={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 1 }}>
                    <WipIcon sx={{ fontSize: 48, color: 'text.disabled' }} />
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
                const progress = row.progress || 0;
                return (
                  <TableRow key={idx} sx={kepabeananModernStyles.tableRow}>
                    <TableCell sx={{ ...kepabeananModernStyles.tableCellBold, textAlign: 'center', color: '#00bcd4' }}>
                      {idx + 1}
                    </TableCell>
                    <TableCell sx={kepabeananModernStyles.tableCellMono}>
                      {row.work_order || '-'}
                    </TableCell>
                    <TableCell sx={kepabeananModernStyles.tableCell}>
                      {row.product_name || '-'}
                    </TableCell>
                    <TableCell sx={kepabeananModernStyles.tableCell}>
                      {row.start_date || '-'}
                    </TableCell>
                    <TableCell sx={kepabeananModernStyles.tableCell}>
                      {row.target_date || '-'}
                    </TableCell>
                    <TableCell sx={{ textAlign: 'center' }}>
                      <Chip 
                        label={row.status || 'Unknown'} 
                        size="small"
                        sx={{
                          fontWeight: 600,
                          bgcolor: getStatusBgColor(row.status),
                          color: getStatusColor(row.status),
                          borderRadius: 1,
                        }}
                      />
                    </TableCell>
                    <TableCell>
                      <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                        <Box sx={{ flexGrow: 1 }}>
                          <LinearProgress 
                            variant="determinate" 
                            value={progress} 
                            sx={{
                              height: 8,
                              borderRadius: 4,
                              bgcolor: 'rgba(0, 188, 212, 0.1)',
                              '& .MuiLinearProgress-bar': {
                                borderRadius: 4,
                                background: progress === 100 
                                  ? 'linear-gradient(90deg, #4caf50 0%, #66bb6a 100%)'
                                  : 'linear-gradient(90deg, #00bcd4 0%, #4dd0e1 100%)',
                              },
                            }}
                          />
                        </Box>
                        <Typography variant="caption" sx={{ fontWeight: 600, color: '#00bcd4', minWidth: 40 }}>
                          {progress}%
                        </Typography>
                      </Box>
                    </TableCell>
                    <TableCell sx={{ ...kepabeananModernStyles.tableCellBold, textAlign: 'right' }}>
                      {(row.material_used || 0).toLocaleString()}
                    </TableCell>
                    <TableCell sx={{ 
                      ...kepabeananModernStyles.tableCellBold, 
                      textAlign: 'right', 
                      color: '#4caf50' 
                    }}>
                      {(row.output || 0).toLocaleString()}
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
