// Customer API Service
// Calls local_storage_server /api/customers endpoints

const API_BASE = 'http://localhost:4000/api';

export async function fetchCustomers() {
  try {
    const res = await fetch(`${API_BASE}/customers`);
    if (!res.ok) throw new Error(`Fetch customers failed: ${res.statusText}`);
    const data = await res.json();
    return data.customers || [];
  } catch (error) {
    console.error('❌ Error fetching customers:', error);
    throw error;
  }
}

export async function fetchCustomer(id) {
  try {
    const res = await fetch(`${API_BASE}/customers/${id}`);
    if (!res.ok) throw new Error(`Fetch customer failed: ${res.statusText}`);
    const data = await res.json();
    return data.customer;
  } catch (error) {
    console.error('❌ Error fetching customer:', error);
    throw error;
  }
}

export async function createCustomer(customerData) {
  try {
    const res = await fetch(`${API_BASE}/customers`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(customerData)
    });
    if (!res.ok) throw new Error(`Create customer failed: ${res.statusText}`);
    const data = await res.json();
    return data.customer;
  } catch (error) {
    console.error('❌ Error creating customer:', error);
    throw error;
  }
}

export async function updateCustomer(id, customerData) {
  try {
    const res = await fetch(`${API_BASE}/customers/${id}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(customerData)
    });
    if (!res.ok) throw new Error(`Update customer failed: ${res.statusText}`);
    const data = await res.json();
    return data.customer;
  } catch (error) {
    console.error('❌ Error updating customer:', error);
    throw error;
  }
}

export async function deleteCustomer(id) {
  try {
    const res = await fetch(`${API_BASE}/customers/${id}`, {
      method: 'DELETE'
    });
    if (!res.ok) throw new Error(`Delete customer failed: ${res.statusText}`);
    const data = await res.json();
    return data;
  } catch (error) {
    console.error('❌ Error deleting customer:', error);
    throw error;
  }
}

export default {
  fetchCustomers,
  fetchCustomer,
  createCustomer,
  updateCustomer,
  deleteCustomer
};
