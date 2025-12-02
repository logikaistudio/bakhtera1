import React, { useState, useEffect } from 'react';
import {
  Box,
  Paper,
  Typography,
  Grid,
  Card,
  CardContent,
  IconButton,
  Button,
  TextField,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Chip,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  FormControl,
  InputLabel,
  Select,
  MenuItem,
  Alert,
  Snackbar,
  Tooltip,
  Avatar,
  List,
  ListItem,
  ListItemText,
  ListItemAvatar,
  Divider,
  Autocomplete,
  Checkbox,
  FormControlLabel,
  ConfirmDialog
} from '@mui/material';
import {
  Add as AddIcon,
  Edit as EditIcon,
  Delete as DeleteIcon,
  Person as PersonIcon,
  Business as BusinessIcon,
  Phone as PhoneIcon,
  Email as EmailIcon,
  LocationOn as LocationIcon,
  Search as SearchIcon,
  FilterList as FilterIcon,
  GetApp as ExportIcon,
  Visibility as ViewIcon,
  CheckCircle as CheckIcon,
  Warning as WarningIcon,
  LocalShipping as ShippingIcon,
  AccountBalance as TaxIcon,
  Payment as PaymentIcon,
  Timeline as RouteIcon,
  Security as ComplianceIcon,
  PictureAsPdf as PdfIcon,
  TableChart as ExcelIcon,
  Star as StarIcon
} from '@mui/icons-material';
import jsPDF from 'jspdf';
import 'jspdf-autotable';
import * as XLSX from 'xlsx';
import dataSyncService from '../services/dataSync';
import notificationService from '../services/notificationService';
import vendorService from '../services/vendorService';
import BridgeStatCard from './BridgeStatCard';
import { BRIDGE_COLORS, BRIDGE_STYLES, BRIDGE_TYPOGRAPHY } from '../styles/bridgeStyles';

