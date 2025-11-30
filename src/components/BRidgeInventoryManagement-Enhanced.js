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
  Tabs,
  Tab,
  IconButton,
  Chip,
  Card,
  CardContent,
  Collapse,
  Autocomplete,
  Alert,
  Snackbar,
  Divider,
  List,
  ListItem,
  ListItemIcon,
  ListItemText,
  ListItemSecondaryAction,
  Tooltip,
  Fab,
  Stepper,
  Step,
  StepLabel,
  StepContent
} from '@mui/material';
import {
  Add as AddIcon,
  Edit as EditIcon,
  Delete as DeleteIcon,
  Search as SearchIcon,
  Inventory as InventoryIcon,
  LocalShipping as ShippingIcon,
  Assignment as DocumentIcon,
  LocationOn as LocationIcon,
  ExpandMore as ExpandMoreIcon,
  ExpandLess as ExpandLessIcon,
  TrendingUp as TrendingUpIcon,
  TrendingDown as TrendingDownIcon,
  History as HistoryIcon,
  SystemUpdateAlt as MigrationIcon,
  CheckCircle as CheckCircleIcon,
  Warning as WarningIcon,
  Info as InfoIcon
} from '@mui/icons-material';

import notificationService from '../services/notificationService';
import customerService from '../services/customerService';
import dataSyncService from '../services/dataSync';
import unifiedInventoryService from '../services/unifiedInventoryService';
import BridgeHeader from './BridgeHeader';
import BridgeStatCard from './BridgeStatCard';

// Constants
const STATUS_BARANG_OPTIONS = Object.keys(unifiedInventoryService.STATUS_LABELS).map(key => ({
  value: key,
  label: unifiedInventoryService.STATUS_LABELS[key]
}));

const CONDITIONS = unifiedInventoryService.CONDITIONS;

// Countries for import/re-export
const COUNTRIES = [
  'Afghanistan', 'Albania', 'Algeria', 'Andorra', 'Angola', 'Antigua and Barbuda',
  'Argentina', 'Armenia', 'Australia', 'Austria', 'Azerbaijan', 'Bahamas',
  'Bahrain', 'Bangladesh', 'Barbados', 'Belarus', 'Belgium', 'Belize',
  'Benin', 'Bhutan', 'Bolivia', 'Bosnia and Herzegovina', 'Botswana', 'Brazil',
  'Brunei', 'Bulgaria', 'Burkina Faso', 'Burundi', 'Cambodia', 'Cameroon',
  'Canada', 'Cape Verde', 'Central African Republic', 'Chad', 'Chile', 'China',
  'Colombia', 'Comoros', 'Congo', 'Costa Rica', 'Croatia', 'Cuba', 'Cyprus',
  'Czech Republic', 'Czechia', 'Denmark', 'Djibouti', 'Dominica', 'Dominican Republic',
  'East Timor', 'Ecuador', 'Egypt', 'El Salvador', 'Equatorial Guinea', 'Eritrea',
  'Estonia', 'Ethiopia', 'Fiji', 'Finland', 'France', 'Gabon', 'Gambia', 'Georgia',
  'Germany', 'Ghana', 'Greece', 'Grenada', 'Guatemala', 'Guinea', 'Guinea-Bissau',
  'Guyana', 'Haiti', 'Honduras', 'Hong Kong', 'Hungary', 'Iceland', 'India',
  'Indonesia', 'Iran', 'Iraq', 'Ireland', 'Israel', 'Italy', 'Jamaica', 'Japan',
  'Jordan', 'Kazakhstan', 'Kenya', 'Kiribati', 'Kosovo', 'Kuwait', 'Kyrgyzstan',
  'Laos', 'Latvia', 'Lebanon', 'Lesotho', 'Liberia', 'Libya', 'Liechtenstein',
  'Lithuania', 'Luxembourg', 'Madagascar', 'Malawi', 'Malaysia', 'Maldives',
  'Mali', 'Malta', 'Marshall Islands', 'Mauritania', 'Mauritius', 'Mexico',
  'Micronesia', 'Moldova', 'Monaco', 'Mongolia', 'Montenegro', 'Morocco',
  'Mozambique', 'Myanmar', 'Namibia', 'Nauru', 'Nepal', 'Netherlands',
  'New Zealand', 'Nicaragua', 'Niger', 'Nigeria', 'North Korea', 'North Macedonia',
  'Norway', 'Oman', 'Pakistan', 'Palau', 'Palestine', 'Panama', 'Papua New Guinea',
  'Paraguay', 'Peru', 'Philippines', 'Poland', 'Portugal', 'Qatar', 'Romania',
  'Russia', 'Rwanda', 'Saint Kitts and Nevis', 'Saint Lucia',
  'Saint Vincent and the Grenadines', 'Samoa', 'San Marino', 'Sao Tome and Principe',
  'Saudi Arabia', 'Senegal', 'Serbia', 'Seychelles', 'Sierra Leone', 'Singapore',
  'Slovakia', 'Slovenia', 'Solomon Islands', 'Somalia', 'South Africa', 'South Korea',
  'South Sudan', 'Spain', 'Sri Lanka', 'Sudan', 'Suriname', 'Sweden', 'Switzerland',
  'Syria', 'Taiwan', 'Tajikistan', 'Tanzania', 'Thailand', 'Timor-Leste', 'Togo',
  'Tonga', 'Trinidad and Tobago', 'Tunisia', 'Turkey', 'Turkmenistan', 'Tuvalu',
  'Uganda', 'Ukraine', 'United Arab Emirates', 'United Kingdom', 'United States',
  'Uruguay', 'Uzbekistan', 'Vanuatu', 'Vatican City', 'Venezuela', 'Vietnam',
  'Yemen', 'Zambia', 'Zimbabwe'
];

