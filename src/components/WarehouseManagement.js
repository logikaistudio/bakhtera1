import React, { useState, useEffect, useCallback } from 'react';
import {
  Box,
  Button,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  TextField,
  Grid,
  Typography,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Paper,
  IconButton,
  Chip,
  FormControl,
  InputLabel,
  Select,
  MenuItem,
  Snackbar,
  Alert,
  Card,
  CardContent,
  List,
  ListItem,
  ListItemText,
  ListItemSecondaryAction,
  Fab,
  Tooltip,
  Autocomplete,
} from '@mui/material';
import {
  Add as AddIcon,
  Edit as EditIcon,
  Delete as DeleteIcon,
  Visibility as VisibilityIcon,
  Upload as UploadIcon,
  PictureAsPdf as PdfIcon,
  Image as ImageIcon,
  Description as DocumentIcon,
} from '@mui/icons-material';

import dataSyncService from '../services/dataSync';
import vendorService from '../services/vendorService';

// PDF Generation
import jsPDF from 'jspdf';
import 'jspdf-autotable';
import * as XLSX from 'xlsx';

// BC Categories for Indonesia Customs
const BC_CATEGORIES = [
  { value: 'BC 2.3', label: '🏭 BC 2.3 - Import dari Luar Negeri' },
  { value: 'BC 2.5', label: '💰 BC 2.5 - Penjualan Lokal' },
  { value: 'BC 2.7', label: '🔄 BC 2.7 - Transfer antar TPPh' },
  { value: 'BC 3.0', label: '↩️ BC 3.0 - Re-export' }
];

// Indonesian Cities
const INDONESIAN_CITIES = [
  { value: 'Jakarta', label: 'Jakarta' },
  { value: 'Surabaya', label: 'Surabaya' },
  { value: 'Bandung', label: 'Bandung' },
  { value: 'Medan', label: 'Medan' },
  { value: 'Semarang', label: 'Semarang' },
  { value: 'Makassar', label: 'Makassar' },
  { value: 'Palembang', label: 'Palembang' },
  { value: 'Denpasar', label: 'Denpasar' },
  { value: 'Manado', label: 'Manado' },
  { value: 'Balikpapan', label: 'Balikpapan' },
  { value: 'Pekanbaru', label: 'Pekanbaru' },
  { value: 'Bandar Lampung', label: 'Bandar Lampung' }
];

// Countries
const COUNTRIES = [
  { value: 'Singapore', label: '🇸🇬 Singapore' },
  { value: 'Malaysia', label: '🇲🇾 Malaysia' },
  { value: 'Thailand', label: '🇹🇭 Thailand' },
  { value: 'Vietnam', label: '🇻🇳 Vietnam' },
  { value: 'Philippines', label: '🇵🇭 Philippines' },
  { value: 'China', label: '🇨🇳 China' },
  { value: 'Japan', label: '🇯🇵 Japan' },
  { value: 'South Korea', label: '🇰🇷 South Korea' },
  { value: 'India', label: '🇮🇳 India' },
  { value: 'Australia', label: '🇦🇺 Australia' },
  { value: 'United States', label: '🇺🇸 United States' },
  { value: 'Germany', label: '🇩🇪 Germany' },
  { value: 'Netherlands', label: '🇳🇱 Netherlands' }
];

// Local storage key for user-added locations
const LOCATIONS_KEY = 'warehouseLocations';

// Sync locations with server when available. We still keep localStorage as fallback.
import { fetchLocations, createLocation } from '../services/kepabeananService';

const loadSavedLocations = () => {
  try {
    const raw = localStorage.getItem(LOCATIONS_KEY);
    if (!raw) return { countries: [], cities: [] };
    const parsed = JSON.parse(raw);
    return {
      countries: Array.isArray(parsed.countries) ? parsed.countries : [],
      cities: Array.isArray(parsed.cities) ? parsed.cities : []
    };
  } catch (e) {
    return { countries: [], cities: [] };
  }
};

const saveLocationToStore = (type, option) => {
  // option should be { value, label }
  const data = loadSavedLocations();
  if (type === 'country') {
    if (!data.countries.find(c => c.value === option.value)) {
      data.countries.push(option);
    }
  } else {
    if (!data.cities.find(c => c.value === option.value)) {
      data.cities.push(option);
    }
  }
  // persist locally
  try { localStorage.setItem(LOCATIONS_KEY, JSON.stringify(data)); } catch (e) { /* ignore */ }

  // also persist to server (best-effort)
  (async () => {
    try {
      await createLocation({ type: type === 'country' ? 'country' : 'city', value: option.value, label: option.label });
    } catch (e) {
      console.warn('Failed to persist location to server', e);
    }
  })();
};

// Get location options based on BC type
const getLocationOptions = (bcType, isOrigin = true) => {
  const saved = loadSavedLocations();
  const needCountries = bcType === 'BC 2.3' || bcType === 'BC 3.0';

  if (needCountries) {
    // merge defaults with saved countries (saved items are objects {value,label})
    const merged = [...COUNTRIES];
    saved.countries.forEach((c) => {
      if (!merged.find(m => m.value === c.value)) merged.push(c);
    });
    return merged;
  }

  // Indonesian cities by default
  const mergedCities = [...INDONESIAN_CITIES];
  saved.cities.forEach((c) => {
    if (!mergedCities.find(m => m.value === c.value)) mergedCities.push(c);
  });
  return mergedCities;
};

// Get location label based on BC type
const getLocationLabel = (bcType, isOrigin = true) => {
  const prefix = isOrigin ? 'Lokasi Asal' : 'Lokasi Tujuan';
  
  switch (bcType) {
    case 'BC 2.3': // Import from abroad
      return `${prefix} (Negara)`;
    case 'BC 2.5': // Local sales
      return `${prefix} (Kota Indonesia)`;
    case 'BC 2.7': // Transfer between TPPA
      return `${prefix} (Kota Indonesia)`;
    case 'BC 3.0': // Re-export
      return `${prefix} (Negara)`;
    default:
      return prefix;
  }
};

// Status options
const STATUS_OPTIONS = [
  { value: 'Proses BC', label: 'Proses BC' },
  { value: 'Inventory/Warehouse', label: 'Inventory/Warehouse' },
  { value: 'Exit', label: 'Exit' }
];

// Sample data for demonstration
const createSampleData = () => {
  const sampleConsignments = [
    {
      id: 'WH-1731234567001',
      awbNumber: 'AWB-001-2024',
      blNumber: 'BL-SIN-001',
      consignee: 'PT. Maju Jaya Tbk',
      asalBC: 'BC 2.3',
      asalLokasi: 'China',
      tujuanBC: 'BC 2.3',
      tujuanLokasi: 'Jakarta',
      tanggalMasuk: '2024-11-05',
      tanggalKeluar: '2024-11-12',
      status: 'Siap Keluar',
      keterangan: 'HS: 8517.62.00 - Electronics',
      lokasi: 'Gudang A, Zona 1, Rack B-05',
      documents: [
        {
          id: 'DOC-1731234567001',
          name: 'Invoice_Electronics.pdf',
          type: 'application/pdf',
          size: 245760,
          uploadDate: '2024-11-05T10:30:00.000Z',
          url: '#'
        },
        {
          id: 'DOC-1731234567002',
          name: 'Packing_List.jpg',
          type: 'image/jpeg',
          size: 1024000,
          uploadDate: '2024-11-05T10:35:00.000Z',
          url: '#'
        }
      ],
      createdAt: '2024-11-05T09:00:00.000Z',
      updatedAt: '2024-11-10T14:20:00.000Z'
    }
  ];

  return { consignments: sampleConsignments };
};

