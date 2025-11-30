import React, { useState, useEffect } from 'react';
import {
  Box,
  Paper,
  Tabs,
  Tab,
  Typography,
  Grid,
  Card,
  CardContent,
  IconButton,
  Tooltip,
  Alert,
  Badge,
  Avatar,
  Chip,
  Button,
} from '@mui/material';
import {
  Dashboard as DashboardIcon,
  People as PeopleIcon,
  Business as BusinessIcon,
  Inventory as InventoryIcon,
  Receipt as ReceiptIcon,
  AccountBalance as AccountIcon,
  Security as SecurityIcon,
  TrendingUp as TrendingUpIcon,
  Notifications as NotificationIcon,
  Settings as SettingsIcon,
  Assessment as AssessmentIcon,
  LocalShipping as ShippingIcon,
  AccountBalanceWallet as FinanceIcon,
  Assignment as AssignmentIcon,
  Store as StoreIcon,
} from '@mui/icons-material';

// Import BRidge modules
import BRidgeCustomerManagement from './BRidgeCustomerManagement';
import BRidgeVendorManagement from './BRidgeVendorManagement';
import WarehouseManagement from './WarehouseManagement';
import BRidgeInventoryManagement from './BRidgeInventoryManagement';
import BRidgeOrderManagement from './BRidgeOrderManagement';
import BRidgeAccountingLedger from './BRidgeAccountingLedger';
import BRidgeKepabeanan from './BRidgeKepabeanan';
import BridgeHeader from './BridgeHeader';
import BridgeStatCard from './BridgeStatCard';

// Data services
import dataSyncService from '../services/dataSync';
import notificationService from '../services/notificationService';

// Simple Error Boundary for Vendor/Shipper Component
class VendorErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, error: null };
  }

  static getDerivedStateFromError(error) {
    return { hasError: true, error };
  }

  componentDidCatch(error, errorInfo) {
    console.error('Vendor/Shipper Error:', error, errorInfo);
  }

  render() {
    if (this.state.hasError) {
      return (
        <Alert severity="error" sx={{ m: 2 }}>
            <Typography variant="h6">Vendor/Shipper Error</Typography>
            <Typography variant="body2">
              There was an error loading the Vendor/Shipper component.
            </Typography>
          <Typography variant="caption" sx={{ mt: 1, display: 'block' }}>
            Error: {this.state.error?.message}
          </Typography>
          <Button 
            variant="outlined" 
            size="small" 
            onClick={() => window.location.reload()}
            sx={{ mt: 1 }}
          >
            Reload Page
          </Button>
        </Alert>
      );
    }

    return this.props.children;
  }
}

// Main B-ridge Dashboard Component
const BRidgeDashboard = ({ onNavigateToTab }) => {
  const [kpis, setKpis] = useState({
    totalCustomers: 0,
    activeInventory: 0,
    pendingInvoices: 0,
    totalRevenue: 0,
    customsClearance: 0
  });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const loadBRidgeKPIs = async () => {
      setLoading(true);
      try {
        // Load data from all B-ridge modules
        const customerData = dataSyncService.getCustomerData();
        
        // For demo purposes, calculate KPIs
        setKpis({
          totalCustomers: customerData?.length || 0,
          activeInventory: 150, // This would come from inventory module
          pendingInvoices: 12, // This would come from invoicing module
          totalRevenue: 125000000, // This would come from accounting module
          customsClearance: 85.5 // This would come from customs portal
        });
      } catch (error) {
        console.error('Error loading B-ridge KPIs:', error);
      } finally {
        setLoading(false);
      }
    };

    loadBRidgeKPIs();
  }, []);

  const kpiCards = [
    {
      title: 'Total Customers',
      value: kpis.totalCustomers,
      icon: <PeopleIcon />,
      color: 'primary',
      change: '+5.2%',
      changeType: 'positive'
    },
    {
      title: 'Active Inventory',
      value: kpis.activeInventory,
      icon: <InventoryIcon />,
      color: 'warning',
      change: '-1.5%',
      changeType: 'negative'
    },
    {
      title: 'Pending Invoices',
      value: kpis.pendingInvoices,
      icon: <ReceiptIcon />,
      color: 'error',
      change: '+8.3%',
      changeType: 'negative'
    },
    {
      title: 'Monthly Revenue',
      value: `Rp ${(kpis.totalRevenue / 1000000).toFixed(1)}M`,
      icon: <TrendingUpIcon />,
      color: 'success',
      change: '+12.4%',
      changeType: 'positive'
    },
    {
      title: 'Customs Clearance',
      value: `${kpis.customsClearance}%`,
      icon: <SecurityIcon />,
      color: 'info',
      change: '+2.8%',
      changeType: 'positive'
    }
  ];


  return (
    <Box>
      <BridgeHeader title="B-ridge Dashboard" subtitle="Integrated platform for BRiDGE modules" />

      <Alert severity="info" sx={{ mb: 3 }}>
        <strong>B-ridge Integrated Platform:</strong> Comprehensive management system for customers, 
        inventory, invoicing, accounting, and customs operations. All modules are interconnected for seamless data flow.
      </Alert>

      <Grid container spacing={3} sx={{ mb: 3 }}>
        {kpiCards.map((kpi, index) => (
          <Grid item xs={12} sm={6} md={4} key={index}>
            <BridgeStatCard
              title={kpi.title}
              value={kpi.value}
              icon={kpi.icon}
              changeText={` ${kpi.change} from last month`}
              gradient={undefined}
            />
          </Grid>
        ))}
      </Grid>

    </Box>
  );
};

