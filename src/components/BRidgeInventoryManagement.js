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
  Autocomplete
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
  ExpandLess as ExpandLessIcon
} from '@mui/icons-material';

import notificationService from '../services/notificationService';
import customerService from '../services/customerService';
import BridgeStatCard from './BridgeStatCard';
import { BRIDGE_COLORS, BRIDGE_STYLES, BRIDGE_TYPOGRAPHY } from '../styles/bridgeStyles';
import { fetchItems, createItem, createMovement, updateMovement, fetchInventoryMovements } from '../services/kepabeananService';
import syncService from '../services/RealTimeSyncService.js';
import dataSyncService from '../services/dataSync.js';
import mutationTrackingService from '../services/mutationTrackingService.js';
// WarehouseManagement is provided as a top-level Bridge module; remove duplicate in Inventory

// Constants
const BC_TYPES = [
  'BC 2.5',
  'BC 2.6.1',
  'BC 2.8',
  'BC 3.0',
  'BC 4.1',
  'BC 4.2',
  'BC 25',
  'BC 30'
];

const SHIPPING_STATUSES = [
  'Event',
  'Ready to Ship',
  'Domestic Sales'
];

const STATUS_BARANG_OPTIONS = [
  'masuk warehouse',
  'event',
  'mutasi antar tppB',
  'penjualan dalam negeri',
  'import',
  're export'
];

