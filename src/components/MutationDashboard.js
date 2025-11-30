import React, { useState, useEffect } from 'react';
import {
  Box,
  Grid,
  Paper,
  Typography,
  Card,
  CardContent,
  Button,
  Chip,
  IconButton,
  List,
  ListItem,
  ListItemText,
  ListItemIcon,
  Divider,
  Alert,
  Snackbar
} from '@mui/material';
import {
  TrendingUp as TrendingUpIcon,
  TrendingDown as TrendingDownIcon,
  Assessment as AssessmentIcon,
  Refresh as RefreshIcon,
  Download as DownloadIcon,
  Visibility as ViewIcon,
  Inventory as InventoryIcon
} from '@mui/icons-material';

import mutationDashboardService from '../services/mutationDashboardService';

const MutationDashboard = () => {
  const [metrics, setMetrics] = useState(null);
  const [latestMutation, setLatestMutation] = useState(null);
  const [trends, setTrends] = useState([]);
  const [notification, setNotification] = useState({ open: false, message: '', severity: 'info' });
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    // Load initial data
    loadDashboardData();

    // Subscribe to mutation updates
    const unsubscribe = mutationDashboardService.subscribe(handleMutationUpdate);

    // Listen for dashboard updates
    const handleDashboardUpdate = (event) => {
      setMetrics(event.detail);
      setNotification({
        open: true,
        message: 'Dashboard data updated automatically',
        severity: 'success'
      });
    };

    window.addEventListener('dashboardMutationUpdate', handleDashboardUpdate);

    return () => {
      unsubscribe();
      window.removeEventListener('dashboardMutationUpdate', handleDashboardUpdate);
    };
  }, []);

  const loadDashboardData = async () => {
    setLoading(true);
    try {
      const realTimeMetrics = mutationDashboardService.getRealTimeMetrics();
      const mutationHistory = mutationDashboardService.getMutationHistory(10);
      
      setMetrics(realTimeMetrics);
      setLatestMutation(mutationHistory[0] || null);
      setTrends(realTimeMetrics?.mutationTrends || []);
    } catch (error) {
      console.error('Error loading dashboard data:', error);
      setNotification({
        open: true,
        message: 'Error loading dashboard data',
        severity: 'error'
      });
    } finally {
      setLoading(false);
    }
  };

  const handleMutationUpdate = (mutation) => {
    setLatestMutation(mutation);
    setNotification({
      open: true,
      message: `New mutation recorded: ${mutation.itemName}`,
      severity: 'info'
    });
  };

  const handleExportData = () => {
    try {
      const exportData = mutationDashboardService.exportMutationData();
      const csvContent = convertToCSV(exportData);
      downloadCSV(csvContent, `mutation_data_${new Date().toISOString().split('T')[0]}.csv`);
      setNotification({
        open: true,
        message: 'Data exported successfully',
        severity: 'success'
      });
    } catch (error) {
      console.error('Error exporting data:', error);
      setNotification({
        open: true,
        message: 'Error exporting data',
        severity: 'error'
      });
    }
  };

  const convertToCSV = (data) => {
    if (!data || data.length === 0) return '';
    
    const headers = Object.keys(data[0]);
    const csvContent = [
      headers.join(','),
      ...data.map(row => headers.map(header => `"${row[header] || ''}"`).join(','))
    ].join('\n');
    
    return csvContent;
  };

  const downloadCSV = (content, filename) => {
    const blob = new Blob([content], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement('a');
    link.href = URL.createObjectURL(blob);
    link.download = filename;
    link.click();
  };

  const getMutationTypeColor = (type) => {
    const colors = {
      'MASUK_WAREHOUSE': 'success',
      'MENUJU_EVENT': 'primary',
      'RE_EXPORT': 'warning',
      'TPPB_LAIN': 'info',
      'PENJUALAN_DALAM_NEGERI': 'error'
    };
    return colors[type] || 'default';
  };

  const getMutationTypeLabel = (type) => {
    const labels = {
      'MASUK_WAREHOUSE': 'Masuk Warehouse',
      'MENUJU_EVENT': 'Menuju Event',
      'RE_EXPORT': 'Re-Export',
      'TPPB_LAIN': 'TPPB Lain',
      'PENJUALAN_DALAM_NEGERI': 'Penjualan DN'
    };
    return labels[type] || type;
  };

  const getMutationTypeIcon = (type) => {
    switch (type) {
      case 'MASUK_WAREHOUSE':
        return <TrendingUpIcon color="success" />;
      case 'MENUJU_EVENT':
        return <AssessmentIcon color="primary" />;
      case 'RE_EXPORT':
        return <TrendingDownIcon color="warning" />;
      case 'TPPB_LAIN':
        return <InventoryIcon color="info" />;
      case 'PENJUALAN_DALAM_NEGERI':
        return <TrendingDownIcon color="error" />;
      default:
        return <InventoryIcon />;
    }
  };

  return (
    <Box sx={{ p: 3 }}>
      <Box display="flex" justifyContent="space-between" alignItems="center" mb={3}>
        <Typography variant="h4" sx={{ fontWeight: 'bold' }}>
          📊 Dashboard Mutasi Barang
        </Typography>
        <Box display="flex" gap={1}>
          <Button
            variant="outlined"
            startIcon={<RefreshIcon />}
            onClick={loadDashboardData}
            disabled={loading}
          >
            Refresh
          </Button>
          <Button
            variant="contained"
            startIcon={<DownloadIcon />}
            onClick={handleExportData}
          >
            Export Data
          </Button>
        </Box>
      </Box>

      {/* Key Metrics */}
      {metrics && (
        <Grid container spacing={2} sx={{ mb: 3 }}>
          <Grid item xs={12} sm={6} md={3}>
            <Card sx={{ background: 'linear-gradient(135deg, #10b981 0%, #059669 100%)', color: 'white' }}>
              <CardContent>
                <Typography variant="h6">Total Mutasi</Typography>
                <Typography variant="h3">{metrics.totalMutations}</Typography>
                <Typography variant="body2">Semua Records</Typography>
              </CardContent>
            </Card>
          </Grid>
          <Grid item xs={12} sm={6} md={3}>
            <Card sx={{ background: 'linear-gradient(135deg, #3b82f6 0%, #1d4ed8 100%)', color: 'white' }}>
              <CardContent>
                <Typography variant="h6">Hari Ini</Typography>
                <Typography variant="h3">{metrics.todayMutations}</Typography>
                <Typography variant="body2">Mutasi Terbaru</Typography>
              </CardContent>
            </Card>
          </Grid>
          <Grid item xs={12} sm={6} md={3}>
            <Card sx={{ background: 'linear-gradient(135deg, #f59e0b 0%, #d97706 100%)', color: 'white' }}>
              <CardContent>
                <Typography variant="h6">Masuk Warehouse</Typography>
                <Typography variant="h3">{metrics.stats?.masukWarehouseCount || 0}</Typography>
                <Typography variant="body2">Barang Masuk</Typography>
              </CardContent>
            </Card>
          </Grid>
          <Grid item xs={12} sm={6} md={3}>
            <Card sx={{ background: 'linear-gradient(135deg, #ef4444 0%, #dc2626 100%)', color: 'white' }}>
              <CardContent>
                <Typography variant="h6">Penjualan DN</Typography>
                <Typography variant="h3">{metrics.stats?.penjualanDalamNegeriCount || 0}</Typography>
                <Typography variant="body2">Dalam Negeri</Typography>
              </CardContent>
            </Card>
          </Grid>
        </Grid>
      )}

      <Grid container spacing={3}>
        {/* Latest Mutation */}
        <Grid item xs={12} md={6}>
          <Card>
            <CardContent>
              <Typography variant="h6" gutterBottom>
                🔄 Mutasi Terbaru
              </Typography>
              {latestMutation ? (
                <Box>
                  <Box display="flex" alignItems="center" gap={2} mb={2}>
                    {getMutationTypeIcon(latestMutation.type)}
                    <Box>
                      <Typography variant="body1" sx={{ fontWeight: 'bold' }}>
                        {latestMutation.item}
                      </Typography>
                      <Typography variant="body2" color="textSecondary">
                        {new Date(latestMutation.timestamp).toLocaleString('id-ID')}
                      </Typography>
                    </Box>
                  </Box>
                  <Box display="flex" gap={1}>
                    <Chip
                      label={getMutationTypeLabel(latestMutation.type)}
                      color={getMutationTypeColor(latestMutation.type)}
                      size="small"
                    />
                    <Chip
                      label={`${latestMutation.quantity} unit`}
                      variant="outlined"
                      size="small"
                    />
                    <Chip
                      label={latestMutation.pic}
                      variant="outlined"
                      size="small"
                    />
                  </Box>
                </Box>
              ) : (
                <Typography color="textSecondary">Belum ada mutasi tercatat</Typography>
              )}
            </CardContent>
          </Card>
        </Grid>

        {/* Mutation Statistics */}
        <Grid item xs={12} md={6}>
          <Card>
            <CardContent>
              <Typography variant="h6" gutterBottom>
                📈 Statistik Mutasi
              </Typography>
              {metrics?.stats && (
                <Box>
                  <Box display="flex" justifyContent="space-between" mb={1}>
                    <span>Masuk Warehouse:</span>
                    <strong>{metrics.stats.masukWarehouseCount}</strong>
                  </Box>
                  <Box display="flex" justifyContent="space-between" mb={1}>
                    <span>Menuju Event:</span>
                    <strong>{metrics.stats.menujuEventCount}</strong>
                  </Box>
                  <Box display="flex" justifyContent="space-between" mb={1}>
                    <span>Re-Export:</span>
                    <strong>{metrics.stats.reExportCount}</strong>
                  </Box>
                  <Box display="flex" justifyContent="space-between" mb={1}>
                    <span>TPPB Lain:</span>
                    <strong>{metrics.stats.tppbLainCount}</strong>
                  </Box>
                  <Box display="flex" justifyContent="space-between" mb={1}>
                    <span>Penjualan DN:</span>
                    <strong>{metrics.stats.penjualanDalamNegeriCount}</strong>
                  </Box>
                  <Box display="flex" justifyContent="space-between" mb={1}>
                    <span>Dokumen:</span>
                    <strong>{metrics.stats.documentsCount}</strong>
                  </Box>
                </Box>
              )}
            </CardContent>
          </Card>
        </Grid>

        {/* Mutation History */}
        <Grid item xs={12}>
          <Card>
            <CardContent>
              <Typography variant="h6" gutterBottom>
                📋 Riwayat Mutasi Terakhir
              </Typography>
              <List>
                {trends.slice(-5).reverse().map((trend, index) => (
                  <React.Fragment key={trend.date}>
                    <ListItem>
                      <ListItemIcon>
                        <InventoryIcon />
                      </ListItemIcon>
                      <ListItemText
                        primary={`${new Date(trend.date).toLocaleDateString('id-ID')} - ${trend.count} mutasi`}
                        secondary={
                          <Box display="flex" gap={1} mt={1}>
                            <Chip label={`Warehouse: ${trend.masukWarehouse}`} size="small" color="success" />
                            <Chip label={`Event: ${trend.menujuEvent}`} size="small" color="primary" />
                            <Chip label={`Re-Export: ${trend.reExport}`} size="small" color="warning" />
                            <Chip label={`DN: ${trend.penjualanDalamNegeri}`} size="small" color="error" />
                          </Box>
                        }
                      />
                    </ListItem>
                    {index < trends.length - 1 && <Divider />}
                  </React.Fragment>
                ))}
              </List>
            </CardContent>
          </Card>
        </Grid>
      </Grid>

      {/* Notification */}
      <Snackbar
        open={notification.open}
        autoHideDuration={4000}
        onClose={() => setNotification({ ...notification, open: false })}
        anchorOrigin={{ vertical: 'bottom', horizontal: 'right' }}
      >
        <Alert
          onClose={() => setNotification({ ...notification, open: false })}
          severity={notification.severity}
          sx={{ width: '100%' }}
        >
          {notification.message}
        </Alert>
      </Snackbar>
    </Box>
  );
};

export default MutationDashboard;