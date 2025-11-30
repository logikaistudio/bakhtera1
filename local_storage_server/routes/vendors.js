const express = require('express');
const router = express.Router();
const db = require('../db');

/**
 * GET /api/vendors
 * Fetch all vendors from database
 */
router.get('/vendors', (req, res) => {
  try {
    const data = db.getData();
    const vendors = data.vendors || [];
    console.log(`✅ Retrieved ${vendors.length} vendors from database`);
    res.json({ ok: true, vendors, count: vendors.length });
  } catch (error) {
    console.error('❌ Error fetching vendors:', error);
    res.status(500).json({ ok: false, error: error.message });
  }
});

/**
 * GET /api/vendors/:id
 * Fetch a single vendor by ID
 */
router.get('/vendors/:id', (req, res) => {
  try {
    const { id } = req.params;
    const data = db.getData();
    const vendors = data.vendors || [];
    const vendor = vendors.find(v => v.id === id || v.vendorId === id);
    
    if (!vendor) {
      return res.status(404).json({ ok: false, error: 'Vendor not found' });
    }
    
    res.json({ ok: true, vendor });
  } catch (error) {
    console.error('❌ Error fetching vendor:', error);
    res.status(500).json({ ok: false, error: error.message });
  }
});

/**
 * POST /api/vendors
 * Create or update vendor
 */
router.post('/vendors', (req, res) => {
  try {
    const payload = req.body;
    
    // Validate required fields
    if (!payload.companyName) {
      return res.status(400).json({ ok: false, error: 'companyName is required' });
    }
    
    const data = db.getData();
    if (!data.vendors) {
      data.vendors = [];
    }
    
    // Generate ID if not provided
    const vendorId = payload.id || payload.vendorId || `VEND-${Date.now()}`;
    
    // Check if vendor exists
    const existingIndex = data.vendors.findIndex(v => v.id === vendorId || v.vendorId === vendorId);
    
    const vendorData = {
      id: vendorId,
      vendorId: payload.vendorId || vendorId,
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
      
      // Address & Location
      businessAddress: payload.businessAddress || '',
      billingAddress: payload.billingAddress || '',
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
      licenseNumber: payload.licenseNumber || '',
      yearEstablished: payload.yearEstablished || '',
      employeeCount: payload.employeeCount || '',
      annualRevenue: payload.annualRevenue || '',
      
      // Financial & Payment
      paymentTerms: payload.paymentTerms || '30',
      paymentMethod: payload.paymentMethod || '',
      currencyPreference: payload.currencyPreference || 'IDR',
      creditLimit: payload.creditLimit || 0,
      outstandingBalance: payload.outstandingBalance || 0,
      paymentHistory: payload.paymentHistory || 'Good',
      
      // Service Provider Specific
      serviceType: payload.serviceType || '',
      serviceAreas: payload.serviceAreas || [],
      equipment: payload.equipment || [],
      capacity: payload.capacity || '',
      volumeInfo: payload.volumeInfo || '',
      customsBrokerPreference: payload.customsBrokerPreference || '',
      insuranceRequirements: payload.insuranceRequirements || '',
      temperatureRequirements: payload.temperatureRequirements || '',
      certifications: payload.certifications || [],
      
      // Performance & Rating
      rating: payload.rating || 3,
      performanceMetrics: payload.performanceMetrics || '',
      reliabilityScore: payload.reliabilityScore || '',
      qualityScore: payload.qualityScore || '',
      
      // Documentation & Compliance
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
      // Update existing vendor
      data.vendors[existingIndex] = vendorData;
      console.log(`✅ Vendor updated: ${vendorId}`);
    } else {
      // Create new vendor
      data.vendors.push(vendorData);
      console.log(`✅ Vendor created: ${vendorId}`);
    }
    
    db.saveData(data);
    res.json({ ok: true, vendor: vendorData, created: existingIndex < 0 });
  } catch (error) {
    console.error('❌ Error saving vendor:', error);
    res.status(500).json({ ok: false, error: error.message });
  }
});

/**
 * PUT /api/vendors/:id
 * Update a vendor
 */
router.put('/vendors/:id', (req, res) => {
  try {
    const { id } = req.params;
    const payload = req.body;
    const data = db.getData();
    
    if (!data.vendors) {
      return res.status(404).json({ ok: false, error: 'Vendor not found' });
    }
    
    const index = data.vendors.findIndex(v => v.id === id || v.vendorId === id);
    
    if (index < 0) {
      return res.status(404).json({ ok: false, error: 'Vendor not found' });
    }
    
    // Merge existing vendor with new data
    const updatedVendor = {
      ...data.vendors[index],
      ...payload,
      id: data.vendors[index].id, // Ensure ID doesn't change
      vendorId: data.vendors[index].vendorId, // Ensure vendorId doesn't change
      createdAt: data.vendors[index].createdAt, // Keep original creation time
      updatedAt: new Date().toISOString() // Update modification time
    };
    
    data.vendors[index] = updatedVendor;
    db.saveData(data);
    
    console.log(`✅ Vendor updated: ${id}`);
    res.json({ ok: true, vendor: updatedVendor });
  } catch (error) {
    console.error('❌ Error updating vendor:', error);
    res.status(500).json({ ok: false, error: error.message });
  }
});

/**
 * DELETE /api/vendors/:id
 * Delete a vendor
 */
router.delete('/vendors/:id', (req, res) => {
  try {
    const { id } = req.params;
    const data = db.getData();
    
    if (!data.vendors) {
      return res.status(404).json({ ok: false, error: 'Vendor not found' });
    }
    
    const index = data.vendors.findIndex(v => v.id === id || v.vendorId === id);
    
    if (index < 0) {
      return res.status(404).json({ ok: false, error: 'Vendor not found' });
    }
    
    const vendor = data.vendors[index];
    data.vendors.splice(index, 1);
    db.saveData(data);
    
    console.log(`✅ Vendor deleted: ${id}`);
    res.json({ ok: true, vendor });
  } catch (error) {
    console.error('❌ Error deleting vendor:', error);
    res.status(500).json({ ok: false, error: error.message });
  }
});

module.exports = router;