const BRidgeVendorManagement = ({ onNotification }) => {
  const [vendors, setVendors] = useState([]);
  const [loading, setLoading] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [serviceFilter, setServiceFilter] = useState('all');
  const [dialogOpen, setDialogOpen] = useState(false);
  const [confirmDeleteOpen, setConfirmDeleteOpen] = useState(false);
  const [vendorToDelete, setVendorToDelete] = useState(null);
  const [selectedVendor, setSelectedVendor] = useState(null);
  const [formData, setFormData] = useState({
    // Basic Information
    companyName: '',
    legalName: '',
    contactPerson: '',
    secondaryContact: '',
    email: '',
    secondaryEmail: '',
    phone: '',
    mobile: '',
    fax: '',
    website: '',
    
    // Address & Location
    businessAddress: '',
    billingAddress: '',
    warehouseAddress: '',
    city: '',
    state: '',
    country: 'Indonesia',
    postalCode: '',
    timeZone: 'Asia/Jakarta',
    
    // Business Details
    industry: '',
    businessType: '',
    taxId: '',
    businessRegistration: '',
    licenseNumber: '',
    yearEstablished: '',
    employeeCount: '',
    annualRevenue: '',
    
    // Financial & Payment
    paymentTerms: '30',
    paymentMethod: '',
    currencyPreference: 'IDR',
    creditLimit: 0,
    outstandingBalance: 0,
    paymentHistory: 'Good',
    
    // Service Provider Specific
    serviceType: '',
    serviceAreas: [],
    equipment: [],
    capacity: '',
    volumeInfo: '',
    customsBrokerPreference: '',
    insuranceRequirements: '',
    temperatureRequirements: '',
    certifications: [],
    
    // Performance & Rating
    rating: 3,
    performanceMetrics: '',
    reliabilityScore: '',
    qualityScore: '',
    
    // Documentation & Compliance
    requiredDocuments: [],
    customsDocumentation: '',
    complianceRequirements: '',
    importExportLicenses: '',
    
    // Status
    status: 'Active',
    notes: ''
  });

  useEffect(() => {
    loadVendors();
  }, []);

  const loadVendors = async () => {
    setLoading(true);
    try {
      // Try to fetch from API first
      try {
        const apiVendors = await vendorService.fetchVendors();
        if (apiVendors && apiVendors.length > 0) {
          console.info('✓ BRIDGE Vendor: Loaded %d vendors from API', apiVendors.length);
          setVendors(apiVendors);
          dataSyncService.setVendorData(apiVendors);
          setLoading(false);
          return;
        }
      } catch (apiError) {
        console.warn('⚠️  API not available, falling back to localStorage:', apiError.message);
      }
      
      // Fallback to localStorage
      const data = dataSyncService.getVendorData();
      if (data && data.length > 0) {
        console.info('✓ BRIDGE Vendor: Loaded %d vendors from localStorage', data.length);
        setVendors(data);
      } else {
        // Generate 5 comprehensive sample vendors
        const currentYear = new Date().getFullYear();
        const sampleVendors = [
          {
            id: 'VEND-001',
            vendorId: `BRIV${currentYear}000001`,
            companyName: 'Asia Pacific Shipping Lines',
            legalName: 'PT. Asia Pacific Shipping Lines',
            contactPerson: 'Captain Michael Tan',
            secondaryContact: 'Sarah Wong',
            email: 'captain.tan@apshiplines.com',
            secondaryEmail: 'sarah.wong@apshiplines.com',
            phone: '+62-21-555-0201',
            mobile: '+62-821-2345-6789',
            fax: '+62-21-555-0202',
            website: 'www.apshiplines.com',
            
            businessAddress: 'Jl.海洋大道 No. 88, Lt. 10',
            billingAddress: 'Jl.海洋大道 No. 88, Lt. 10',
            warehouseAddress: 'Jl. Port of Jakarta No. 15, North Jakarta',
            city: 'Jakarta',
            state: 'DKI Jakarta',
            country: 'Indonesia',
            postalCode: '14110',
            timeZone: 'Asia/Jakarta',
            
            industry: 'Shipping & Logistics',
            businessType: 'Shipping Company',
            taxId: '01.345.678.9-123.000',
            businessRegistration: '0234567891',
            licenseNumber: 'SIUP-2020-001234',
            yearEstablished: '2008',
            employeeCount: '200-500',
            annualRevenue: '$10M+',
            
            paymentTerms: '45',
            paymentMethod: 'Bank Transfer',
            currencyPreference: 'USD',
            creditLimit: 500000000,
            outstandingBalance: 150000000,
            paymentHistory: 'Excellent',
            
            serviceType: 'Sea Freight',
            serviceAreas: ['Shanghai-Jakarta', 'Singapore-Jakarta', 'Busan-Jakarta', 'Hong Kong-Jakarta'],
            equipment: ['Container Ships', 'Feeders', 'Tugboats', 'Cranes'],
            capacity: '1000+ TEU vessels',
            volumeInfo: '200-300 TEU/month',
            customsBrokerPreference: 'In-house',
            insuranceRequirements: 'All Risk Coverage',
            temperatureRequirements: 'Standard',
            certifications: ['ISO 9001', 'ISM Code', 'ISPS Code'],
            
            rating: 4.8,
            performanceMetrics: '98.5% on-time delivery',
            reliabilityScore: 'Excellent',
            qualityScore: 'A+',
            
            requiredDocuments: ['B/L', 'Commercial Invoice', 'Packing List', 'COO'],
            customsDocumentation: 'Electronic',
            complianceRequirements: 'IMO Regulations, SOLAS',
            importExportLicenses: 'Shipping License Valid',
            
            status: 'Active',
            notes: 'Preferred shipping partner for ocean freight. Excellent service record and on-time performance.',
            createdAt: new Date().toISOString(),
            updatedAt: new Date().toISOString()
          },
          {
            id: 'VEND-002',
            vendorId: `BRIV${currentYear}000002`,
            companyName: 'SkyExpress Air Cargo',
            legalName: 'PT. SkyExpress Air Cargo Indonesia',
            contactPerson: 'Captain David Kumar',
            secondaryContact: 'Lisa Chen',
            email: 'captain.kumar@skyexpress.com',
            secondaryEmail: 'lisa.chen@skyexpress.com',
            phone: '+62-21-555-0203',
            mobile: '+62-822-3456-7890',
            fax: '+62-21-555-0204',
            website: 'www.skyexpress.com',
            
            businessAddress: 'Jl.机场大道 No. 156, Lt. 8',
            billingAddress: 'Jl.机场大道 No. 156, Lt. 8',
            warehouseAddress: 'Soekarno-Hatta Cargo Terminal, Tangerang',
            city: 'Tangerang',
            state: 'Banten',
            country: 'Indonesia',
            postalCode: '19101',
            timeZone: 'Asia/Jakarta',
            
            industry: 'Aviation & Cargo',
            businessType: 'Air Cargo',
            taxId: '01.345.678.9-124.000',
            businessRegistration: '0234567892',
            licenseNumber: ' AOC-2021-005678',
            yearEstablished: '2012',
            employeeCount: '100-200',
            annualRevenue: '$5M-$10M',
            
            paymentTerms: '30',
            paymentMethod: 'LC',
            currencyPreference: 'USD',
            creditLimit: 300000000,
            outstandingBalance: 80000000,
            paymentHistory: 'Good',
            
            serviceType: 'Air Freight',
            serviceAreas: ['Hong Kong-Jakarta', 'Singapore-Jakarta', 'Dubai-Jakarta', 'Frankfurt-Jakarta'],
            equipment: ['Cargo Aircrafts', 'Ground Support', 'Handling Equipment'],
            capacity: 'Boeing 737-300F',
            volumeInfo: '50-80 tons/month',
            customsBrokerPreference: 'Third Party',
            insuranceRequirements: 'Cargo Insurance',
            temperatureRequirements: 'Controlled (15-25°C)',
            certifications: ['IATA Certified', 'ISO 9001', 'GDP Compliance'],
            
            rating: 4.5,
            performanceMetrics: '95.2% on-time delivery',
            reliabilityScore: 'Good',
            qualityScore: 'A',
            
            requiredDocuments: ['AWB', 'Commercial Invoice', 'Packing List', 'Health Certificate'],
            customsDocumentation: 'Electronic + Physical',
            complianceRequirements: 'IATA Dangerous Goods, HACCP',
            importExportLicenses: 'Air Cargo License',
            
            status: 'Active',
            notes: 'Reliable air cargo partner for time-sensitive shipments. Handles temperature-controlled goods.',
            createdAt: new Date().toISOString(),
            updatedAt: new Date().toISOString()
          },
          {
            id: 'VEND-003',
            vendorId: `BRIV${currentYear}000003`,
            companyName: 'Trans Java Logistics',
            legalName: 'CV. Trans Java Logistics Nusantara',
            contactPerson: 'Ahmad Sutrisno',
            secondaryContact: 'Maya Sari',
            email: 'ahmad.sutrisno@transjava.com',
            secondaryEmail: 'maya.sari@transjava.com',
            phone: '+62-21-555-0205',
            mobile: '+62-823-4567-8901',
            fax: '+62-21-555-0206',
            website: 'www.transjava-logistics.com',
            
            businessAddress: 'Jl.物流中心 No. 45, Lt. 5',
            billingAddress: 'Jl.物流中心 No. 45, Lt. 5',
            warehouseAddress: 'Jl. Industrial Estate No. 23, Cikarang',
            city: 'Bekasi',
            state: 'Jawa Barat',
            country: 'Indonesia',
            postalCode: '17113',
            timeZone: 'Asia/Jakarta',
            
            industry: 'Transportation',
            businessType: 'Trucking Company',
            taxId: '01.345.678.9-125.000',
            businessRegistration: '0234567893',
            licenseNumber: 'TJ-2019-003456',
            yearEstablished: '2015',
            employeeCount: '50-100',
            annualRevenue: '$1M-$5M',
            
            paymentTerms: '30',
            paymentMethod: 'Bank Transfer',
            currencyPreference: 'IDR',
            creditLimit: 100000000,
            outstandingBalance: 25000000,
            paymentHistory: 'Good',
            
            serviceType: 'Trucking',
            serviceAreas: ['Jakarta-Bandung', 'Jakarta-Surabaya', 'Jakarta-Semarang', 'Jakarta-Yogyakarta'],
            equipment: ['Container Trucks', 'Flatbed Trucks', 'Refrigerated Trucks'],
            capacity: '20-40 foot containers',
            volumeInfo: '100-150 containers/month',
            customsBrokerPreference: 'In-house',
            insuranceRequirements: 'Truck Insurance',
            temperatureRequirements: 'Ambient/Refrigerated',
            certifications: ['ISO 9001', 'Good Delivery Practice'],
            
            rating: 4.2,
            performanceMetrics: '92.8% on-time delivery',
            reliabilityScore: 'Good',
            qualityScore: 'B+',
            
            requiredDocuments: ['CMR', 'Commercial Invoice', 'Packing List'],
            customsDocumentation: 'Physical',
            complianceRequirements: 'Ministry of Transportation',
            importExportLicenses: 'Trucking License',
            
            status: 'Active',
            notes: 'Domestic trucking specialist. Excellent coverage for Java island routes with reliable service.',
            createdAt: new Date().toISOString(),
            updatedAt: new Date().toISOString()
          },
          {
            id: 'VEND-004',
            vendorId: `BRIV${currentYear}000004`,
            companyName: 'Metro Jakarta Warehouse',
            legalName: 'PT. Metro Jakarta Warehouse Solutions',
            contactPerson: 'Robert Wijaya',
            secondaryContact: 'Indira Putri',
            email: 'robert.wijaya@metrojakarta.com',
            secondaryEmail: 'indira.putri@metrojakarta.com',
            phone: '+62-21-555-0207',
            mobile: '+62-824-5678-9012',
            fax: '+62-21-555-0208',
            website: 'www.metrojakarta-warehouse.com',
            
            businessAddress: 'Jl.仓储大道 No. 299, Lt. 12',
            billingAddress: 'Jl.仓储大道 No. 299, Lt. 12',
            warehouseAddress: 'Jl. Warehouse Complex No. 15, East Jakarta',
            city: 'Jakarta',
            state: 'DKI Jakarta',
            country: 'Indonesia',
            postalCode: '13930',
            timeZone: 'Asia/Jakarta',
            
            industry: 'Warehousing',
            businessType: 'Warehousing & Distribution',
            taxId: '01.345.678.9-126.000',
            businessRegistration: '0234567894',
            licenseNumber: 'GD-2020-007890',
            yearEstablished: '2010',
            employeeCount: '100-200',
            annualRevenue: '$2M-$5M',
            
            paymentTerms: '30',
            paymentMethod: 'Bank Transfer',
            currencyPreference: 'IDR',
            creditLimit: 200000000,
            outstandingBalance: 60000000,
            paymentHistory: 'Excellent',
            
            serviceType: 'Warehousing',
            serviceAreas: ['Jakarta Metropolitan', 'Greater Jakarta Area', 'Banten Region'],
            equipment: ['Forklifts', 'Pallet Racking', 'Loading Docks', 'Security Systems'],
            capacity: '50,000 sqm warehouse space',
            volumeInfo: '10,000-15,000 sqm utilization',
            customsBrokerPreference: 'Third Party',
            insuranceRequirements: 'Warehouse Insurance',
            temperatureRequirements: 'Ambient/Refrigerated/Frozen',
            certifications: ['ISO 9001', 'HACCP', 'GDP'],
            
            rating: 4.6,
            performanceMetrics: '96.5% inventory accuracy',
            reliabilityScore: 'Excellent',
            qualityScore: 'A',
            
            requiredDocuments: ['Warehouse Receipt', 'Inventory Report', 'Insurance Certificate'],
            customsDocumentation: 'Electronic',
            complianceRequirements: 'Food Safety, Pharmaceutical Storage',
            importExportLicenses: 'Warehouse Operating License',
            
            status: 'Active',
            notes: 'Modern warehouse facility with temperature-controlled storage. Ideal for pharmaceuticals and food products.',
            createdAt: new Date().toISOString(),
            updatedAt: new Date().toISOString()
          },
          {
            id: 'VEND-005',
            vendorId: `BRIV${currentYear}000005`,
            companyName: 'Customs Pro Indonesia',
            legalName: 'PT. Customs Pro Indonesia',
            contactPerson: 'Inspector Jono Susanto',
            secondaryContact: 'Ratna Dewi',
            email: 'inspector.susanto@customspro.com',
            secondaryEmail: 'ratna.dewi@customspro.com',
            phone: '+62-21-555-0209',
            mobile: '+62-825-6789-0123',
            fax: '+62-21-555-0210',
            website: 'www.customspro-indonesia.com',
            
            businessAddress: 'Jl.海关大楼 No. 77, Lt. 15',
            billingAddress: 'Jl.海关大楼 No. 77, Lt. 15',
            warehouseAddress: 'Tanjung Priok Customs Office Complex',
            city: 'Jakarta',
            state: 'DKI Jakarta',
            country: 'Indonesia',
            postalCode: '14310',
            timeZone: 'Asia/Jakarta',
            
            industry: 'Customs & Trade',
            businessType: 'Customs Broker',
            taxId: '01.345.678.9-127.000',
            businessRegistration: '0234567895',
            licenseNumber: 'CB-2018-002345',
            yearEstablished: '2014',
            employeeCount: '30-50',
            annualRevenue: '$500K-$1M',
            
            paymentTerms: '30',
            paymentMethod: 'Bank Transfer',
            currencyPreference: 'IDR',
            creditLimit: 50000000,
            outstandingBalance: 12000000,
            paymentHistory: 'Good',
            
            serviceType: 'Customs Broker',
            serviceAreas: ['Tanjung Priok Port', 'Soekarno-Hatta Airport', 'Tanjung Perak', 'Belawan'],
            equipment: ['Customs Software', 'EDI Systems', 'Document Processing'],
            capacity: '500+ declarations/month',
            volumeInfo: '50-80 declarations/month',
            customsBrokerPreference: 'N/A',
            insuranceRequirements: 'Professional Indemnity',
            temperatureRequirements: 'N/A',
            certifications: ['Certified Customs Broker', 'ISO 9001', 'Trade Compliance'],
            
            rating: 4.3,
            performanceMetrics: '97.2% clearance success rate',
            reliabilityScore: 'Excellent',
            qualityScore: 'A',
            
            requiredDocuments: ['Customs Declaration', 'Import/Export Permits', 'Certificates of Origin'],
            customsDocumentation: 'Electronic + Physical',
            complianceRequirements: 'Indonesian Customs Regulations',
            importExportLicenses: 'Customs Broker License',
            
            status: 'Active',
            notes: 'Experienced customs broker with strong government connections. Fast clearance processing for complex goods.',
            createdAt: new Date().toISOString(),
            updatedAt: new Date().toISOString()
          }
        ];
        setVendors(sampleVendors);
        dataSyncService.setVendorData(sampleVendors);
        console.info('✓ BRIDGE Vendor: Seeded %d sample vendors', sampleVendors.length);
      }
    } catch (error) {
      console.error('Error loading vendors:', error);
      onNotification?.('Error loading vendors', 'error');
    } finally {
      setLoading(false);
    }
  };

  const generateVendorId = () => {
    const currentYear = new Date().getFullYear().toString().slice(-2);
    const sequenceNumber = (vendors.length + 1).toString().padStart(6, '0');
    return `BRIV${currentYear}${sequenceNumber}`;
  };

  const handleSave = async () => {
    try {
      const isEditing = !!selectedVendor;
      const vendorData = {
        ...formData,
        id: isEditing ? selectedVendor.id : `VEND-${String(vendors.length + 1).padStart(3, '0')}`,
        vendorId: isEditing ? selectedVendor.vendorId : generateVendorId(),
        createdAt: isEditing ? selectedVendor.createdAt : new Date().toISOString(),
        updatedAt: new Date().toISOString()
      };

      if (isEditing) {
        const updatedVendors = vendors.map(v => v.id === selectedVendor.id ? vendorData : v);
        setVendors(updatedVendors);
        dataSyncService.setVendorData(updatedVendors);
        onNotification?.('Vendor updated successfully', 'success');
      } else {
        const newVendors = [...vendors, vendorData];
        setVendors(newVendors);
        dataSyncService.setVendorData(newVendors);
        onNotification?.('Vendor created successfully', 'success');
      }

      handleCloseDialog();
    } catch (error) {
      console.error('Error saving vendor:', error);
      onNotification?.('Error saving vendor', 'error');
    }
  };

  const handleEdit = (vendor) => {
    setSelectedVendor(vendor);
    setFormData({
      companyName: vendor.companyName || '',
      legalName: vendor.legalName || '',
      contactPerson: vendor.contactPerson || '',
      secondaryContact: vendor.secondaryContact || '',
      email: vendor.email || '',
      secondaryEmail: vendor.secondaryEmail || '',
      phone: vendor.phone || '',
      mobile: vendor.mobile || '',
      fax: vendor.fax || '',
      website: vendor.website || '',
      
      businessAddress: vendor.businessAddress || '',
      billingAddress: vendor.billingAddress || '',
      warehouseAddress: vendor.warehouseAddress || '',
      city: vendor.city || '',
      state: vendor.state || '',
      country: vendor.country || 'Indonesia',
      postalCode: vendor.postalCode || '',
      timeZone: vendor.timeZone || 'Asia/Jakarta',
      
      industry: vendor.industry || '',
      businessType: vendor.businessType || '',
      taxId: vendor.taxId || '',
      businessRegistration: vendor.businessRegistration || '',
      licenseNumber: vendor.licenseNumber || '',
      yearEstablished: vendor.yearEstablished || '',
      employeeCount: vendor.employeeCount || '',
      annualRevenue: vendor.annualRevenue || '',
      
      paymentTerms: vendor.paymentTerms || '30',
      paymentMethod: vendor.paymentMethod || '',
      currencyPreference: vendor.currencyPreference || 'IDR',
      creditLimit: vendor.creditLimit || 0,
      outstandingBalance: vendor.outstandingBalance || 0,
      paymentHistory: vendor.paymentHistory || 'Good',
      
      serviceType: vendor.serviceType || '',
      serviceAreas: vendor.serviceAreas || [],
      equipment: vendor.equipment || [],
      capacity: vendor.capacity || '',
      volumeInfo: vendor.volumeInfo || '',
      customsBrokerPreference: vendor.customsBrokerPreference || '',
      insuranceRequirements: vendor.insuranceRequirements || '',
      temperatureRequirements: vendor.temperatureRequirements || '',
      certifications: vendor.certifications || [],
      
      rating: vendor.rating || 3,
      performanceMetrics: vendor.performanceMetrics || '',
      reliabilityScore: vendor.reliabilityScore || '',
      qualityScore: vendor.qualityScore || '',
      
      requiredDocuments: vendor.requiredDocuments || [],
      customsDocumentation: vendor.customsDocumentation || '',
      complianceRequirements: vendor.complianceRequirements || '',
      importExportLicenses: vendor.importExportLicenses || '',
      
      status: vendor.status || 'Active',
      notes: vendor.notes || ''
    });
    setDialogOpen(true);
  };

  const handleDelete = (vendor) => {
    setVendorToDelete(vendor);
    setConfirmDeleteOpen(true);
  };

  const confirmDelete = async () => {
    if (!vendorToDelete) return;
    
    try {
      const updatedVendors = vendors.filter(v => v.id !== vendorToDelete.id);
      setVendors(updatedVendors);
      dataSyncService.setVendorData(updatedVendors);
      onNotification?.('Vendor deleted successfully', 'success');
    } catch (error) {
      console.error('Error deleting vendor:', error);
      onNotification?.('Error deleting vendor', 'error');
    } finally {
      setConfirmDeleteOpen(false);
      setVendorToDelete(null);
    }
  };

  const handleCloseDialog = () => {
    setDialogOpen(false);
    setSelectedVendor(null);
    setFormData({
      companyName: '',
      legalName: '',
      contactPerson: '',
      secondaryContact: '',
      email: '',
      secondaryEmail: '',
      phone: '',
      mobile: '',
      fax: '',
      website: '',
      
      businessAddress: '',
      billingAddress: '',
      warehouseAddress: '',
      city: '',
      state: '',
      country: 'Indonesia',
      postalCode: '',
      timeZone: 'Asia/Jakarta',
      
      industry: '',
      businessType: '',
      taxId: '',
      businessRegistration: '',
      licenseNumber: '',
      yearEstablished: '',
      employeeCount: '',
      annualRevenue: '',
      
      paymentTerms: '30',
      paymentMethod: '',
      currencyPreference: 'IDR',
      creditLimit: 0,
      outstandingBalance: 0,
      paymentHistory: 'Good',
      
      serviceType: '',
      serviceAreas: [],
      equipment: [],
      capacity: '',
      volumeInfo: '',
      customsBrokerPreference: '',
      insuranceRequirements: '',
      temperatureRequirements: '',
      certifications: [],
      
      rating: 3,
      performanceMetrics: '',
      reliabilityScore: '',
      qualityScore: '',
      
      requiredDocuments: [],
      customsDocumentation: '',
      complianceRequirements: '',
      importExportLicenses: '',
      
      status: 'Active',
      notes: ''
    });
  };

  const filteredVendors = vendors.filter(vendor => {
    const matchesSearch = vendor.companyName?.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         vendor.contactPerson?.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         vendor.email?.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         vendor.vendorId?.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesStatus = statusFilter === 'all' || vendor.status === statusFilter;
    const matchesService = serviceFilter === 'all' || vendor.serviceType === serviceFilter;
    return matchesSearch && matchesStatus && matchesService;
  });

  const getStatusColor = (status) => {
    switch (status?.toLowerCase()) {
      case 'active': return 'success';
      case 'inactive': return 'default';
      case 'suspended': return 'warning';
      case 'pending': return 'info';
      case 'vip': return 'primary';
      default: return 'default';
    }
  };

  const getRatingColor = (rating) => {
    if (rating >= 4.5) return 'success';
    if (rating >= 3.5) return 'warning';
    return 'error';
  };

  const formatCurrency = (amount) => {
    return new Intl.NumberFormat('id-ID', {
      style: 'currency',
      currency: 'IDR',
      minimumFractionDigits: 0
    }).format(amount);
  };

  const getUniqueServiceTypes = () => {
    const services = [...new Set(vendors.map(v => v.serviceType).filter(Boolean))];
    return services;
  };

  // Export to PDF
  const exportToPDF = () => {
    try {
      const doc = new jsPDF();
      
      // Header
      doc.setFontSize(20);
      doc.setFont('helvetica', 'bold');
      doc.text('PT. BAKHTERA 6 MGN', 105, 20, { align: 'center' });
      doc.setFontSize(16);
      doc.text('Vendor/Shipper Report', 105, 35, { align: 'center' });
      
      // Date
      doc.setFontSize(10);
      doc.setFont('helvetica', 'normal');
      doc.text(`Generated: ${new Date().toLocaleDateString('id-ID')}`, 20, 50);
      
      let yPos = 70;
      
      // Summary Statistics
      doc.setFontSize(14);
      doc.text('Summary Statistics', 20, yPos);
      yPos += 10;
      
      doc.setFontSize(10);
      doc.text(`Total Vendors: ${vendors.length}`, 20, yPos);
      yPos += 6;
      doc.text(`Active Vendors: ${vendors.filter(v => v.status === 'Active').length}`, 20, yPos);
      yPos += 6;
      doc.text(`Total Credit Limit: ${formatCurrency(vendors.reduce((sum, v) => sum + (v.creditLimit || 0), 0))}`, 20, yPos);
      yPos += 15;
      
      // Vendor Table
      doc.setFontSize(14);
      doc.text('Vendor List', 20, yPos);
      yPos += 10;
      
      const tableData = filteredVendors.map(vendor => [
        vendor.vendorId,
        vendor.companyName,
        vendor.contactPerson,
        vendor.email,
        vendor.serviceType,
        vendor.status,
        vendor.rating?.toString() || 'N/A'
      ]);
      
      doc.autoTable({
        head: [['ID', 'Company', 'Contact', 'Email', 'Service', 'Status', 'Rating']],
        body: tableData,
        startY: yPos,
        styles: { fontSize: 8 },
        headStyles: { fillColor: [25, 118, 210] }
      });
      
      doc.save(`Vendor_Management_Report_${new Date().toISOString().split('T')[0]}.pdf`);
      
      notificationService.showSuccess('PDF exported successfully!');
    } catch (error) {
      console.error('PDF export error:', error);
      notificationService.showError('Failed to export PDF');
    }
  };

  // Export to Excel
  const exportToExcel = () => {
    try {
      const workbook = XLSX.utils.book_new();
      
      // Summary data
      const summaryData = [
        ['PT. BAKHTERA 6 MGN'],
        ['Vendor/Shipper Report'],
        [`Generated: ${new Date().toLocaleDateString('id-ID')}`],
        [''],
        ['Summary Statistics'],
        ['Total Vendors', vendors.length],
        ['Active Vendors', vendors.filter(v => v.status === 'Active').length],
        ['Total Credit Limit', formatCurrency(vendors.reduce((sum, v) => sum + (v.creditLimit || 0), 0))],
        [''],
        ['Vendor List']
      ];
      
      const summarySheet = XLSX.utils.aoa_to_sheet(summaryData);
      XLSX.utils.book_append_sheet(workbook, summarySheet, 'Summary');
      
      // Detailed data
      const vendorData = filteredVendors.map(vendor => ({
        'Vendor ID': vendor.vendorId,
        'Company Name': vendor.companyName,
        'Legal Name': vendor.legalName,
        'Contact Person': vendor.contactPerson,
        'Email': vendor.email,
        'Phone': vendor.phone,
        'City': vendor.city,
        'Country': vendor.country,
        'Industry': vendor.industry,
        'Business Type': vendor.businessType,
        'Tax ID': vendor.taxId,
        'Payment Terms': vendor.paymentTerms,
        'Currency': vendor.currencyPreference,
        'Credit Limit': vendor.creditLimit,
        'Service Type': vendor.serviceType,
        'Rating': vendor.rating,
        'Status': vendor.status,
        'Notes': vendor.notes
      }));
      
      const worksheet = XLSX.utils.json_to_sheet(vendorData);
      
      // Auto-size columns
      const colWidths = Object.keys(vendorData[0] || {}).map(key => ({
        wch: Math.max(key.length, 15)
      }));
      worksheet['!cols'] = colWidths;
      
      XLSX.utils.book_append_sheet(workbook, worksheet, 'Vendors');
      
      XLSX.writeFile(workbook, `Vendor_Management_${new Date().toISOString().split('T')[0]}.xlsx`);
      
      notificationService.showSuccess('Excel exported successfully!');
    } catch (error) {
      console.error('Excel export error:', error);
      notificationService.showError('Failed to export Excel');
    }
  };

  return (
    <Box>
      <Box sx={{ mb: 3, pb: 2, borderBottom: '2px solid #1976d2' }}>
        <Typography variant="h5" sx={{ fontWeight: '700', color: '#1976d2', mb: 0.5, fontSize: '1.5rem', fontFamily: 'Roboto, sans-serif' }}>
          Vendor/Shipper Management
        </Typography>
        <Typography variant="body2" sx={{ color: 'text.secondary', fontFamily: 'Roboto, sans-serif' }}>
          Comprehensive vendor database for freight forwarding operations
        </Typography>
        <Box display="flex" gap={1} sx={{ mt: 2 }}>
          <Button variant="outlined" startIcon={<PdfIcon />} onClick={exportToPDF} size="small">
            Export PDF
          </Button>
          <Button variant="outlined" startIcon={<ExcelIcon />} onClick={exportToExcel} size="small">
            Export Excel
          </Button>
          <Button
            variant="contained"
            startIcon={<AddIcon />}
            onClick={() => setDialogOpen(true)}
            size="small"
            sx={{ backgroundColor: '#1976d2' }}
          >
            Add Vendor/Shipper
          </Button>
        </Box>
      </Box>

      {/* Filters Section */}
      <Box sx={{ mb: 6 }}>
        <Grid container spacing={3}>
          <Grid item xs={12} md={4}>
            <TextField
              fullWidth
              label="Search vendors..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              InputProps={{
                startAdornment: <SearchIcon sx={{ mr: 1, color: 'text.secondary' }} />,
              }}
            />
          </Grid>
          <Grid item xs={12} md={4}>
            <FormControl fullWidth>
              <InputLabel>Filter by Status</InputLabel>
              <Select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                label="Filter by Status"
              >
                <MenuItem value="all">All Status</MenuItem>
                <MenuItem value="Active">Active</MenuItem>
                <MenuItem value="Inactive">Inactive</MenuItem>
                <MenuItem value="Suspended">Suspended</MenuItem>
                <MenuItem value="Pending">Pending</MenuItem>
                <MenuItem value="VIP">VIP</MenuItem>
              </Select>
            </FormControl>
          </Grid>
          <Grid item xs={12} md={4}>
            <FormControl fullWidth>
              <InputLabel>Filter by Service Type</InputLabel>
              <Select
                value={serviceFilter}
                onChange={(e) => setServiceFilter(e.target.value)}
                label="Filter by Service Type"
              >
                <MenuItem value="all">All Services</MenuItem>
                {getUniqueServiceTypes().map(service => (
                  <MenuItem key={service} value={service}>{service}</MenuItem>
                ))}
              </Select>
            </FormControl>
          </Grid>
        </Grid>
      </Box>

      {/* VCard Statistics Section - Separated with extra spacing */}
      <Box sx={{ mb: 8, mt: 6, p: 3, backgroundColor: '#f8f9fa', borderRadius: 2 }}>
        <Typography variant="h6" sx={{ mb: 3, textAlign: 'center', color: '#1976d2' }}>
          📊 Vendor Statistics Overview
        </Typography>
        <Grid container spacing={4}>
          <Grid item xs={12} md={4}>
            <BridgeStatCard title="Total Vendors" value={vendors.length} gradient="linear-gradient(135deg, #1976d2 0%, #42a5f5 100%)" />
          </Grid>
          <Grid item xs={12} md={4}>
            <BridgeStatCard title="Active Vendors" value={vendors.filter(v => v.status === 'Active').length} gradient="linear-gradient(135deg, #43e97b 0%, #38f9d7 100%)" />
          </Grid>
          <Grid item xs={12} md={4}>
            <BridgeStatCard title="Service Types" value={getUniqueServiceTypes().length} gradient="linear-gradient(135deg, #f093fb 0%, #f5576c 100%)" />
          </Grid>
        </Grid>
      </Box>

      {/* Vendor Table */}
      <Paper sx={{ mb: 3, boxShadow: '0 1px 3px rgba(0,0,0,0.08)' }}>
        <TableContainer>
          <Table size="small">
            <TableHead>
              <TableRow sx={{ backgroundColor: '#1976d2' }}>
                <TableCell sx={{ color: 'white', fontWeight: 'bold', fontSize: '0.85rem', fontFamily: 'Roboto, sans-serif' }}>
                  Vendor Info
                </TableCell>
                <TableCell sx={{ color: 'white', fontWeight: 'bold', fontSize: '0.85rem', fontFamily: 'Roboto, sans-serif' }}>
                  Contact & Location
                </TableCell>
                <TableCell sx={{ color: 'white', fontWeight: 'bold', fontSize: '0.85rem', fontFamily: 'Roboto, sans-serif' }}>
                  Service & Performance
                </TableCell>
                <TableCell sx={{ color: 'white', fontWeight: 'bold', fontSize: '0.85rem', fontFamily: 'Roboto, sans-serif' }}>
                  Financial
                </TableCell>
                <TableCell align="right" sx={{ color: 'white', fontWeight: 'bold', fontSize: '0.85rem', fontFamily: 'Roboto, sans-serif' }}>
                  Actions
                </TableCell>
              </TableRow>
            </TableHead>
            {vendors.length === 0 ? (
              <TableBody>
                <TableRow>
                  <TableCell colSpan={5} align="center" sx={{ py: 4 }}>
                    <Typography variant="body2" color="textSecondary">
                      No vendors found. Click "Add Vendor" to create one.
                    </Typography>
                  </TableCell>
                </TableRow>
              </TableBody>
            ) : filteredVendors.length === 0 ? (
              <TableBody>
                <TableRow>
                  <TableCell colSpan={5} align="center" sx={{ py: 4 }}>
                    <Typography variant="body2" color="textSecondary">
                      No vendors match your filters.
                    </Typography>
                  </TableCell>
                </TableRow>
              </TableBody>
            ) : (
              <TableBody>
                {filteredVendors.map((vendor) => (
                  <TableRow key={vendor.id} hover>
                    <TableCell>
                      <Box>
                        <Typography variant="subtitle2" fontWeight="bold">{vendor.companyName}</Typography>
                        <Typography variant="caption" color="textSecondary">
                          {vendor.vendorId}
                        </Typography>
                        <Typography variant="caption" display="block" color="textSecondary">
                          {vendor.contactPerson}
                        </Typography>
                        <Box display="flex" gap={0.5} mt={0.5}>
                          <Chip
                            label={vendor.serviceType}
                            color="primary"
                            size="small"
                            sx={{ height: 18 }}
                          />
                          <Chip
                            label={vendor.status}
                            color={getStatusColor(vendor.status)}
                            size="small"
                            sx={{ height: 18 }}
                          />
                        </Box>
                      </Box>
                    </TableCell>
                    <TableCell>
                      <Box display="flex" flexDirection="column" gap={0.25}>
                        <Typography variant="caption">
                          <EmailIcon sx={{ mr: 0.5 }} />
                          {vendor.email}
                        </Typography>
                        <Typography variant="caption">
                          <PhoneIcon sx={{ mr: 0.5 }} />
                          {vendor.phone} / {vendor.mobile}
                        </Typography>
                        <Typography variant="caption">
                          <LocationIcon sx={{ mr: 0.5 }} />
                          {vendor.city}, {vendor.country}
                        </Typography>
                      </Box>
                    </TableCell>
                    <TableCell>
                      <Box>
                        <Typography variant="body2">{vendor.industry}</Typography>
                        <Typography variant="caption" color="textSecondary">
                          {vendor.businessType}
                        </Typography>
                        <Box display="flex" alignItems="center" gap={1} mt={0.5}>
                          <StarIcon sx={{ fontSize: 16, color: 'gold' }} />
                          <Typography variant="body2">
                            {vendor.rating}/5
                          </Typography>
                          <Chip 
                            label={vendor.reliabilityScore} 
                            size="small" 
                            color={getRatingColor(vendor.rating)}
                            sx={{ height: 18 }}
                          />
                        </Box>
                      </Box>
                    </TableCell>
                    <TableCell>
                      <Box>
                        <Typography variant="body2">
                          Credit: {formatCurrency(vendor.creditLimit || 0)}
                        </Typography>
                        <Typography variant="caption" color="textSecondary">
                          Terms: {vendor.paymentTerms} days
                        </Typography>
                      </Box>
                    </TableCell>
                    <TableCell align="right">
                      <Box display="flex" gap={0.5} justifyContent="flex-end">
                        <Tooltip title="View">
                          <IconButton size="small" onClick={() => handleEdit(vendor)} sx={{ p: 0.5 }}>
                            <ViewIcon fontSize="small" />
                          </IconButton>
                        </Tooltip>
                        <Tooltip title="Edit">
                          <IconButton size="small" onClick={() => handleEdit(vendor)} sx={{ p: 0.5 }}>
                            <EditIcon fontSize="small" />
                          </IconButton>
                        </Tooltip>
                        <Tooltip title="Delete">
                          <IconButton size="small" onClick={() => handleDelete(vendor)} color="error" sx={{ p: 0.5 }}>
                            <DeleteIcon fontSize="small" />
                          </IconButton>
                        </Tooltip>
                      </Box>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            )}
          </Table>
        </TableContainer>
      </Paper>

      {/* Add/Edit Vendor Dialog */}
      <Dialog open={dialogOpen} onClose={handleCloseDialog} maxWidth="lg" fullWidth>
        <DialogTitle>
          {selectedVendor ? 'Edit Vendor' : 'Add New Vendor'}
        </DialogTitle>
        <DialogContent>
          <Box sx={{ pt: 2 }}>
            <Grid container spacing={3}>
              {/* Basic Information Section */}
              <Grid item xs={12}>
                <Typography variant="h6" gutterBottom sx={{ color: 'primary.main' }}>
                  📋 Basic Information
                </Typography>
              </Grid>
              <Grid item xs={12} sm={6}>
                <TextField
                  fullWidth
                  label="Company Name"
                  value={formData.companyName}
                  onChange={(e) => setFormData({ ...formData, companyName: e.target.value })}
                  required
                />
              </Grid>
              <Grid item xs={12} sm={6}>
                <TextField
                  fullWidth
                  label="Legal Name"
                  value={formData.legalName}
                  onChange={(e) => setFormData({ ...formData, legalName: e.target.value })}
                />
              </Grid>
              <Grid item xs={12} sm={6}>
                <TextField
                  fullWidth
                  label="Primary Contact Person"
                  value={formData.contactPerson}
                  onChange={(e) => setFormData({ ...formData, contactPerson: e.target.value })}
                  required
                />
              </Grid>
              <Grid item xs={12} sm={6}>
                <TextField
                  fullWidth
                  label="Secondary Contact"
                  value={formData.secondaryContact}
                  onChange={(e) => setFormData({ ...formData, secondaryContact: e.target.value })}
                />
              </Grid>
              <Grid item xs={12} sm={6}>
                <TextField
                  fullWidth
                  label="Email"
                  type="email"
                  value={formData.email}
                  onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                  required
                />
              </Grid>
              <Grid item xs={12} sm={6}>
                <TextField
                  fullWidth
                  label="Secondary Email"
                  type="email"
                  value={formData.secondaryEmail}
                  onChange={(e) => setFormData({ ...formData, secondaryEmail: e.target.value })}
                />
              </Grid>
              <Grid item xs={12} sm={4}>
                <TextField
                  fullWidth
                  label="Phone"
                  value={formData.phone}
                  onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                />
              </Grid>
              <Grid item xs={12} sm={4}>
                <TextField
                  fullWidth
                  label="Mobile"
                  value={formData.mobile}
                  onChange={(e) => setFormData({ ...formData, mobile: e.target.value })}
                />
              </Grid>
              <Grid item xs={12} sm={4}>
                <TextField
                  fullWidth
                  label="Fax"
                  value={formData.fax}
                  onChange={(e) => setFormData({ ...formData, fax: e.target.value })}
                />
              </Grid>
              <Grid item xs={12} sm={6}>
                <TextField
                  fullWidth
                  label="Website"
                  value={formData.website}
                  onChange={(e) => setFormData({ ...formData, website: e.target.value })}
                />
              </Grid>
              
              {/* Address & Location Section */}
              <Grid item xs={12}>
                <Typography variant="h6" gutterBottom sx={{ color: 'primary.main' }}>
                  📍 Address & Location
                </Typography>
              </Grid>
              <Grid item xs={12}>
                <TextField
                  fullWidth
                  label="Business Address"
                  multiline
                  rows={2}
                  value={formData.businessAddress}
                  onChange={(e) => setFormData({ ...formData, businessAddress: e.target.value })}
                />
              </Grid>
              <Grid item xs={12} sm={4}>
                <TextField
                  fullWidth
                  label="City"
                  value={formData.city}
                  onChange={(e) => setFormData({ ...formData, city: e.target.value })}
                />
              </Grid>
              <Grid item xs={12} sm={4}>
                <TextField
                  fullWidth
                  label="State/Province"
                  value={formData.state}
                  onChange={(e) => setFormData({ ...formData, state: e.target.value })}
                />
              </Grid>
              <Grid item xs={12} sm={4}>
                <TextField
                  fullWidth
                  label="Postal Code"
                  value={formData.postalCode}
                  onChange={(e) => setFormData({ ...formData, postalCode: e.target.value })}
                />
              </Grid>
              
              {/* Business Details Section */}
              <Grid item xs={12}>
                <Typography variant="h6" gutterBottom sx={{ color: 'primary.main' }}>
                  🏢 Business Details
                </Typography>
              </Grid>
              <Grid item xs={12} sm={6}>
                <Autocomplete
                  fullWidth
                  freeSolo
                  options={['Shipping & Logistics', 'Aviation & Cargo', 'Transportation', 'Warehousing', 'Customs & Trade', 'Technology', 'Manufacturing', 'Retail', 'Other']}
                  value={formData.industry}
                  onChange={(event, newValue) => {
                    setFormData({ ...formData, industry: newValue || '' });
                  }}
                  onInputChange={(event, inputValue) => {
                    setFormData({ ...formData, industry: inputValue });
                  }}
                  renderInput={(params) => (
                    <TextField
                      {...params}
                      label="Industry"
                      placeholder="Select or type industry"
                      helperText="You can select existing or type a new industry"
                    />
                  )}
                  noOptionsText="Type to add new industry"
                />
              </Grid>
              <Grid item xs={12} sm={6}>
                <Autocomplete
                  fullWidth
                  freeSolo
                  options={['Shipping Company', 'Air Cargo', 'Trucking Company', 'Warehousing & Distribution', 'Customs Broker', 'Technology Solutions', 'Trading Company', 'Retail Chain', 'Other']}
                  value={formData.businessType}
                  onChange={(event, newValue) => {
                    setFormData({ ...formData, businessType: newValue || '' });
                  }}
                  onInputChange={(event, inputValue) => {
                    setFormData({ ...formData, businessType: inputValue });
                  }}
                  renderInput={(params) => (
                    <TextField
                      {...params}
                      label="Business Type"
                      placeholder="Select or type business type"
                      helperText="You can select existing or type a new business type"
                    />
                  )}
                  noOptionsText="Type to add new business type"
                />
              </Grid>
              <Grid item xs={12} sm={6}>
                <TextField
                  fullWidth
                  label="Tax ID (NPWP)"
                  value={formData.taxId}
                  onChange={(e) => setFormData({ ...formData, taxId: e.target.value })}
                />
              </Grid>
              <Grid item xs={12} sm={6}>
                <TextField
                  fullWidth
                  label="Business Registration"
                  value={formData.businessRegistration}
                  onChange={(e) => setFormData({ ...formData, businessRegistration: e.target.value })}
                />
              </Grid>

              {/* Service Provider Section */}
              <Grid item xs={12}>
                <Typography variant="h6" gutterBottom sx={{ color: 'primary.main' }}>
                  🚛 Service Provider Details
                </Typography>
              </Grid>
              <Grid item xs={12} sm={6}>
                <Autocomplete
                  fullWidth
                  freeSolo
                  options={['Sea Freight', 'Air Freight', 'Trucking', 'Warehousing', 'Customs Broker', 'Insurance', 'Other']}
                  value={formData.serviceType}
                  onChange={(event, newValue) => {
                    setFormData({ ...formData, serviceType: newValue || '' });
                  }}
                  onInputChange={(event, inputValue) => {
                    setFormData({ ...formData, serviceType: inputValue });
                  }}
                  renderInput={(params) => (
                    <TextField
                      {...params}
                      label="Service Type"
                      placeholder="Select or type service type"
                      helperText="You can select existing or type a new service type"
                    />
                  )}
                  noOptionsText="Type to add new service type"
                />
              </Grid>
              <Grid item xs={12} sm={6}>
                <TextField
                  fullWidth
                  label="Rating (1-5)"
                  type="number"
                  inputProps={{ min: 1, max: 5 }}
                  value={formData.rating}
                  onChange={(e) => setFormData({ ...formData, rating: parseFloat(e.target.value) || 3 })}
                />
              </Grid>
              <Grid item xs={12}>
                <TextField
                  fullWidth
                  label="Service Areas"
                  multiline
                  rows={2}
                  value={formData.serviceAreas?.join(', ') || ''}
                  onChange={(e) => setFormData({ ...formData, serviceAreas: e.target.value.split(', ') })}
                  helperText="Comma-separated service areas"
                />
              </Grid>
              
              {/* Financial Section */}
              <Grid item xs={12}>
                <Typography variant="h6" gutterBottom sx={{ color: 'primary.main' }}>
                  💰 Financial
                </Typography>
              </Grid>
              <Grid item xs={12} sm={6}>
                <TextField
                  fullWidth
                  label="Credit Limit"
                  type="number"
                  value={formData.creditLimit}
                  onChange={(e) => setFormData({ ...formData, creditLimit: parseFloat(e.target.value) || 0 })}
                  InputProps={{
                    startAdornment: <Typography>Rp</Typography>
                  }}
                />
              </Grid>
              <Grid item xs={12} sm={6}>
                <TextField
                  fullWidth
                  label="Payment Terms (Days)"
                  type="number"
                  value={formData.paymentTerms}
                  onChange={(e) => setFormData({ ...formData, paymentTerms: e.target.value })}
                />
              </Grid>
              <Grid item xs={12} sm={6}>
                <FormControl fullWidth>
                  <InputLabel>Status</InputLabel>
                  <Select
                    value={formData.status}
                    onChange={(e) => setFormData({ ...formData, status: e.target.value })}
                    label="Status"
                  >
                    <MenuItem value="Active">Active</MenuItem>
                    <MenuItem value="Inactive">Inactive</MenuItem>
                    <MenuItem value="Suspended">Suspended</MenuItem>
                    <MenuItem value="Pending">Pending</MenuItem>
                    <MenuItem value="VIP">VIP</MenuItem>
                  </Select>
                </FormControl>
              </Grid>
              
              {/* Notes Section */}
              <Grid item xs={12}>
                <TextField
                  fullWidth
                  label="Notes"
                  multiline
                  rows={3}
                  value={formData.notes}
                  onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
                />
              </Grid>
            </Grid>
          </Box>
        </DialogContent>
        <DialogActions>
          <Button onClick={handleCloseDialog}>Cancel</Button>
          <Button onClick={handleSave} variant="contained">
            {selectedVendor ? 'Update' : 'Create'}
          </Button>
        </DialogActions>
      </Dialog>

      {/* Confirm Delete Dialog */}
      <Dialog open={confirmDeleteOpen} onClose={() => setConfirmDeleteOpen(false)}>
        <DialogTitle>Confirm Delete</DialogTitle>
        <DialogContent>
          <Typography>
            Are you sure you want to delete vendor "{vendorToDelete?.companyName}"?
            This action cannot be undone.
          </Typography>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setConfirmDeleteOpen(false)}>Cancel</Button>
          <Button onClick={confirmDelete} variant="contained" color="error">
            Delete
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
};

export default BRidgeVendorManagement;