// Data service
const warehouseService = {
  getAll: () => {
    const data = localStorage.getItem('warehouseData');
    if (data) {
      return JSON.parse(data);
    } else {
      // Create sample data if none exists
      const sampleData = createSampleData();
      localStorage.setItem('warehouseData', JSON.stringify(sampleData));
      return sampleData;
    }
  },
  
  save: (data) => {
    localStorage.setItem('warehouseData', JSON.stringify(data));
  },
  
  create: (consignment) => {
    const data = warehouseService.getAll();
    
    // Ensure consignments array exists
    if (!data.consignments) {
      data.consignments = [];
    }
    
    const newConsignment = {
      ...consignment,
      id: `WH-${Date.now()}`,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      documents: consignment.documents || []
    };
    
    console.log('Before push - data.consignments length:', data.consignments.length);
    data.consignments.push(newConsignment);
    console.log('After push - data.consignments length:', data.consignments.length);
    
    warehouseService.save(data);
    console.log('Created consignment:', newConsignment);
    console.log('Saved data:', data);
    return newConsignment;
  },
  
  update: (id, updates) => {
    const data = warehouseService.getAll();
    
    // Ensure consignments array exists
    if (!data.consignments) {
      data.consignments = [];
    }
    
    const index = data.consignments.findIndex(c => c.id === id);
    console.log('Update - Found index:', index, 'for ID:', id);
    console.log('Update - Current consignments:', data.consignments.map(c => c.id));
    
    if (index !== -1) {
      const updated = { 
        ...data.consignments[index], 
        ...updates, 
        id: data.consignments[index].id, // Preserve ID
        createdAt: data.consignments[index].createdAt, // Preserve creation date
        updatedAt: new Date().toISOString() 
      };
      data.consignments[index] = updated;
      warehouseService.save(data);
      console.log('Updated consignment:', updated);
      console.log('Saved data:', data);
      return updated;
    }
    
    console.warn('Update failed - consignment not found with ID:', id);
    return null;
  },
  
  delete: (id) => {
    const data = warehouseService.getAll();
    data.consignments = data.consignments.filter(c => c.id !== id);
    warehouseService.save(data);
  }
};

// Confirmation Dialog Component
const ConfirmDialog = ({ open, onClose, onConfirm, title, message, loading = false }) => {
  return (
    <Dialog open={open} onClose={onClose}>
      <DialogTitle>{title}</DialogTitle>
      <DialogContent>
        <Typography>{message}</Typography>
      </DialogContent>
      <DialogActions>
        <Button onClick={onClose} disabled={loading}>Cancel</Button>
        <Button 
          onClick={onConfirm} 
          variant="contained" 
          color="error"
          disabled={loading}
        >
          {loading ? 'Deleting...' : 'Delete'}
        </Button>
      </DialogActions>
    </Dialog>
  );
};

// Document Management Component
const DocumentManager = ({ consignment, onDocumentsUpdate }) => {
  const [documents, setDocuments] = useState(consignment?.documents || []);
  const [uploading, setUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [uploadWarnings, setUploadWarnings] = useState([]);

  useEffect(() => {
    setDocuments(consignment?.documents || []);
  }, [consignment]);

  const readFileAsDataURL = (file) => new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result);
    reader.onerror = (err) => reject(err);
    reader.readAsDataURL(file);
  });

  const handleFileUpload = async (event) => {
    const files = Array.from(event.target.files || []);
    if (!files.length) return;

    const MAX_SIZE = 5 * 1024 * 1024; // 5MB per file
    const now = Date.now();
    const warnings = [];
    setUploadProgress(0);
    setUploadWarnings([]);
    setUploading(true);

    try {
      const validFiles = files.filter(file => {
        if (!['application/pdf', 'image/jpeg', 'image/png', 'image/jpg'].includes(file.type)) {
          warnings.push(`❌ ${file.name}: File type not supported (PDF, JPEG, PNG only)`);
          return false;
        }
        if (file.size > MAX_SIZE) {
          warnings.push(`⚠️ ${file.name}: File exceeds 5MB limit (${formatFileSize(file.size)})`);
          return false;
        }
        return true;
      });

      if (warnings.length > 0) {
        setUploadWarnings(warnings);
      }

      const newDocs = await Promise.all(validFiles.map(async (file, idx) => {
        const dataUrl = await readFileAsDataURL(file);
        setUploadProgress(Math.round(((idx + 1) / validFiles.length) * 100));
        return {
          id: `DOC-${now}-${idx}-${Math.random().toString(36).substr(2, 6)}`,
          name: file.name,
          type: file.type,
          size: file.size,
          uploadDate: new Date().toISOString(),
          url: dataUrl
        };
      }));

      const updated = [...documents, ...newDocs];
      setDocuments(updated);
      if (onDocumentsUpdate) onDocumentsUpdate(updated);
      setUploadProgress(0);
    } catch (err) {
      console.error('Document upload error:', err);
      setUploadWarnings([...uploadWarnings, `❌ Error: ${err.message}`]);
      setUploadProgress(0);
    } finally {
      setUploading(false);
    }
  };

  const handleDeleteDocument = (docId) => {
    const updated = documents.filter(doc => doc.id !== docId);
    setDocuments(updated);
    if (onDocumentsUpdate) onDocumentsUpdate(updated);
  };

  const getFileIcon = (type) => {
    if (type.includes('pdf')) return <PdfIcon color="error" />;
    if (type.includes('image')) return <ImageIcon color="primary" />;
    return <DocumentIcon color="disabled" />;
  };

  const isImageFile = (type) => type.includes('image');

  const formatFileSize = (bytes) => {
    if (!bytes) return '0 Bytes';
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
  };

  return (
    <Box>
      <Box display="flex" justifyContent="space-between" alignItems="center" mb={2}>
        <Typography variant="h6">📎 Dokumen</Typography>
        <Button
          variant="contained"
          component="label"
          startIcon={<UploadIcon />}
          size="small"
          color="primary"
          disabled={uploading}
        >
          {uploading ? `Uploading ${uploadProgress}%...` : 'Upload Dokumen'}
          <input
            type="file"
            multiple
            accept=".pdf,.jpg,.jpeg,.png"
            onChange={handleFileUpload}
            disabled={uploading}
            style={{ display: 'none' }}
          />
        </Button>
      </Box>

      {uploading && (
        <Box mb={2}>
          <Typography variant="body2" color="textSecondary" gutterBottom>
            Progress: {uploadProgress}%
          </Typography>
          <Box sx={{ width: '100%', height: 6, backgroundColor: '#e0e0e0', borderRadius: 1, overflow: 'hidden' }}>
            <Box sx={{ height: '100%', width: `${uploadProgress}%`, backgroundColor: '#4caf50', transition: 'width 0.3s ease' }} />
          </Box>
        </Box>
      )}

      {uploadWarnings.length > 0 && (
        <Box mb={2}>
          {uploadWarnings.map((warn, idx) => (
            <Alert key={idx} severity="warning" sx={{ mb: 1, fontSize: '0.85rem' }}>
              {warn}
            </Alert>
          ))}
        </Box>
      )}

      {documents.length === 0 ? (
        <Alert severity="info">Belum ada dokumen - Upload file (PDF, JPEG, PNG)</Alert>
      ) : (
        <Box>
          <Grid container spacing={2}>
            {documents.map((doc) => (
              <Grid item xs={12} key={doc.id}>
                <Card variant="outlined" sx={{ display: 'flex', alignItems: 'center', p: 1.5 }}>
                  {isImageFile(doc.type) && (
                    <Box
                      sx={{
                        width: 60,
                        height: 60,
                        borderRadius: 1,
                        marginRight: 2,
                        backgroundImage: `url(${doc.url})`,
                        backgroundSize: 'cover',
                        backgroundPosition: 'center',
                        border: '1px solid #ddd'
                      }}
                    />
                  )}
                  {!isImageFile(doc.type) && (
                    <Box sx={{ mr: 2, display: 'flex', alignItems: 'center', justifyContent: 'center', width: 60, height: 60, backgroundColor: '#f5f5f5', borderRadius: 1 }}>
                      {getFileIcon(doc.type)}
                    </Box>
                  )}

                  <Box sx={{ flex: 1 }}>
                    <Typography variant="body2" sx={{ fontWeight: 500 }}>
                      {doc.name}
                    </Typography>
                    <Typography variant="caption" color="textSecondary">
                      {formatFileSize(doc.size)} • {new Date(doc.uploadDate).toLocaleDateString('id-ID')}
                    </Typography>
                  </Box>

                  <Box display="flex" gap={1}>
                    <Button
                      size="small"
                      onClick={() => window.open(doc.url, '_blank')}
                    >
                      View
                    </Button>
                    <IconButton
                      size="small"
                      color="error"
                      onClick={() => handleDeleteDocument(doc.id)}
                    >
                      <DeleteIcon fontSize="small" />
                    </IconButton>
                  </Box>
                </Card>
              </Grid>
            ))}
          </Grid>
        </Box>
      )}
    </Box>
  );
};