// Major Indonesian Cities
const INDONESIAN_CITIES = [
  'Jakarta', 'Surabaya', 'Bandung', 'Medan', 'Semarang', 'Makassar',
  'Palembang', 'Tangerang', 'Depok', 'Bekasi', 'Denpasar', 'Batam',
  'Yogyakarta', 'Malang', 'Lampung', 'Pontianak', 'Banjarmasin',
  'Manado', 'Jayapura', 'Pekanbaru', 'Cirebon', 'Bogor', 'Serang',
  'Cilegon', 'Karawang', 'Purwakarta', 'Tasikmalaya', 'Garut',
  'Sukabumi', 'Indramayu', 'Kuningan', 'Majalengka', 'Cimahi',
  'Subang', 'Sumedang', 'Pangandaran', 'Ciamis', 'Cilacap',
  'Brebes', 'Tegal', 'Slawi', 'Rembang', 'Kudus', 'Pati',
  'Blora', 'Grobogan', 'Purwodadi', 'Salatiga', 'Madiun',
  'Magetan', 'Ngawi', 'Ponorogo', 'Pacitan', 'Wonogiri',
  'Sragen', 'Karanganyar', 'Solo', 'Klaten', 'Boyolali',
  'Sukoharjo', 'Teras', 'Sleman', 'Bantul', 'Gunung Kidul',
  'Wonokromo', 'Tuban', 'Lamongan', 'Gresik', 'Sidoarjo',
  'Mojokerto', 'Jombang', 'Nganjuk', 'Kediri', 'Tulungagung',
  'Blitar', 'Situbondo', 'Bondowoso', 'Jember', 'Lumajang',
  'Probolinggo', 'Pasuruan', 'Mojosari', 'Purbalingga', 'Banjarnegara',
  'Kebumen', 'Wonosobo', 'Magelang', 'Mungkidan', 'Kota Magelang',
  'Kota Salatiga', 'Kota Solo', 'Kota Semarang', 'Kota Pekalongan',
  'Kota Tegal', 'Kota Kediri', 'Kota Blitar', 'Kota Malang',
  'Kota Surabaya', 'Kota Mojokerto', 'Kota Madiun'
];

