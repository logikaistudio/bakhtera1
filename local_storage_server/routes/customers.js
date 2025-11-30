const express = require('express');
const router = express.Router();
const db = require('../db');

/**
 * GET /api/customers
 * Fetch all customers from database
 */
router.get('/customers', (req, res) => {
  try {
    const data = db.getData();
    const customers = data.customers || [];
    console.log(`✅ Retrieved ${customers.length} customers from database`);
    res.json({ ok: true, customers, count: customers.length });
  } catch (error) {
    console.error('❌ Error fetching customers:', error);
    res.status(500).json({ ok: false, error: error.message });
  }
});

/**
 * GET /api/customers/:id
 * Fetch a single customer by ID
 */
router.get('/customers/:id', (req, res) => {
  try {
    const { id } = req.params;
    const data = db.getData();
    const customers = data.customers || [];
    const customer = customers.find(c => c.id === id || c.customerId === id);
    
    if (!customer) {
      return res.status(404).json({ ok: false, error: 'Customer not found' });
    }
    
    res.json({ ok: true, customer });
  } catch (error) {
    console.error('❌ Error fetching customer:', error);
    res.status(500).json({ ok: false, error: error.message });
  }
});

/**
 * POST /api/customers
 * Create or update customer
 */
router.post('/customers', (req, res) => {
  try {
    const payload = req.body;
    
    // Validate required fields
    if (!payload.companyName) {
      return res.status(400).json({ ok: false, error: 'companyName is required' });
    }
    
    const data = db.getData();
    if (!data.customers) {
      data.customers = [];
    }
    
    // Generate ID if not provided
    const customerId = payload.id || payload.customerId || `CUST-${Date.now()}`;
    
    // Check if customer exists
    const existingIndex = data.customers.findIndex(c => c.id === customerId || c.customerId === customerId);
    
    const customerData = {
      id: customerId,
      customerId: payload.customerId || customerId,
      companyName: payload.companyName,
      legalName: payload.legalName || '',
      contactPerson: payload.contactPerson || '',
      secondaryContact: payload.secondaryContact || '',
      email: payload.email || '',
      secondaryEmail: payload.secondaryEmail || '',
      phone: payload.phone || '',
      mobile: payload.mobile || '',
      fax: payload.fax || '',
      website: payload.website || '',
      preferredCustomer: payload.preferredCustomer || false,
      
      // Address & Location
      businessAddress: payload.businessAddress || '',
      shippingAddress: payload.shippingAddress || '',
      warehouseAddress: payload.warehouseAddress || '',
      city: payload.city || '',
      state: payload.state || '',
      country: payload.country || 'Indonesia',
      postalCode: payload.postalCode || '',
      timeZone: payload.timeZone || 'Asia/Jakarta',
      
      // Business Details
      industry: payload.industry || '',
      businessType: payload.businessType || '',
      taxId: payload.taxId || '',
      businessRegistration: payload.businessRegistration || '',
      yearEstablished: payload.yearEstablished || '',
      employeeCount: payload.employeeCount || '',
      annualRevenue: payload.annualRevenue || '',
      
      // Credit & Financial
      paymentTerms: payload.paymentTerms || '30',
      paymentMethod: payload.paymentMethod || '',
      currencyPreference: payload.currencyPreference || 'IDR',
      creditRating: payload.creditRating || 'A',
      outstandingBalance: payload.outstandingBalance || 0,
      paymentHistory: payload.paymentHistory || 'Good',
      
      // Freight Forwarding Specific
      preferredServices: payload.preferredServices || [],
      regularRoutes: payload.regularRoutes || [],
      commodityTypes: payload.commodityTypes || [],
      volumeInfo: payload.volumeInfo || '',
      customsBrokerPreference: payload.customsBrokerPreference || '',
      insuranceRequirements: payload.insuranceRequirements || '',
      temperatureRequirements: payload.temperatureRequirements || '',
      
      // Documentation
      requiredDocuments: payload.requiredDocuments || [],
      customsDocumentation: payload.customsDocumentation || '',
      complianceRequirements: payload.complianceRequirements || '',
      importExportLicenses: payload.importExportLicenses || '',
      
      // Status
      status: payload.status || 'Active',
      notes: payload.notes || '',
      createdAt: payload.createdAt || new Date().toISOString(),
      updatedAt: new Date().toISOString()
    };
    
    if (existingIndex >= 0) {
      // Update existing customer
      data.customers[existingIndex] = customerData;
      console.log(`✅ Customer updated: ${customerId}`);
    } else {
      // Create new customer
      data.customers.push(customerData);
      console.log(`✅ Customer created: ${customerId}`);
    }
    
    db.saveData(data);
    res.json({ ok: true, customer: customerData, created: existingIndex < 0 });
  } catch (error) {
    console.error('❌ Error saving customer:', error);
    res.status(500).json({ ok: false, error: error.message });
  }
});

/**
 * DELETE /api/customers/:id
 * Delete a customer
 */
router.delete('/customers/:id', (req, res) => {
  try {
    const { id } = req.params;
    const data = db.getData();
    
    if (!data.customers) {
      return res.status(404).json({ ok: false, error: 'Customer not found' });
    }
    
    const index = data.customers.findIndex(c => c.id === id || c.customerId === id);
    
    if (index < 0) {
      return res.status(404).json({ ok: false, error: 'Customer not found' });
    }
    
    const customer = data.customers[index];
    data.customers.splice(index, 1);
    db.saveData(data);
    
    console.log(`✅ Customer deleted: ${id}`);
    res.json({ ok: true, customer });
  } catch (error) {
    console.error('❌ Error deleting customer:', error);
    res.status(500).json({ ok: false, error: error.message });
  }
});

/**
 * PUT /api/customers/:id
 * Update a customer
 */
router.put('/customers/:id', (req, res) => {
  try {
    const { id } = req.params;
    const payload = req.body;
    const data = db.getData();
    
    if (!data.customers) {
      return res.status(404).json({ ok: false, error: 'Customer not found' });
    }
    
    const index = data.customers.findIndex(c => c.id === id || c.customerId === id);
    
    if (index < 0) {
      return res.status(404).json({ ok: false, error: 'Customer not found' });
    }
    
    // Merge existing customer with new data
    const updatedCustomer = {
      ...data.customers[index],
      ...payload,
      id: data.customers[index].id, // Ensure ID doesn't change
      customerId: data.customers[index].customerId, // Ensure customerId doesn't change
      createdAt: data.customers[index].createdAt, // Keep original creation time
      updatedAt: new Date().toISOString() // Update modification time
    };
    
    data.customers[index] = updatedCustomer;
    db.saveData(data);
    
    console.log(`✅ Customer updated: ${id}`);
    res.json({ ok: true, customer: updatedCustomer });
  } catch (error) {
    console.error('❌ Error updating customer:', error);
    res.status(500).json({ ok: false, error: error.message });
  }
});

module.exports = router;
