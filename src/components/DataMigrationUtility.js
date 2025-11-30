import React, { useState } from 'react';
import {
  Box,
  Card,
  CardContent,
  Typography,
  Button,
  Alert,
  LinearProgress,
  List,
  ListItem,
  ListItemIcon,
  ListItemText,
  ListItemSecondaryAction,
  IconButton,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  Chip,
  Grid,
  Paper
} from '@mui/material';
import {
  SystemUpdateAlt as MigrationIcon,
  Warning as WarningIcon,
  CheckCircle as CheckCircleIcon,
  Error as ErrorIcon,
  Refresh as RefreshIcon,
  Delete as DeleteIcon,
  Info as InfoIcon,
  Backup as BackupIcon,
  RestoreFromTrash as RestoreIcon
} from '@mui/icons-material';

import unifiedInventoryService from '../services/unifiedInventoryService';

const DataMigrationUtility = () => {
  const [loading, setLoading] = useState(false);
  const [migrationResult, setMigrationResult] = useState(null);
  const [backupCreated, setBackupCreated] = useState(false);
  const [showConfirmDialog, setShowConfirmDialog] = useState(false);
  const [availableData, setAvailableData] = useState({
    warehouse: false,
    bridgeInventory: false,
    mutationTracking: false
  });

  // Check available legacy data
  const checkAvailableData = () => {
    try {
      const warehouseData = localStorage.getItem('warehouseData');
      const bridgeInventory = localStorage.getItem('bridgeInventory');
      const mutationTracking = localStorage.getItem('bridgeMutationTracking');

      setAvailableData({
        warehouse: !!(warehouseData && JSON.parse(warehouseData).consignments?.length > 0),
        bridgeInventory: !!(bridgeInventory && JSON.parse(bridgeInventory).length > 0),
        mutationTracking: !!(mutationTracking && JSON.parse(mutationTracking).length > 0)
      });
    } catch (error) {
      console.error('Error checking available data:', error);
    }
  };

  React.useEffect(() => {
    checkAvailableData();
  }, []);

  // Create backup of existing data
  const createBackup = async () => {
    try {
      const timestamp = new Date().toISOString().slice(0, 19).replace(/:/g, '-');
      
      // Create backup object
      const backup = {
        timestamp,
        version: '1.0.0',
        data: {
          warehouseData: localStorage.getItem('warehouseData'),
          bridgeInventory: localStorage.getItem('bridgeInventory'),
          bridgeCustomers: localStorage.getItem('bridgeCustomers'),
          bridgeVendorData: localStorage.getItem('bridgeVendorData'),
          bridgeMutationTracking: localStorage.getItem('bridgeMutationTracking'),
          bridgePICList: localStorage.getItem('bridgePICList')
        }
      };

      // Save backup
      const backupKey = `bridgeDataBackup_${timestamp}`;
      localStorage.setItem(backupKey, JSON.stringify(backup));
      
      // Also save current backup info
      const backupInfo = JSON.parse(localStorage.getItem('bridgeBackupInfo') || '[]');
      backupInfo.push({
        key: backupKey,
        timestamp,
        size: JSON.stringify(backup).length
      });
      localStorage.setItem('bridgeBackupInfo', JSON.stringify(backupInfo));
      
      setBackupCreated(true);
      return { success: true, backupKey };
    } catch (error) {
      console.error('Error creating backup:', error);
      return { success: false, error: error.message };
    }
  };

  // Analyze legacy data
  const analyzeLegacyData = () => {
    const analysis = {
      warehouse: { count: 0, sample: null },
      bridgeInventory: { count: 0, sample: null },
      mutationTracking: { count: 0, sample: null },
      potentialDuplicates: [],
      dataQuality: {}
    };

    try {
      // Analyze warehouse data
      const warehouseData = localStorage.getItem('warehouseData');
      if (warehouseData) {
        const warehouse = JSON.parse(warehouseData);
        analysis.warehouse.count = warehouse.consignments?.length || 0;
        analysis.warehouse.sample = warehouse.consignments?.[0] || null;
      }

      // Analyze bridge inventory data
      const bridgeInventory = localStorage.getItem('bridgeInventory');
      if (bridgeInventory) {
        const inventory = JSON.parse(bridgeInventory);
        analysis.bridgeInventory.count = Array.isArray(inventory) ? inventory.length : 0;
        analysis.bridgeInventory.sample = Array.isArray(inventory) ? inventory[0] : null;
      }

      // Analyze mutation tracking data
      const mutationTracking = localStorage.getItem('bridgeMutationTracking');
      if (mutationTracking) {
        const mutations = JSON.parse(mutationTracking);
        analysis.mutationTracking.count = Array.isArray(mutations) ? mutations.length : 0;
        analysis.mutationTracking.sample = Array.isArray(mutations) ? mutations[0] : null;
      }

      // Check for potential duplicates (items with same AWB/BL)
      const existingUnified = unifiedInventoryService.getAllItems();
      const potentialDuplicates = [];

      existingUnified.forEach(item => {
        const duplicates = existingUnified.filter(other => 
          other.id !== item.id && 
          other.awb === item.awb && 
          other.bl === item.bl
        );
        if (duplicates.length > 0) {
          potentialDuplicates.push({
            original: item,
            duplicates: duplicates
          });
        }
      });

      analysis.potentialDuplicates = potentialDuplicates;

      // Data quality assessment
      analysis.dataQuality = {
        warehouseComplete: analysis.warehouse.sample ? 
          !!(analysis.warehouse.sample.awbNumber && analysis.warehouse.sample.blNumber) : false,
        inventoryComplete: analysis.bridgeInventory.sample ?
          !!(analysis.bridgeInventory.sample.awb && analysis.bridgeInventory.sample.bl) : false,
        hasMissingFields: (() => {
          const items = [...(analysis.warehouse.sample ? [analysis.warehouse.sample] : []), 
                         ...(analysis.bridgeInventory.sample ? [analysis.bridgeInventory.sample] : [])];
          return items.some(item => !item.nama_barang || !item.pemilik);
        })()
      };

    } catch (error) {
      console.error('Error analyzing legacy data:', error);
    }

    return analysis;
  };

  // Perform migration
  const performMigration = async () => {
    setLoading(true);
    try {
      // Step 1: Create backup
      const backupResult = await createBackup();
      if (!backupResult.success) {
        throw new Error(`Backup failed: ${backupResult.error}`);
      }

      // Step 2: Run migration
      const migrationResult = await unifiedInventoryService.migrateFromLegacyData();

      // Step 3: Analyze results
      const postMigrationAnalysis = analyzeLegacyData();

      setMigrationResult({
        success: migrationResult.success,
        migratedCount: migrationResult.migratedCount,
        error: migrationResult.error,
        backupCreated: backupCreated,
        dataAnalysis: postMigrationAnalysis,
        timestamp: new Date().toISOString()
      });

      setShowConfirmDialog(false);
      
    } catch (error) {
      console.error('Migration error:', error);
      setMigrationResult({
        success: false,
        error: error.message,
        timestamp: new Date().toISOString()
      });
    } finally {
      setLoading(false);
    }
  };

  // Restore from backup
  const restoreFromBackup = (backupKey) => {
    try {
      const backup = JSON.parse(localStorage.getItem(backupKey));
      if (backup && backup.data) {
        Object.entries(backup.data).forEach(([key, value]) => {
          if (value !== null) {
            localStorage.setItem(key, value);
          } else {
            localStorage.removeItem(key);
          }
        });
        return { success: true };
      }
      return { success: false, error: 'Invalid backup data' };
    } catch (error) {
      return { success: false, error: error.message };
    }
  };

  // Get backup list
  const getBackupList = () => {
    try {
      return JSON.parse(localStorage.getItem('bridgeBackupInfo') || '[]')
        .sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp));
    } catch (error) {
      return [];
    }
  };

  const analysis = analyzeLegacyData();
  const backups = getBackupList();

  return (
    <Box sx={{ p: 3 }}>
      <Typography variant="h4" sx={{ mb: 3, display: 'flex', alignItems: 'center', gap: 1 }}>
        <MigrationIcon color="primary" />
        Data Migration Utility
      </Typography>

      {/* Current Data Status */}
      <Card sx={{ mb: 3 }}>
        <CardContent>
          <Typography variant="h6" gutterBottom>
            Legacy Data Analysis
          </Typography>
          <Grid container spacing={2}>
            <Grid item xs={12} md={4}>
              <Paper sx={{ p: 2, textAlign: 'center' }}>
                <Typography variant="h3" color="primary">
                  {analysis.warehouse.count}
                </Typography>
                <Typography variant="body2">Warehouse Entries</Typography>
                <Chip 
                  label={availableData.warehouse ? "Found" : "Not Found"} 
                  color={availableData.warehouse ? "success" : "default"}
                  size="small"
                  sx={{ mt: 1 }}
                />
              </Paper>
            </Grid>
            <Grid item xs={12} md={4}>
              <Paper sx={{ p: 2, textAlign: 'center' }}>
                <Typography variant="h3" color="primary">
                  {analysis.bridgeInventory.count}
                </Typography>
                <Typography variant="body2">Bridge Inventory Items</Typography>
                <Chip 
                  label={availableData.bridgeInventory ? "Found" : "Not Found"} 
                  color={availableData.bridgeInventory ? "success" : "default"}
                  size="small"
                  sx={{ mt: 1 }}
                />
              </Paper>
            </Grid>
            <Grid item xs={12} md={4}>
              <Paper sx={{ p: 2, textAlign: 'center' }}>
                <Typography variant="h3" color="primary">
                  {analysis.mutationTracking.count}
                </Typography>
                <Typography variant="body2">Mutation Records</Typography>
                <Chip 
                  label={availableData.mutationTracking ? "Found" : "Not Found"} 
                  color={availableData.mutationTracking ? "success" : "default"}
                  size="small"
                  sx={{ mt: 1 }}
                />
              </Paper>
            </Grid>
          </Grid>

          <Alert severity="info" sx={{ mt: 2 }}>
            <Typography variant="body2">
              This utility will consolidate your existing warehouse, inventory, and mutation data into a unified system.
              A backup of your current data will be created before migration.
            </Typography>
          </Alert>
        </CardContent>
      </Card>

      {/* Migration Actions */}
      <Card sx={{ mb: 3 }}>
        <CardContent>
          <Typography variant="h6" gutterBottom>
            Migration Actions
          </Typography>
          
          <Box sx={{ display: 'flex', gap: 2, mb: 2 }}>
            <Button
              variant="contained"
              startIcon={<MigrationIcon />}
              onClick={() => setShowConfirmDialog(true)}
              disabled={loading || (!availableData.warehouse && !availableData.bridgeInventory)}
            >
              Start Migration
            </Button>
            <Button
              variant="outlined"
              startIcon={<RefreshIcon />}
              onClick={checkAvailableData}
              disabled={loading}
            >
              Refresh Analysis
            </Button>
          </Box>

          {(availableData.warehouse || availableData.bridgeInventory) ? (
            <Alert severity="warning">
              Legacy data detected. Migration will consolidate this data into the new unified system.
            </Alert>
          ) : (
            <Alert severity="success">
              No legacy data found. Your system is already using the unified inventory format.
            </Alert>
          )}
        </CardContent>
      </Card>

      {/* Backup Management */}
      <Card sx={{ mb: 3 }}>
        <CardContent>
          <Typography variant="h6" gutterBottom>
            Backup Management
          </Typography>
          
          {backups.length > 0 ? (
            <List>
              {backups.map((backup) => (
                <ListItem key={backup.key} divider>
                  <ListItemIcon>
                    <BackupIcon color="primary" />
                  </ListItemIcon>
                  <ListItemText
                    primary={`Backup - ${new Date(backup.timestamp).toLocaleString('id-ID')}`}
                    secondary={`Size: ${(backup.size / 1024).toFixed(1)} KB`}
                  />
                  <ListItemSecondaryAction>
                    <Button
                      size="small"
                      startIcon={<RestoreIcon />}
                      onClick={() => {
                        if (window.confirm('Are you sure you want to restore this backup? This will overwrite current data.')) {
                          const result = restoreFromBackup(backup.key);
                          if (result.success) {
                            alert('Backup restored successfully!');
                            checkAvailableData();
                          } else {
                            alert(`Restore failed: ${result.error}`);
                          }
                        }
                      }}
                    >
                      Restore
                    </Button>
                  </ListItemSecondaryAction>
                </ListItem>
              ))}
            </List>
          ) : (
            <Typography variant="body2" color="textSecondary">
              No backups available. Backups are created automatically during migration.
            </Typography>
          )}
        </CardContent>
      </Card>

      {/* Migration Results */}
      {migrationResult && (
        <Card>
          <CardContent>
            <Typography variant="h6" gutterBottom>
              Migration Results
            </Typography>
            
            <Box sx={{ mb: 2 }}>
              {migrationResult.success ? (
                <Alert severity="success">
                  <Typography variant="body1">
                    Migration completed successfully!
                  </Typography>
                  <Typography variant="body2">
                    {migrationResult.migratedCount} items migrated to unified system.
                  </Typography>
                  {migrationResult.backupCreated && (
                    <Typography variant="body2">
                      Backup created before migration.
                    </Typography>
                  )}
                </Alert>
              ) : (
                <Alert severity="error">
                  <Typography variant="body1">
                    Migration failed!
                  </Typography>
                  <Typography variant="body2">
                    {migrationResult.error}
                  </Typography>
                </Alert>
              )}
            </Box>

            {migrationResult.dataAnalysis && (
              <Box>
                <Typography variant="subtitle1" gutterBottom>
                  Post-Migration Analysis:
                </Typography>
                <Grid container spacing={2}>
                  <Grid item xs={12} md={4}>
                    <Paper sx={{ p: 2, textAlign: 'center' }}>
                      <Typography variant="h4" color="success.main">
                        {unifiedInventoryService.getAllItems().length}
                      </Typography>
                      <Typography variant="body2">Total Unified Items</Typography>
                    </Paper>
                  </Grid>
                  <Grid item xs={12} md={4}>
                    <Paper sx={{ p: 2, textAlign: 'center' }}>
                      <Typography variant="h4" color="info.main">
                        {unifiedInventoryService.getStatistics().totalQuantity}
                      </Typography>
                      <Typography variant="body2">Total Quantity</Typography>
                    </Paper>
                  </Grid>
                  <Grid item xs={12} md={4}>
                    <Paper sx={{ p: 2, textAlign: 'center' }}>
                      <Typography variant="h4" color="warning.main">
                        {migrationResult.dataAnalysis.potentialDuplicates.length}
                      </Typography>
                      <Typography variant="body2">Potential Duplicates</Typography>
                    </Paper>
                  </Grid>
                </Grid>
              </Box>
            )}
          </CardContent>
        </Card>
      )}

      {/* Loading Overlay */}
      {loading && (
        <Box sx={{ position: 'fixed', top: 0, left: 0, right: 0, bottom: 0, bgcolor: 'rgba(0,0,0,0.5)', zIndex: 9999, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
          <Card sx={{ maxWidth: 400, width: '90%' }}>
            <CardContent>
              <Typography variant="h6" gutterBottom>
                Migrating Data...
              </Typography>
              <LinearProgress sx={{ mb: 2 }} />
              <Typography variant="body2" color="textSecondary">
                Please wait while we consolidate your data into the unified system.
                This process may take a few moments.
              </Typography>
            </CardContent>
          </Card>
        </Box>
      )}

      {/* Confirmation Dialog */}
      <Dialog open={showConfirmDialog} onClose={() => setShowConfirmDialog(false)}>
        <DialogTitle>
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
            <WarningIcon color="warning" />
            Confirm Migration
          </Box>
        </DialogTitle>
        <DialogContent>
          <Typography variant="body1" gutterBottom>
            This will consolidate your existing legacy data into the new unified inventory system.
          </Typography>
          
          <Box sx={{ my: 2 }}>
            <Typography variant="subtitle2" gutterBottom>
              What will be migrated:
            </Typography>
            <List dense>
              {availableData.warehouse && (
                <ListItem>
                  <ListItemIcon><CheckCircleIcon color="success" fontSize="small" /></ListItemIcon>
                  <ListItemText primary={`${analysis.warehouse.count} warehouse entries`} />
                </ListItem>
              )}
              {availableData.bridgeInventory && (
                <ListItem>
                  <ListItemIcon><CheckCircleIcon color="success" fontSize="small" /></ListItemIcon>
                  <ListItemText primary={`${analysis.bridgeInventory.count} inventory items`} />
                </ListItem>
              )}
              {availableData.mutationTracking && (
                <ListItem>
                  <ListItemIcon><CheckCircleIcon color="success" fontSize="small" /></ListItemIcon>
                  <ListItemText primary={`${analysis.mutationTracking.count} mutation records`} />
                </ListItem>
              )}
            </List>
          </Box>

          <Alert severity="warning">
            <Typography variant="body2">
              <strong>Important:</strong> A backup of your current data will be created automatically.
              You can restore this backup if needed. However, please ensure you don't have ongoing work
              in the old system during migration.
            </Typography>
          </Alert>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setShowConfirmDialog(false)}>Cancel</Button>
          <Button 
            variant="contained" 
            onClick={performMigration}
            disabled={loading}
          >
            Proceed with Migration
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
};

export default DataMigrationUtility;