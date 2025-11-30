import React, { useState } from 'react';
import {
  Box,
  Paper,
  Tabs,
  Tab,
  Typography,
  Alert,
} from '@mui/material';
import {
  Receipt as QuotationIcon,
  Assignment as SalesOrderIcon,
  Assessment as InvoiceIcon,
} from '@mui/icons-material';
import BRidgeQuotationEvent from './BRidgeQuotationEvent';
import SalesOrderManagementApproval from './SalesOrderManagement-Approval';
import BRidgeInvoiceManagement from './BRidgeInvoiceManagement';
import { BRIDGE_STYLES, BRIDGE_TYPOGRAPHY } from '../styles/bridgeStyles';

const BRidgeOrderManagement = ({ onNotification }) => {
  const [activeTab, setActiveTab] = useState(0);

  const handleTabChange = (event, newValue) => {
    setActiveTab(newValue);
  };

  const tabLabels = [
    { label: 'Quotation', icon: <QuotationIcon /> },
    { label: 'Sales Order', icon: <SalesOrderIcon /> },
    { label: 'Invoice', icon: <InvoiceIcon /> },
  ];

  return (
    <Box>
      <Box sx={BRIDGE_STYLES.HEADER_CONTAINER}>
        <Typography sx={BRIDGE_TYPOGRAPHY.HEADER}>
          Order Management
        </Typography>
        <Typography sx={BRIDGE_TYPOGRAPHY.SUBTITLE}>
          Comprehensive order management for freight forwarding operations
        </Typography>
      </Box>

      <Alert severity="info" sx={{ mb: 3 }}>
        <strong>Order Management:</strong> Complete sales process management from quotation to invoice. 
        Streamlined workflow for efficient freight forwarding operations.
      </Alert>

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
        {activeTab === 0 && <BRidgeQuotationEvent onNotification={onNotification} />}
        {activeTab === 1 && <SalesOrderManagementApproval onNotification={onNotification} />}
        {activeTab === 2 && <BRidgeInvoiceManagement onNotification={onNotification} />}
      </Box>
    </Box>
  );
};

export default BRidgeOrderManagement;