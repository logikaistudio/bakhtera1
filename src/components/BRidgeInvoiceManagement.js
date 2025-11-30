import React, { useState, useEffect } from 'react';
import {
  Box,
  Button,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Paper,
  TextField,
  Grid,
  Typography,
  MenuItem,
  Select,
  FormControl,
  InputLabel,
  Card,
  CardContent,
  IconButton,
  Tooltip,
  Chip,
  Alert,
  Tabs,
  Tab,
} from '@mui/material';
import {
  Add as AddIcon,
  Edit as EditIcon,
  Delete as DeleteIcon,
  Visibility as ViewIcon,
  CheckCircle as SendIcon,
  Payment as PayIcon,
} from '@mui/icons-material';
import { useDataSync } from '../hooks/useDataSync';
import dataSyncService from '../services/dataSync';
import BridgeHeader from './BridgeHeader';

const BRidgeInvoiceManagement = ({ onNotification }) => {
  const [invoices, setInvoices] = useState([]);
  const [openDialog, setOpenDialog] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [tabValue, setTabValue] = useState(0);
  const [successMessage, setSuccessMessage] = useState('');
  const [errorMessage, setErrorMessage] = useState('');
  const [selectedInvoice, setSelectedInvoice] = useState(null);

  // Use data sync hook
  const {
    data: invoiceData,
    loading,
    error,
    createItem,
    updateItem,
    deleteItem,
    loadData
  } = useDataSync('invoices');

  useEffect(() => {
    if (invoiceData) {
      setInvoices(invoiceData);
    }
  }, [invoiceData]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleCreateNew = () => {
    setEditingId(null);
    setSelectedInvoice({
      invoiceNumber: `INV-${Date.now()}`,
      invoiceDate: new Date().toISOString().split('T')[0],
      dueDate: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
      customer: { name: '', email: '', phone: '', address: '' },
      items: [
        {
          id: `I-${Date.now()}`,
          description: '',
          quantity: 1,
          unitPrice: 0,
          total: 0,
        }
      ],
      subtotal: 0,
      taxPercent: 11,
      taxAmount: 0,
      total: 0,
      notes: '',
      status: 'draft'
    });
    setOpenDialog(true);
  };

  const handleEdit = (invoice) => {
    setEditingId(invoice.id);
    setSelectedInvoice({ ...invoice });
    setOpenDialog(true);
  };

  const handleView = (invoice) => {
    setSelectedInvoice(invoice);
    setEditingId(invoice.id);
    setOpenDialog(true);
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Delete this invoice?')) return;
    
    try {
      await deleteItem(id);
      setSuccessMessage('Invoice deleted successfully');
      setTimeout(() => setSuccessMessage(''), 3000);
    } catch (error) {
      setErrorMessage('Failed to delete invoice');
      setTimeout(() => setErrorMessage(''), 3000);
    }
  };

  const handleStatusChange = async (id, newStatus) => {
    try {
      const invoice = invoices.find(inv => inv.id === id);
      if (invoice) {
        const updatedInvoice = await dataSyncService.changeInvoiceStatus(id, newStatus);
        setInvoices(prev => prev.map(inv => inv.id === id ? updatedInvoice : inv));
        setSuccessMessage(`Invoice status changed to ${newStatus}`);
        setTimeout(() => setSuccessMessage(''), 3000);
      }
    } catch (error) {
      setErrorMessage('Failed to update invoice status');
      setTimeout(() => setErrorMessage(''), 3000);
    }
  };

  const updateItemField = (index, field, value) => {
    const items = [...selectedInvoice.items];
    items[index] = { ...items[index], [field]: value };
    
    if (field === 'quantity' || field === 'unitPrice') {
      items[index].total = (Number(items[index].quantity) || 0) * (Number(items[index].unitPrice) || 0);
    }
    
    setSelectedInvoice({ ...selectedInvoice, items });
    calculateTotals({ ...selectedInvoice, items });
  };

  const addNewItem = () => {
    const newItem = {
      id: `I-${Date.now()}`,
      description: '',
      quantity: 1,
      unitPrice: 0,
      total: 0,
    };
    setSelectedInvoice({
      ...selectedInvoice,
      items: [...selectedInvoice.items, newItem]
    });
  };

  const removeItem = (index) => {
    const items = selectedInvoice.items.filter((_, i) => i !== index);
    setSelectedInvoice({ ...selectedInvoice, items });
    calculateTotals({ ...selectedInvoice, items });
  };

  const calculateTotals = (form) => {
    const subtotal = form.items.reduce((sum, item) => sum + (Number(item.total) || 0), 0);
    const taxAmount = Math.round(subtotal * (Number(form.taxPercent) || 0) / 100);
    const total = subtotal + taxAmount;
    
    return { subtotal, taxAmount, total };
  };

  const handleSave = async () => {
    try {
      const totals = calculateTotals(selectedInvoice);
      const invoiceData = {
        ...selectedInvoice,
        ...totals,
      };

      if (editingId) {
        await updateItem(editingId, invoiceData);
        setSuccessMessage('Invoice updated successfully');
      } else {
        await createItem(invoiceData);
        setSuccessMessage('Invoice created successfully');
      }
      
      setOpenDialog(false);
      setTimeout(() => setSuccessMessage(''), 3000);
    } catch (error) {
      setErrorMessage('Failed to save invoice');
      setTimeout(() => setErrorMessage(''), 3000);
    }
  };

  const getStatusColor = (status) => {
    const colors = {
      draft: 'default',
      sent: 'warning',
      paid: 'success',
      overdue: 'error',
    };
    return colors[status] || 'default';
  };

  const getStatusLabel = (status) => {
    const labels = {
      draft: 'Draft',
      sent: 'Sent',
      paid: 'Paid',
      overdue: 'Overdue',
    };
    return labels[status] || status;
  };

  const filteredInvoices = tabValue === 0 ? invoices : invoices.filter(invoice => {
    const statusMap = ['draft', 'sent', 'paid', 'overdue'];
    return invoice.status === statusMap[tabValue];
  });

  return (
    <Box sx={{ p: 3 }}>
      <BridgeHeader
        title="Invoice Management"
        subtitle="Create and manage invoices for sales orders"
        actions={
          <Button variant="contained" startIcon={<AddIcon />} onClick={handleCreateNew}>
            New Invoice
          </Button>
        }
      />

      {successMessage && <Alert severity="success" sx={{ mb: 2 }}>{successMessage}</Alert>}
      {errorMessage && <Alert severity="error" sx={{ mb: 2 }}>{errorMessage}</Alert>}

      {/* Status Tabs */}
      <Box sx={{ borderBottom: 1, borderColor: 'divider', mb: 3 }}>
        <Tabs value={tabValue} onChange={(e, v) => setTabValue(v)}>
          <Tab label="All" />
          <Tab label="Draft" />
          <Tab label="Sent" />
          <Tab label="Paid" />
          <Tab label="Overdue" />
        </Tabs>
      </Box>

      {/* Invoices Table */}
      <TableContainer component={Paper}>
        <Table>
          <TableHead sx={{ backgroundColor: '#f5f5f5' }}>
            <TableRow>
              <TableCell><strong>Invoice #</strong></TableCell>
              <TableCell><strong>Customer</strong></TableCell>
              <TableCell><strong>Invoice Date</strong></TableCell>
              <TableCell><strong>Due Date</strong></TableCell>
              <TableCell align="right"><strong>Total</strong></TableCell>
              <TableCell><strong>Status</strong></TableCell>
              <TableCell align="center"><strong>Actions</strong></TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {filteredInvoices.map((invoice) => (
              <TableRow key={invoice.id} hover>
                <TableCell sx={{ fontWeight: 'bold' }}>{invoice.invoiceNumber}</TableCell>
                <TableCell>{invoice.customer?.name || '-'}</TableCell>
                <TableCell>{invoice.invoiceDate}</TableCell>
                <TableCell>{invoice.dueDate}</TableCell>
                <TableCell align="right">Rp {invoice.total?.toLocaleString('id-ID') || 0}</TableCell>
                <TableCell>
                  <Chip
                    label={getStatusLabel(invoice.status)}
                    color={getStatusColor(invoice.status)}
                    size="small"
                    variant="outlined"
                  />
                </TableCell>
                <TableCell align="center">
                  <Tooltip title="View Details">
                    <IconButton size="small" onClick={() => handleView(invoice)}>
                      <ViewIcon fontSize="small" />
                    </IconButton>
                  </Tooltip>
                  <Tooltip title="Edit">
                    <IconButton size="small" onClick={() => handleEdit(invoice)}>
                      <EditIcon fontSize="small" />
                    </IconButton>
                  </Tooltip>
                  {invoice.status === 'draft' && (
                    <Tooltip title="Send Invoice">
                      <IconButton size="small" color="primary" onClick={() => handleStatusChange(invoice.id, 'sent')}>
                        <SendIcon fontSize="small" />
                      </IconButton>
                    </Tooltip>
                  )}
                  {invoice.status === 'sent' && (
                    <Tooltip title="Mark as Paid">
                      <IconButton size="small" color="success" onClick={() => handleStatusChange(invoice.id, 'paid')}>
                        <PayIcon fontSize="small" />
                      </IconButton>
                    </Tooltip>
                  )}
                  <Tooltip title="Delete">
                    <IconButton size="small" color="error" onClick={() => handleDelete(invoice.id)}>
                      <DeleteIcon fontSize="small" />
                    </IconButton>
                  </Tooltip>
                </TableCell>
              </TableRow>
            ))}
            {filteredInvoices.length === 0 && (
              <TableRow>
                <TableCell colSpan={7} align="center">
                  <Typography color="textSecondary" sx={{ py: 2 }}>
                    {invoices.length === 0
                      ? 'No invoices found. Click "New Invoice" to create one.'
                      : 'No invoices match the selected status.'}
                  </Typography>
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
      </TableContainer>

      {/* Invoice Dialog */}
      <Dialog open={openDialog} onClose={() => setOpenDialog(false)} maxWidth="lg" fullWidth>
        <DialogTitle>{editingId ? (selectedInvoice?.status === 'view' ? 'View Invoice' : 'Edit Invoice') : 'New Invoice'}</DialogTitle>
        <DialogContent>
          {selectedInvoice && (
            <Box sx={{ mt: 2 }}>
              <Grid container spacing={3}>
                {/* Customer Information */}
                <Grid item xs={12} md={6}>
                  <Card>
                    <CardContent>
                      <Typography variant="h6" gutterBottom>Customer Information</Typography>
                      <Grid container spacing={2}>
                        <Grid item xs={12}>
                          <TextField
                            fullWidth
                            label="Customer Name"
                            value={selectedInvoice.customer?.name || ''}
                            onChange={(e) => setSelectedInvoice({
                              ...selectedInvoice,
                              customer: { ...selectedInvoice.customer, name: e.target.value }
                            })}
                            disabled={selectedInvoice.status === 'view'}
                          />
                        </Grid>
                        <Grid item xs={12}>
                          <TextField
                            fullWidth
                            label="Email"
                            value={selectedInvoice.customer?.email || ''}
                            onChange={(e) => setSelectedInvoice({
                              ...selectedInvoice,
                              customer: { ...selectedInvoice.customer, email: e.target.value }
                            })}
                            disabled={selectedInvoice.status === 'view'}
                          />
                        </Grid>
                        <Grid item xs={12}>
                          <TextField
                            fullWidth
                            label="Phone"
                            value={selectedInvoice.customer?.phone || ''}
                            onChange={(e) => setSelectedInvoice({
                              ...selectedInvoice,
                              customer: { ...selectedInvoice.customer, phone: e.target.value }
                            })}
                            disabled={selectedInvoice.status === 'view'}
                          />
                        </Grid>
                      </Grid>
                    </CardContent>
                  </Card>
                </Grid>

                {/* Invoice Details */}
                <Grid item xs={12} md={6}>
                  <Card>
                    <CardContent>
                      <Typography variant="h6" gutterBottom>Invoice Details</Typography>
                      <Grid container spacing={2}>
                        <Grid item xs={12}>
                          <TextField
                            fullWidth
                            label="Invoice Number"
                            value={selectedInvoice.invoiceNumber}
                            disabled
                          />
                        </Grid>
                        <Grid item xs={6}>
                          <TextField
                            fullWidth
                            type="date"
                            label="Invoice Date"
                            InputLabelProps={{ shrink: true }}
                            value={selectedInvoice.invoiceDate}
                            onChange={(e) => setSelectedInvoice({ ...selectedInvoice, invoiceDate: e.target.value })}
                            disabled={selectedInvoice.status === 'view'}
                          />
                        </Grid>
                        <Grid item xs={6}>
                          <TextField
                            fullWidth
                            type="date"
                            label="Due Date"
                            InputLabelProps={{ shrink: true }}
                            value={selectedInvoice.dueDate}
                            onChange={(e) => setSelectedInvoice({ ...selectedInvoice, dueDate: e.target.value })}
                            disabled={selectedInvoice.status === 'view'}
                          />
                        </Grid>
                      </Grid>
                    </CardContent>
                  </Card>
                </Grid>

                {/* Line Items */}
                <Grid item xs={12}>
                  <Card>
                    <CardContent>
                      <Typography variant="h6" gutterBottom>Line Items</Typography>
                      {selectedInvoice.items.map((item, index) => (
                        <Box key={item.id} sx={{ mb: 2, p: 2, border: 1, borderColor: '#e0e0e0', borderRadius: 1 }}>
                          <Grid container spacing={2} alignItems="center">
                            <Grid item xs={12} md={4}>
                              <TextField
                                fullWidth
                                label="Description"
                                value={item.description}
                                onChange={(e) => updateItemField(index, 'description', e.target.value)}
                                disabled={selectedInvoice.status === 'view'}
                              />
                            </Grid>
                            <Grid item xs={4} md={2}>
                              <TextField
                                fullWidth
                                type="number"
                                label="Quantity"
                                value={item.quantity}
                                onChange={(e) => updateItemField(index, 'quantity', Number(e.target.value))}
                                disabled={selectedInvoice.status === 'view'}
                              />
                            </Grid>
                            <Grid item xs={4} md={2}>
                              <TextField
                                fullWidth
                                type="number"
                                label="Unit Price"
                                value={item.unitPrice}
                                onChange={(e) => updateItemField(index, 'unitPrice', Number(e.target.value))}
                                disabled={selectedInvoice.status === 'view'}
                              />
                            </Grid>
                            <Grid item xs={4} md={2}>
                              <TextField
                                fullWidth
                                label="Total"
                                value={item.total}
                                disabled
                              />
                            </Grid>
                            {selectedInvoice.status !== 'view' && (
                              <Grid item xs={12} md={2}>
                                <IconButton color="error" onClick={() => removeItem(index)}>
                                  <DeleteIcon />
                                </IconButton>
                              </Grid>
                            )}
                          </Grid>
                        </Box>
                      ))}
                      {selectedInvoice.status !== 'view' && (
                        <Button variant="outlined" startIcon={<AddIcon />} onClick={addNewItem}>
                          Add Item
                        </Button>
                      )}
                    </CardContent>
                  </Card>
                </Grid>

                {/* Totals */}
                <Grid item xs={12} md={6}>
                  <Card>
                    <CardContent>
                      <Typography variant="h6" gutterBottom>Tax Information</Typography>
                      <Grid container spacing={2}>
                        <Grid item xs={6}>
                          <TextField
                            fullWidth
                            type="number"
                            label="Tax %"
                            value={selectedInvoice.taxPercent}
                            onChange={(e) => {
                              const taxPercent = Number(e.target.value);
                              setSelectedInvoice({ ...selectedInvoice, taxPercent });
                              calculateTotals({ ...selectedInvoice, taxPercent });
                            }}
                            disabled={selectedInvoice.status === 'view'}
                          />
                        </Grid>
                        <Grid item xs={6}>
                          <TextField
                            fullWidth
                            label="Tax Amount"
                            value={calculateTotals(selectedInvoice).taxAmount}
                            disabled
                          />
                        </Grid>
                      </Grid>
                    </CardContent>
                  </Card>
                </Grid>

                <Grid item xs={12} md={6}>
                  <Card>
                    <CardContent>
                      <Typography variant="h6" gutterBottom>Total</Typography>
                      <Box sx={{ p: 2, backgroundColor: '#f5f5f5', borderRadius: 1 }}>
                        <Typography variant="h5" sx={{ fontWeight: 'bold', color: 'primary.main' }}>
                          Rp {calculateTotals(selectedInvoice).total.toLocaleString('id-ID')}
                        </Typography>
                      </Box>
                    </CardContent>
                  </Card>
                </Grid>

                {/* Notes */}
                <Grid item xs={12}>
                  <TextField
                    fullWidth
                    multiline
                    rows={3}
                    label="Notes"
                    value={selectedInvoice.notes}
                    onChange={(e) => setSelectedInvoice({ ...selectedInvoice, notes: e.target.value })}
                    disabled={selectedInvoice.status === 'view'}
                  />
                </Grid>
              </Grid>
            </Box>
          )}
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setOpenDialog(false)}>
            {selectedInvoice?.status === 'view' ? 'Close' : 'Cancel'}
          </Button>
          {selectedInvoice?.status !== 'view' && (
            <Button onClick={handleSave} variant="contained">
              {editingId ? 'Update Invoice' : 'Create Invoice'}
            </Button>
          )}
        </DialogActions>
      </Dialog>
    </Box>
  );
};

export default BRidgeInvoiceManagement;