/**
 * Real-Time Data Synchronization Service for Indonesian E-commerce Order Management
 * Ensures cross-platform data consistency between mobile/desktop interfaces
 */

import { 
  DataSyncEvent, 
  SyncStatus, 
  Customer, 
  Quotation, 
  SalesOrder, 
  Invoice, 
  ApiResponse 
} from '../types';

// Sync Event Types
type SyncEntityType = 'customer' | 'quotation' | 'sales_order' | 'invoice' | 'inventory';
type SyncActionType = 'create' | 'update' | 'delete' | 'sync';

// Sync Configuration
interface SyncConfig {
  batchSize: number;
  retryAttempts: number;
  retryDelay: number;
  syncInterval: number;
  enableRealTime: boolean;
  conflictResolution: 'latest_wins' | 'server_wins' | 'client_wins' | 'manual';
}

// Sync Statistics
interface SyncStats {
  totalSyncs: number;
  successfulSyncs: number;
  failedSyncs: number;
  pendingSyncs: number;
  lastSyncTime: string;
  averageSyncTime: number;
}

// Callback Types
type SyncCallback = (event: DataSyncEvent) => void;
type ConflictCallback = (conflicts: any[]) => void;
type StatusCallback = (status: SyncStatus) => void;

class RealTimeSyncService {
  private static instance: RealTimeSyncService;
  private eventSource: EventSource | null = null;
  private syncQueue: DataSyncEvent[] = [];
  private syncInProgress = false;
  private syncStats: SyncStats = {
    totalSyncs: 0,
    successfulSyncs: 0,
    failedSyncs: 0,
    pendingSyncs: 0,
    lastSyncTime: '',
    averageSyncTime: 0
  };

  private config: SyncConfig = {
    batchSize: 50,
    retryAttempts: 3,
    retryDelay: 1000,
    syncInterval: 5000,
    enableRealTime: true,
    conflictResolution: 'latest_wins'
  };

  private callbacks: {
    onSync?: SyncCallback;
    onConflict?: ConflictCallback;
    onStatusChange?: StatusCallback;
    onError?: (error: Error) => void;
  } = {};

  private syncStatus: Map<string, SyncStatus> = new Map();

  private constructor() {
    this.initializeService();
  }

  public static getInstance(): RealTimeSyncService {
    if (!RealTimeSyncService.instance) {
      RealTimeSyncService.instance = new RealTimeSyncService();
    }
    return RealTimeSyncService.instance;
  }

  private async initializeService() {
    try {
      // Load sync status from localStorage
      this.loadSyncStatus();
      
      // Start sync interval
      if (this.config.enableRealTime) {
        this.startSyncInterval();
        this.initializeWebSocket();
      }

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

      console.log('✅ Real-time sync service initialized');
    } catch (error) {
      console.error('❌ Failed to initialize sync service:', error);
    }
  }

  // Event Source (Server-Sent Events) for real-time updates
  private initializeWebSocket() {
    if (this.eventSource) {
      this.eventSource.close();
    }

    try {
      // In a real implementation, this would connect to your WebSocket server
      const wsUrl = process.env.REACT_APP_WEBSOCKET_URL || 'ws://localhost:8080/sync';
      
      // For demonstration, we'll simulate WebSocket connection
      this.eventSource = new EventSource('/api/sync/stream');
      
      this.eventSource.onmessage = (event) => {
        try {
          const syncEvent: DataSyncEvent = JSON.parse(event.data);
          this.handleIncomingSyncEvent(syncEvent);
        } catch (error) {
          console.error('Error parsing sync event:', error);
        }
      };

      this.eventSource.onerror = (error) => {
        console.error('WebSocket connection error:', error);
        // Attempt to reconnect after delay
        setTimeout(() => {
          this.initializeWebSocket();
        }, this.config.retryDelay);
      };

    } catch (error) {
      console.error('Failed to initialize WebSocket:', error);
    }
  }

  // Handle incoming sync events from other clients/devices
  private handleIncomingSyncEvent(event: DataSyncEvent) {
    console.log('📡 Received sync event:', event);

    try {
      // Update local storage
      this.updateLocalData(event);
      
      // Notify callbacks
      if (this.callbacks.onSync) {
        this.callbacks.onSync(event);
      }

      // Update sync statistics
      this.updateSyncStats(event, true);

    } catch (error) {
      console.error('Error handling sync event:', error);
      if (this.callbacks.onError) {
        this.callbacks.onError(error as Error);
      }
    }
  }