// Main B-ridge Component
const BRidge = () => {
  const [activeTab, setActiveTab] = useState(0);
  const [notification, setNotification] = useState({ open: false, message: '', severity: 'info' });

  // Debug logging
  console.log('BRidge component rendering, activeTab:', activeTab);
  console.log('BRidge component fully loaded');

  const handleTabChange = (event, newValue) => {
    console.log('Tab changing from', activeTab, 'to', newValue);
    setActiveTab(newValue);
  };

  // Test function to verify component is working
  const testVendorTab = () => {
    console.log('Setting activeTab to 1 (Vendor/Shipper)');
    setActiveTab(1);
  };

  // Force vendor tab for debugging
  React.useEffect(() => {
    console.log('BRidge useEffect triggered, setting vendor tab');
    setActiveTab(1);
  }, []);

  const handleNavigateToTab = (tabIndex) => {
    setActiveTab(tabIndex);
  };

  const handleNotification = (message, severity = 'info') => {
    setNotification({ open: true, message, severity });
  };

  const tabLabels = [
    { label: 'Customer', icon: <PeopleIcon /> },
    { label: 'Vendor/Shipper', icon: <BusinessIcon /> },
    { label: 'Warehouse', icon: <StoreIcon /> },
    { label: 'Inventory', icon: <InventoryIcon /> },
    { label: 'Order Management', icon: <AssignmentIcon /> },
    { label: 'Finance', icon: <FinanceIcon /> }
  ];

  return (
    <Box>
      <Box display="flex" justifyContent="space-between" alignItems="center" mb={3}>
        <Typography variant="h4" sx={{ fontWeight: 'bold' }}>
          B-ridge Integrated Platform
        </Typography>
        <Box display="flex" gap={1}>
          <Button variant="outlined" onClick={testVendorTab} color="secondary">
            Test Vendor Tab
          </Button>
          <Tooltip title="Notifications">
            <IconButton color="secondary">
              <Badge badgeContent={3} color="error">
                <NotificationIcon />
              </Badge>
            </IconButton>
          </Tooltip>
          <Tooltip title="Settings">
            <IconButton color="primary">
              <SettingsIcon />
            </IconButton>
          </Tooltip>
        </Box>
      </Box>

      <Paper sx={{ width: '100%', mb: 2 }}>
        <Tabs 
          value={activeTab} 
          onChange={handleTabChange} 
          variant="scrollable"
          scrollButtons="auto"
          sx={{
            '& .MuiTab-root': {
              minWidth: 140,
              textTransform: 'none'
            }
          }}
        >
          {tabLabels.map((tab, index) => (
            <Tab
              key={index}
              icon={tab.icon}
              label={tab.label}
              iconPosition="start"
            />
          ))}
        </Tabs>
      </Paper>

      <Box sx={{ minHeight: '600px' }}>
        {activeTab === 0 && <BRidgeCustomerManagement onNotification={handleNotification} />}
        {activeTab === 1 && (
          <VendorErrorBoundary>
            <BRidgeVendorManagement onNotification={handleNotification} />
          </VendorErrorBoundary>
        )}
        {activeTab === 2 && <WarehouseManagement />}
        {activeTab === 3 && <BRidgeInventoryManagement onNotification={handleNotification} />}
        {activeTab === 4 && <BRidgeOrderManagement onNotification={handleNotification} />}
        {activeTab === 5 && <BRidgeAccountingLedger onNotification={handleNotification} />}
      </Box>
    </Box>
  );
};

export default BRidge;