// Form Dialog Component

const ConsignmentFormDialog = ({ open, onClose, onSave, consignment, loading }) => {
  const [formData, setFormData] = useState(consignment || {
    awbNumber: '',
    blNumber: '',
    shipper: '',
    asalBC: 'BC 2.3',
    asalLokasi: '',
    tujuanBC: 'BC 2.3',
    tujuanLokasi: '',
    tanggalMasuk: '',
    tanggalKeluar: '',
    status: 'Baru Masuk',
    lokasi: '',
    keterangan: '',
    documents: []
  });

  useEffect(() => {
    if (consignment) {
      // When editing, ensure all nested fields are initialized
      setFormData({
        ...consignment,
        noDokumen: consignment.noDokumen || '',
        tanggalDokumen: consignment.tanggalDokumen || '',
        quantity: consignment.quantity || { masuk: '', keluar: '' },
        dimensi: consignment.dimensi || { masuk: '', keluar: '' },
        berat: consignment.berat || { masuk: '', keluar: '' }
      });
    } else {
      // Reset for new entry
      setFormData({
        noDokumen: '',
        tanggalDokumen: '',
        awbNumber: '',
        blNumber: '',
        shipper: '',
        asalBC: 'BC 2.3',
        asalLokasi: '',
        tujuanBC: 'BC 2.3',
        tujuanLokasi: '',
        tanggalMasuk: '',
        jamMasuk: '',
        tanggalKeluar: '',
        jamKeluar: '',
        status: 'Proses BC',
        lokasi: '',
        keterangan: '',
        quantity: { masuk: '', keluar: '' },
        dimensi: { masuk: '', keluar: '' },
        berat: { masuk: '', keluar: '' },
        documents: []
      });
    }
  }, [consignment, open]);

  // vendors for shipper autocomplete
  const [vendors, setVendors] = useState([]);
  useEffect(() => {
    let mounted = true;
    (async () => {
      try {
        const local = dataSyncService.getVendorData?.() || [];
        if (local && local.length) {
          if (mounted) setVendors(local);
          return;
        }
      } catch (e) {
        // ignore
      }

      try {
        const apiVendors = await vendorService.fetchVendors();
        if (mounted) setVendors(apiVendors || []);
      } catch (e) {
        // ignore
      }
    })();
    return () => { mounted = false; };
  }, []);

  const handleChangeNested = (group, key, value) => {
    setFormData(prev => ({
      ...prev,
      [group]: {
        ...(prev[group] || {}),
        [key]: value
      }
    }));
  };

  // State for add-location dialog
  const [addLocDialog, setAddLocDialog] = useState({ open: false, field: null, isCountry: false });

  const handleOpenAddLocation = (fieldName, isCountry) => {
    setAddLocDialog({ open: true, field: fieldName, isCountry });
  };

  const handleAddLocationSave = (inputValue) => {
    const trimmed = (inputValue || '').trim();
    if (!trimmed) return;
    const option = { value: trimmed, label: trimmed };
    saveLocationToStore(addLocDialog.isCountry ? 'country' : 'city', option);
    // set the value into form
    setFormData(prev => ({ ...prev, [addLocDialog.field]: trimmed }));
    setAddLocDialog({ open: false, field: null, isCountry: false });
  };

  const handleCancelAddLocation = () => {
    setAddLocDialog({ open: false, field: null, isCountry: false });
  };

  const handleChange = (field, value) => {
    setFormData(prev => ({ ...prev, [field]: value }));
  };

  const handleSave = async () => {
    // Always just pass formData - parent will check consignment prop to determine if create/update
    console.log('Form handleSave called with formData:', formData);
    console.log('Consignment prop:', consignment);
    await onSave(formData);
  };

  const handleDocumentsUpdate = (documents) => {
    setFormData(prev => ({ ...prev, documents }));
  };

  return (
    <Dialog open={open} onClose={onClose} maxWidth="md" fullWidth>
      <DialogTitle>
        {consignment ? 'Edit Data' : 'Entry Data Baru'}
      </DialogTitle>
      <DialogContent>
        <Box sx={{ mt: 2 }}>
          <Grid container spacing={2}>
            <Grid item xs={12} sm={6}>
              <TextField
                fullWidth
                label="No. Dokumen"
                value={formData.noDokumen}
                onChange={(e) => handleChange('noDokumen', e.target.value)}
              />
            </Grid>
            
            <Grid item xs={12} sm={6}>
              <TextField
                fullWidth
                label="Tanggal Dokumen"
                type="date"
                value={formData.tanggalDokumen}
                onChange={(e) => handleChange('tanggalDokumen', e.target.value)}
                InputLabelProps={{ shrink: true }}
              />
            </Grid>
            
            <Grid item xs={12} sm={6}>
              <TextField
                fullWidth
                label="No. AWB"
                value={formData.awbNumber}
                onChange={(e) => handleChange('awbNumber', e.target.value)}
              />
            </Grid>
            
            <Grid item xs={12} sm={6}>
              <TextField
                fullWidth
                label="No. BL"
                value={formData.blNumber}
                onChange={(e) => handleChange('blNumber', e.target.value)}
              />
            </Grid>
            
            <Grid item xs={12} sm={6}>
              {consignment ? (
                <Autocomplete
                  disabled
                  options={vendors || []}
                  getOptionLabel={(opt) => opt.companyName || opt.name || opt.company || opt.id || ''}
                  value={vendors.find(v => (v.companyName || v.name || v.company || v.id) === formData.shipper) || null}
                  renderInput={(params) => (
                    <TextField {...params} label="Shipper (dari Vendor)" variant="outlined" fullWidth />
                  )}
                />
              ) : (
                <Autocomplete
                  options={vendors || []}
                  getOptionLabel={(opt) => opt.companyName || opt.name || opt.company || opt.id || ''}
                  value={vendors.find(v => (v.companyName || v.name || v.company || v.id) === formData.shipper) || null}
                  onChange={(e, newVal) => {
                    const label = newVal ? (newVal.companyName || newVal.name || newVal.company || newVal.id) : '';
                    handleChange('shipper', label);
                  }}
                  renderInput={(params) => (
                    <TextField {...params} label="Shipper (dari Vendor)" variant="outlined" fullWidth required />
                  )}
                  freeSolo
                  clearOnEscape
                />
              )}
            </Grid>
            
            <Grid item xs={12} sm={6}>
              <FormControl fullWidth>
                <InputLabel>Asal BC</InputLabel>
                <Select
                  value={formData.asalBC}
                  onChange={(e) => {
                    handleChange('asalBC', e.target.value);
                    // Clear origin location when BC type changes
                    handleChange('asalLokasi', '');
                  }}
                  label="Asal BC"
                >
                  {BC_CATEGORIES.map((bc) => (
                    <MenuItem key={bc.value} value={bc.value}>
                      {bc.label}
                    </MenuItem>
                  ))}
                </Select>
              </FormControl>
            </Grid>
            
            <Grid item xs={12} sm={6}>
              <FormControl fullWidth>
                <InputLabel>{getLocationLabel(formData.asalBC, true)}</InputLabel>
                <Select
                  value={formData.asalLokasi}
                  onChange={(e) => {
                    const val = e.target.value;
                    if (val === '__add__') {
                      const isCountry = formData.asalBC === 'BC 2.3' || formData.asalBC === 'BC 3.0';
                      handleOpenAddLocation('asalLokasi', isCountry);
                    } else {
                      handleChange('asalLokasi', val);
                    }
                  }}
                  label={getLocationLabel(formData.asalBC, true)}
                >
                  {getLocationOptions(formData.asalBC, true).map((option) => (
                    <MenuItem key={option.value} value={option.value}>
                      {option.label}
                    </MenuItem>
                  ))}
                  <MenuItem value="__add__"><em>+ Tambah {formData.asalBC === 'BC 2.3' || formData.asalBC === 'BC 3.0' ? 'Negara' : 'Kota'}</em></MenuItem>
                </Select>
              </FormControl>
            </Grid>
            
            <Grid item xs={12} sm={6}>
              <FormControl fullWidth>
                <InputLabel>Tujuan BC</InputLabel>
                <Select
                  value={formData.tujuanBC}
                  onChange={(e) => {
                    handleChange('tujuanBC', e.target.value);
                    // Clear destination location when BC type changes
                    handleChange('tujuanLokasi', '');
                  }}
                  label="Tujuan BC"
                >
                  {BC_CATEGORIES.map((bc) => (
                    <MenuItem key={bc.value} value={bc.value}>
                      {bc.label}
                    </MenuItem>
                  ))}
                </Select>
              </FormControl>
            </Grid>
            
            <Grid item xs={12} sm={6}>
              <FormControl fullWidth>
                <InputLabel>{getLocationLabel(formData.tujuanBC, false)}</InputLabel>
                <Select
                  value={formData.tujuanLokasi}
                  onChange={(e) => {
                    const val = e.target.value;
                    if (val === '__add__') {
                      const isCountry = formData.tujuanBC === 'BC 2.3' || formData.tujuanBC === 'BC 3.0';
                      handleOpenAddLocation('tujuanLokasi', isCountry);
                    } else {
                      handleChange('tujuanLokasi', val);
                    }
                  }}
                  label={getLocationLabel(formData.tujuanBC, false)}
                >
                  {getLocationOptions(formData.tujuanBC, false).map((option) => (
                    <MenuItem key={option.value} value={option.value}>
                      {option.label}
                    </MenuItem>
                  ))}
                  <MenuItem value="__add__"><em>+ Tambah {formData.tujuanBC === 'BC 2.3' || formData.tujuanBC === 'BC 3.0' ? 'Negara' : 'Kota'}</em></MenuItem>
                </Select>
              </FormControl>
            </Grid>
            
            <Grid item xs={12} sm={3}>
              <TextField
                fullWidth
                label="Tanggal Masuk"
                type="date"
                value={formData.tanggalMasuk}
                onChange={(e) => handleChange('tanggalMasuk', e.target.value)}
                InputLabelProps={{ shrink: true }}
                required
              />
            </Grid>
            
            <Grid item xs={12} sm={2}>
              <TextField
                fullWidth
                label="Jam Masuk"
                type="time"
                value={formData.jamMasuk || ''}
                onChange={(e) => handleChange('jamMasuk', e.target.value)}
                InputLabelProps={{ shrink: true }}
              />
            </Grid>

            <Grid item xs={12} sm={3}>
              <TextField
                fullWidth
                label="Tanggal Keluar"
                type="date"
                value={formData.tanggalKeluar}
                onChange={(e) => handleChange('tanggalKeluar', e.target.value)}
                InputLabelProps={{ shrink: true }}
              />
            </Grid>

            <Grid item xs={12} sm={2}>
              <TextField
                fullWidth
                label="Jam Keluar"
                type="time"
                value={formData.jamKeluar || ''}
                onChange={(e) => handleChange('jamKeluar', e.target.value)}
                InputLabelProps={{ shrink: true }}
              />
            </Grid>
            
            <Grid item xs={12} sm={6}>
              <FormControl fullWidth>
                <InputLabel>Status</InputLabel>
                <Select
                  value={formData.status}
                  onChange={(e) => handleChange('status', e.target.value)}
                  label="Status"
                >
                  {STATUS_OPTIONS.map((status) => (
                    <MenuItem key={status.value} value={status.value}>
                      {status.label}
                    </MenuItem>
                  ))}
                </Select>
              </FormControl>
            </Grid>
            
            <Grid item xs={12} sm={6}>
              <TextField
                fullWidth
                label="Lokasi"
                value={formData.lokasi}
                onChange={(e) => handleChange('lokasi', e.target.value)}
                placeholder="Warehouse location, zone, rack, etc."
              />
            </Grid>
            
            <Grid item xs={12}>
              <TextField
                fullWidth
                label="Keterangan (HS Code - Goods Type)"
                value={formData.keterangan}
                onChange={(e) => handleChange('keterangan', e.target.value)}
                placeholder="e.g., HS: 8517.62.00 - Electronics"
              />
            </Grid>

            <Grid item xs={12} sm={4}>
              <TextField
                fullWidth
                label="Quantity Masuk"
                type="number"
                value={formData.quantity?.masuk ?? formData.quantity ?? ''}
                onChange={(e) => handleChangeNested('quantity', 'masuk', e.target.value)}
                placeholder="e.g., 100"
              />
            </Grid>
            <Grid item xs={12} sm={4}>
              <TextField
                fullWidth
                label="Quantity Keluar"
                type="number"
                value={formData.quantity?.keluar ?? ''}
                onChange={(e) => handleChangeNested('quantity', 'keluar', e.target.value)}
                placeholder="e.g., 50"
              />
            </Grid>

            <Grid item xs={12} sm={4}>
              <TextField
                fullWidth
                label="Dimensi (P x L x T) Masuk"
                value={formData.dimensi?.masuk ?? ''}
                onChange={(e) => handleChangeNested('dimensi', 'masuk', e.target.value)}
                placeholder="e.g., 120x80x60 cm"
              />
            </Grid>
            <Grid item xs={12} sm={4}>
              <TextField
                fullWidth
                label="Dimensi (P x L x T) Keluar"
                value={formData.dimensi?.keluar ?? ''}
                onChange={(e) => handleChangeNested('dimensi', 'keluar', e.target.value)}
                placeholder="e.g., 120x80x60 cm"
              />
            </Grid>

            <Grid item xs={12} sm={4}>
              <TextField
                fullWidth
                label="Berat Masuk (kg)"
                type="number"
                value={formData.berat?.masuk ?? ''}
                onChange={(e) => handleChangeNested('berat', 'masuk', e.target.value)}
                placeholder="e.g., 150"
              />
            </Grid>
            <Grid item xs={12} sm={4}>
              <TextField
                fullWidth
                label="Berat Keluar (kg)"
                type="number"
                value={formData.berat?.keluar ?? ''}
                onChange={(e) => handleChangeNested('berat', 'keluar', e.target.value)}
                placeholder="e.g., 75"
              />
            </Grid>

          </Grid>

          {/* Document Management */}
          {consignment && (
            <Box sx={{ mt: 3 }}>
              <DocumentManager 
                consignment={consignment} 
                onDocumentsUpdate={handleDocumentsUpdate}
              />
            </Box>
          )}
        </Box>
      </DialogContent>
      {/* Add location dialog (inline) */}
      <Dialog open={addLocDialog.open} onClose={handleCancelAddLocation}>
        <DialogTitle>Tambah {addLocDialog.isCountry ? 'Negara' : 'Kota'}</DialogTitle>
        <DialogContent>
          <TextField
            autoFocus
            margin="dense"
            label={addLocDialog.isCountry ? 'Nama Negara' : 'Nama Kota'}
            fullWidth
            variant="standard"
            onChange={(e) => {
              setAddLocDialog(prev => ({ ...prev, value: e.target.value }));
            }}
            defaultValue=""
          />
        </DialogContent>
        <DialogActions>
          <Button onClick={handleCancelAddLocation}>Cancel</Button>
          <Button onClick={() => handleAddLocationSave(addLocDialog.value)} variant="contained">Save</Button>
        </DialogActions>
      </Dialog>

      <DialogActions>
        <Button onClick={onClose}>Cancel</Button>
        <Button 
          onClick={handleSave} 
          variant="contained" 
          disabled={loading}
        >
          {loading ? 'Saving...' : 'Save'}
        </Button>
      </DialogActions>
    </Dialog>
  );
};