  // Update local data based on sync event
  private updateLocalData(event: DataSyncEvent) {
    const storageKey = `bridge_${event.entity}s`;
    const data = JSON.parse(localStorage.getItem(storageKey) || '[]');

    switch (event.action) {
      case 'create':
        if (!data.find((item: any) => item.id === event.entityId)) {
          data.push(event.data);
        }
        break;
      
      case 'update':
        const index = data.findIndex((item: any) => item.id === event.entityId);
        if (index !== -1) {
          data[index] = { ...data[index], ...event.data, updatedAt: new Date().toISOString() };
        }
        break;
      
      case 'delete':
        const filteredData = data.filter((item: any) => item.id !== event.entityId);
        data.splice(0, data.length, ...filteredData);
        break;
    }

    localStorage.setItem(storageKey, JSON.stringify(data));
    
    // Update sync status
    this.updateEntitySyncStatus(event.entity, 'synced');
  }

  // Queue sync event for processing
  public queueSyncEvent(entity: SyncEntityType, action: SyncActionType, data: any, entityId?: string): string {
    const eventId = `sync_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
    
    const syncEvent: DataSyncEvent = {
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
  private async processSyncQueue() {
    if (this.syncInProgress || this.syncQueue.length === 0) {
      return;
    }

    this.syncInProgress = true;
    const batch = this.syncQueue.splice(0, this.config.batchSize);

    console.log(`🔄 Processing ${batch.length} sync events...`);

    try {
      const startTime = Date.now();
      
      // In a real implementation, this would send to your API
      const response = await this.sendBatchToServer(batch);
      
      if (response.success) {
        // Broadcast changes to other clients
        this.broadcastChanges(batch);
        this.updateSyncStats(batch, true);
        console.log('✅ Sync batch processed successfully');
      } else {
        throw new Error(response.message || 'Sync batch failed');
      }

      const syncTime = Date.now() - startTime;
      this.updateAverageSyncTime(syncTime);

    } catch (error) {
      console.error('❌ Sync batch failed:', error);
      
      // Re-queue failed events for retry
      this.syncQueue.unshift(...batch);
      this.updateSyncStats(batch, false);
      
      if (this.callbacks.onError) {
        this.callbacks.onError(error as Error);
      }
    } finally {
      this.syncInProgress = false;
    }
  }

  // Send batch to server (mock implementation)
  private async sendBatchToServer(batch: DataSyncEvent[]): Promise<ApiResponse<any>> {
    // In production, this would make actual API calls
    return new Promise((resolve) => {
      setTimeout(() => {
        resolve({
          success: true,
          message: 'Batch processed successfully',
          timestamp: new Date().toISOString()
        });
      }, 500);
    });
  }

  // Broadcast changes to other connected clients
  private broadcastChanges(batch: DataSyncEvent[]) {
    // In a real implementation, this would use WebSocket or Server-Sent Events
    batch.forEach(event => {
      // Simulate broadcasting by storing in a shared channel
      const channel = `sync_channel_${event.entity}`;
      const message = JSON.stringify(event);
      
      // Store in localStorage for demo (in production, use WebSocket)
      localStorage.setItem(`broadcast_${channel}`, message);
    });
  }

  // Start automatic sync interval
  private startSyncInterval() {
    setInterval(() => {
      if (this.syncQueue.length > 0 && !this.syncInProgress) {
        this.processSyncQueue();
      }
    }, this.config.syncInterval);
  }

  // Sync pending changes manually
  public syncPendingChanges(): Promise<void> {
    return new Promise((resolve, reject) => {
      if (this.syncQueue.length === 0) {
        resolve();
        return;
      }

      const originalInProgress = this.syncInProgress;
      this.syncInProgress = true;

      this.processSyncQueue()
        .then(() => resolve())
        .catch(reject)
        .finally(() => {
          this.syncInProgress = originalInProgress;
        });
    });
  }

  // Update sync statistics
  private updateSyncStats(events: DataSyncEvent[] | DataSyncEvent, success: boolean) {
    if (Array.isArray(events)) {
      this.syncStats.totalSyncs += events.length;
      if (success) {
        this.syncStats.successfulSyncs += events.length;
      } else {
        this.syncStats.failedSyncs += events.length;
      }
      this.syncStats.pendingSyncs = this.syncQueue.length;
    } else {
      this.syncStats.totalSyncs += 1;
      if (success) {
        this.syncStats.successfulSyncs += 1;
      } else {
        this.syncStats.failedSyncs += 1;
      }
      this.syncStats.pendingSyncs = this.syncQueue.length;
    }
    
    this.syncStats.lastSyncTime = new Date().toISOString();
    this.saveSyncStatus();
  }

  // Update average sync time
  private updateAverageSyncTime(syncTime: number) {
    const currentAvg = this.syncStats.averageSyncTime;
    const totalSyncs = this.syncStats.totalSyncs;
    this.syncStats.averageSyncTime = ((currentAvg * (totalSyncs - 1)) + syncTime) / totalSyncs;
  }

  // Update entity sync status
  private updateEntitySyncStatus(entity: string, status: SyncStatus['status']) {
    const syncStatus: SyncStatus = {
      entity,
      lastSync: new Date().toISOString(),
      status,
      pendingChanges: this.syncQueue.filter(e => e.entity === entity).length
    };

    this.syncStatus.set(entity, syncStatus);
    this.saveSyncStatus();

    if (this.callbacks.onStatusChange) {
      this.callbacks.onStatusChange(syncStatus);
    }
  }

  // Load sync status from localStorage
  private loadSyncStatus() {
    try {
      const savedStats = localStorage.getItem('sync_stats');
      if (savedStats) {
        this.syncStats = { ...this.syncStats, ...JSON.parse(savedStats) };
      }

      const savedStatus = localStorage.getItem('sync_status_map');
      if (savedStatus) {
        const statusMap = JSON.parse(savedStatus);
        this.syncStatus = new Map(Object.entries(statusMap));
      }
    } catch (error) {
      console.error('Error loading sync status:', error);
    }
  }

  // Save sync status to localStorage
  private saveSyncStatus() {
    try {
      localStorage.setItem('sync_stats', JSON.stringify(this.syncStats));
      localStorage.setItem('sync_status_map', JSON.stringify(Object.fromEntries(this.syncStatus)));
    } catch (error) {
      console.error('Error saving sync status:', error);
    }
  }

  // Public API methods

  // Register callbacks
  public onSync(callback: SyncCallback) {
    this.callbacks.onSync = callback;
  }

  public onConflict(callback: ConflictCallback) {
    this.callbacks.onConflict = callback;
  }

  public onStatusChange(callback: StatusCallback) {
    this.callbacks.onStatusChange = callback;
  }

  public onError(callback: (error: Error) => void) {
    this.callbacks.onError = callback;
  }

  // Get sync statistics
  public getSyncStats(): SyncStats {
    return { ...this.syncStats };
  }

  // Get sync status for specific entity
  public getEntitySyncStatus(entity: string): SyncStatus | undefined {
    return this.syncStatus.get(entity);
  }

  // Get all sync statuses
  public getAllSyncStatuses(): SyncStatus[] {
    return Array.from(this.syncStatus.values());
  }

  // Force sync all pending changes
  public async forceSyncAll(): Promise<void> {
    return this.syncPendingChanges();
  }

  // Clear sync queue (use with caution)
  public clearSyncQueue() {
    this.syncQueue = [];
    this.syncStats.pendingSyncs = 0;
    this.saveSyncStatus();
  }

  // Update configuration
  public updateConfig(newConfig: Partial<SyncConfig>) {
    this.config = { ...this.config, ...newConfig };
    
    // Restart services if needed
    if (newConfig.enableRealTime !== undefined) {
      if (newConfig.enableRealTime && !this.eventSource) {
        this.initializeWebSocket();
      } else if (!newConfig.enableRealTime && this.eventSource) {
        this.eventSource.close();
        this.eventSource = null;
      }
    }
  }

  // Cleanup
  public destroy() {
    if (this.eventSource) {
      this.eventSource.close();
    }
    
    this.syncQueue = [];
    this.callbacks = {};
    
    console.log('🧹 Real-time sync service destroyed');
  }
}

// Export singleton instance
export const syncService = RealTimeSyncService.getInstance();

// Export service class for testing
export { RealTimeSyncService };

// Export types
export type { SyncConfig, SyncStats, SyncCallback, ConflictCallback, StatusCallback };