const BridgeInventoryManagement = ({ onNotification }) => {
  // State management
  const [inventory, setInventory] = useState([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedStatus, setSelectedStatus] = useState('all');
  const [selectedArea, setSelectedArea] = useState('all');
  const [selectedPic, setSelectedPic] = useState('all');
  const [dialogOpen, setDialogOpen] = useState(false);
  const [selectedItem, setSelectedItem] = useState(null);
  const [loading, setLoading] = useState(false);
  const [customers, setCustomers] = useState([]);
  const [picList, setPicList] = useState([]);
  const [notification, setNotification] = useState({ open: false, message: '', severity: 'success' });
  const [activeTab, setActiveTab] = useState(0);

  // Form data state
  const [formData, setFormData] = useState({
    // Fixed data
    awb: '',
    bl: '',
    kode_barang: '',
    nama_barang: '',
    pemilik: '',
    shipper: '',
    hs_code: '',
    country_of_origin: '',
    fob_value: 0,
    cif_value: 0,
    no_peijinan_bea_cukai: '',
    
    // Dynamic data
    jumlah_masuk: 0,
    jumlah_keluar: 0,
    jumlah_sisa: 0,
    status_barang: 'masuk warehouse',
    tanggal_status: new Date().toISOString().slice(0, 10),
    jam_status: new Date().toTimeString().slice(0, 5),
    pic_status: '',
    condition: 'baik',
    notes: '',
    
    // Location
    area: '',
    row: '',
    rack: '',
    dimensi: '',
    berat: 0,
    
    // Documents
    nomor_dokumen_pendukung: '',
    jenis_dokumen_pendukung: '',
    
    // Origin & destination
    origin: '',
    destinasi: '',
    custom_location: ''
  });

  const [expandedSections, setExpandedSections] = useState({
    fixed: true,
    mutation: true,
    location: true,
    documents: true,
    activity: false
  });

  const handleTabChange = (event, newValue) => {
    setActiveTab(newValue);
  };

  const toggleSection = (section) => {
    setExpandedSections(prev => ({
      ...prev,
      [section]: !prev[section]
    }));
  };

  // Load customers
  useEffect(() => {
    const loadCustomers = async () => {
      try {
        const dataSyncCustomers = dataSyncService.getCustomerData();
        if (dataSyncCustomers && Array.isArray(dataSyncCustomers) && dataSyncCustomers.length > 0) {
          setCustomers(dataSyncCustomers);
          return;
        }

        const customersList = await customerService.fetchCustomers();
        if (customersList && Array.isArray(customersList)) {
          setCustomers(customersList);
          dataSyncService.setCustomerData(customersList);
        }
      } catch (error) {
        console.warn('Failed to load customers, using fallback:', error);
        const localData = JSON.parse(localStorage.getItem('bridgeCustomers') || '[]');
        if (localData && localData.length > 0) {
          setCustomers(localData);
        } else {
          const defaultCustomers = [
            { id: 'default-1', companyName: 'Walk-in Customer', legalName: 'Individual Customer' },
            { id: 'default-2', companyName: 'Cash Customer', legalName: 'Individual Customer' }
          ];
          setCustomers(defaultCustomers);
        }
      }
    };
    loadCustomers();
  }, []);

  // Load PIC list
  useEffect(() => {
    const loadPICList = () => {
      const pics = unifiedInventoryService.getPICList();
      setPicList(pics);
    };
    loadPICList();
  }, []);

  // Load inventory data
  const loadData = async () => {
    setLoading(true);
    try {
      const data = unifiedInventoryService.getAllItems();
      setInventory(data);
    } catch (error) {
      console.error('Error loading inventory data:', error);
      showNotification('Error loading inventory data', 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  // Filter inventory
  const filteredInventory = inventory.filter(item => {
    const matchesSearch =
      item.awb?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      item.bl?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      item.nama_barang?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      item.kode_barang?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      item.pemilik?.toLowerCase().includes(searchTerm.toLowerCase());

    const matchesStatus = selectedStatus === 'all' || item.status_barang === selectedStatus;
    const matchesArea = selectedArea === 'all' || item.area === selectedArea;
    const matchesPic = selectedPic === 'all' || item.pic_status === selectedPic;

    return matchesSearch && matchesStatus && matchesArea && matchesPic;
  });

  const getStats = () => {
    const stats = unifiedInventoryService.getStatistics();
    return {
      totalItems: stats.totalItems,
      totalQuantity: stats.totalQuantity,
      statusBreakdown: stats.statusBreakdown,
      conditionBreakdown: stats.conditionBreakdown
    };
  };

  const stats = getStats();

  // Form handlers
  const handleInputChange = (field) => (event) => {
    const value = event.target.value;
    setFormData(prev => ({
      ...prev,
      [field]: value
    }));

    // Auto-calculate remaining quantity
    if (field === 'jumlah_masuk' || field === 'jumlah_keluar') {
      const masuk = field === 'jumlah_masuk' ? Number(value || 0) : formData.jumlah_masuk || 0;
      const keluar = field === 'jumlah_keluar' ? Number(value || 0) : formData.jumlah_keluar || 0;
      setFormData(prev => ({
        ...prev,
        [field]: value,
        jumlah_sisa: masuk - keluar
      }));
    }
  };

  const handleAutocompleteChange = (field) => (event, newValue) => {
    const value = newValue && typeof newValue === 'object' ? 
      (newValue.companyName || newValue.legalName || '') : 
      (newValue || '');
    
    setFormData(prev => ({
      ...prev,
      [field]: value
    }));
  };

  // Get location options based on status
  const getLocationOptions = () => {
    const status = formData.status_barang;
    if (status === 'import' || status === 're export') {
      return COUNTRIES;
    } else if (status === 'penjualan dalam negeri') {
      return INDONESIAN_CITIES;
    }
    return [];
  };

  const getLocationFieldType = () => {
    const status = formData.status_barang;
    if (status === 'import' || status === 're export') {
      return 'autocomplete'; // Countries dropdown
    } else if (status === 'penjualan dalam negeri') {
      return 'autocomplete'; // Cities dropdown
    } else if (status === 'mutasi antar tppB') {
      return 'textfield'; // Manual entry
    }
    return 'none';
  };

  // Status transition validation
  const getAvailableTransitions = (currentStatus) => {
    return unifiedInventoryService.STATUS_TRANSITIONS[currentStatus] || [];
  };

  // CRUD operations
  const handleSave = async () => {
    try {
      setLoading(true);

      // Validation
      if (!formData.nama_barang) {
        showNotification('Nama Barang is required', 'error');
        return;
      }

      if (formData.jumlah_sisa < 0) {
        showNotification('Jumlah Sisa cannot be negative', 'error');
        return;
      }

      if (selectedItem) {
        await unifiedInventoryService.updateItem(selectedItem.id, formData);
        showNotification('Inventory item updated successfully!', 'success');
      } else {
        await unifiedInventoryService.createItem(formData);
        showNotification('Inventory item created successfully!', 'success');
      }

      handleCloseDialog();
      loadData();
    } catch (error) {
      console.error('Error saving inventory item:', error);
      showNotification(`Error: ${error.message}`, 'error');
    } finally {
      setLoading(false);
    }
  };

  const handleOpenDialog = (item = null) => {
    if (item) {
      setSelectedItem(item);
      setFormData({
        // Fixed data
        awb: item.awb || '',
        bl: item.bl || '',
        kode_barang: item.kode_barang || '',
        nama_barang: item.nama_barang || '',
        pemilik: item.pemilik || '',
        shipper: item.shipper || '',
        hs_code: item.hs_code || '',
        country_of_origin: item.country_of_origin || '',
        fob_value: item.fob_value || 0,
        cif_value: item.cif_value || 0,
        no_peijinan_bea_cukai: item.no_peijinan_bea_cukai || '',
        
        // Dynamic data
        jumlah_masuk: item.jumlah_masuk || 0,
        jumlah_keluar: item.jumlah_keluar || 0,
        jumlah_sisa: item.jumlah_sisa || 0,
        status_barang: item.status_barang || 'masuk warehouse',
        tanggal_status: item.tanggal_status || new Date().toISOString().slice(0, 10),
        jam_status: item.jam_status || new Date().toTimeString().slice(0, 5),
        pic_status: item.pic_status || '',
        condition: item.condition || 'baik',
        notes: item.notes || '',
        
        // Location
        area: item.area || '',
        row: item.row || '',
        rack: item.rack || '',
        dimensi: item.dimensi || '',
        berat: item.berat || 0,
        
        // Documents
        nomor_dokumen_pendukung: item.nomor_dokumen_pendukung || '',
        jenis_dokumen_pendukung: item.jenis_dokumen_pendukung || '',
        
        // Origin & destination
        origin: item.origin || '',
        destinasi: item.destinasi || '',
        custom_location: item.custom_location || ''
      });
    } else {
      setSelectedItem(null);
      setFormData({
        // Fixed data
        awb: '',
        bl: '',
        kode_barang: '',
        nama_barang: '',
        pemilik: '',
        shipper: '',
        hs_code: '',
        country_of_origin: '',
        fob_value: 0,
        cif_value: 0,
        no_peijinan_bea_cukai: '',
        
        // Dynamic data
        jumlah_masuk: 0,
        jumlah_keluar: 0,
        jumlah_sisa: 0,
        status_barang: 'masuk warehouse',
        tanggal_status: new Date().toISOString().slice(0, 10),
        jam_status: new Date().toTimeString().slice(0, 5),
        pic_status: '',
        condition: 'baik',
        notes: '',
        
        // Location
        area: '',
        row: '',
        rack: '',
        dimensi: '',
        berat: 0,
        
        // Documents
        nomor_dokumen_pendukung: '',
        jenis_dokumen_pendukung: '',
        
        // Origin & destination
        origin: '',
        destinasi: '',
        custom_location: ''
      });
    }
    setDialogOpen(true);
  };

  const handleCloseDialog = () => {
    setDialogOpen(false);
    setSelectedItem(null);
  };

  const handleDeleteItem = async (item) => {
    if (window.confirm(`Are you sure you want to delete "${item.nama_barang}"?`)) {
      try {
        setLoading(true);
        await unifiedInventoryService.deleteItem(item.id);
        showNotification('Inventory item deleted successfully!', 'success');
        loadData();
      } catch (error) {
        console.error('Error deleting inventory item:', error);
        showNotification('Error deleting inventory item', 'error');
      } finally {
        setLoading(false);
      }
    }
  };

  // Data migration
  const handleMigrateData = async () => {
    try {
      setLoading(true);
      const result = await unifiedInventoryService.migrateFromLegacyData();
      
      if (result.success) {
        showNotification(`Migration completed! ${result.migratedCount} items migrated.`, 'success');
        loadData();
      } else {
        showNotification(`Migration failed: ${result.error}`, 'error');
      }
    } catch (error) {
      console.error('Error during migration:', error);
      showNotification('Error during data migration', 'error');
    } finally {
      setLoading(false);
    }
  };

  // Status transition
  const handleStatusTransition = async (item, newStatus) => {
    try {
      setLoading(true);
      await unifiedInventoryService.transitionStatus(item.id, newStatus, item.pic_status, `Status changed to ${unifiedInventoryService.STATUS_LABELS[newStatus]}`);
      showNotification('Status updated successfully!', 'success');
      loadData();
    } catch (error) {
      console.error('Error transitioning status:', error);
      showNotification(`Error: ${error.message}`, 'error');
    } finally {
      setLoading(false);
    }
  };

  const showNotification = (message, severity = 'success') => {
    setNotification({ open: true, message, severity });
  };

  const getStatusColor = (status) => {
    switch (status) {
      case 'masuk warehouse': return 'primary';
      case 'event': return 'info';
      case 'mutasi antar tppB': return 'warning';
      case 'penjualan dalam negeri': return 'success';
      case 're export': return 'secondary';
      case 'import': return 'error';
      default: return 'default';
    }
  };

  return (
    <Box>
      <BridgeHeader
        title="Inventory"
        subtitle="Complete Warehouse-to-Inventory-to-Mutation Flow System"
        actions={(
          <Box display="flex" gap={1}>
            <Button
              variant="outlined"
              startIcon={<MigrationIcon />}
              onClick={handleMigrateData}
              disabled={loading}
              sx={{ py: 1.5, px: 2 }}
            >
              Migrate Legacy Data
            </Button>
            <Button
              variant="contained"
              startIcon={<AddIcon />}
              onClick={() => handleOpenDialog()}
              sx={{ py: 1.5, px: 3 }}
            >
              Add Inventory Item
            </Button>
          </Box>
        )}
      />

      {/* Statistics Cards */}
      <Grid container spacing={1.5} sx={{ mb: 3 }}>
        <Grid item xs={12} sm={6} md={2.4} lg={2.4} xl={2.4}>
          <BridgeStatCard title="Total Items" value={stats.totalItems} gradient="linear-gradient(135deg, #1976d2 0%, #42a5f5 100%)" />
        </Grid>
        <Grid item xs={12} sm={6} md={2.4} lg={2.4} xl={2.4}>
          <BridgeStatCard title="Total Quantity" value={stats.totalQuantity} gradient="linear-gradient(135deg, #f093fb 0%, #f5576c 100%)" />
        </Grid>
        <Grid item xs={12} sm={6} md={2.4} lg={2.4} xl={2.4}>
          <BridgeStatCard title="Masuk Warehouse" value={stats.statusBreakdown['masuk warehouse'] || 0} gradient="linear-gradient(135deg, #4facfe 0%, #00f2fe 100%)" />
        </Grid>
        <Grid item xs={12} sm={6} md={2.4} lg={2.4} xl={2.4}>
          <BridgeStatCard title="Ready to Ship" value={(stats.statusBreakdown['re export'] || 0) + (stats.statusBreakdown['penjualan dalam negeri'] || 0)} gradient="linear-gradient(135deg, #43e97b 0%, #38f9d7 100%)" />
        </Grid>
        <Grid item xs={12} sm={6} md={2.4} lg={2.4} xl={2.4}>
          <BridgeStatCard title="Event/Processing" value={stats.statusBreakdown['event'] || 0} gradient="linear-gradient(135deg, #fa709a 0%, #fee140 100%)" />
        </Grid>
      </Grid>

      {/* Search and Filters */}
      <Grid container spacing={2} sx={{ mb: 2 }}>
        <Grid item xs={12} md={4}>
          <TextField
            fullWidth
            label="Search inventory..."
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
            <InputLabel>Status</InputLabel>
            <Select
              value={selectedStatus}
              onChange={(e) => setSelectedStatus(e.target.value)}
              label="Status"
            >
              <MenuItem value="all">All Status</MenuItem>
              {STATUS_BARANG_OPTIONS.map(status => (
                <MenuItem key={status.value} value={status.value}>{status.label}</MenuItem>
              ))}
            </Select>
          </FormControl>
        </Grid>
        <Grid item xs={12} md={2}>
          <FormControl fullWidth>
            <InputLabel>Area</InputLabel>
            <Select
              value={selectedArea}
              onChange={(e) => setSelectedArea(e.target.value)}
              label="Area"
            >
              <MenuItem value="all">All Areas</MenuItem>
              <MenuItem value="A">Area A</MenuItem>
              <MenuItem value="B">Area B</MenuItem>
              <MenuItem value="C">Area C</MenuItem>
              <MenuItem value="D">Area D</MenuItem>
            </Select>
          </FormControl>
        </Grid>
        <Grid item xs={12} md={2}>
          <FormControl fullWidth>
            <InputLabel>PIC</InputLabel>
            <Select
              value={selectedPic}
              onChange={(e) => setSelectedPic(e.target.value)}
              label="PIC"
            >
              <MenuItem value="all">All PICs</MenuItem>
              {picList.map(pic => (
                <MenuItem key={pic} value={pic}>{pic}</MenuItem>
              ))}
            </Select>
          </FormControl>
        </Grid>
      </Grid>

      {/* Inventory Table */}
      <TableContainer component={Paper} sx={{ borderRadius: 2, boxShadow: '0 4px 20px rgba(0,0,0,0.08)' }}>
        <Table sx={{ minWidth: 'max-content' }}>
          <TableHead>
            <TableRow sx={{ background: 'linear-gradient(135deg, #1976d2 0%, #42a5f5 100%)', color: 'white' }}>
              <TableCell sx={{ color: 'white', fontWeight: 'bold', py: 2 }}>No. Pengajuan</TableCell>
              <TableCell sx={{ color: 'white', fontWeight: 'bold', py: 2 }}>AWB/BL</TableCell>
              <TableCell sx={{ color: 'white', fontWeight: 'bold', py: 2 }}>Item</TableCell>
              <TableCell sx={{ color: 'white', fontWeight: 'bold', py: 2 }}>Pemilik</TableCell>
              <TableCell sx={{ color: 'white', fontWeight: 'bold', py: 2 }}>Quantity</TableCell>
              <TableCell sx={{ color: 'white', fontWeight: 'bold', py: 2 }}>Status</TableCell>
              <TableCell sx={{ color: 'white', fontWeight: 'bold', py: 2 }}>Location</TableCell>
              <TableCell sx={{ color: 'white', fontWeight: 'bold', py: 2 }}>PIC</TableCell>
              <TableCell sx={{ color: 'white', fontWeight: 'bold', py: 2 }}>Tanggal</TableCell>
              <TableCell align="right" sx={{ color: 'white', fontWeight: 'bold', py: 2 }}>Actions</TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {filteredInventory.length === 0 ? (
              <TableRow>
                <TableCell colSpan={10} align="center" sx={{ py: 4 }}>
                  <Typography variant="body2" color="textSecondary">
                    No inventory items found. Click "Add Inventory Item" to create one.
                  </Typography>
                </TableCell>
              </TableRow>
            ) : (
              filteredInventory.map((item) => {
                const availableTransitions = getAvailableTransitions(item.status_barang);
                return (
                  <TableRow
                    key={item.id}
                    hover
                    sx={{
                      '&:hover': { backgroundColor: 'rgba(103, 126, 234, 0.04)' },
                      transition: 'all 0.2s ease'
                    }}
                  >
                    <TableCell sx={{ py: 2, fontFamily: 'monospace', fontWeight: 'bold' }}>
                      {item.no_pengajuan || '-'}
                    </TableCell>
                    <TableCell sx={{ py: 2 }}>
                      <Box>
                        <Typography variant="body2" sx={{ fontFamily: 'monospace' }}>
                          AWB: {item.awb || '-'}
                        </Typography>
                        <Typography variant="body2" sx={{ fontFamily: 'monospace' }}>
                          BL: {item.bl || '-'}
                        </Typography>
                      </Box>
                    </TableCell>
                    <TableCell sx={{ py: 2 }}>
                      <Box>
                        <Typography variant="body2" sx={{ fontWeight: 'bold' }}>
                          {item.nama_barang || '-'}
                        </Typography>
                        <Typography variant="caption" color="textSecondary">
                          {item.kode_barang || '-'}
                        </Typography>
                      </Box>
                    </TableCell>
                    <TableCell sx={{ py: 2 }}>
                      <Typography variant="body2">
                        {item.pemilik || '-'}
                      </Typography>
                    </TableCell>
                    <TableCell sx={{ py: 2, textAlign: 'center' }}>
                      <Box>
                        <Typography variant="body2" sx={{ fontWeight: 'bold', color: 'success.main' }}>
                          {item.jumlah_masuk?.toLocaleString() || 0} in
                        </Typography>
                        <Typography variant="body2" sx={{ fontWeight: 'bold', color: 'error.main' }}>
                          {item.jumlah_keluar?.toLocaleString() || 0} out
                        </Typography>
                        <Typography variant="body2" sx={{ fontWeight: 'bold', color: 'primary.main' }}>
                          {item.jumlah_sisa?.toLocaleString() || 0} sisa
                        </Typography>
                      </Box>
                    </TableCell>
                    <TableCell sx={{ py: 2 }}>
                      <Box>
                        <Chip
                          label={unifiedInventoryService.STATUS_LABELS[item.status_barang] || item.status_barang}
                          color={getStatusColor(item.status_barang)}
                          size="small"
                          sx={{ mb: 0.5 }}
                        />
                        {availableTransitions.length > 0 && (
                          <Box>
                            {availableTransitions.slice(0, 2).map(status => (
                              <Button
                                key={status}
                                size="small"
                                variant="outlined"
                                sx={{ mr: 0.5, mb: 0.5, fontSize: '0.6rem', py: 0.5 }}
                                onClick={() => handleStatusTransition(item, status)}
                                disabled={loading}
                              >
                                {unifiedInventoryService.STATUS_LABELS[status]}
                              </Button>
                            ))}
                          </Box>
                        )}
                      </Box>
                    </TableCell>
                    <TableCell sx={{ py: 2 }}>
                      <Typography variant="body2">
                        {item.area || '-'} / {item.row || '-'} / {item.rack || '-'}
                      </Typography>
                    </TableCell>
                    <TableCell sx={{ py: 2 }}>
                      <Typography variant="body2">
                        {item.pic_status || '-'}
                      </Typography>
                    </TableCell>
                    <TableCell sx={{ py: 2 }}>
                      <Typography variant="caption">
                        {item.tanggal_status ? new Date(item.tanggal_status).toLocaleDateString('id-ID') : '-'}
                      </Typography>
                    </TableCell>
                    <TableCell align="right" sx={{ py: 2 }}>
                      <IconButton
                        size="small"
                        onClick={() => handleOpenDialog(item)}
                        sx={{ color: 'secondary.main' }}
                      >
                        <EditIcon fontSize="small" />
                      </IconButton>
                      <IconButton
                        size="small"
                        color="error"
                        onClick={() => handleDeleteItem(item)}
                      >
                        <DeleteIcon fontSize="small" />
                      </IconButton>
                    </TableCell>
                  </TableRow>
                );
              })
            )}
          </TableBody>
        </Table>
      </TableContainer>

      {/* Add/Edit Dialog */}
      <Dialog open={dialogOpen} onClose={handleCloseDialog} maxWidth="lg" fullWidth>
        <DialogTitle>
          {selectedItem ? `Edit Inventory Item - ${formData.nama_barang}` : 'Add New Inventory Item'}
          {selectedItem && (
            <Typography variant="body2" color="textSecondary">
              No. Pengajuan: {formData.no_pengajuan}
            </Typography>
          )}
        </DialogTitle>
        <DialogContent>
          <Box sx={{ mt: 2 }}>
            <Grid container spacing={3}>
              
              {/* Fixed Data Section */}
              <Grid item xs={12}>
                <Card sx={{ mb: 2 }}>
                  <CardContent>
                    <Box display="flex" alignItems="center" justifyContent="space-between" mb={2}>
                      <Typography variant="h6" sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                        <DocumentIcon color="primary" />
                        Fixed Inventory Data (Created Once)
                      </Typography>
                      <IconButton onClick={() => toggleSection('fixed')}>
                        {expandedSections.fixed ? <ExpandLessIcon /> : <ExpandMoreIcon />}
                      </IconButton>
                    </Box>
                    <Collapse in={expandedSections.fixed}>
                      <Grid container spacing={2}>
                        <Grid item xs={12} md={6}>
                          <TextField
                            fullWidth
                            label="AWB"
                            value={formData.awb}
                            onChange={handleInputChange('awb')}
                            placeholder="e.g., AWB-2024-001-AB"
                          />
                        </Grid>
                        <Grid item xs={12} md={6}>
                          <TextField
                            fullWidth
                            label="BL"
                            value={formData.bl}
                            onChange={handleInputChange('bl')}
                            placeholder="e.g., BL-2024-001"
                          />
                        </Grid>
                        <Grid item xs={12} md={6}>
                          <TextField
                            fullWidth
                            label="No. Peijinan (Bea Cukai)"
                            value={formData.no_peijinan_bea_cukai}
                            onChange={handleInputChange('no_peijinan_bea_cukai')}
                            placeholder="e.g., BC 2.5/2024/001"
                          />
                        </Grid>
                        <Grid item xs={12} md={6}>
                          <TextField
                            fullWidth
                            label="Kode Barang"
                            value={formData.kode_barang}
                            onChange={handleInputChange('kode_barang')}
                            placeholder="e.g., ITEM-001"
                          />
                        </Grid>
                        <Grid item xs={12} md={6}>
                          <TextField
                            fullWidth
                            label="Nama Barang"
                            value={formData.nama_barang}
                            onChange={handleInputChange('nama_barang')}
                            placeholder="Nama barang/jasa"
                            required
                          />
                        </Grid>
                        <Grid item xs={12} md={6}>
                          <Autocomplete
                            fullWidth
                            freeSolo
                            options={customers}
                            getOptionLabel={(option) => {
                              if (typeof option === 'string') return option;
                              return option.companyName || option.legalName || '';
                            }}
                            value={formData.pemilik}
                            onChange={handleAutocompleteChange('pemilik')}
                            renderInput={(params) => (
                              <TextField
                                {...params}
                                label="Pemilik (Customer)"
                                placeholder="Select existing or type new customer name"
                                helperText="Type a new customer name to add it automatically"
                              />
                            )}
                            noOptionsText="Type to add new customer"
                            loading={loading}
                          />
                        </Grid>
                        <Grid item xs={12} md={6}>
                          <TextField
                            fullWidth
                            label="Shipper"
                            value={formData.shipper}
                            onChange={handleInputChange('shipper')}
                            placeholder="e.g., Company Name"
                          />
                        </Grid>
                        <Grid item xs={12} md={6}>
                          <TextField
                            fullWidth
                            label="HS Code"
                            value={formData.hs_code}
                            onChange={handleInputChange('hs_code')}
                            placeholder="e.g., 3916.90.20"
                          />
                        </Grid>
                        <Grid item xs={12} md={6}>
                          <TextField
                            fullWidth
                            label="Country of Origin"
                            value={formData.country_of_origin}
                            onChange={handleInputChange('country_of_origin')}
                            placeholder="e.g., China, Singapore"
                          />
                        </Grid>
                        <Grid item xs={12} md={6}>
                          <TextField
                            fullWidth
                            label="FOB Value"
                            type="number"
                            value={formData.fob_value}
                            onChange={handleInputChange('fob_value')}
                            placeholder="0"
                          />
                        </Grid>
                        <Grid item xs={12} md={6}>
                          <TextField
                            fullWidth
                            label="CIF Value"
                            type="number"
                            value={formData.cif_value}
                            onChange={handleInputChange('cif_value')}
                            placeholder="0"
                          />
                        </Grid>
                      </Grid>
                    </Collapse>
                  </CardContent>
                </Card>
              </Grid>

              {/* Mutation Tracking Section */}
              <Grid item xs={12}>
                <Card sx={{ mb: 2 }}>
                  <CardContent>
                    <Box display="flex" alignItems="center" justifyContent="space-between" mb={2}>
                      <Typography variant="h6" sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                        <InventoryIcon color="primary" />
                        Mutation Tracking (Activity Data - Changes Over Time)
                      </Typography>
                      <IconButton onClick={() => toggleSection('mutation')}>
                        {expandedSections.mutation ? <ExpandLessIcon /> : <ExpandMoreIcon />}
                      </IconButton>
                    </Box>
                    <Collapse in={expandedSections.mutation}>
                      <Grid container spacing={2}>
                        {/* Quantity Tracking */}
                        <Grid item xs={12}>
                          <Typography variant="subtitle2" sx={{ mb: 1, fontWeight: 'bold', color: 'primary.main' }}>
                            Quantity Movement (Real-time Calculation)
                          </Typography>
                        </Grid>
                        <Grid item xs={12} md={4}>
                          <TextField
                            fullWidth
                            label="Jumlah Masuk"
                            type="number"
                            value={formData.jumlah_masuk}
                            onChange={handleInputChange('jumlah_masuk')}
                            placeholder="0"
                          />
                        </Grid>
                        <Grid item xs={12} md={4}>
                          <TextField
                            fullWidth
                            label="Jumlah Keluar"
                            type="number"
                            value={formData.jumlah_keluar}
                            onChange={handleInputChange('jumlah_keluar')}
                            placeholder="0"
                          />
                        </Grid>
                        <Grid item xs={12} md={4}>
                          <TextField
                            fullWidth
                            label="Jumlah Sisa (Auto-calculated)"
                            type="number"
                            value={formData.jumlah_sisa}
                            InputProps={{
                              readOnly: true,
                              sx: { fontWeight: 'bold' }
                            }}
                            helperText="Auto-calculated: masuk - keluar"
                          />
                        </Grid>

                        {/* Status Tracking */}
                        <Grid item xs={12}>
                          <Typography variant="subtitle2" sx={{ mt: 2, mb: 1, fontWeight: 'bold', color: 'primary.main' }}>
                            Status & Timeline
                          </Typography>
                        </Grid>
                        <Grid item xs={12} md={4}>
                          <FormControl fullWidth>
                            <InputLabel>Status Barang</InputLabel>
                            <Select
                              value={formData.status_barang}
                              onChange={handleInputChange('status_barang')}
                              label="Status Barang"
                            >
                              {STATUS_BARANG_OPTIONS.map(status => (
                                <MenuItem key={status.value} value={status.value}>{status.label}</MenuItem>
                              ))}
                            </Select>
                          </FormControl>
                        </Grid>
                        <Grid item xs={12} md={4}>
                          <TextField
                            fullWidth
                            label="Tanggal Status"
                            type="date"
                            value={formData.tanggal_status}
                            onChange={handleInputChange('tanggal_status')}
                            InputLabelProps={{ shrink: true }}
                          />
                        </Grid>
                        <Grid item xs={12} md={4}>
                          <TextField
                            fullWidth
                            label="Jam Status"
                            type="time"
                            value={formData.jam_status}
                            onChange={handleInputChange('jam_status')}
                            InputLabelProps={{ shrink: true }}
                          />
                        </Grid>
                        <Grid item xs={12} md={6}>
                          <Autocomplete
                            fullWidth
                            freeSolo
                            options={picList}
                            value={formData.pic_status}
                            onChange={(event, newValue) => {
                              setFormData(prev => ({
                                ...prev,
                                pic_status: newValue || ''
                              }));
                            }}
                            renderInput={(params) => (
                              <TextField
                                {...params}
                                label="PIC Status"
                                placeholder="Select or type PIC name"
                                helperText="You can type a new PIC name or select from existing list"
                              />
                            )}
                            noOptionsText="Type to add new PIC"
                          />
                        </Grid>
                        <Grid item xs={12} md={6}>
                          <FormControl fullWidth>
                            <InputLabel>Condition</InputLabel>
                            <Select
                              value={formData.condition}
                              onChange={handleInputChange('condition')}
                              label="Condition"
                            >
                              {CONDITIONS.map(cond => (
                                <MenuItem key={cond} value={cond}>{cond}</MenuItem>
                              ))}
                            </Select>
                          </FormControl>
                        </Grid>

                        {/* Origin & Destination */}
                        <Grid item xs={12}>
                          <Typography variant="subtitle2" sx={{ mt: 2, mb: 1, fontWeight: 'bold', color: 'primary.main' }}>
                            Origin & Destination
                          </Typography>
                        </Grid>
                        {getLocationFieldType() === 'autocomplete' && (
                          <>
                            <Grid item xs={12} md={6}>
                              <Autocomplete
                                fullWidth
                                freeSolo
                                options={getLocationOptions()}
                                value={formData.origin}
                                onChange={handleAutocompleteChange('origin')}
                                renderInput={(params) => (
                                  <TextField
                                    {...params}
                                    label={formData.status_barang === 'import' || formData.status_barang === 're export' ? 'Country of Origin' : 'City of Origin'}
                                    placeholder={formData.status_barang === 'penjualan dalam negeri' ? 'Select or type city' : 'Select or type country'}
                                  />
                                )}
                              />
                            </Grid>
                            <Grid item xs={12} md={6}>
                              <Autocomplete
                                fullWidth
                                freeSolo
                                options={getLocationOptions()}
                                value={formData.destinasi}
                                onChange={handleAutocompleteChange('destinasi')}
                                renderInput={(params) => (
                                  <TextField
                                    {...params}
                                    label={formData.status_barang === 'import' || formData.status_barang === 're export' ? 'Country of Destination' : 'City of Destination'}
                                    placeholder={formData.status_barang === 'penjualan dalam negeri' ? 'Select or type city' : 'Select or type country'}
                                  />
                                )}
                              />
                            </Grid>
                          </>
                        )}
                        {getLocationFieldType() === 'textfield' && (
                          <>
                            <Grid item xs={12} md={6}>
                              <TextField
                                fullWidth
                                label="Origin / TPPB Asal"
                                value={formData.origin}
                                onChange={handleInputChange('origin')}
                                placeholder="Enter TPPB origin"
                              />
                            </Grid>
                            <Grid item xs={12} md={6}>
                              <TextField
                                fullWidth
                                label="Destination / TPPB Tujuan"
                                value={formData.destinasi}
                                onChange={handleInputChange('destinasi')}
                                placeholder="Enter TPPB destination"
                              />
                            </Grid>
                          </>
                        )}
                      </Grid>
                    </Collapse>
                  </CardContent>
                </Card>
              </Grid>

              {/* Location & Physical Info */}
              <Grid item xs={12}>
                <Card sx={{ mb: 2 }}>
                  <CardContent>
                    <Box display="flex" alignItems="center" justifyContent="space-between" mb={2}>
                      <Typography variant="h6" sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                        <LocationIcon color="primary" />
                        Location & Physical Info
                      </Typography>
                      <IconButton onClick={() => toggleSection('location')}>
                        {expandedSections.location ? <ExpandLessIcon /> : <ExpandMoreIcon />}
                      </IconButton>
                    </Box>
                    <Collapse in={expandedSections.location}>
                      <Grid container spacing={2}>
                        <Grid item xs={12} md={3}>
                          <TextField
                            fullWidth
                            label="Area"
                            value={formData.area}
                            onChange={handleInputChange('area')}
                            placeholder="e.g., A, B, C, D"
                          />
                        </Grid>
                        <Grid item xs={12} md={3}>
                          <TextField
                            fullWidth
                            label="Row"
                            value={formData.row}
                            onChange={handleInputChange('row')}
                            placeholder="e.g., 01, 02, 03"
                          />
                        </Grid>
                        <Grid item xs={12} md={3}>
                          <TextField
                            fullWidth
                            label="Rack"
                            value={formData.rack}
                            onChange={handleInputChange('rack')}
                            placeholder="e.g., 05, 12, 15"
                          />
                        </Grid>
                        <Grid item xs={12} md={3}>
                          <TextField
                            fullWidth
                            label="Berat (kg)"
                            type="number"
                            value={formData.berat}
                            onChange={handleInputChange('berat')}
                            placeholder="0.00"
                            inputProps={{ step: 0.01 }}
                          />
                        </Grid>
                        <Grid item xs={12}>
                          <TextField
                            fullWidth
                            label="Dimensi"
                            value={formData.dimensi}
                            onChange={handleInputChange('dimensi')}
                            placeholder="e.g., 100cm x 50cm x 30cm"
                          />
                        </Grid>
                      </Grid>
                    </Collapse>
                  </CardContent>
                </Card>
              </Grid>

              {/* Document Management */}
              <Grid item xs={12}>
                <Card>
                  <CardContent>
                    <Box display="flex" alignItems="center" justifyContent="space-between" mb={2}>
                      <Typography variant="h6" sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                        <DocumentIcon color="primary" />
                        Document Management
                      </Typography>
                      <IconButton onClick={() => toggleSection('documents')}>
                        {expandedSections.documents ? <ExpandLessIcon /> : <ExpandMoreIcon />}
                      </IconButton>
                    </Box>
                    <Collapse in={expandedSections.documents}>
                      <Grid container spacing={2}>
                        <Grid item xs={12} md={6}>
                          <TextField
                            fullWidth
                            label="Nomor Dokumen Pendukung"
                            value={formData.nomor_dokumen_pendukung}
                            onChange={handleInputChange('nomor_dokumen_pendukung')}
                            placeholder="e.g., DOC-2024-001"
                          />
                        </Grid>
                        <Grid item xs={12} md={6}>
                          <TextField
                            fullWidth
                            label="Jenis Dokumen Pendukung"
                            value={formData.jenis_dokumen_pendukung}
                            onChange={handleInputChange('jenis_dokumen_pendukung')}
                            placeholder="e.g., Invoice, Packing List, Bill of Lading"
                          />
                        </Grid>
                        <Grid item xs={12}>
                          <TextField
                            fullWidth
                            label="Notes"
                            multiline
                            rows={3}
                            value={formData.notes}
                            onChange={handleInputChange('notes')}
                            placeholder="Additional notes or remarks"
                          />
                        </Grid>
                      </Grid>
                    </Collapse>
                  </CardContent>
                </Card>
              </Grid>

              {/* Activity History */}
              {selectedItem && selectedItem.activity_history && selectedItem.activity_history.length > 0 && (
                <Grid item xs={12}>
                  <Card>
                    <CardContent>
                      <Box display="flex" alignItems="center" justifyContent="space-between" mb={2}>
                        <Typography variant="h6" sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                          <HistoryIcon color="primary" />
                          Activity History
                        </Typography>
                        <IconButton onClick={() => toggleSection('activity')}>
                          {expandedSections.activity ? <ExpandLessIcon /> : <ExpandMoreIcon />}
                        </IconButton>
                      </Box>
                      <Collapse in={expandedSections.activity}>
                        <List>
                          {selectedItem.activity_history.map((activity, index) => (
                            <ListItem key={activity.id} divider>
                              <ListItemIcon>
                                {activity.action === 'CREATED' && <CheckCircleIcon color="success" />}
                                {activity.action === 'STATUS_CHANGE' && <TrendingUpIcon color="info" />}
                                {activity.action === 'QUANTITY_CHANGE' && <TrendingDownIcon color="warning" />}
                                {activity.action === 'MOVEMENT' && <ShippingIcon color="primary" />}
                              </ListItemIcon>
                              <ListItemText
                                primary={`${activity.action} - ${new Date(activity.timestamp).toLocaleString('id-ID')}`}
                                secondary={
                                  <Box>
                                    {activity.status_from && activity.status_to && (
                                      <Typography variant="body2">
                                        Status: {activity.status_from} → {activity.status_to}
                                      </Typography>
                                    )}
                                    {activity.quantity_masuk !== undefined && activity.quantity_keluar !== undefined && (
                                      <Typography variant="body2">
                                        Quantity: {activity.quantity_masuk} in, {activity.quantity_keluar} out
                                      </Typography>
                                    )}
                                    {activity.pic && (
                                      <Typography variant="body2">PIC: {activity.pic}</Typography>
                                    )}
                                    {activity.notes && (
                                      <Typography variant="body2">Notes: {activity.notes}</Typography>
                                    )}
                                  </Box>
                                }
                              />
                            </ListItem>
                          ))}
                        </List>
                      </Collapse>
                    </CardContent>
                  </Card>
                </Grid>
              )}
            </Grid>
          </Box>
        </DialogContent>
        <DialogActions>
          <Button onClick={handleCloseDialog}>Cancel</Button>
          <Button
            onClick={handleSave}
            variant="contained"
            disabled={loading}
          >
            {loading ? 'Saving...' : selectedItem ? 'Update Item' : 'Add Item'}
          </Button>
        </DialogActions>
      </Dialog>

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

export default BridgeInventoryManagement;