// Vendor API Service
// Calls local_storage_server /api/vendors endpoints

const API_BASE = 'http://localhost:4000/api';

export async function fetchVendors() {
  try {
    const res = await fetch(`${API_BASE}/vendors`);
    if (!res.ok) throw new Error(`Fetch vendors failed: ${res.statusText}`);
    const data = await res.json();
    return data.vendors || [];
  } catch (error) {
    console.error('❌ Error fetching vendors:', error);
    throw error;
  }
}

export async function fetchVendor(id) {
  try {
    const res = await fetch(`${API_BASE}/vendors/${id}`);
    if (!res.ok) throw new Error(`Fetch vendor failed: ${res.statusText}`);
    const data = await res.json();
    return data.vendor;
  } catch (error) {
    console.error('❌ Error fetching vendor:', error);
    throw error;
  }
}

export async function createVendor(vendorData) {
  try {
    const res = await fetch(`${API_BASE}/vendors`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(vendorData)
    });
    if (!res.ok) throw new Error(`Create vendor failed: ${res.statusText}`);
    const data = await res.json();
    return data.vendor;
  } catch (error) {
    console.error('❌ Error creating vendor:', error);
    throw error;
  }
}

export async function updateVendor(id, vendorData) {
  try {
    const res = await fetch(`${API_BASE}/vendors/${id}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(vendorData)
    });
    if (!res.ok) throw new Error(`Update vendor failed: ${res.statusText}`);
    const data = await res.json();
    return data.vendor;
  } catch (error) {
    console.error('❌ Error updating vendor:', error);
    throw error;
  }
}

export async function deleteVendor(id) {
  try {
    const res = await fetch(`${API_BASE}/vendors/${id}`, {
      method: 'DELETE'
    });
    if (!res.ok) throw new Error(`Delete vendor failed: ${res.statusText}`);
    const data = await res.json();
    return data;
  } catch (error) {
    console.error('❌ Error deleting vendor:', error);
    throw error;
  }
}

export default {
  fetchVendors,
  fetchVendor,
  createVendor,
  updateVendor,
  deleteVendor
};
