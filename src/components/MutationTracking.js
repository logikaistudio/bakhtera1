import React, { useState, useEffect } from 'react';
import {
  Box,
  Grid,
  Paper,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Typography,
  Button,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  TextField,
  Select,
  MenuItem,
  FormControl,
  InputLabel,
  Chip,
  IconButton,
  Alert,
  Snackbar,
  Card,
  CardContent,
  Divider,
  List,
  ListItem,
  ListItemIcon,
  ListItemText,
  ListItemSecondaryAction,
  Tooltip,
  Fab
} from '@mui/material';
import {
  Add as AddIcon,
  Edit as EditIcon,
  Delete as DeleteIcon,
  Search as SearchIcon,
  Upload as UploadIcon,
  PictureAsPdf as PdfIcon,
  Image as ImageIcon,
  Description as DocumentIcon,
  Visibility as ViewIcon,
  TrendingUp as TrendingUpIcon,
  TrendingDown as TrendingDownIcon,
  Assessment as AssessmentIcon,
  Person as PersonIcon,
  Inventory as InventoryIcon
} from '@mui/icons-material';

import mutationTrackingService from '../services/mutationTrackingService';

const MutationTracking = ({ onNotification }) => {
  // State management
  const [mutations, setMutations] = useState([]);
  const [filteredMutations, setFilteredMutations] = useState([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedCondition, setSelectedCondition] = useState('all');
  const [selectedPIC, setSelectedPIC] = useState('all');
  const [selectedMutationType, setSelectedMutationType] = useState('all');
  const [dialogOpen, setDialogOpen] = useState(false);
  const [documentDialogOpen, setDocumentDialogOpen] = useState(false);
  const [statsDialogOpen, setStatsDialogOpen] = useState(false);
  const [selectedMutation, setSelectedMutation] = useState(null);
  const [selectedMutationForDocs, setSelectedMutationForDocs] = useState(null);
  const [loading, setLoading] = useState(false);
  const [notification, setNotification] = useState({ open: false, message: '', severity: 'success' });

  // Form state
  const [mutationForm, setMutationForm] = useState({
    mutationType: 'MASUK_WAREHOUSE',
    awb: '',
    bl: '',
    itemCode: '',
    itemName: '',
    quantity: 0,
    pic: '',
    condition: 'baik',
    notes: '',
    location: '',
    documentNumber: '',
    previousQuantity: 0,
    newQuantity: 0
  });

  // Document upload state
  const [uploadedDocuments, setUploadedDocuments] = useState([]);

  // Constants
  const CONDITIONS = mutationTrackingService.CONDITIONS;
  const MUTATION_TYPES = mutationTrackingService.MUTATION_TYPES;

  // Load mutations on component mount
  useEffect(() => {
    loadMutations();
  }, []);

  // Filter mutations when search criteria change
  useEffect(() => {
    filterMutations();
  }, [mutations, searchTerm, selectedCondition, selectedPIC, selectedMutationType]);

  const loadMutations = () => {
    try {
      const allMutations = mutationTrackingService.getAllMutations();
      setMutations(allMutations);
    } catch (error) {
      console.error('Error loading mutations:', error);
      showNotification('Failed to load mutations', 'error');
    }
  };

  const filterMutations = () => {
    let filtered = mutations;

    if (searchTerm) {
      filtered = filtered.filter(mutation =>
        mutation.awb?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        mutation.bl?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        mutation.itemName?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        mutation.pic?.toLowerCase().includes(searchTerm.toLowerCase())
      );
    }

    if (selectedCondition !== 'all') {
      filtered = filtered.filter(mutation => mutation.condition === selectedCondition);
    }

    if (selectedPIC !== 'all') {
      filtered = filtered.filter(mutation => mutation.pic === selectedPIC);
    }

    if (selectedMutationType !== 'all') {
      filtered = filtered.filter(mutation => mutation.mutationType === selectedMutationType);
    }

    setFilteredMutations(filtered);
  };

  const showNotification = (message, severity = 'success') => {
    setNotification({ open: true, message, severity });
  };

  const handleInputChange = (field) => (event) => {
    const value = event.target.value;
    setMutationForm(prev => ({
      ...prev,
      [field]: value
    }));

    // Auto-calculate previous quantity for stock tracking
    if (field === 'mutationType' && (value === 'MASUK_WAREHOUSE' || value === 'TPPB_LAIN' || value === 'RE_EXPORT' || value === 'PENJUALAN_DALAM_NEGERI')) {
      const currentStock = mutationTrackingService.calculateCurrentStock(
        mutationForm.itemCode,
        mutationForm.awb,
        mutationForm.bl
      );
      setMutationForm(prev => ({
        ...prev,
        previousQuantity: currentStock
      }));
    }
  };

  const handleSaveMutation = async () => {
    try {
      setLoading(true);

      // Validation
      if (!mutationForm.itemName || !mutationForm.pic || !mutationForm.quantity) {
        showNotification('Please fill all required fields', 'error');
        return;
      }

      if (mutationForm.mutationType === MUTATION_TYPES.ADJUST && !mutationForm.newQuantity) {
        showNotification('New quantity is required for adjustments', 'error');
        return;
      }

      // Calculate current stock for reference
      const currentStock = mutationTrackingService.calculateCurrentStock(
        mutationForm.itemCode,
        mutationForm.awb,
        mutationForm.bl
      );

      const mutationData = {
        ...mutationForm,
        previousQuantity: currentStock,
        documents: uploadedDocuments
      };

      if (selectedMutation) {
        // Update existing mutation
        mutationTrackingService.updateMutation(selectedMutation.id, mutationData);
        showNotification('Mutation updated successfully');
      } else {
        // Create new mutation with automatic dashboard tracking
        mutationTrackingService.createMutationWithDocuments(
          mutationData,
          uploadedDocuments,
          mutationForm.documentNumber
        );
        showNotification('Mutation recorded successfully with dashboard tracking');
      }

      loadMutations();
      handleCloseDialog();
      setUploadedDocuments([]);
    } catch (error) {
      console.error('Error saving mutation:', error);
      showNotification('Failed to save mutation', 'error');
    } finally {
      setLoading(false);
    }
  };

  const handleOpenDialog = (mutation = null) => {
    if (mutation) {
      setSelectedMutation(mutation);
      setMutationForm({
        mutationType: mutation.mutationType,
        awb: mutation.awb,
        bl: mutation.bl,
        itemCode: mutation.itemCode,
        itemName: mutation.itemName,
        quantity: mutation.quantity,
        pic: mutation.pic,
        condition: mutation.condition,
        notes: mutation.notes,
        location: mutation.location,
        documentNumber: mutation.documentNumber || '',
        previousQuantity: mutation.previousQuantity,
        newQuantity: mutation.newQuantity
      });
      setUploadedDocuments(mutation.documents || []);
    } else {
      setSelectedMutation(null);
      setMutationForm({
        mutationType: 'MASUK_WAREHOUSE',
        awb: '',
        bl: '',
        itemCode: '',
        itemName: '',
        quantity: 0,
        pic: '',
        condition: 'baik',
        notes: '',
        location: '',
        documentNumber: '',
        previousQuantity: 0,
        newQuantity: 0
      });
      setUploadedDocuments([]);
    }
    setDialogOpen(true);
  };

  const handleCloseDialog = () => {
    setDialogOpen(false);
    setSelectedMutation(null);
  };

  const handleDeleteMutation = async (mutation) => {
    if (window.confirm(`Are you sure you want to delete this mutation record?`)) {
      try {
        mutationTrackingService.deleteMutation(mutation.id);
        loadMutations();
        showNotification('Mutation deleted successfully');
      } catch (error) {
        console.error('Error deleting mutation:', error);
        showNotification('Failed to delete mutation', 'error');
      }
    }
  };

  const handleDocumentUpload = (event) => {
    const files = Array.from(event.target.files);
    
    files.forEach(file => {
      const document = {
        name: file.name,
        type: file.type,
        size: file.size,
        url: URL.createObjectURL(file) // In real app, upload to server
      };
      
      setUploadedDocuments(prev => [...prev, document]);
    });
  };

  const handleRemoveDocument = (index) => {
    setUploadedDocuments(prev => prev.filter((_, i) => i !== index));
  };

  const openDocumentDialog = (mutation) => {
    setSelectedMutationForDocs(mutation);
    setDocumentDialogOpen(true);
  };

  const getMutationTypeIcon = (type) => {
    switch (type) {
      case MUTATION_TYPES.MASUK_WAREHOUSE:
        return <TrendingUpIcon color="success" />;
      case MUTATION_TYPES.MENUJU_EVENT:
        return <AssessmentIcon color="primary" />;
      case MUTATION_TYPES.RE_EXPORT:
        return <TrendingDownIcon color="warning" />;
      case MUTATION_TYPES.TPPB_LAIN:
        return <InventoryIcon color="info" />;
      case MUTATION_TYPES.PENJUALAN_DALAM_NEGERI:
        return <TrendingDownIcon color="error" />;
      default:
        return <InventoryIcon />;
    }
  };

  const getConditionColor = (condition) => {
    switch (condition) {
      case CONDITIONS.BAIK:
        return 'success';
      case CONDITIONS.RUSAK:
        return 'error';
      case CONDITIONS.HABIS_PAKAI:
        return 'warning';
      case CONDITIONS.PENJUALAN_DN:
        return 'info';
      default:
        return 'default';
    }
  };

  const getConditionLabel = (condition) => {
    switch (condition) {
      case CONDITIONS.BAIK:
        return 'Baik';
      case CONDITIONS.RUSAK:
        return 'Rusak';
      case CONDITIONS.HABIS_PAKAI:
        return 'Habis Pakai';
      case CONDITIONS.PENJUALAN_DN:
        return 'Penjualan DN';
      default:
        return condition;
    }
  };

  const getMutationStats = () => {
    return mutationTrackingService.getMutationStats();
  };

  const getRecentMutations = () => {
    return mutationTrackingService.getRecentMutations(5);
  };

  const formatFileSize = (bytes) => {
    if (bytes === 0) return '0 Bytes';
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
  };

  const getFileIcon = (type) => {
    if (type.includes('pdf')) return <PdfIcon color="error" />;
    if (type.includes('image')) return <ImageIcon color="primary" />;
    return <DocumentIcon color="default" />;
  };

  // Get unique values for filters
  const uniquePICs = [...new Set(mutations.map(m => m.pic).filter(Boolean))];
  const stats = getMutationStats();
  const recentMutations = getRecentMutations();

  return (
    <Box>
      <Box display="flex" justifyContent="space-between" alignItems="center" mb={3}>
        <Typography variant="h4" sx={{ fontWeight: 'bold' }}>
          📊 Mutation Tracking
        </Typography>
        <Box display="flex" gap={1}>
          <Button 
            variant="outlined" 
            startIcon={<AssessmentIcon />} 
            onClick={() => setStatsDialogOpen(true)}
          >
            Statistics
          </Button>
          <Button 
            variant="contained" 
            startIcon={<AddIcon />} 
            onClick={() => handleOpenDialog()}
          >
            New Mutation
          </Button>
        </Box>
      </Box>

      {/* Quick Stats Cards */}
      <Grid container spacing={2} sx={{ mb: 3 }}>
        <Grid item xs={12} sm={6} md={3}>
          <Card sx={{ background: 'linear-gradient(135deg, #10b981 0%, #059669 100%)', color: 'white' }}>
            <CardContent>
              <Typography variant="h6">Total Mutations</Typography>
              <Typography variant="h3">{stats.totalMutations}</Typography>
              <Typography variant="body2">All Records</Typography>
            </CardContent>
          </Card>
        </Grid>
        <Grid item xs={12} sm={6} md={3}>
          <Card sx={{ background: 'linear-gradient(135deg, #3b82f6 0%, #1d4ed8 100%)', color: 'white' }}>
            <CardContent>
              <Typography variant="h6">Goods In</Typography>
              <Typography variant="h3">{stats.inboundCount}</Typography>
              <Typography variant="body2">IN Transactions</Typography>
            </CardContent>
          </Card>
        </Grid>
        <Grid item xs={12} sm={6} md={3}>
          <Card sx={{ background: 'linear-gradient(135deg, #ef4444 0%, #dc2626 100%)', color: 'white' }}>
            <CardContent>
              <Typography variant="h6">Goods Out</Typography>
              <Typography variant="h3">{stats.outboundCount}</Typography>
              <Typography variant="body2">OUT Transactions</Typography>
            </CardContent>
          </Card>
        </Grid>
        <Grid item xs={12} sm={6} md={3}>
          <Card sx={{ background: 'linear-gradient(135deg, #f59e0b 0%, #d97706 100%)', color: 'white' }}>
            <CardContent>
              <Typography variant="h6">Documents</Typography>
              <Typography variant="h3">{stats.documentsCount}</Typography>
              <Typography variant="body2">Attached Files</Typography>
            </CardContent>
          </Card>
        </Grid>
      </Grid>

      {/* Filters */}
      <Paper sx={{ p: 2, mb: 2 }}>
        <Grid container spacing={2}>
          <Grid item xs={12} md={4}>
            <TextField
              fullWidth
              label="Search mutations..."
              variant="outlined"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              InputProps={{
                startAdornment: <SearchIcon sx={{ mr: 1, color: 'text.secondary' }} />,
              }}
            />
          </Grid>
          <Grid item xs={12} md={2}>
            <FormControl fullWidth>
              <InputLabel>Jenis Mutasi</InputLabel>
              <Select
                value={selectedMutationType}
                onChange={(e) => setSelectedMutationType(e.target.value)}
                label="Jenis Mutasi"
              >
                <MenuItem value="all">Semua Jenis</MenuItem>
                <MenuItem value={MUTATION_TYPES.MASUK_WAREHOUSE}>Masuk Warehouse</MenuItem>
                <MenuItem value={MUTATION_TYPES.MENUJU_EVENT}>Menuju Event</MenuItem>
                <MenuItem value={MUTATION_TYPES.RE_EXPORT}>Re-Export</MenuItem>
                <MenuItem value={MUTATION_TYPES.TPPB_LAIN}>TPPB Lain</MenuItem>
                <MenuItem value={MUTATION_TYPES.PENJUALAN_DALAM_NEGERI}>Penjualan Dalam Negeri</MenuItem>
              </Select>
            </FormControl>
          </Grid>
          <Grid item xs={12} md={2}>
            <FormControl fullWidth>
              <InputLabel>Kondisi</InputLabel>
              <Select
                value={selectedCondition}
                onChange={(e) => setSelectedCondition(e.target.value)}
                label="Kondisi"
              >
                <MenuItem value="all">Semua Kondisi</MenuItem>
                <MenuItem value={CONDITIONS.BAIK}>Baik</MenuItem>
                <MenuItem value={CONDITIONS.RUSAK}>Rusak</MenuItem>
                <MenuItem value={CONDITIONS.HABIS_PAKAI}>Habis Pakai</MenuItem>
                <MenuItem value={CONDITIONS.PENJUALAN_DN}>Penjualan DN</MenuItem>
              </Select>
            </FormControl>
          </Grid>
          <Grid item xs={12} md={2}>
            <FormControl fullWidth>
              <InputLabel>PIC</InputLabel>
              <Select
                value={selectedPIC}
                onChange={(e) => setSelectedPIC(e.target.value)}
                label="PIC"
              >
                <MenuItem value="all">All PICs</MenuItem>
                {uniquePICs.map(pic => (
                  <MenuItem key={pic} value={pic}>{pic}</MenuItem>
                ))}
              </Select>
            </FormControl>
          </Grid>
        </Grid>
      </Paper>

      {/* Recent Mutations */}
      <Card sx={{ mb: 2 }}>
        <CardContent>
          <Typography variant="h6" gutterBottom>
            Recent Mutations
          </Typography>
          {recentMutations.length > 0 ? (
            <List>
              {recentMutations.map((mutation) => (
                <ListItem key={mutation.id} divider>
                  <ListItemIcon>
                    {getMutationTypeIcon(mutation.mutationType)}
                  </ListItemIcon>
                  <ListItemText
                    primary={`${mutation.itemName} (${mutation.quantity} units)`}
                    secondary={`${mutation.awb || mutation.bl} • ${mutation.pic} • ${new Date(mutation.timestamp).toLocaleString('id-ID')}`}
                  />
                  <Chip
                    label={getConditionLabel(mutation.condition)}
                    color={getConditionColor(mutation.condition)}
                    size="small"
                  />
                </ListItem>
              ))}
            </List>
          ) : (
            <Typography color="textSecondary">No mutations recorded yet</Typography>
          )}
        </CardContent>
      </Card>

      {/* Main Mutations Table */}
      <TableContainer component={Paper} sx={{ borderRadius: 2, boxShadow: '0 4px 20px rgba(0,0,0,0.08)' }}>
        <Table>
          <TableHead>
            <TableRow sx={{ background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)', color: 'white' }}>
              <TableCell sx={{ color: 'white', fontWeight: 'bold' }}>Timestamp</TableCell>
              <TableCell sx={{ color: 'white', fontWeight: 'bold' }}>Jenis Mutasi</TableCell>
              <TableCell sx={{ color: 'white', fontWeight: 'bold' }}>AWB/BL</TableCell>
              <TableCell sx={{ color: 'white', fontWeight: 'bold' }}>Item</TableCell>
              <TableCell sx={{ color: 'white', fontWeight: 'bold' }}>Quantity</TableCell>
              <TableCell sx={{ color: 'white', fontWeight: 'bold' }}>PIC</TableCell>
              <TableCell sx={{ color: 'white', fontWeight: 'bold' }}>Condition</TableCell>
              <TableCell sx={{ color: 'white', fontWeight: 'bold' }}>Location</TableCell>
              <TableCell sx={{ color: 'white', fontWeight: 'bold' }}>Dokumen Pendukung</TableCell>
              <TableCell sx={{ color: 'white', fontWeight: 'bold' }}>Actions</TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {filteredMutations.length === 0 ? (
              <TableRow>
                <TableCell colSpan={10} align="center" sx={{ py: 4 }}>
                  <Typography variant="body2" color="textSecondary">
                    No mutations found. Click "New Mutation" to create one.
                  </Typography>
                </TableCell>
              </TableRow>
            ) : filteredMutations.map((mutation) => (
              <TableRow key={mutation.id} hover>
                <TableCell>
                  <Typography variant="body2">
                    {new Date(mutation.timestamp).toLocaleString('id-ID')}
                  </Typography>
                </TableCell>
                <TableCell>
                  <Box display="flex" alignItems="center" gap={1}>
                    {getMutationTypeIcon(mutation.mutationType)}
                    <Typography variant="body2">
                      {mutation.mutationType}
                    </Typography>
                  </Box>
                </TableCell>
                <TableCell>
                  <Typography variant="body2" sx={{ fontFamily: 'monospace' }}>
                    {mutation.awb || mutation.bl || 'N/A'}
                  </Typography>
                </TableCell>
                <TableCell>
                  <Typography variant="body2">
                    {mutation.itemName}
                  </Typography>
                  {mutation.itemCode && (
                    <Typography variant="caption" color="textSecondary">
                      {mutation.itemCode}
                    </Typography>
                  )}
                </TableCell>
                <TableCell>
                  <Typography variant="body2" sx={{ fontWeight: 'bold' }}>
                    {mutation.quantity.toLocaleString()}
                  </Typography>
                  {mutation.mutationType === MUTATION_TYPES.ADJUST && (
                    <Typography variant="caption" color="textSecondary">
                      {mutation.previousQuantity} → {mutation.newQuantity}
                    </Typography>
                  )}
                </TableCell>
                <TableCell>
                  <Box display="flex" alignItems="center" gap={1}>
                    <PersonIcon fontSize="small" color="action" />
                    <Typography variant="body2">{mutation.pic}</Typography>
                  </Box>
                </TableCell>
                <TableCell>
                  <Chip
                    label={getConditionLabel(mutation.condition)}
                    color={getConditionColor(mutation.condition)}
                    size="small"
                  />
                </TableCell>
                <TableCell>
                  <Typography variant="body2">
                    {mutation.location || 'N/A'}
                  </Typography>
                </TableCell>
                <TableCell>
                  <Chip
                    icon={<DocumentIcon />}
                    label={mutation.documents?.length || 0}
                    size="small"
                    variant="outlined"
                    onClick={() => openDocumentDialog(mutation)}
                    sx={{ cursor: 'pointer' }}
                  />
                </TableCell>
                <TableCell>
                  <IconButton
                    size="small"
                    onClick={() => handleOpenDialog(mutation)}
                    sx={{ color: 'secondary.main' }}
                  >
                    <EditIcon fontSize="small" />
                  </IconButton>
                  <IconButton
                    size="small"
                    color="error"
                    onClick={() => handleDeleteMutation(mutation)}
                  >
                    <DeleteIcon fontSize="small" />
                  </IconButton>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </TableContainer>

      {/* Mutation Form Dialog */}
      <Dialog open={dialogOpen} onClose={handleCloseDialog} maxWidth="md" fullWidth>
        <DialogTitle>
          {selectedMutation ? 'Edit Mutation Record' : 'New Mutation Record'}
        </DialogTitle>
        <DialogContent>
          <Grid container spacing={2} sx={{ mt: 1 }}>
            <Grid item xs={12} md={6}>
              <FormControl fullWidth>
                <InputLabel>Jenis Mutasi Barang</InputLabel>
                <Select
                  value={mutationForm.mutationType}
                  onChange={handleInputChange('mutationType')}
                  label="Jenis Mutasi Barang"
                >
                  <MenuItem value={MUTATION_TYPES.MASUK_WAREHOUSE}>Masuk Warehouse</MenuItem>
                  <MenuItem value={MUTATION_TYPES.MENUJU_EVENT}>Menuju Event</MenuItem>
                  <MenuItem value={MUTATION_TYPES.RE_EXPORT}>Re-Export</MenuItem>
                  <MenuItem value={MUTATION_TYPES.TPPB_LAIN}>TPPB Lain</MenuItem>
                  <MenuItem value={MUTATION_TYPES.PENJUALAN_DALAM_NEGERI}>Penjualan Dalam Negeri</MenuItem>
                </Select>
              </FormControl>
            </Grid>
            
            <Grid item xs={12} md={6}>
              <FormControl fullWidth>
                <InputLabel>Kondisi Item</InputLabel>
                <Select
                  value={mutationForm.condition}
                  onChange={handleInputChange('condition')}
                  label="Kondisi Item"
                >
                  <MenuItem value={CONDITIONS.BAIK}>Baik (Good Condition)</MenuItem>
                  <MenuItem value={CONDITIONS.RUSAK}>Rusak (Damaged)</MenuItem>
                  <MenuItem value={CONDITIONS.HABIS_PAKAI}>Habis Pakai (Consumable)</MenuItem>
                  <MenuItem value={CONDITIONS.PENJUALAN_DN}>Penjualan DN (Domestic Sales)</MenuItem>
                </Select>
              </FormControl>
            </Grid>

            <Grid item xs={12} md={6}>
              <TextField
                fullWidth
                label="AWB Number"
                value={mutationForm.awb}
                onChange={handleInputChange('awb')}
                placeholder="e.g., AWB-2024-001"
              />
            </Grid>

            <Grid item xs={12} md={6}>
              <TextField
                fullWidth
                label="BL Number"
                value={mutationForm.bl}
                onChange={handleInputChange('bl')}
                placeholder="e.g., BL-2024-001"
              />
            </Grid>

            <Grid item xs={12} md={6}>
              <TextField
                fullWidth
                label="Item Code"
                value={mutationForm.itemCode}
                onChange={handleInputChange('itemCode')}
                placeholder="e.g., ITEM-001"
              />
            </Grid>

            <Grid item xs={12} md={6}>
              <TextField
                fullWidth
                label="Item Name"
                value={mutationForm.itemName}
                onChange={handleInputChange('itemName')}
                placeholder="Item description"
                required
              />
            </Grid>

            <Grid item xs={12} md={4}>
              <TextField
                fullWidth
                label="Quantity"
                type="number"
                value={mutationForm.quantity}
                onChange={handleInputChange('quantity')}
                required
              />
            </Grid>

            <Grid item xs={12} md={4}>
              <FormControl fullWidth>
                <InputLabel>PIC (Person in Charge)</InputLabel>
                <Select
                  value={mutationForm.pic}
                  onChange={handleInputChange('pic')}
                  label="PIC (Person in Charge)"
                  required
                >
                  {mutationTrackingService.getPICList().map(pic => (
                    <MenuItem key={pic} value={pic}>{pic}</MenuItem>
                  ))}
                </Select>
              </FormControl>
            </Grid>

            <Grid item xs={12} md={4}>
              <TextField
                fullWidth
                label="Location"
                value={mutationForm.location}
                onChange={handleInputChange('location')}
                placeholder="e.g., Warehouse A, Rack 5"
              />
            </Grid>

            <Grid item xs={12} md={4}>
              <TextField
                fullWidth
                label="No. Dokumen Pendukung"
                value={mutationForm.documentNumber}
                onChange={handleInputChange('documentNumber')}
                placeholder="e.g., DOC-2024-001, INV-001"
              />
            </Grid>

            {mutationForm.mutationType === MUTATION_TYPES.TPPB_LAIN && (
              <Grid item xs={12} md={6}>
                <TextField
                  fullWidth
                  label="Previous Quantity"
                  type="number"
                  value={mutationForm.previousQuantity}
                  onChange={handleInputChange('previousQuantity')}
                  disabled
                />
              </Grid>
            )}

            {mutationForm.mutationType === MUTATION_TYPES.TPPB_LAIN && (
              <Grid item xs={12} md={6}>
                <TextField
                  fullWidth
                  label="New Quantity"
                  type="number"
                  value={mutationForm.newQuantity}
                  onChange={handleInputChange('newQuantity')}
                  required
                />
              </Grid>
            )}

            <Grid item xs={12}>
              <TextField
                fullWidth
                label="Notes"
                multiline
                rows={3}
                value={mutationForm.notes}
                onChange={handleInputChange('notes')}
                placeholder="Additional notes or remarks"
              />
            </Grid>

            {/* Document Upload Section */}
            <Grid item xs={12}>
              <Divider sx={{ my: 2 }} />
              <Typography variant="h6" gutterBottom>
                📎 Dokumen Pendukung
              </Typography>
              
              <Button
                variant="outlined"
                component="label"
                startIcon={<UploadIcon />}
                sx={{ mb: 2 }}
              >
                Upload Dokumen (JPEG/PDF)
                <input
                  type="file"
                  multiple
                  accept=".pdf,.jpg,.jpeg,.png"
                  onChange={handleDocumentUpload}
                  style={{ display: 'none' }}
                />
              </Button>

              {uploadedDocuments.length > 0 && (
                <List>
                  {uploadedDocuments.map((doc, index) => (
                    <ListItem key={index} divider>
                      <ListItemIcon>
                        {getFileIcon(doc.type)}
                      </ListItemIcon>
                      <ListItemText
                        primary={doc.name}
                        secondary={`${formatFileSize(doc.size)} • ${doc.type}`}
                      />
                      <ListItemSecondaryAction>
                        <IconButton
                          edge="end"
                          color="error"
                          onClick={() => handleRemoveDocument(index)}
                        >
                          <DeleteIcon />
                        </IconButton>
                      </ListItemSecondaryAction>
                    </ListItem>
                  ))}
                </List>
              )}
            </Grid>
          </Grid>
        </DialogContent>
        <DialogActions>
          <Button onClick={handleCloseDialog}>Cancel</Button>
          <Button
            onClick={handleSaveMutation}
            variant="contained"
            disabled={loading}
          >
            {loading ? 'Saving...' : selectedMutation ? 'Update Mutation' : 'Record Mutation'}
          </Button>
        </DialogActions>
      </Dialog>

      {/* Statistics Dialog */}
      <Dialog open={statsDialogOpen} onClose={() => setStatsDialogOpen(false)} maxWidth="md" fullWidth>
        <DialogTitle>
          📊 Mutation Statistics
        </DialogTitle>
        <DialogContent>
          <Grid container spacing={3}>
            <Grid item xs={12} md={6}>
              <Card>
                <CardContent>
                  <Typography variant="h6" gutterBottom>
                    Breakdown Jenis Mutasi
                  </Typography>
                  <Box>
                    <Box display="flex" justifyContent="space-between" mb={1}>
                      <span>Masuk Warehouse:</span>
                      <strong>{stats.masukWarehouseCount}</strong>
                    </Box>
                    <Box display="flex" justifyContent="space-between" mb={1}>
                      <span>Menuju Event:</span>
                      <strong>{stats.menujuEventCount}</strong>
                    </Box>
                    <Box display="flex" justifyContent="space-between" mb={1}>
                      <span>Re-Export:</span>
                      <strong>{stats.reExportCount}</strong>
                    </Box>
                    <Box display="flex" justifyContent="space-between" mb={1}>
                      <span>TPPB Lain:</span>
                      <strong>{stats.tppbLainCount}</strong>
                    </Box>
                    <Box display="flex" justifyContent="space-between" mb={1}>
                      <span>Penjualan Dalam Negeri:</span>
                      <strong>{stats.penjualanDalamNegeriCount}</strong>
                    </Box>
                  </Box>
                </CardContent>
              </Card>
            </Grid>

            <Grid item xs={12} md={6}>
              <Card>
                <CardContent>
                  <Typography variant="h6" gutterBottom>
                    Analisis Kondisi Item
                  </Typography>
                  <Box>
                    <Box display="flex" justifyContent="space-between" mb={1}>
                      <Box display="flex" alignItems="center" gap={1}>
                        <Box width={12} height={12} bgcolor="success.main" borderRadius={1} />
                        <span>Baik (Good):</span>
                      </Box>
                      <strong>{stats.conditionCounts.baik}</strong>
                    </Box>
                    <Box display="flex" justifyContent="space-between" mb={1}>
                      <Box display="flex" alignItems="center" gap={1}>
                        <Box width={12} height={12} bgcolor="error.main" borderRadius={1} />
                        <span>Rusak (Damaged):</span>
                      </Box>
                      <strong>{stats.conditionCounts.rusak}</strong>
                    </Box>
                    <Box display="flex" justifyContent="space-between" mb={1}>
                      <Box display="flex" alignItems="center" gap={1}>
                        <Box width={12} height={12} bgcolor="warning.main" borderRadius={1} />
                        <span>Habis Pakai (Consumable):</span>
                      </Box>
                      <strong>{stats.conditionCounts.habis_pakai}</strong>
                    </Box>
                    <Box display="flex" justifyContent="space-between" mb={1}>
                      <Box display="flex" alignItems="center" gap={1}>
                        <Box width={12} height={12} bgcolor="info.main" borderRadius={1} />
                        <span>Penjualan DN (Domestic Sales):</span>
                      </Box>
                      <strong>{stats.conditionCounts.penjualan_dn}</strong>
                    </Box>
                  </Box>
                </CardContent>
              </Card>
            </Grid>

            <Grid item xs={12}>
              <Card>
                <CardContent>
                  <Typography variant="h6" gutterBottom>
                    PIC Activity
                  </Typography>
                  {Object.keys(stats.picActivity).length > 0 ? (
                    <Box>
                      {Object.entries(stats.picActivity).map(([pic, count]) => (
                        <Box key={pic} display="flex" justifyContent="space-between" mb={1}>
                          <span>{pic}:</span>
                          <strong>{count} mutations</strong>
                        </Box>
                      ))}
                    </Box>
                  ) : (
                    <Typography color="textSecondary">No PIC activity recorded</Typography>
                  )}
                </CardContent>
              </Card>
            </Grid>
          </Grid>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setStatsDialogOpen(false)}>Close</Button>
        </DialogActions>
      </Dialog>

      {/* Notification Snackbar */}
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

export default MutationTracking;