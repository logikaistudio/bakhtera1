/**
 * Real-Time Data Synchronization Service (JavaScript Version)
 * Simplified version for immediate integration with existing JavaScript components
 */

class RealTimeSyncService {
  constructor() {
    this.syncQueue = [];
    this.syncInProgress = false;
    this.syncStats = {
      totalSyncs: 0,
      successfulSyncs: 0,
      failedSyncs: 0,
      pendingSyncs: 0,
      lastSyncTime: '',
      averageSyncTime: 0
    };

    // Initialize service
    this.initializeService();
  }

  initializeService() {
    console.log('🔄 Real-time sync service initialized');
    
    // Handle page visibility changes
    document.addEventListener('visibilitychange', () => {
      if (document.visibilityState === 'visible') {
        this.syncPendingChanges();
      }
    });

    // Handle beforeunload to sync data before page close
    window.addEventListener('beforeunload', () => {
      this.syncPendingChanges();
    });
  }

  // Queue sync event for processing
  queueSyncEvent(entity, action, data, entityId) {
    const eventId = `sync_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
    
    const syncEvent = {
      id: eventId,
      entity,
      action,
      entityId: entityId || data.id || '',
      data,
      timestamp: new Date().toISOString(),
      source: 'web'
    };

    this.syncQueue.push(syncEvent);
    this.updateSyncStats(syncEvent, false);

    // Process queue immediately for critical operations
    if (action === 'create' || action === 'update') {
      this.processSyncQueue();
    }

    return eventId;
  }

  // Process sync queue
  async processSyncQueue() {
    if (this.syncInProgress || this.syncQueue.length === 0) {
      return;
    }

    this.syncInProgress = true;
    const batch = this.syncQueue.splice(0, 10); // Process in batches of 10

    console.log(`🔄 Processing ${batch.length} sync events...`);

    try {
      const startTime = Date.now();
      
      // Simulate API call - in production, this would send to your backend
      await this.sendBatchToServer(batch);
      
      // Broadcast changes to other clients (simulated)
      this.broadcastChanges(batch);
      
      this.updateSyncStats(batch, true);
      console.log('✅ Sync batch processed successfully');

      const syncTime = Date.now() - startTime;
      this.updateAverageSyncTime(syncTime);

    } catch (error) {
      console.error('❌ Sync batch failed:', error);
      
      // Re-queue failed events for retry
      this.syncQueue.unshift(...batch);
      this.updateSyncStats(batch, false);
      
    } finally {
      this.syncInProgress = false;
    }
  }

  // Send batch to server (mock implementation)
  async sendBatchToServer(batch) {
    // In production, this would make actual API calls
    return new Promise((resolve) => {
      setTimeout(() => {
        console.log('📡 Sync batch sent to server:', batch.length, 'events');
        resolve({ success: true, message: 'Batch processed successfully' });
      }, 100);
    });
  }

  // Broadcast changes to other connected clients
  broadcastChanges(batch) {
    // Simulate broadcasting by storing in localStorage for demo
    batch.forEach(event => {
      const channel = `sync_channel_${event.entity}`;
      const message = JSON.stringify(event);
      
      // Store in localStorage for demo (in production, use WebSocket)
      localStorage.setItem(`broadcast_${channel}`, message);
    });
  }

  // Sync pending changes manually
  async syncPendingChanges() {
    if (this.syncQueue.length === 0) {
      return;
    }

    const originalInProgress = this.syncInProgress;
    this.syncInProgress = true;

    try {
      await this.processSyncQueue();
    } finally {
      this.syncInProgress = originalInProgress;
    }
  }

  // Update sync statistics
  updateSyncStats(events, success) {
    if (Array.isArray(events)) {
      this.syncStats.totalSyncs += events.length;
      if (success) {
        this.syncStats.successfulSyncs += events.length;
      } else {
        this.syncStats.failedSyncs += events.length;
      }
    } else {
      this.syncStats.totalSyncs += 1;
      if (success) {
        this.syncStats.successfulSyncs += 1;
      } else {
        this.syncStats.failedSyncs += 1;
      }
    }
    
    this.syncStats.pendingSyncs = this.syncQueue.length;
    this.syncStats.lastSyncTime = new Date().toISOString();
    
    // Save to localStorage
    localStorage.setItem('sync_stats', JSON.stringify(this.syncStats));
  }

  // Update average sync time
  updateAverageSyncTime(syncTime) {
    const currentAvg = this.syncStats.averageSyncTime;
    const totalSyncs = this.syncStats.totalSyncs;
    if (totalSyncs > 0) {
      this.syncStats.averageSyncTime = ((currentAvg * (totalSyncs - 1)) + syncTime) / totalSyncs;
    }
  }

  // Get sync statistics
  getSyncStats() {
    return { ...this.syncStats };
  }

  // Get all sync statuses
  getAllSyncStatuses() {
    return [
      {
        entity: 'inventory',
        lastSync: this.syncStats.lastSyncTime,
        status: this.syncQueue.length > 0 ? 'pending' : 'synced',
        pendingChanges: this.syncQueue.filter(e => e.entity === 'inventory').length
      }
    ];
  }

  // Force sync all pending changes
  async forceSyncAll() {
    return this.syncPendingChanges();
  }

  // Clear sync queue
  clearSyncQueue() {
    this.syncQueue = [];
    this.syncStats.pendingSyncs = 0;
    localStorage.setItem('sync_stats', JSON.stringify(this.syncStats));
  }

  // Cleanup
  destroy() {
    this.syncQueue = [];
    console.log('🧹 Real-time sync service destroyed');
  }
}

// Export singleton instance
const syncService = new RealTimeSyncService();

export default syncService;