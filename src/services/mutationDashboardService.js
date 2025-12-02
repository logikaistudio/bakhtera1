/**
 * Dashboard Integration Service for Automatic Mutation Tracking
 * Listens for mutation events and updates dashboard metrics automatically
 */

import mutationTrackingService from './mutationTrackingService';

class MutationDashboardService {
  constructor() {
    this.isListening = false;
    this.latestMutation = null;
    this.subscriptionCallbacks = [];
  }

  // Start listening for mutation events
  startListening() {
    if (this.isListening) return;

    window.addEventListener('mutationCreated', this.handleMutationEvent.bind(this));
    this.isListening = true;
    console.log('Dashboard mutation tracking started');
  }

  // Stop listening for mutation events
  stopListening() {
    if (!this.isListening) return;

    window.removeEventListener('mutationCreated', this.handleMutationEvent.bind(this));
    this.isListening = false;
    console.log('Dashboard mutation tracking stopped');
  }

  // Handle mutation events
  handleMutationEvent(event) {
    const { mutation, timestamp, type } = event.detail;
    
    if (type === 'mutation_update') {
      this.latestMutation = mutation;
      this.notifySubscribers(mutation);
      this.updateDashboardMetrics(mutation);
    }
  }

  // Update dashboard metrics based on mutation
  updateDashboardMetrics(mutation) {
    try {
      // Get current stats
      const stats = mutationTrackingService.getMutationStats();
      
      // Store in localStorage for persistence across sessions
      const dashboardData = {
        lastUpdated: new Date().toISOString(),
        latestMutation: {
          id: mutation.id,
          type: mutation.mutationType,
          item: mutation.itemName,
          quantity: mutation.quantity,
          timestamp: mutation.timestamp,
          pic: mutation.pic
        },
        stats: stats
      };

      localStorage.setItem('dashboardMutationData', JSON.stringify(dashboardData));
      
      // Trigger custom dashboard update event
      const updateEvent = new CustomEvent('dashboardMutationUpdate', {
        detail: dashboardData
      });
      window.dispatchEvent(updateEvent);
      
    } catch (error) {
      console.error('Error updating dashboard metrics:', error);
    }
  }

  // Subscribe to mutation updates
  subscribe(callback) {
    this.subscriptionCallbacks.push(callback);
    
    // Return unsubscribe function
    return () => {
      this.subscriptionCallbacks = this.subscriptionCallbacks.filter(cb => cb !== callback);
    };
  }

  // Notify all subscribers
  notifySubscribers(mutation) {
    this.subscriptionCallbacks.forEach(callback => {
      try {
        callback(mutation);
      } catch (error) {
        console.error('Error in mutation subscription callback:', error);
      }
    });
  }

  // Get latest mutation data
  getLatestMutation() {
    try {
      const data = localStorage.getItem('dashboardMutationData');
      return data ? JSON.parse(data) : null;
    } catch (error) {
      console.error('Error getting latest mutation:', error);
      return null;
    }
  }

  // Get mutation history for dashboard
  getMutationHistory(limit = 10) {
    try {
      const mutations = mutationTrackingService.getRecentMutations(limit);
      return mutations.map(mutation => ({
        id: mutation.id,
        type: mutation.mutationType,
        item: mutation.itemName,
        quantity: mutation.quantity,
        timestamp: mutation.timestamp,
        pic: mutation.pic,
        condition: mutation.condition
      }));
    } catch (error) {
      console.error('Error getting mutation history:', error);
      return [];
    }
  }

  // Calculate real-time dashboard metrics
  getRealTimeMetrics() {
    try {
      const stats = mutationTrackingService.getMutationStats();
      const history = this.getMutationHistory(5);
      
      return {
        totalMutations: stats.totalMutations,
        todayMutations: this.getTodayMutationsCount(),
        latestMutation: history[0] || null,
        mutationTrends: this.getMutationTrends(),
        stats: stats
      };
    } catch (error) {
      console.error('Error calculating real-time metrics:', error);
      return null;
    }
  }

  // Get today's mutation count
  getTodayMutationsCount() {
    try {
      const today = new Date().toISOString().split('T')[0];
      const mutations = mutationTrackingService.getAllMutations();
      return mutations.filter(m => m.timestamp.startsWith(today)).length;
    } catch (error) {
      return 0;
    }
  }

  // Get mutation trends (last 7 days)
  getMutationTrends() {
    try {
      const trends = [];
      const today = new Date();
      
      for (let i = 6; i >= 0; i--) {
        const date = new Date(today);
        date.setDate(date.getDate() - i);
        const dateStr = date.toISOString().split('T')[0];
        
        const mutations = mutationTrackingService.getAllMutations();
        const dayMutations = mutations.filter(m => m.timestamp.startsWith(dateStr));
        
        trends.push({
          date: dateStr,
          count: dayMutations.length,
          masukWarehouse: dayMutations.filter(m => m.mutationType === 'MASUK_WAREHOUSE').length,
          menujuEvent: dayMutations.filter(m => m.mutationType === 'MENUJU_EVENT').length,
          reExport: dayMutations.filter(m => m.mutationType === 'RE_EXPORT').length,
          tppbLain: dayMutations.filter(m => m.mutationType === 'TPPB_LAIN').length,
          penjualanDalamNegeri: dayMutations.filter(m => m.mutationType === 'PENJUALAN_DALAM_NEGERI').length
        });
      }
      
      return trends;
    } catch (error) {
      console.error('Error calculating mutation trends:', error);
      return [];
    }
  }

  // Export mutation data for reporting
  exportMutationData(dateFrom = null, dateTo = null) {
    try {
      const mutations = mutationTrackingService.getAllMutations();
      let filtered = mutations;

      if (dateFrom) {
        filtered = filtered.filter(m => m.timestamp >= dateFrom);
      }

      if (dateTo) {
        filtered = filtered.filter(m => m.timestamp <= dateTo);
      }

      return filtered.map(mutation => ({
        'ID': mutation.id,
        'Tanggal': new Date(mutation.timestamp).toLocaleDateString('id-ID'),
        'Jenis Mutasi': this.getMutationTypeLabel(mutation.mutationType),
        'Item': mutation.itemName,
        'Quantity': mutation.quantity,
        'PIC': mutation.pic,
        'Kondisi': this.getConditionLabel(mutation.condition),
        'AWB/BL': mutation.awb || mutation.bl || '',
        'No. Dokumen': mutation.documentNumber || '',
        'Lokasi': mutation.location || '',
        'Notes': mutation.notes || ''
      }));
    } catch (error) {
      console.error('Error exporting mutation data:', error);
      return [];
    }
  }

  // Get mutation type label in Indonesian
  getMutationTypeLabel(type) {
    const labels = {
      'MASUK_WAREHOUSE': 'Masuk Warehouse',
      'MENUJU_EVENT': 'Menuju Event',
      'RE_EXPORT': 'Re-Export',
      'TPPB_LAIN': 'TPPB Lain',
      'PENJUALAN_DALAM_NEGERI': 'Penjualan Dalam Negeri'
    };
    return labels[type] || type;
  }

  // Get condition label in Indonesian
  getConditionLabel(condition) {
    const labels = {
      'baik': 'Baik',
      'rusak': 'Rusak',
      'habis_pakai': 'Habis Pakai',
      'penjualan_dn': 'Penjualan DN'
    };
    return labels[condition] || condition;
  }
}

// Create singleton instance
const mutationDashboardService = new MutationDashboardService();

// Auto-start listening when imported
if (typeof window !== 'undefined') {
  mutationDashboardService.startListening();
}

export default mutationDashboardService;