// Detail View Dialog Component
const DetailViewDialog = ({ open, onClose, consignment, onEdit, onDelete, onDispatch, dispatchLoading }) => {
  if (!consignment) return null;

  const getBCInfo = (bcType) => {
    const bcInfo = {
      'BC 2.3': {
        title: 'Import dari Luar Negeri',
        description: 'Barang masuk dari luar negeri',
        color: 'success'
      },
      'BC 2.5': {
        title: 'Penjualan Lokal',
        description: 'Barang dijual di dalam negeri',
        color: 'warning'
      },
      'BC 2.7': {
        title: 'Transfer antar TPPh',
        description: 'Pindah gudang ke TPPh lain',
        color: 'info'
      },
      'BC 3.0': {
        title: 'Re-export',
        description: 'Barang dikembalikan ke luar negeri',
        color: 'error'
      }
    };
    return bcInfo[bcType] || bcInfo['BC 2.3'];
  };

  const bcInfo = getBCInfo(consignment.asalBC);
  const isDispatched = consignment.dispatchedToInventory === true;

  return (
    <Dialog open={open} onClose={onClose} maxWidth="lg" fullWidth>
      <DialogTitle>
        <Box display="flex" justifyContent="space-between" alignItems="center">
          <Typography variant="h6">Detail Data</Typography>
          <Chip 
            label={consignment.status} 
            color={
              consignment.status === 'Sudah Keluar' ? 'success' :
              consignment.status === 'Siap Keluar' ? 'primary' :
              consignment.status === 'Selesai BC' ? 'info' : 'warning'
            }
          />
        </Box>
      </DialogTitle>
      <DialogContent>
        <Grid container spacing={3}>
          {/* Basic Information */}
          <Grid item xs={12}>
            <Card variant="outlined">
              <CardContent>
                <Typography variant="h6" gutterBottom>
                  📋 Basic Information
                </Typography>
                <Grid container spacing={2}>
                  <Grid item xs={12} sm={6}>
                    <Typography variant="body2" color="textSecondary">AWB Number</Typography>
                    <Typography variant="body1" sx={{ fontFamily: 'monospace' }}>
                      {consignment.awbNumber || 'N/A'}
                    </Typography>
                  </Grid>
                  <Grid item xs={12} sm={6}>
                    <Typography variant="body2" color="textSecondary">BL Number</Typography>
                    <Typography variant="body1" sx={{ fontFamily: 'monospace' }}>
                      {consignment.blNumber || 'N/A'}
                    </Typography>
                  </Grid>
                  <Grid item xs={12}>
                    <Typography variant="body2" color="textSecondary">Shipper</Typography>
                    <Typography variant="body1">
                      {consignment.shipper || consignment.vendor || consignment.consignee || 'N/A'}
                    </Typography>
                  </Grid>
                  <Grid item xs={12}>
                    <Typography variant="body2" color="textSecondary">Tujuan Barang</Typography>
                    <Typography variant="body1">
                      {consignment.tujuanBarang || 'N/A'}
                    </Typography>
                  </Grid>
                </Grid>
              </CardContent>
            </Card>
          </Grid>

          {/* BC Information */}
          <Grid item xs={12}>
            <Card variant="outlined">
              <CardContent>
                <Typography variant="h6" gutterBottom>
                  🏛️ BC Category
                </Typography>
                <Box display="flex" alignItems="center" gap={2}>
                  <Chip 
                    label={consignment.asalBC} 
                    color={bcInfo.color}
                    variant="outlined"
                  />
                  <Box>
                    <Typography variant="body1" sx={{ fontWeight: 'bold' }}>
                      {bcInfo.title}
                    </Typography>
                    <Typography variant="body2" color="textSecondary">
                      {bcInfo.description}
                    </Typography>
                  </Box>
                </Box>
              </CardContent>
            </Card>
          </Grid>

          {/* Timeline */}
          <Grid item xs={12} sm={6}>
            <Card variant="outlined">
              <CardContent>
                <Typography variant="h6" gutterBottom>
                  📅 Waktu Masuk
                </Typography>
                <Box display="flex" flexDirection="column" gap={1}>
                  <Box>
                    <Typography variant="body2" color="textSecondary">Tanggal Masuk</Typography>
                    <Typography variant="body1">
                      {consignment.tanggalMasuk ? new Date(consignment.tanggalMasuk).toLocaleDateString('id-ID') : 'N/A'}
                    </Typography>
                  </Box>
                  <Box>
                    <Typography variant="body2" color="textSecondary">Jam Masuk</Typography>
                    <Typography variant="body1" sx={{ fontFamily: 'monospace' }}>
                      {consignment.jamMasuk || 'N/A'}
                    </Typography>
                  </Box>
                </Box>
              </CardContent>
            </Card>
          </Grid>

          <Grid item xs={12} sm={6}>
            <Card variant="outlined">
              <CardContent>
                <Typography variant="h6" gutterBottom>
                  📅 Waktu Keluar
                </Typography>
                <Box display="flex" flexDirection="column" gap={1}>
                  <Box>
                    <Typography variant="body2" color="textSecondary">Tanggal Keluar</Typography>
                    <Typography variant="body1">
                      {consignment.tanggalKeluar ? new Date(consignment.tanggalKeluar).toLocaleDateString('id-ID') : 'N/A'}
                    </Typography>
                  </Box>
                  <Box>
                    <Typography variant="body2" color="textSecondary">Jam Keluar</Typography>
                    <Typography variant="body1" sx={{ fontFamily: 'monospace' }}>
                      {consignment.jamKeluar || 'N/A'}
                    </Typography>
                  </Box>
                </Box>
              </CardContent>
            </Card>
          </Grid>

          <Grid item xs={12} sm={6}>
            <Card variant="outlined">
              <CardContent>
                <Typography variant="h6" gutterBottom>
                  📍 Location
                </Typography>
                <Typography variant="body1">
                  {consignment.lokasi || 'Location not specified'}
                </Typography>
              </CardContent>
            </Card>
          </Grid>

          {/* Notes */}
          {consignment.keterangan && (
            <Grid item xs={12}>
              <Card variant="outlined">
                <CardContent>
                  <Typography variant="h6" gutterBottom>
                    📝 Notes
                  </Typography>
                  <Typography variant="body1">
                    {consignment.keterangan}
                  </Typography>
                </CardContent>
              </Card>
            </Grid>
          )}

          {/* Documents */}
          <Grid item xs={12}>
            <DocumentManager consignment={consignment} />
          </Grid>
        </Grid>
      </DialogContent>
      <DialogActions>
        <Button onClick={onClose}>Close</Button>
        {consignment.status === 'Sudah Keluar' && !isDispatched && (
          <Button
            variant="contained"
            color="success"
            onClick={() => onDispatch(consignment)}
            disabled={dispatchLoading}
          >
            {dispatchLoading ? 'Dispatching...' : 'Dispatch to Inventory'}
          </Button>
        )}
        {isDispatched && (
          <Chip
            label="✓ Dispatched to Inventory"
            color="success"
            variant="outlined"
            icon={<VisibilityIcon />}
          />
        )}
        <Button
          variant="contained"
          startIcon={<EditIcon />}
          onClick={() => {
            onEdit(consignment);
          }}
        >
          Edit
        </Button>
      </DialogActions>
      
      {/* Delete Section at Bottom */}
      <Box sx={{
        mt: 2,
        p: 2,
        borderTop: '1px solid #e0e0e0',
        backgroundColor: '#fafafa',
        display: 'flex',
        justifyContent: 'center'
      }}>
        <Button
          variant="outlined"
          color="error"
          startIcon={<DeleteIcon />}
          size="small"
          onClick={() => {
            onDelete(consignment);
          }}
        >
          Delete Entry
        </Button>
      </Box>
    </Dialog>
  );
};