const CONDITIONS = ['baik', 'rusak', 'cacat'];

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
  const [selectedShippingStatus, setSelectedShippingStatus] = useState('all');
  const [selectedCustomsStatus, setSelectedCustomsStatus] = useState('all');
  const [selectedLocation, setSelectedLocation] = useState('all');
  const [dialogOpen, setDialogOpen] = useState(false);
  const [issueDialogOpen, setIssueDialogOpen] = useState(false);
  const [selectedItem, setSelectedItem] = useState(null);
  const [loading, setLoading] = useState(false);
  const [activeTab, setActiveTab] = useState(0);
  const [customers, setCustomers] = useState([]);
  const [vendors, setVendors] = useState([]);

  // Fixed inventory data (constant for each item)
  const [fixedData, setFixedData] = useState({
    no_pengajuan: '',
    awb: '',
    bl: '',
    no_peijinan_bea_cukai: '',
    kode_barang: '',
    nama_barang: '',
    pemilik: '',
    shipper: '',
    hs_code: '',
    country_of_origin: '',
    fob_value: 0,
    cif_value: 0,
    origin: '',
    destinasi: '',
    custom_location: ''
  });

  // Dynamic mutation data (changes with each activity)
  const [mutationData, setMutationData] = useState({
    jumlah_masuk: 0,
    jumlah_keluar: 0,
    jumlah_sisa: 0,
    status_barang: 'masuk warehouse',
    tanggal_status: new Date().toISOString().slice(0, 10),
    jam_status: new Date().toTimeString().slice(0, 5),
    pic_status: '',
    nomor_dokumen_pendukung: '',
    jenis_dokumen_pendukung: '',
    area: '',
    row: '',
    rack: '',
    dimensi: '',
    berat: 0,
    condition: 'baik',
    notes: ''
  });

  // Goods issue form state
  const [issueForm, setIssueForm] = useState({
    doc_type: 'BRIDGE-OUT',
    doc_number: '',
    doc_date: '',
    receipt_number: '',
    location_id: '',
    items: []
  });

  const [itemsList, setItemsList] = useState([]);
  const [expandedSections, setExpandedSections] = useState({
    fixed: true,
    mutation: true,
    location: true,
    documents: true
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

  // Load customers for pemilik dropdown with improved fallback
  useEffect(() => {
    const loadCustomers = async () => {
      try {
        // Try to load from dataSync service first (shared state)
        const dataSyncCustomers = dataSyncService.getCustomerData();
        if (dataSyncCustomers && Array.isArray(dataSyncCustomers) && dataSyncCustomers.length > 0) {
          console.log('✓ Loaded customers from dataSync service:', dataSyncCustomers.length);
          setCustomers(dataSyncCustomers);
          return;
        }

        // Try API call
        const customersList = await customerService.fetchCustomers();
        if (customersList && Array.isArray(customersList)) {
          console.log('✓ Loaded customers from API:', customersList.length);
          setCustomers(customersList);
          // Update shared state
          dataSyncService.setCustomerData(customersList);
          return;
        }
      } catch (error) {
        console.warn('Failed to load customers from API, trying fallback:', error);
      }

      // Fallback: Load from localStorage or provide default options
      try {
        const localData = JSON.parse(localStorage.getItem('bridgeCustomers') || '[]');
        if (localData && localData.length > 0) {
          console.log('✓ Loaded customers from localStorage:', localData.length);
          setCustomers(localData);
          dataSyncService.setCustomerData(localData);
        } else {
          // Provide default customer options to avoid empty dropdown
          const defaultCustomers = [
            { id: 'default-1', companyName: 'Walk-in Customer', legalName: 'Individual Customer' },
            { id: 'default-2', companyName: 'Cash Customer', legalName: 'Individual Customer' }
          ];
          console.log('✓ Using default customer options:', defaultCustomers.length);
          setCustomers(defaultCustomers);
          dataSyncService.setCustomerData(defaultCustomers);
        }
      } catch (localError) {
        console.warn('Failed to load from localStorage, using empty array:', localError);
        setCustomers([]);
      }
    };
    loadCustomers();
  }, []);

  // Load vendors for shipper dropdown
  useEffect(() => {
    const loadVendors = async () => {
      try {
        // Try to load from dataSync service first (shared state)
        const dataSyncVendors = dataSyncService.getVendorData();
        if (dataSyncVendors && Array.isArray(dataSyncVendors) && dataSyncVendors.length > 0) {
          console.log('✓ Loaded vendors from dataSync service:', dataSyncVendors.length);
          setVendors(dataSyncVendors);
          return;
        }
      } catch (error) {
        console.warn('Failed to load vendors from dataSync service:', error);
      }

      // Fallback: Load from localStorage
      try {
        const localData = JSON.parse(localStorage.getItem('bridgeVendorData') || '[]');
        if (localData && localData.length > 0) {
          console.log('✓ Loaded vendors from localStorage:', localData.length);
          setVendors(localData);
          dataSyncService.setVendorData(localData);
        } else {
          console.log('✓ No vendor data found, using empty array');
          setVendors([]);
        }
      } catch (localError) {
        console.warn('Failed to load from localStorage, using empty array:', localError);
        setVendors([]);
      }
    };
    loadVendors();
  }, []);

  // Generate automatic submission number
  const generateNoPengajuan = () => {
    const year = new Date().getFullYear().toString().slice(-2);
    const month = (new Date().getMonth() + 1).toString().padStart(2, '0');
    const date = new Date().getDate().toString().padStart(2, '0');
    const random = Math.floor(Math.random() * 10000).toString().padStart(4, '0');
    return `BBR-${year}${month}${date}${random}`;
  };

  const getExistingNoPengajuan = () => {
    return inventory.map(item => item.no_pengajuan).filter(Boolean);
  };

  const generateUniqueNoPengajuan = () => {
    let noPengajuan;
    const existing = getExistingNoPengajuan();
    
    do {
      noPengajuan = generateNoPengajuan();
    } while (existing.includes(noPengajuan));
    
    return noPengajuan;
  };

  // Get location options based on status_barang
  const getLocationOptions = () => {
    if (!mutationData.status_barang) return [];
    
    const status = mutationData.status_barang.toLowerCase();
    if (status === 'import' || status === 're export') {
      return COUNTRIES;
    } else if (status === 'penjualan dalam negeri') {
      return INDONESIAN_CITIES;
    } else if (status === 'mutasi antar tppB') {
      return []; // Empty array for manual entry
    }
    return [];
  };

  const getLocationFieldType = () => {
    const status = mutationData.status_barang.toLowerCase();
    if (status === 'import' || status === 're export') {
      return 'autocomplete'; // Countries dropdown
    } else if (status === 'penjualan dalam negeri') {
      return 'autocomplete'; // Cities dropdown
    } else if (status === 'mutasi antar tppB') {
      return 'textfield'; // Manual entry
    }
    return 'none';
  };
  const handleFixedInputChange = (field) => (event) => {
    const value = event.target.value;
    setFixedData(prev => ({
      ...prev,
      [field]: value
    }));
  };

  // Mutation data handlers
  const handleMutationInputChange = (field) => (event) => {
    const value = event.target.value;
    setMutationData(prev => ({
      ...prev,
      [field]: value
    }));

    // Auto-calculate remaining quantity
    if (field === 'jumlah_masuk' || field === 'jumlah_keluar') {
      const masuk = field === 'jumlah_masuk' ? Number(value || 0) : mutationData.jumlah_masuk || 0;
      const keluar = field === 'jumlah_keluar' ? Number(value || 0) : mutationData.jumlah_keluar || 0;
      setMutationData(prev => ({
        ...prev,
        [field]: value,
        jumlah_sisa: masuk - keluar
      }));
    }
  };

  const updateLocation = (area, row, rack) => {
    setMutationData(prev => ({
      ...prev,
      area,
      row,
      rack
    }));
  };

  const loadData = async () => {
    setLoading(true);
    try {
      // Try to load from dataSync service first (shared state)
      const dataSyncInventory = dataSyncService.getInventoryData();
      if (dataSyncInventory && dataSyncInventory.length > 0) {
        console.log('✓ Loaded inventory from dataSync service:', dataSyncInventory.length);
        setInventory(dataSyncInventory);
        setLoading(false);
        return;
      }

      // Try API call
      try {
        await syncService.syncPendingChanges();
        const apiResp = await fetchInventoryMovements();
        if (apiResp && Array.isArray(apiResp.rows)) {
          const mapped = apiResp.rows.map(mapMovementToInventory);
          setInventory(mapped);
          dataSyncService.setInventoryData(mapped);
          console.log('✅ Inventory data loaded successfully from API:', mapped.length, 'items');
          setLoading(false);
          return;
        }
      } catch (apiError) {
        console.warn('API call failed, trying fallback:', apiError.message);
      }

      // Fallback to localStorage
      try {
        const localData = JSON.parse(localStorage.getItem('bridgeInventory') || '[]');
        if (localData && localData.length > 0) {
          console.log('✓ Loaded inventory from localStorage:', localData.length);
          setInventory(localData);
          dataSyncService.setInventoryData(localData);
        } else {
          console.log('✓ No inventory data found, using empty array');
          setInventory([]);
          dataSyncService.setInventoryData([]);
        }
      } catch (localError) {
        console.warn('Failed to load from localStorage:', localError);
        setInventory([]);
        dataSyncService.setInventoryData([]);
      }
    } catch (error) {
      console.error('Error loading inventory data:', error);
      setInventory([]);
      dataSyncService.setInventoryData([]);
    } finally {
      setLoading(false);
    }
  };

  function mapMovementToInventory(m) {
    return {
      id: m.id,
      no_pengajuan: m.no_pengajuan || '',
      awb: m.receipt_number || '',
      bl: m.doc_number || '',
      no_peijinan_bea_cukai: m.no_peijinan_bea_cukai || '',
      kode_barang: m.kode_barang || '',
      nama_barang: m.nama_barang || '',
      jumlah_masuk: Number(m.jumlah_masuk || 0),
      jumlah_keluar: Number(m.jumlah_keluar || 0),
      jumlah_sisa: Number(m.jumlah_sisa || m.qty || 0),
      status_barang: m.status_barang || 'masuk warehouse',
      tanggal_status: m.tanggal_status || '',
      jam_status: m.jam_status || '',
      pic_status: m.pic_status || '',
      nomor_dokumen_pendukung: m.nomor_dokumen_pendukung || '',
      jenis_dokumen_pendukung: m.jenis_dokumen_pendukung || '',
      area: m.area || '',
      row: m.row || '',
      rack: m.rack || '',
      lokasi: [m.area, m.row, m.rack].filter(Boolean).join('/') || '',
      dimensi: m.dimensi || '',
      berat: Number(m.berat || 0),
      condition: m.condition || 'baik',
      warehouseEntryDate: m.doc_date || '',
      bcInputType: m.doc_type || '',
      item: `${m.item_code || ''}${m.item_code && m.item_name ? ' - ' : ''}${m.item_name || ''}`,
      quantity: Number(m.qty || 0),
      location: [m.area, m.row, m.rack].filter(Boolean).join('/') || '',
      consignee: m.sender_name || '',
      shippingStatus: 'Event',
      description: m.note || '',
      customsStatus: m.source && m.source.toLowerCase().includes('pib') ? 'Import' : 'Import',
      module: 'INVENTORY',
      moduleType: 'inventory_movement',
      createdAt: m.created_at || new Date().toISOString(),
      updatedAt: m.created_at || new Date().toISOString()
    };
  }

  useEffect(() => {
    loadData();
    (async () => {
      try {
        const itemsResp = await fetchItems();
        setItemsList(itemsResp.rows || []);
      } catch (e) {
        console.warn('Failed to fetch master items', e);
      }
    })();
  }, []);

  const filteredInventory = inventory.filter(item => {
    const matchesSearch =
      item.awb?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      item.bl?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      item.item?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      item.consignee?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      item.description?.toLowerCase().includes(searchTerm.toLowerCase());

    const matchesShippingStatus = selectedShippingStatus === 'all' || item.shippingStatus === selectedShippingStatus;
    const matchesCustomsStatus = selectedCustomsStatus === 'all' || item.customsStatus === selectedCustomsStatus;
    const matchesLocation = selectedLocation === 'all' || item.area === selectedLocation;

    return matchesSearch && matchesShippingStatus && matchesCustomsStatus && matchesLocation;
  });

  const getStats = () => {
    const totalItems = inventory.length;
    const shippingStatusCounts = {
      'Event': 0,
      'Ready to Ship': 0,
      'Domestic Sales': 0
    };

    inventory.forEach(item => {
      shippingStatusCounts[item.shippingStatus] = (shippingStatusCounts[item.shippingStatus] || 0) + 1;
    });

    return { totalItems, shippingStatusCounts };
  };

  const stats = getStats();

  const handleSave = async () => {
    try {
      setLoading(true);

      // Combine fixed and mutation data
      const combinedData = {
        ...fixedData,
        ...mutationData,
        quantity: mutationData.jumlah_sisa,
        location: [mutationData.area, mutationData.row, mutationData.rack].filter(Boolean).join('/'),
        createdAt: selectedItem ? fixedData.createdAt : new Date().toISOString(),
        updatedAt: new Date().toISOString()
      };

      // Validation
      if (!combinedData.nama_barang && !combinedData.item) {
        setLoading(false);
        alert('Nama Barang is required');
        return;
      }

      // Extract item_code and item_name
      let item_code = null;
      let item_name = combinedData.nama_barang || combinedData.item || '';
      const mm = String(combinedData.kode_barang || combinedData.item).match(/^([A-Z0-9\-]+)\s*-\s*(.+)$/i);
      if (mm) { 
        item_code = mm[1]; 
        item_name = mm[2]; 
      }
      if (!item_code) item_code = `MAN-${Date.now()}-${Math.random().toString(36).slice(2,6)}`;

      const movementData = {
        doc_type: combinedData.bcInputType || 'BRIDGE',
        doc_number: combinedData.bl || '',
        doc_date: combinedData.warehouseEntryDate || new Date().toISOString().slice(0, 10),
        receipt_number: combinedData.awb || '',
        receipt_date: combinedData.warehouseEntryDate || null,
        sender_name: combinedData.consignee || combinedData.pemilik || '',
        item_code,
        item_name,
        qty: Number(combinedData.quantity || 0),
        unit: '',
        value_amount: 0,
        value_currency: 'IDR',
        movement_type: 'IN',
        source: 'BRIDGE',
        note: combinedData.description || combinedData.notes || '',
        ...combinedData
      };

      // Create/update master item
      try { 
        await createItem({ item_code, item_name, unit: '' }); 
      } catch (e) { 
        /* ignore duplicate item */ 
      }

      let result;
      let apiCallSucceeded = false;

      // Try API call first
      try {
        if (selectedItem && selectedItem.id) {
          console.log('Updating existing inventory item via API:', selectedItem.id);
          result = await updateMovement(selectedItem.id, movementData);
          syncService.queueSyncEvent('inventory', 'update', movementData, selectedItem.id);
          apiCallSucceeded = true;
        } else {
          console.log('Creating new inventory item via API');
          result = await createMovement(movementData);
          const newId = result.id || `temp-${Date.now()}`;
          syncService.queueSyncEvent('inventory', 'create', movementData, newId);
          apiCallSucceeded = true;
        }
      } catch (apiError) {
        console.warn('API call failed, using localStorage fallback:', apiError.message);
        
        // Fallback to localStorage when API is not available
        const localInventory = dataSyncService.getInventoryData() || [];
        let updatedInventory;
        
        if (selectedItem && selectedItem.id) {
          // Update existing item
          updatedInventory = localInventory.map(item => 
            item.id === selectedItem.id ? { ...item, ...movementData, id: selectedItem.id } : item
          );
        } else {
          // Add new item
          const newItem = {
            ...movementData,
            id: `local-${Date.now()}`,
            consignee: combinedData.pemilik || '',
            owner: combinedData.pemilik || '',
            shippingStatus: 'Event',
            customsStatus: 'Import',
            module: 'INVENTORY',
            moduleType: 'inventory_movement',
            createdAt: new Date().toISOString(),
            updatedAt: new Date().toISOString()
          };
          updatedInventory = [...localInventory, newItem];
        }
        
        // Save to localStorage and state
        localStorage.setItem('bridgeInventory', JSON.stringify(updatedInventory));
        dataSyncService.setInventoryData(updatedInventory);
        setInventory(updatedInventory);
        
        result = { success: true, local: true };
        console.log('✓ Inventory item saved to localStorage successfully');
      }

      // Try to refresh data from API, but don't fail if it doesn't work
      try {
        const apiResp = await fetchInventoryMovements();
        if (apiResp && Array.isArray(apiResp.rows)) {
          const updatedInventory = apiResp.rows.map(mapMovementToInventory);
          setInventory(updatedInventory);
          dataSyncService.setInventoryData(updatedInventory);
        }
      } catch (refreshError) {
        console.warn('Failed to refresh from API after save:', refreshError.message);
        // Don't fail the operation, just log the warning
      }

      // Show success message
      if (onNotification) {
        onNotification({
          type: 'success',
          message: apiCallSucceeded 
            ? (selectedItem ? 'Inventory item updated successfully' : 'Inventory item created successfully')
            : 'Inventory item saved locally (API unavailable)',
          timestamp: new Date().toISOString()
        });
      } else {
        // Fallback notification
        alert(apiCallSucceeded 
          ? (selectedItem ? 'Inventory item updated successfully' : 'Inventory item created successfully')
          : 'Inventory item saved locally (API unavailable)');
      }

      handleCloseDialog();
    } catch (error) {
      console.error('Error saving inventory item:', error);
      const errorMessage = 'Failed to save inventory item: ' + (error.message || error);
      
      if (onNotification) {
        onNotification({
          type: 'error',
          message: errorMessage,
          timestamp: new Date().toISOString()
        });
      } else {
        alert(errorMessage);
      }
    } finally {
      setLoading(false);
    }
  };

  const handleOpenDialog = (item = null) => {
    if (item) {
      setSelectedItem(item);
      setFixedData({
        no_pengajuan: item.no_pengajuan || '',
        awb: item.awb || '',
        bl: item.bl || '',
        no_peijinan_bea_cukai: item.no_peijinan_bea_cukai || '',
        kode_barang: item.kode_barang || (item.item ? item.item.split(' - ')[0] : ''),
        nama_barang: item.nama_barang || (item.item ? item.item.split(' - ')[1] || item.item : ''),
        pemilik: item.consignee || '',
        shipper: item.shipper || '',
        hs_code: item.hs_code || '',
        country_of_origin: item.country_of_origin || '',
        fob_value: item.fob_value || 0,
        cif_value: item.cif_value || 0,
        origin: item.origin || '',
        destinasi: item.destinasi || '',
        custom_location: item.custom_location || ''
      });
      setMutationData({
        jumlah_masuk: item.jumlah_masuk || item.quantity || 0,
        jumlah_keluar: item.jumlah_keluar || 0,
        jumlah_sisa: item.jumlah_sisa || item.quantity || 0,
        status_barang: item.status_barang || 'masuk warehouse',
        tanggal_status: item.tanggal_status || '',
        jam_status: item.jam_status || '',
        pic_status: item.pic_status || '',
        nomor_dokumen_pendukung: item.nomor_dokumen_pendukung || '',
        jenis_dokumen_pendukung: item.jenis_dokumen_pendukung || '',
        area: item.area || '',
        row: item.row || item.lot || '',
        rack: item.rack || '',
        dimensi: item.dimensi || '',
        berat: item.berat || 0,
        condition: item.condition || 'baik',
        notes: item.description || ''
      });
    } else {
      setSelectedItem(null);
      setFixedData({
        no_pengajuan: generateUniqueNoPengajuan(),
        awb: '',
        bl: '',
        no_peijinan_bea_cukai: '',
        kode_barang: '',
        nama_barang: '',
        pemilik: '',
        shipper: '',
        hs_code: '',
        country_of_origin: '',
        fob_value: 0,
        cif_value: 0,
        origin: '',
        destinasi: '',
        custom_location: ''
      });
      setMutationData({
        jumlah_masuk: 0,
        jumlah_keluar: 0,
        jumlah_sisa: 0,
        status_barang: 'masuk warehouse',
        tanggal_status: new Date().toISOString().slice(0, 10),
        jam_status: new Date().toTimeString().slice(0, 5),
        pic_status: '',
        nomor_dokumen_pendukung: '',
        jenis_dokumen_pendukung: '',
        area: '',
        row: '',
        rack: '',
        dimensi: '',
        berat: 0,
        condition: 'baik',
        notes: ''
      });
    }
    setDialogOpen(true);
  };

  const handleCloseDialog = () => {
    setDialogOpen(false);
    setSelectedItem(null);
  };

  const handleDeleteItem = async (item) => {
    if (window.confirm(`Are you sure you want to delete "${item.item}"?`)) {
      try {
        setLoading(true);
        const updatedInventory = inventory.filter(i => i.id !== item.id);
        setInventory(updatedInventory);
      } catch (error) {
        console.error('Error deleting inventory item:', error);
      } finally {
        setLoading(false);
      }
    }
  };

  const getStatusColor = (status) => {
    switch (status) {
      case 'Event':
        return 'primary';
      case 'Ready to Ship':
        return 'success';
      case 'Domestic Sales':
        return 'warning';
      default:
        return 'default';
    }
  };

  return (
    <Box>
      <Box sx={BRIDGE_STYLES.HEADER_CONTAINER}>
        <Typography variant="h4" sx={{ fontWeight: 'bold' }}>
          Inventory Management
        </Typography>
        {/* Buttons moved below title to match requested layout */}
        <Box display="flex" gap={1} sx={{ mt: 2 }}>
          <Button
            variant="contained"
            startIcon={<AddIcon />}
            onClick={() => handleOpenDialog()}
            size="small"
            sx={BRIDGE_STYLES.BUTTON_PRIMARY}
          >
            Add Inventory Item
          </Button>
          <Button
            variant="outlined"
            startIcon={<ShippingIcon />}
            onClick={() => setIssueDialogOpen(true)}
            size="small"
          >
            Goods Issue
          </Button>
        </Box>
      </Box>

      {/* Inventory tab label removed to match desired form layout */}

      {activeTab === 0 && (
        <>
          {/* Search and Filters */}
          <Grid container spacing={2} sx={{ mb: 2, alignItems: 'center' }}>
            <Grid item xs={12} md={6} lg={6}>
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
            <Grid item xs={12} md={3} lg={3}>
              <FormControl fullWidth>
                <InputLabel>Shipping Status</InputLabel>
                <Select
                  value={selectedShippingStatus}
                  onChange={(e) => setSelectedShippingStatus(e.target.value)}
                  label="Shipping Status"
                >
                  <MenuItem value="all">All Status</MenuItem>
                  {SHIPPING_STATUSES.map(status => (
                    <MenuItem key={status} value={status}>{status}</MenuItem>
                  ))}
                </Select>
              </FormControl>
            </Grid>
            <Grid item xs={12} md={3} lg={3}>
              <FormControl fullWidth>
                <InputLabel>Location Area</InputLabel>
                <Select
                  value={selectedLocation}
                  onChange={(e) => setSelectedLocation(e.target.value)}
                  label="Location Area"
                >
                  <MenuItem value="all">All Areas</MenuItem>
                  <MenuItem value="A">Area A</MenuItem>
                  <MenuItem value="B">Area B</MenuItem>
                  <MenuItem value="C">Area C</MenuItem>
                  <MenuItem value="D">Area D</MenuItem>
                </Select>
              </FormControl>
            </Grid>
          </Grid>

          {/* Statistics Cards */}
          <Grid container spacing={1.5} sx={{ mb: 3 }}>
            <Grid item xs={12} sm={6} md={2.4} lg={2.4} xl={2.4}>
              <BridgeStatCard title="Total Items" value={stats.totalItems} gradient="linear-gradient(135deg, #1976d2 0%, #42a5f5 100%)" />
            </Grid>
            <Grid item xs={12} sm={6} md={2.4} lg={2.4} xl={2.4}>
              <BridgeStatCard title="Masuk Warehouse" value={inventory.filter(item => (item.status_barang || 'masuk warehouse') === 'masuk warehouse').length} gradient="linear-gradient(135deg, #f093fb 0%, #f5576c 100%)" />
            </Grid>
            <Grid item xs={12} sm={6} md={2.4} lg={2.4} xl={2.4}>
              <BridgeStatCard title="Ready to Ship" value={inventory.filter(item => item.status_barang === 're export').length} gradient="linear-gradient(135deg, #4facfe 0%, #00f2fe 100%)" />
            </Grid>
            <Grid item xs={12} sm={6} md={2.4} lg={2.4} xl={2.4}>
              <BridgeStatCard title="Event" value={inventory.filter(item => item.status_barang === 'event').length} gradient="linear-gradient(135deg, #43e97b 0%, #38f9d7 100%)" />
            </Grid>
            <Grid item xs={12} sm={6} md={2.4} lg={2.4} xl={2.4}>
              <BridgeStatCard title="Domestic Sales" value={inventory.filter(item => item.status_barang === 'penjualan dalam negeri').length} gradient="linear-gradient(135deg, #fa709a 0%, #fee140 100%)" />
            </Grid>
          </Grid>

          {/* Search and Filters */}
          <Grid container spacing={2} sx={{ mb: 2 }}>
            <Grid item xs={12} md={6}>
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
                <InputLabel>Shipping Status</InputLabel>
                <Select
                  value={selectedShippingStatus}
                  onChange={(e) => setSelectedShippingStatus(e.target.value)}
                  label="Shipping Status"
                >
                  <MenuItem value="all">All Status</MenuItem>
                  {SHIPPING_STATUSES.map(status => (
                    <MenuItem key={status} value={status}>{status}</MenuItem>
                  ))}
                </Select>
              </FormControl>
            </Grid>
            <Grid item xs={12} md={2}>
              <FormControl fullWidth>
                <InputLabel>Location Area</InputLabel>
                <Select
                  value={selectedLocation}
                  onChange={(e) => setSelectedLocation(e.target.value)}
                  label="Location Area"
                >
                  <MenuItem value="all">All Areas</MenuItem>
                  <MenuItem value="A">Area A</MenuItem>
                  <MenuItem value="B">Area B</MenuItem>
                  <MenuItem value="C">Area C</MenuItem>
                  <MenuItem value="D">Area D</MenuItem>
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
                  <TableCell sx={{ color: 'white', fontWeight: 'bold', py: 2 }}>AWB</TableCell>
                  <TableCell sx={{ color: 'white', fontWeight: 'bold', py: 2 }}>BL</TableCell>
                  <TableCell sx={{ color: 'white', fontWeight: 'bold', py: 2 }}>Shipper</TableCell>
                  <TableCell sx={{ color: 'white', fontWeight: 'bold', py: 2 }}>Kode Barang</TableCell>
                  <TableCell sx={{ color: 'white', fontWeight: 'bold', py: 2 }}>Nama Barang</TableCell>
                  <TableCell sx={{ color: 'white', fontWeight: 'bold', py: 2 }}>Jumlah (Sisa)</TableCell>
                  <TableCell sx={{ color: 'white', fontWeight: 'bold', py: 2 }}>Status</TableCell>
                  <TableCell sx={{ color: 'white', fontWeight: 'bold', py: 2 }}>PIC</TableCell>
                  <TableCell sx={{ color: 'white', fontWeight: 'bold', py: 2 }}>Lokasi</TableCell>
                  <TableCell sx={{ color: 'white', fontWeight: 'bold', py: 2 }}>Tanggal</TableCell>
                  <TableCell align="right" sx={{ color: 'white', fontWeight: 'bold', py: 2 }}>Actions</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {filteredInventory.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={12} align="center" sx={{ py: 4 }}>
                      <Typography variant="body2" color="textSecondary">
                        No inventory items found. Click "Add Inventory" to create one.
                      </Typography>
                    </TableCell>
                  </TableRow>
                ) : (
                  filteredInventory.map((item) => (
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
                      <TableCell sx={{ py: 2, fontFamily: 'monospace' }}>
                        {item.awb || '-'}
                      </TableCell>
                      <TableCell sx={{ py: 2, fontFamily: 'monospace' }}>
                        {item.bl || '-'}
                      </TableCell>
                      <TableCell sx={{ py: 2 }}>
                        <Typography variant="body2" sx={{ lineHeight: 1.3 }}>
                          {item.shipper || '-'}
                        </Typography>
                      </TableCell>
                      <TableCell sx={{ py: 2 }}>
                        <Typography variant="body2" sx={{ fontWeight: 'bold' }}>
                          {item.kode_barang || (item.item ? item.item.split(' - ')[0] : '-')}
                        </Typography>
                      </TableCell>
                      <TableCell sx={{ py: 2 }}>
                        <Typography variant="body2">
                          {item.nama_barang || (item.item ? item.item.split(' - ')[1] || item.item : '-')}
                        </Typography>
                      </TableCell>
                      <TableCell sx={{ py: 2, textAlign: 'center' }}>
                        <Typography variant="body2" sx={{ fontWeight: 'bold', color: 'primary.main' }}>
                          {(item.jumlah_sisa || item.quantity || 0).toLocaleString()}
                        </Typography>
                      </TableCell>
                      <TableCell sx={{ py: 2 }}>
                        <Chip
                          label={item.status_barang || 'masuk warehouse'}
                          color={
                            item.status_barang === 'masuk warehouse' ? 'primary' :
                            item.status_barang === 'event' ? 'info' :
                            item.status_barang === 'mutasi antar tppB' ? 'warning' :
                            item.status_barang === 'penjualan dalam negeri' ? 'success' :
                            item.status_barang === 're export' ? 'secondary' : 'default'
                          }
                          size="small"
                        />
                      </TableCell>
                      <TableCell sx={{ py: 2 }}>
                        <Typography variant="body2">
                          {item.pic_status || '-'}
                        </Typography>
                      </TableCell>
                      <TableCell sx={{ py: 2 }}>
                        <Typography variant="body2">
                          {item.location || `${item.area || '-'}/${item.row || '-'}/${item.rack || '-'}`}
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
                  ))
                )}
              </TableBody>
            </Table>
          </TableContainer>
        </>
      )}

      {/* Warehouse tab removed from Inventory to avoid duplication. Use Bridge -> Warehouse route instead. */}

      {/* Simplified Add/Edit Dialog */}
      <Dialog open={dialogOpen} onClose={handleCloseDialog} maxWidth="lg" fullWidth>
        <DialogTitle>
          {selectedItem ? `Edit Inventory Item - ${fixedData.nama_barang}` : 'Add New Inventory Item'}
        </DialogTitle>
        <DialogContent>
          <Box sx={{ mt: 2 }}>
            <Grid container spacing={3}>
              
              {/* Fixed Inventory Data Section */}
              <Grid item xs={12}>
                <Card sx={{ mb: 2 }}>
                  <CardContent>
                    <Box display="flex" alignItems="center" justifyContent="space-between" mb={2}>
                      <Typography variant="h6" sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                        <DocumentIcon color="primary" />
                        Fixed Inventory Data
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
                            label="No. Pengajuan"
                            value={fixedData.no_pengajuan}
                            onChange={handleFixedInputChange('no_pengajuan')}
                            InputProps={{
                              readOnly: true,
                              sx: { fontWeight: 'bold', bgcolor: 'grey.50' }
                            }}
                            helperText="Auto-generated submission number"
                          />
                        </Grid>
                        <Grid item xs={12} md={6}>
                          <TextField
                            fullWidth
                            label="AWB"
                            value={fixedData.awb}
                            onChange={handleFixedInputChange('awb')}
                            placeholder="e.g., AWB-2024-001-AB"
                          />
                        </Grid>
                        <Grid item xs={12} md={6}>
                          <TextField
                            fullWidth
                            label="BL"
                            value={fixedData.bl}
                            onChange={handleFixedInputChange('bl')}
                            placeholder="e.g., BL-2024-001"
                          />
                        </Grid>
                        <Grid item xs={12} md={6}>
                          <TextField
                            fullWidth
                            label="No. Peijinan (Bea Cukai)"
                            value={fixedData.no_peijinan_bea_cukai}
                            onChange={handleFixedInputChange('no_peijinan_bea_cukai')}
                            placeholder="e.g., BC 2.5/2024/001"
                          />
                        </Grid>
                        <Grid item xs={12} md={6}>
                          <TextField
                            fullWidth
                            label="Kode Barang"
                            value={fixedData.kode_barang}
                            onChange={handleFixedInputChange('kode_barang')}
                            placeholder="e.g., ITEM-001"
                          />
                        </Grid>
                        <Grid item xs={12} md={6}>
                          <TextField
                            fullWidth
                            label="Nama Barang"
                            value={fixedData.nama_barang}
                            onChange={handleFixedInputChange('nama_barang')}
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
                            value={fixedData.pemilik}
                            onChange={(event, newValue) => {
                              if (typeof newValue === 'string') {
                                // User typed a new customer name
                                setFixedData(prev => ({
                                  ...prev,
                                  pemilik: newValue
                                }));
                                
                                // Check if this is a new customer (not in existing list)
                                const exists = customers.some(c => 
                                  (c.companyName === newValue || c.legalName === newValue)
                                );
                                
                                if (!exists && newValue.trim()) {
                                  // Save new customer to localStorage for future use
                                  const newCustomer = {
                                    id: `new-${Date.now()}`,
                                    companyName: newValue,
                                    legalName: newValue,
                                    contactPerson: '',
                                    createdAt: new Date().toISOString(),
                                    updatedAt: new Date().toISOString()
                                  };
                                  
                                  const updatedCustomers = [...customers, newCustomer];
                                  setCustomers(updatedCustomers);
                                  dataSyncService.setCustomerData(updatedCustomers);
                                  localStorage.setItem('bridgeCustomers', JSON.stringify(updatedCustomers));
                                  
                                  console.log('✓ New customer saved:', newValue);
                                }
                              } else if (newValue) {
                                // User selected an existing customer
                                setFixedData(prev => ({
                                  ...prev,
                                  pemilik: newValue.companyName || newValue.legalName || ''
                                }));
                              } else {
                                setFixedData(prev => ({
                                  ...prev,
                                  pemilik: ''
                                }));
                              }
                            }}
                            onInputChange={(event, inputValue) => {
                              setFixedData(prev => ({
                                ...prev,
                                pemilik: inputValue
                              }));
                            }}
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
                          <Autocomplete
                            fullWidth
                            freeSolo
                            options={vendors}
                            getOptionLabel={(option) => {
                              if (typeof option === 'string') return option;
                              return option.companyName || option.legalName || '';
                            }}
                            value={fixedData.shipper}
                            onChange={(event, newValue) => {
                              if (typeof newValue === 'string') {
                                // User typed a new shipper name
                                setFixedData(prev => ({
                                  ...prev,
                                  shipper: newValue
                                }));
                                
                                // Check if this is a new vendor (not in existing list)
                                const exists = vendors.some(v => 
                                  (v.companyName === newValue || v.legalName === newValue)
                                );
                                
                                if (!exists && newValue.trim()) {
                                  // Save new vendor to localStorage for future use
                                  const newVendor = {
                                    id: `new-vendor-${Date.now()}`,
                                    vendorId: `BRIV${new Date().getFullYear().toString().slice(-2)}${String(vendors.length + 1).padStart(6, '0')}`,
                                    companyName: newValue,
                                    legalName: newValue,
                                    contactPerson: '',
                                    serviceType: 'Unknown',
                                    status: 'Active',
                                    createdAt: new Date().toISOString(),
                                    updatedAt: new Date().toISOString()
                                  };
                                  
                                  const updatedVendors = [...vendors, newVendor];
                                  setVendors(updatedVendors);
                                  dataSyncService.setVendorData(updatedVendors);
                                  localStorage.setItem('bridgeVendorData', JSON.stringify(updatedVendors));
                                  
                                  console.log('✓ New shipper vendor saved:', newValue);
                                }
                              } else if (newValue) {
                                // User selected an existing vendor
                                setFixedData(prev => ({
                                  ...prev,
                                  shipper: newValue.companyName || newValue.legalName || ''
                                }));
                              } else {
                                setFixedData(prev => ({
                                  ...prev,
                                  shipper: ''
                                }));
                              }
                            }}
                            onInputChange={(event, inputValue) => {
                              setFixedData(prev => ({
                                ...prev,
                                shipper: inputValue
                              }));
                            }}
                            renderInput={(params) => (
                              <TextField
                                {...params}
                                label="Shipper"
                                placeholder="Select existing or type new shipper name"
                                helperText="Type a new shipper name to add it automatically"
                              />
                            )}
                            noOptionsText="Type to add new shipper"
                            loading={loading}
                          />
                        </Grid>
                        <Grid item xs={12} md={6}>
                          <TextField
                            fullWidth
                            label="HS Code"
                            value={fixedData.hs_code}
                            onChange={handleFixedInputChange('hs_code')}
                            placeholder="e.g., 3916.90.20"
                          />
                        </Grid>
                        <Grid item xs={12} md={6}>
                          <TextField
                            fullWidth
                            label="Country of Origin"
                            value={fixedData.country_of_origin}
                            onChange={handleFixedInputChange('country_of_origin')}
                            placeholder="e.g., China, Singapore"
                          />
                        </Grid>
                        <Grid item xs={12} md={6}>
                          <TextField
                            fullWidth
                            label="FOB Value"
                            type="number"
                            value={fixedData.fob_value}
                            onChange={handleFixedInputChange('fob_value')}
                            placeholder="0"
                          />
                        </Grid>
                        <Grid item xs={12} md={6}>
                          <TextField
                            fullWidth
                            label="CIF Value"
                            type="number"
                            value={fixedData.cif_value}
                            onChange={handleFixedInputChange('cif_value')}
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
                        Mutation Tracking (Activity Data)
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
                            Quantity Movement
                          </Typography>
                        </Grid>
                        <Grid item xs={12} md={4}>
                          <TextField
                            fullWidth
                            label="Jumlah Masuk"
                            type="number"
                            value={mutationData.jumlah_masuk}
                            onChange={handleMutationInputChange('jumlah_masuk')}
                            placeholder="0"
                          />
                        </Grid>
                        <Grid item xs={12} md={4}>
                          <TextField
                            fullWidth
                            label="Jumlah Keluar"
                            type="number"
                            value={mutationData.jumlah_keluar}
                            onChange={handleMutationInputChange('jumlah_keluar')}
                            placeholder="0"
                          />
                        </Grid>
                        <Grid item xs={12} md={4}>
                          <TextField
                            fullWidth
                            label="Jumlah Sisa"
                            type="number"
                            value={mutationData.jumlah_sisa}
                            InputProps={{
                              readOnly: true,
                              sx: { fontWeight: 'bold' }
                            }}
                            helperText="Auto-calculated"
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
                              value={mutationData.status_barang}
                              onChange={handleMutationInputChange('status_barang')}
                              label="Status Barang"
                            >
                              {STATUS_BARANG_OPTIONS.map(status => (
                                <MenuItem key={status} value={status}>{status}</MenuItem>
                              ))}
                            </Select>
                          </FormControl>
                        </Grid>
                        <Grid item xs={12} md={4}>
                          <TextField
                            fullWidth
                            label="Tanggal Status"
                            type="date"
                            value={mutationData.tanggal_status}
                            onChange={handleMutationInputChange('tanggal_status')}
                            InputLabelProps={{ shrink: true }}
                          />
                        </Grid>
                        <Grid item xs={12} md={4}>
                          <TextField
                            fullWidth
                            label="Jam Status"
                            type="time"
                            value={mutationData.jam_status}
                            onChange={handleMutationInputChange('jam_status')}
                            InputLabelProps={{ shrink: true }}
                          />
                        </Grid>
                        <Grid item xs={12} md={6}>
                          <Autocomplete
                            fullWidth
                            freeSolo
                            options={mutationTrackingService.getPICList()}
                            value={mutationData.pic_status}
                            onChange={(event, newValue) => {
                              setMutationData(prev => ({
                                ...prev,
                                pic_status: newValue || ''
                              }));
                            }}
                            onInputChange={(event, inputValue) => {
                              setMutationData(prev => ({
                                ...prev,
                                pic_status: inputValue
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
                              value={mutationData.condition}
                              onChange={handleMutationInputChange('condition')}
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
                                value={fixedData.origin}
                                onChange={(event, newValue) => {
                                  setFixedData(prev => ({
                                    ...prev,
                                    origin: newValue || ''
                                  }));
                                }}
                                onInputChange={(event, inputValue) => {
                                  setFixedData(prev => ({
                                    ...prev,
                                    origin: inputValue
                                  }));
                                }}
                                renderInput={(params) => (
                                  <TextField
                                    {...params}
                                    label={mutationData.status_barang === 'import' || mutationData.status_barang === 're export' ? 'Country of Origin' : 'City of Origin'}
                                    placeholder={mutationData.status_barang === 'penjualan dalam negeri' ? 'Select or type city' : 'Select or type country'}
                                  />
                                )}
                              />
                            </Grid>
                            <Grid item xs={12} md={6}>
                              <Autocomplete
                                fullWidth
                                freeSolo
                                options={getLocationOptions()}
                                value={fixedData.destinasi}
                                onChange={(event, newValue) => {
                                  setFixedData(prev => ({
                                    ...prev,
                                    destinasi: newValue || ''
                                  }));
                                }}
                                onInputChange={(event, inputValue) => {
                                  setFixedData(prev => ({
                                    ...prev,
                                    destinasi: inputValue
                                  }));
                                }}
                                renderInput={(params) => (
                                  <TextField
                                    {...params}
                                    label={mutationData.status_barang === 'import' || mutationData.status_barang === 're export' ? 'Country of Destination' : 'City of Destination'}
                                    placeholder={mutationData.status_barang === 'penjualan dalam negeri' ? 'Select or type city' : 'Select or type country'}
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
                                value={fixedData.origin}
                                onChange={(e) => setFixedData(prev => ({
                                  ...prev,
                                  origin: e.target.value
                                }))}
                                placeholder="Enter TPPB origin"
                              />
                            </Grid>
                            <Grid item xs={12} md={6}>
                              <TextField
                                fullWidth
                                label="Destination / TPPB Tujuan"
                                value={fixedData.destinasi}
                                onChange={(e) => setFixedData(prev => ({
                                  ...prev,
                                  destinasi: e.target.value
                                }))}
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
                            value={mutationData.area}
                            onChange={(e) => updateLocation(e.target.value, mutationData.row, mutationData.rack)}
                            placeholder="e.g., A, B, C, D"
                          />
                        </Grid>
                        <Grid item xs={12} md={3}>
                          <TextField
                            fullWidth
                            label="Row"
                            value={mutationData.row}
                            onChange={(e) => updateLocation(mutationData.area, e.target.value, mutationData.rack)}
                            placeholder="e.g., 01, 02, 03"
                          />
                        </Grid>
                        <Grid item xs={12} md={3}>
                          <TextField
                            fullWidth
                            label="Rack"
                            value={mutationData.rack}
                            onChange={(e) => updateLocation(mutationData.area, mutationData.row, e.target.value)}
                            placeholder="e.g., 05, 12, 15"
                          />
                        </Grid>
                        <Grid item xs={12} md={3}>
                          <TextField
                            fullWidth
                            label="Berat (kg)"
                            type="number"
                            value={mutationData.berat}
                            onChange={handleMutationInputChange('berat')}
                            placeholder="0.00"
                            inputProps={{ step: 0.01 }}
                          />
                        </Grid>
                        <Grid item xs={12}>
                          <TextField
                            fullWidth
                            label="Dimensi"
                            value={mutationData.dimensi}
                            onChange={handleMutationInputChange('dimensi')}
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
                            value={mutationData.nomor_dokumen_pendukung}
                            onChange={handleMutationInputChange('nomor_dokumen_pendukung')}
                            placeholder="e.g., DOC-2024-001"
                          />
                        </Grid>
                        <Grid item xs={12} md={6}>
                          <TextField
                            fullWidth
                            label="Jenis Dokumen Pendukung"
                            value={mutationData.jenis_dokumen_pendukung}
                            onChange={handleMutationInputChange('jenis_dokumen_pendukung')}
                            placeholder="e.g., Invoice, Packing List, Bill of Lading"
                          />
                        </Grid>
                        <Grid item xs={12}>
                          <TextField
                            fullWidth
                            label="Notes"
                            multiline
                            rows={3}
                            value={mutationData.notes}
                            onChange={handleMutationInputChange('notes')}
                            placeholder="Additional notes or remarks"
                          />
                        </Grid>
                      </Grid>
                    </Collapse>
                  </CardContent>
                </Card>
              </Grid>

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

    </Box>
  );
};

export default BridgeInventoryManagement;