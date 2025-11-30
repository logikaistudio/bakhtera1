import React from 'react';
import { Box, Typography, Button, Alert } from '@mui/material';
import BRidgeVendorManagement from './BRidgeVendorManagement';

const VendorTestPage = () => {
  const [showVendor, setShowVendor] = React.useState(false);

  return (
    <Box sx={{ p: 3 }}>
      <Typography variant="h4" gutterBottom>
        Direct Vendor Management Test Page
      </Typography>
      
      <Alert severity="info" sx={{ mb: 3 }}>
        This is a direct test of the BRidgeVendorManagement component.
        If you can see this but not the vendor management interface below, 
        there may be an issue with the component rendering.
      </Alert>

      <Button 
        variant="contained" 
        onClick={() => setShowVendor(!showVendor)}
        sx={{ mb: 3 }}
      >
        {showVendor ? 'Hide' : 'Show'} Vendor Management Component
      </Button>

      {showVendor && (
        <Box sx={{ mt: 3 }}>
          <BRidgeVendorManagement onNotification={(msg) => console.log(msg)} />
        </Box>
      )}

      {!showVendor && (
        <Alert severity="warning" sx={{ mt: 3 }}>
          Click the button above to load the Vendor Management component
        </Alert>
      )}
    </Box>
  );
};

export default VendorTestPage;