// Main Warehouse Management Component
const WarehouseManagement = () => {
  const LOCAL_API = process.env.REACT_APP_LOCAL_STORAGE_SERVER_URL || '';
  const [consignments, setConsignments] = useState([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [dialogOpen, setDialogOpen] = useState(false);
  const [detailDialogOpen, setDetailDialogOpen] = useState(false);
  const [selectedConsignment, setSelectedConsignment] = useState(null);
  const [confirmDialog, setConfirmDialog] = useState({ open: false, consignment: null });
  const [loading, setLoading] = useState(false);
  const [dispatchLoading, setDispatchLoading] = useState(false);
  const [notification, setNotification] = useState({ open: false, message: '', severity: 'success' });
  const [refreshTrigger, setRefreshTrigger] = useState(0);

  // Load data
  const loadData = useCallback(() => {
    console.log('loadData called');
    const data = warehouseService.getAll();
    console.log('Loaded data from service:', data);
    setConsignments(data.consignments || []);
    console.log('Set consignments state to:', data.consignments || []);
  }, []);

  // Load data whenever refreshTrigger changes
  useEffect(() => {
    loadData();
  }, [loadData, refreshTrigger]);

  // Filter consignments
  const filteredConsignments = consignments.filter(consignment => {
    const shipperVal = (consignment.shipper || consignment.vendor || consignment.consignee || '').toLowerCase();
    const matchesSearch =
      consignment.awbNumber?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      consignment.blNumber?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      shipperVal.includes(searchTerm.toLowerCase()) ||
      (consignment.tujuanBarang || '').toLowerCase().includes(searchTerm.toLowerCase());
    return matchesSearch;
  });

  // CRUD operations
  const handleAdd = () => {
    setSelectedConsignment(null);
    setDialogOpen(true);
  };

  const handleEdit = (consignment) => {
    setSelectedConsignment(consignment);
    setDialogOpen(true);
  };

  // Helper function for safe server sync (completely non-blocking)
  const syncToLocalServer = async (method, url, data) => {
    // Fire and forget - no await, no try-catch that blocks
    fetch(url, {
      method,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data)
    }).catch(err => {
      // Silently fail - server sync is optional
      console.debug('Server sync skipped:', err.message);
    });
  };

  const handleSave = async (data) => {
    console.log('Parent handleSave called with data:', data);
    console.log('selectedConsignment:', selectedConsignment);
    
    setLoading(true);
    try {
      let result;
      if (selectedConsignment) {
        // Update existing consignment
        console.log('Updating consignment with ID:', selectedConsignment.id);
        result = warehouseService.update(selectedConsignment.id, data);
        setNotification({ open: true, message: 'Consignment berhasil diperbarui!', severity: 'success' });
        // Non-blocking server sync
        syncToLocalServer('PUT', `${LOCAL_API}/api/consignments/${encodeURIComponent(result.id)}`, result);
      } else {
        // Create new consignment
        console.log('Creating new consignment');
        result = warehouseService.create(data);
        setNotification({ open: true, message: 'Consignment berhasil dibuat!', severity: 'success' });
        // Non-blocking server sync
        syncToLocalServer('POST', `${LOCAL_API}/api/consignments`, result);
      }
      
      console.log('Result after save:', result);
      
      // Auto-trigger tanggalMasuk if status is Inventory/Warehouse
      if (result && result.status === 'Inventory/Warehouse' && !result.tanggalMasuk) {
        console.log('Auto-setting tanggalMasuk for Inventory status');
        const today = new Date().toISOString().split('T')[0];
        result.tanggalMasuk = today;
        result.jamMasuk = new Date().toTimeString().split(' ')[0];
        warehouseService.update(result.id, result);
      }
      
      // Close all dialogs
      setDialogOpen(false);
      setDetailDialogOpen(false);
      setSelectedConsignment(null);
      
      // Trigger data refresh with small delay to ensure localStorage is updated
      setTimeout(() => {
        console.log('Triggering refresh');
        setRefreshTrigger(prev => prev + 1);
      }, 100);
    } catch (error) {
      console.error('Save error:', error);
      setNotification({ 
        open: true, 
        message: `Error menyimpan consignment: ${error.message}`, 
        severity: 'error' 
      });
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = (consignment) => {
    setConfirmDialog({ open: true, consignment });
  };

  const confirmDelete = async () => {
    setLoading(true);
    try {
      const consignmentId = confirmDialog.consignment.id;
      
      // delete locally first
      warehouseService.delete(consignmentId);
      setNotification({ open: true, message: 'Consignment berhasil dihapus!', severity: 'success' });
      
      // attempt to delete on local storage server (non-blocking)
      syncToLocalServer('DELETE', `${LOCAL_API}/api/consignments/${encodeURIComponent(consignmentId)}`);
      
      setConfirmDialog({ open: false, consignment: null });
      setDetailDialogOpen(false);
      setSelectedConsignment(null);
      
      // Force reload data
      setTimeout(() => {
        setRefreshTrigger(prev => prev + 1);
      }, 100);
    } catch (error) {
      console.error('Delete error:', error);
      setNotification({ 
        open: true, 
        message: `Error menghapus consignment: ${error.message}`, 
        severity: 'error' 
      });
    } finally {
      setLoading(false);
    }
  };

  const handleView = (consignment) => {
    setSelectedConsignment(consignment);
    setDetailDialogOpen(true);
  };

  const handleEditFromDetail = (consignment) => {
    setDetailDialogOpen(false);
    // Refresh data terlebih dahulu untuk memastikan kita punya data terbaru
    const latestData = warehouseService.getAll();
    const latest = latestData.consignments.find(c => c.id === consignment.id);
    setSelectedConsignment(latest || consignment);
    setDialogOpen(true);
  };

  const handleDeleteFromDetail = (consignment) => {
    setDetailDialogOpen(false);
    setConfirmDialog({ open: true, consignment });
  };

  // Dispatch consignment to inventory
  const handleDispatch = async (consignment) => {
    // Parse SKU from keterangan (format: "HS: XXXX - Description")
    const keteranganParts = (consignment.keterangan || '').split(' - ');
    const hsCode = keteranganParts[0]?.replace('HS: ', '').trim();
    
    if (!hsCode) {
      setNotification({ 
        open: true, 
        message: 'Cannot dispatch: HS Code not found in description. Please edit and add HS Code.', 
        severity: 'error' 
      });
      return;
    }

    // Get warehouse from tujuan lokasi - simplified: use first matching warehouse name
    // For now, we'll prompt user to select which warehouse this consignment is being dispatched from
    // Actually, use asalLokasi if it's a local warehouse, otherwise tujuanLokasi
    const warehouseId = mapLocationToWarehouseId(consignment.asalLokasi || consignment.tujuanLokasi);
    
    if (!warehouseId) {
      setNotification({ 
        open: true, 
        message: 'Cannot dispatch: Warehouse not found. Please ensure location is set correctly.', 
        severity: 'error' 
      });
      return;
    }

    // TODO: For now, assume qty = 100 as placeholder. In real implementation, would add qty field
    const qty = 100;

    setDispatchLoading(true);
    try {
      const response = await fetch(`${LOCAL_API}/api/consignments/dispatch`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          consignmentId: consignment.id,
          warehouseId,
          items: [{ sku: hsCode, qty }]
        })
      });

      const result = await response.json();
      
      if (!response.ok) {
        setNotification({ 
          open: true, 
          message: `Dispatch failed: ${result.message || 'Unknown error'}`, 
          severity: 'error' 
        });
        return;
      }

      // Mark consignment as dispatched
      const updated = warehouseService.update(consignment.id, {
        dispatchedToInventory: true,
        dispatchedAt: new Date().toISOString()
      });
      
      setSelectedConsignment(updated);
      setNotification({ 
        open: true, 
        message: `✓ Consignment dispatched! Inventory decremented by ${qty}.`, 
        severity: 'success' 
      });
      loadData();
    } catch (error) {
      console.error('Dispatch error:', error);
      setNotification({ 
        open: true, 
        message: `Dispatch error: ${error.message}`, 
        severity: 'error' 
      });
    } finally {
      setDispatchLoading(false);
    }
  };

  // Map location to warehouse ID
  const mapLocationToWarehouseId = (location) => {
    // Hardcoded mapping for now - could be dynamic from server later
    const locationMap = {
      'Jakarta': 'wh-jakarta-01',
      'Jakarta Port': 'wh-jakarta-02',
      'Surabaya': 'wh-surabaya-01',
      'Bandung': 'wh-bandung-01',
      'Medan': 'wh-medan-01'
    };
    return locationMap[location] || null;
  };

  // Export data functions
  const exportToPDF = (dataToExport = filteredConsignments) => {
    try {
      const doc = new jsPDF();
      const pageWidth = doc.internal.pageSize.getWidth();
      const pageHeight = doc.internal.pageSize.getHeight();
      const margin = 10;
      
      // Header
      doc.setFontSize(16);
      doc.text('WAREHOUSE MANAGEMENT DATA REPORT', margin, 15);
      
      // Export info
      doc.setFontSize(10);
      doc.text(`Generated: ${new Date().toLocaleString('id-ID')}`, margin, 25);
      doc.text(`Total Records: ${dataToExport.length}`, margin, 30);
      
      // Table Data
      const tableData = dataToExport.map(c => [
        c.id || '-',
        c.awbNumber || '-',
        c.blNumber || '-',
        (c.shipper || c.vendor || c.consignee) || '-',
        c.asalBC || '-',
        c.status || '-',
        c.tanggalMasuk ? new Date(c.tanggalMasuk).toLocaleDateString('id-ID') : '-'
      ]);
      
      doc.autoTable({
        startY: 35,
        head: [['ID', 'AWB', 'BL', 'Shipper', 'BC Type', 'Status', 'Tgl Masuk']],
        body: tableData,
        margin: { top: 35, bottom: 10, left: margin, right: margin },
        didDrawPage: () => {
          doc.setFontSize(9);
          doc.text(
            `Page ${doc.internal.getPages().length}`,
            pageWidth - margin - 20,
            pageHeight - 10
          );
        }
      });
      
      doc.save('warehouse_data.pdf');
      setNotification({ open: true, message: 'PDF exported successfully!', severity: 'success' });
    } catch (error) {
      console.error('PDF export error:', error);
      setNotification({ open: true, message: `Export error: ${error.message}`, severity: 'error' });
    }
  };

  const exportToCSV = (dataToExport = filteredConsignments) => {
    try {
      const headers = ['ID', 'AWB', 'BL', 'Shipper', 'BC Type', 'Status', 'Tanggal Masuk', 'Tanggal Keluar', 'Keterangan'];
      const rows = dataToExport.map(c => [
        c.id || '',
        c.awbNumber || '',
        c.blNumber || '',
        (c.shipper || c.vendor || c.consignee) || '',
        c.asalBC || '',
        c.status || '',
        c.tanggalMasuk || '',
        c.tanggalKeluar || '',
        c.keterangan || ''
      ]);
      
      const csvContent = [
        headers.join(','),
        ...rows.map(row => row.map(cell => `"${cell}"`).join(','))
      ].join('\n');
      
      const blob = new Blob([csvContent], { type: 'text/csv' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `warehouse_data_${new Date().getTime()}.csv`;
      a.click();
      URL.revokeObjectURL(url);
      
      setNotification({ open: true, message: 'CSV exported successfully!', severity: 'success' });
    } catch (error) {
      console.error('CSV export error:', error);
      setNotification({ open: true, message: `Export error: ${error.message}`, severity: 'error' });
    }
  };

  const exportToXLSX = (dataToExport = filteredConsignments) => {
    try {
      const wsData = [
        ['ID','AWB','BL','Shipper','BC Type','Status','Tanggal Masuk','Tanggal Keluar','Keterangan']
      ];
      dataToExport.forEach(c => {
        wsData.push([
          c.id || '',
          c.awbNumber || '',
          c.blNumber || '',
          (c.shipper || c.vendor || c.consignee) || '',
          c.asalBC || '',
          c.status || '',
          c.tanggalMasuk || '',
          c.tanggalKeluar || '',
          c.keterangan || ''
        ]);
      });

      const ws = XLSX.utils.aoa_to_sheet(wsData);
      const wb = XLSX.utils.book_new();
      XLSX.utils.book_append_sheet(wb, ws, 'Warehouse');
      XLSX.writeFile(wb, `warehouse_data_${Date.now()}.xlsx`);

      setNotification({ open: true, message: 'XLSX exported successfully!', severity: 'success' });
    } catch (error) {
      console.error('XLSX export error:', error);
      setNotification({ open: true, message: `Export error: ${error.message}`, severity: 'error' });
    }
  };

  const exportToTXT = (dataToExport = filteredConsignments) => {
    try {
      const lines = dataToExport.map(c => {
        return [`ID: ${c.id || ''}`,
                `AWB: ${c.awbNumber || ''}`,
                `BL: ${c.blNumber || ''}`,
                `Shipper: ${(c.shipper || c.vendor || c.consignee) || ''}`,
                `BC Type: ${c.asalBC || ''}`,
                `Status: ${c.status || ''}`,
                `Tanggal Masuk: ${c.tanggalMasuk || ''}`,
                `Tanggal Keluar: ${c.tanggalKeluar || ''}`,
                `Keterangan: ${c.keterangan || ''}`].join(' | ');
      }).join('\n');

      const blob = new Blob([lines], { type: 'text/plain' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `warehouse_data_${Date.now()}.txt`;
      a.click();
      URL.revokeObjectURL(url);

      setNotification({ open: true, message: 'TXT exported successfully!', severity: 'success' });
    } catch (error) {
      console.error('TXT export error:', error);
      setNotification({ open: true, message: `Export error: ${error.message}`, severity: 'error' });
    }
  };

  const handleExportData = (type, format) => {
    try {
      const dataToExport = type === 'filtered' ? filteredConsignments : consignments;
      
      if (format === 'pdf') {
        exportToPDF(dataToExport);
      } else if (format === 'csv') {
        exportToCSV(dataToExport);
      } else if (format === 'xlsx') {
        exportToXLSX(dataToExport);
      } else if (format === 'txt') {
        exportToTXT(dataToExport);
      }
    } catch (error) {
      console.error('Export error:', error);
      setNotification({
        open: true,
        message: `Error exporting data: ${error.message}`,
        severity: 'error'
      });
    }
  };

  const getStatusColor = (status) => {
    switch (status) {
      case 'Baru Masuk': return 'default';
      case 'Proses BC': return 'warning';
      case 'Selesai BC': return 'info';
      case 'Siap Keluar': return 'primary';
      case 'Sudah Keluar': return 'success';
      default: return 'default';
    }
  };

  return (
    <Box>
      <Box display="flex" justifyContent="space-between" alignItems="center" mb={3}>
        <Typography variant="h4" sx={{ fontWeight: 'bold' }}>
          Warehouse Management
        </Typography>
        <Box display="flex" gap={1}>
          <Button variant="contained" startIcon={<AddIcon />} onClick={handleAdd}>
            Add New Entry
          </Button>

          <Button
            variant="outlined"
            size="small"
            startIcon={<PdfIcon />}
            onClick={() => handleExportData('filtered', 'pdf')}
            title="Export filtered data as PDF"
          >
            PDF
          </Button>

          <Button
            variant="outlined"
            size="small"
            onClick={() => handleExportData('filtered', 'csv')}
            title="Export filtered data as CSV"
          >
            CSV
          </Button>

          <Button
            variant="outlined"
            size="small"
            onClick={() => handleExportData('filtered', 'xlsx')}
            title="Export filtered data as XLSX"
          >
            XLSX
          </Button>

          <Button
            variant="outlined"
            size="small"
            onClick={() => handleExportData('filtered', 'txt')}
            title="Export filtered data as TXT"
          >
            TXT
          </Button>

          <Button 
            variant="outlined" 
            size="small"
            onClick={() => handleExportData('all', 'pdf')}
            title="Export all data summary as PDF"
          >
            📋 Summary
          </Button>
        </Box>
      </Box>

      {/* Search */}
      <Paper sx={{ p: 2, mb: 2 }}>
          <TextField
          fullWidth
          label="Search AWB, BL Number, or Shipper..."
          variant="outlined"
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
        />
      </Paper>

      {/* Data Umum + Barang Masuk / Barang Keluar layout */}
      <Box sx={{ width: '100%' }}>
        {/* Data Umum (full-width) */}
        <Paper sx={{ p: 2, mb: 2, boxShadow: '0 1px 6px rgba(0,0,0,0.08)', borderRadius: 3 }}>
          <Typography variant="h6" sx={{ mb: 1, fontWeight: '600' }}>Data Umum</Typography>
          <TableContainer>
            <Table size="small">
              <TableHead>
                <TableRow sx={{ backgroundColor: '#fafafa' }}>
                  <TableCell>No. Dokumen</TableCell>
                  <TableCell>Tanggal</TableCell>
                  <TableCell>AWB/BL</TableCell>
                  <TableCell>Shipper</TableCell>
                  <TableCell>Durasi Warehouse</TableCell>
                  <TableCell>Keterangan</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {filteredConsignments.map(c => {
                  const tanggal = c.tanggalMasuk ? new Date(c.tanggalMasuk) : (c.createdAt ? new Date(c.createdAt) : null);
                  const tglKeluar = c.tanggalKeluar ? new Date(c.tanggalKeluar) : null;
                  let durasi = '-';
                  if (tanggal && tglKeluar) {
                    const diffMs = Math.abs(tglKeluar - tanggal);
                    const diffDays = Math.ceil(diffMs / (1000 * 60 * 60 * 24));
                    durasi = `${diffDays}`;
                  } else if (tanggal && !tglKeluar) {
                    const diffMs = Math.abs(new Date() - tanggal);
                    const diffDays = Math.ceil(diffMs / (1000 * 60 * 60 * 24));
                    durasi = `${diffDays}`;
                  }

                  // Check if durasi > 60 days
                  const durasiDays = parseInt(durasi) || 0;
                  const isDurationHigh = durasiDays > 60;

                  return (
                    <TableRow key={c.id} hover onClick={() => handleView(c)} sx={{ cursor: 'pointer' }}>
                      <TableCell>{c.id || '-'}</TableCell>
                      <TableCell>{tanggal ? tanggal.toLocaleDateString('id-ID') : '-'}</TableCell>
                      <TableCell>{(c.awbNumber || c.blNumber) ? `${c.awbNumber || '-'} / ${c.blNumber || '-'}` : '-'}</TableCell>
                      <TableCell sx={{ minWidth: 180 }}>{c.shipper || c.vendor || c.consignee || '-'}</TableCell>
                      <TableCell sx={{ color: isDurationHigh ? '#d32f2f' : 'inherit', fontWeight: isDurationHigh ? 'bold' : 'normal' }}>
                        {durasi}
                      </TableCell>
                      <TableCell>{c.keterangan || '-'}</TableCell>
                    </TableRow>
                  );
                })}
                {filteredConsignments.length === 0 && (
                  <TableRow>
                    <TableCell colSpan={6} align="center">Tidak ada data tersedia</TableCell>
                  </TableRow>
                )}
              </TableBody>
            </Table>
          </TableContainer>
        </Paper>

        {/* Barang Masuk & Barang Keluar side-by-side */}
        <Grid container spacing={2}>
          <Grid item xs={12} md={6}>
            <Paper sx={{ p: 2, boxShadow: '0 1px 6px rgba(0,0,0,0.08)', borderRadius: 3 }}>
              <Typography variant="h6" sx={{ mb: 1, fontWeight: '600' }}>Barang Masuk</Typography>
              <TableContainer>
                <Table size="small">
                  <TableHead>
                    <TableRow sx={{ backgroundColor: '#fafafa' }}>
                      <TableCell>Tanggal Masuk & Jam</TableCell>
                      <TableCell>Lokasi Asal</TableCell>
                      <TableCell>Jenis BC</TableCell>
                      <TableCell>Quantity</TableCell>
                      <TableCell>Dimensi</TableCell>
                      <TableCell>Berat</TableCell>
                    </TableRow>
                  </TableHead>
                  <TableBody>
                    {filteredConsignments.map(c => (
                      <TableRow key={`in-${c.id}`} hover onClick={() => handleView(c)} sx={{ cursor: 'pointer' }}>
                        <TableCell>{c.tanggalMasuk ? new Date(c.tanggalMasuk).toLocaleString('id-ID') : (c.createdAt ? new Date(c.createdAt).toLocaleString('id-ID') : '-')}</TableCell>
                        <TableCell>{c.asalLokasi || '-'}</TableCell>
                        <TableCell>{c.asalBC || '-'}</TableCell>
                        <TableCell>{c.quantity?.masuk ?? c.quantity ?? '-'}</TableCell>
                        <TableCell>{c.dimensi?.masuk ?? c.dimensi ?? '-'}</TableCell>
                        <TableCell>{c.berat?.masuk ?? c.berat ?? '-'}</TableCell>
                      </TableRow>
                    ))}
                    {filteredConsignments.length === 0 && (
                      <TableRow>
                        <TableCell colSpan={6} align="center">Tidak ada barang masuk</TableCell>
                      </TableRow>
                    )}
                  </TableBody>
                </Table>
              </TableContainer>
            </Paper>
          </Grid>

          <Grid item xs={12} md={6}>
            <Paper sx={{ p: 2, boxShadow: '0 1px 6px rgba(0,0,0,0.08)', borderRadius: 3 }}>
              <Typography variant="h6" sx={{ mb: 1, fontWeight: '600' }}>Barang Keluar</Typography>
              <TableContainer>
                <Table size="small">
                  <TableHead>
                    <TableRow sx={{ backgroundColor: '#fafafa' }}>
                      <TableCell>Tanggal Keluar & Jam</TableCell>
                      <TableCell>Lokasi Tujuan</TableCell>
                      <TableCell>Jenis BC</TableCell>
                      <TableCell>Quantity</TableCell>
                      <TableCell>Dimensi</TableCell>
                      <TableCell>Berat</TableCell>
                    </TableRow>
                  </TableHead>
                  <TableBody>
                    {filteredConsignments.map(c => (
                      <TableRow key={`out-${c.id}`} hover onClick={() => handleView(c)} sx={{ cursor: 'pointer' }}>
                        <TableCell>{c.tanggalKeluar ? new Date(c.tanggalKeluar).toLocaleString('id-ID') : '-'}</TableCell>
                        <TableCell>{c.tujuanLokasi || '-'}</TableCell>
                        <TableCell>{c.tujuanBC || '-'}</TableCell>
                        <TableCell>{c.quantity?.keluar ?? c.quantity ?? '-'}</TableCell>
                        <TableCell>{c.dimensi?.keluar ?? c.dimensi ?? '-'}</TableCell>
                        <TableCell>{c.berat?.keluar ?? c.berat ?? '-'}</TableCell>
                      </TableRow>
                    ))}
                    {filteredConsignments.length === 0 && (
                      <TableRow>
                        <TableCell colSpan={6} align="center">Tidak ada barang keluar</TableCell>
                      </TableRow>
                    )}
                  </TableBody>
                </Table>
              </TableContainer>
            </Paper>
          </Grid>
        </Grid>
      </Box>

      {/* Form Dialog */}
      <ConsignmentFormDialog
        open={dialogOpen}
        onClose={() => setDialogOpen(false)}
        onSave={handleSave}
        consignment={selectedConsignment}
        loading={loading}
      />

      {/* Detail View Dialog */}
      <DetailViewDialog
        open={detailDialogOpen}
        onClose={() => setDetailDialogOpen(false)}
        consignment={selectedConsignment}
        onEdit={() => handleEditFromDetail(selectedConsignment)}
        onDelete={() => handleDeleteFromDetail(selectedConsignment)}
        onDispatch={handleDispatch}
        dispatchLoading={dispatchLoading}
      />

      {/* Confirmation Dialog */}
      <ConfirmDialog
        open={confirmDialog.open}
        onClose={() => setConfirmDialog({ open: false, consignment: null })}
        onConfirm={confirmDelete}
        title="Delete Consignment"
        message={`Are you sure you want to delete this entry? This action cannot be undone.`}
        loading={loading}
      />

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

export default WarehouseManagement;