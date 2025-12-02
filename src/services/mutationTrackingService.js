/**
 * Mutation Tracking Service for BRidge Inventory Management
 * Handles detailed mutation tracking per item per AWB/BL with PIC, condition, and document support
 */

const MUTATION_STORAGE_KEY = 'bridgeMutationTracking';

const CONDITIONS = {
  BAIK: 'baik',
  RUSAK: 'rusak',
  HABIS_PAKAI: 'habis_pakai',
  PENJUALAN_DN: 'penjualan_dn'
};

const MUTATION_TYPES = {
  MASUK_WAREHOUSE: 'MASUK_WAREHOUSE',      // masuk warehouse
  MENUJU_EVENT: 'MENUJU_EVENT',            // menuju event
  RE_EXPORT: 'RE_EXPORT',                  // re-export
  TPPB_LAIN: 'TPPB_LAIN',                  // tppb lain
  PENJUALAN_DALAM_NEGERI: 'PENJUALAN_DALAM_NEGERI' // penjualan dalam negeri
};

// Default PIC list for selection
const DEFAULT_PIC_LIST = [
  'Ahmad Rahman',
  'Siti Nurhaliza', 
  'Budi Santoso',
  'Dewi Sartika',
  'Joko Widodo',
  'Megan Suri',
  'Rudi Hartono',
  'Sari Indrawati'
];

const mutationTrackingService = {
  // Get all mutations with optional filtering
  getAllMutations: (filters = {}) => {
    try {
      const data = localStorage.getItem(MUTATION_STORAGE_KEY);
      if (!data) return [];
      
      const mutations = JSON.parse(data);
      
      // Apply filters
      return mutations.filter(mutation => {
        let matches = true;
        
        if (filters.awb && !mutation.awb.toLowerCase().includes(filters.awb.toLowerCase())) {
          matches = false;
        }
        
        if (filters.bl && !mutation.bl.toLowerCase().includes(filters.bl.toLowerCase())) {
          matches = false;
        }
        
        if (filters.item && !mutation.itemName.toLowerCase().includes(filters.item.toLowerCase())) {
          matches = false;
        }
        
        if (filters.pic && !mutation.pic.toLowerCase().includes(filters.pic.toLowerCase())) {
          matches = false;
        }
        
        if (filters.condition && mutation.condition !== filters.condition) {
          matches = false;
        }
        
        if (filters.mutationType && mutation.mutationType !== filters.mutationType) {
          matches = false;
        }
        
        if (filters.startDate && mutation.timestamp < filters.startDate) {
          matches = false;
        }
        
        if (filters.endDate && mutation.timestamp > filters.endDate) {
          matches = false;
        }
        
        return matches;
      }).sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp));
    } catch (error) {
      console.error('Error getting mutations:', error);
      return [];
    }
  },

  // Create a new mutation record
  createMutation: (mutationData) => {
    try {
      const mutations = mutationTrackingService.getAllMutations();
      
      const newMutation = {
        id: `MUT-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
        timestamp: new Date().toISOString(),
        mutationType: mutationData.mutationType || MUTATION_TYPES.IN,
        awb: mutationData.awb || '',
        bl: mutationData.bl || '',
        itemCode: mutationData.itemCode || '',
        itemName: mutationData.itemName || '',
        quantity: Number(mutationData.quantity || 0),
        pic: mutationData.pic || '',
        condition: mutationData.condition || CONDITIONS.BAIK,
        notes: mutationData.notes || '',
        documents: mutationData.documents || [],
        location: mutationData.location || '',
        previousQuantity: mutationData.previousQuantity || 0,
        newQuantity: mutationData.newQuantity || 0,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString()
      };
      
      mutations.push(newMutation);
      localStorage.setItem(MUTATION_STORAGE_KEY, JSON.stringify(mutations));
      
      return newMutation;
    } catch (error) {
      console.error('Error creating mutation:', error);
      throw new Error('Failed to create mutation record');
    }
  },

  // Update an existing mutation
  updateMutation: (id, updates) => {
    try {
      const mutations = mutationTrackingService.getAllMutations();
      const index = mutations.findIndex(m => m.id === id);
      
      if (index === -1) {
        throw new Error('Mutation not found');
      }
      
      mutations[index] = {
        ...mutations[index],
        ...updates,
        updatedAt: new Date().toISOString()
      };
      
      localStorage.setItem(MUTATION_STORAGE_KEY, JSON.stringify(mutations));
      return mutations[index];
    } catch (error) {
      console.error('Error updating mutation:', error);
      throw new Error('Failed to update mutation record');
    }
  },

  // Delete a mutation
  deleteMutation: (id) => {
    try {
      const mutations = mutationTrackingService.getAllMutations();
      const filteredMutations = mutations.filter(m => m.id !== id);
      localStorage.setItem(MUTATION_STORAGE_KEY, JSON.stringify(filteredMutations));
      return true;
    } catch (error) {
      console.error('Error deleting mutation:', error);
      throw new Error('Failed to delete mutation record');
    }
  },

  // Get mutations by AWB/BL
  getMutationsByAWBBL: (awb, bl) => {
    try {
      const allMutations = mutationTrackingService.getAllMutations();
      return allMutations.filter(m => 
        (awb && m.awb === awb) || (bl && m.bl === bl)
      ).sort((a, b) => new Date(a.timestamp) - new Date(b.timestamp));
    } catch (error) {
      console.error('Error getting mutations by AWB/BL:', error);
      return [];
    }
  },

  // Calculate current stock for an item per AWB/BL
  calculateCurrentStock: (itemCode, awb, bl) => {
    try {
      const mutations = mutationTrackingService.getMutationsByAWBBL(awb, bl)
        .filter(m => m.itemCode === itemCode);
      
      let currentStock = 0;
      
      mutations.forEach(mutation => {
        switch (mutation.mutationType) {
          case MUTATION_TYPES.MASUK_WAREHOUSE:
            currentStock += mutation.quantity;
            break;
          case MUTATION_TYPES.MENUJU_EVENT:
            // Items going to event are still in stock but reserved
            break;
          case MUTATION_TYPES.RE_EXPORT:
          case MUTATION_TYPES.PENJUALAN_DALAM_NEGERI:
            currentStock -= mutation.quantity;
            break;
          case MUTATION_TYPES.TPPB_LAIN:
            // TPPB lain movements depend on specific context
            currentStock += mutation.quantity; // Default assumption
            break;
        }
      });
      
      return Math.max(0, currentStock);
    } catch (error) {
      console.error('Error calculating current stock:', error);
      return 0;
    }
  },

  // Get mutation summary statistics
  getMutationStats: (filters = {}) => {
    try {
      const mutations = mutationTrackingService.getAllMutations(filters);
      
      const stats = {
        totalMutations: mutations.length,
        masukWarehouseCount: mutations.filter(m => m.mutationType === MUTATION_TYPES.MASUK_WAREHOUSE).length,
        menujuEventCount: mutations.filter(m => m.mutationType === MUTATION_TYPES.MENUJU_EVENT).length,
        reExportCount: mutations.filter(m => m.mutationType === MUTATION_TYPES.RE_EXPORT).length,
        tppbLainCount: mutations.filter(m => m.mutationType === MUTATION_TYPES.TPPB_LAIN).length,
        penjualanDalamNegeriCount: mutations.filter(m => m.mutationType === MUTATION_TYPES.PENJUALAN_DALAM_NEGERI).length,
        conditionCounts: {
          baik: mutations.filter(m => m.condition === CONDITIONS.BAIK).length,
          rusak: mutations.filter(m => m.condition === CONDITIONS.RUSAK).length,
          habis_pakai: mutations.filter(m => m.condition === CONDITIONS.HABIS_PAKAI).length,
          penjualan_dn: mutations.filter(m => m.condition === CONDITIONS.PENJUALAN_DN).length
        },
        picActivity: {},
        documentsCount: mutations.reduce((sum, m) => sum + (m.documents?.length || 0), 0)
      };
      
      // Count PIC activity
      mutations.forEach(mutation => {
        const pic = mutation.pic;
        stats.picActivity[pic] = (stats.picActivity[pic] || 0) + 1;
      });
      
      return stats;
    } catch (error) {
      console.error('Error getting mutation stats:', error);
      return {
        totalMutations: 0,
        masukWarehouseCount: 0,
        menujuEventCount: 0,
        reExportCount: 0,
        tppbLainCount: 0,
        penjualanDalamNegeriCount: 0,
        conditionCounts: { baik: 0, rusak: 0, habis_pakai: 0, penjualan_dn: 0 },
        picActivity: {},
        documentsCount: 0
      };
    }
  },

  // Get recent mutations for dashboard
  getRecentMutations: (limit = 10) => {
    try {
      const mutations = mutationTrackingService.getAllMutations();
      return mutations
        .sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp))
        .slice(0, limit);
    } catch (error) {
      console.error('Error getting recent mutations:', error);
      return [];
    }
  },

  // Handle document upload for mutation
  addDocumentToMutation: (mutationId, document) => {
    try {
      const mutations = mutationTrackingService.getAllMutations();
      const index = mutations.findIndex(m => m.id === mutationId);
      
      if (index === -1) {
        throw new Error('Mutation not found');
      }
      
      const docWithId = {
        ...document,
        id: `DOC-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
        uploadDate: new Date().toISOString()
      };
      
      mutations[index].documents = mutations[index].documents || [];
      mutations[index].documents.push(docWithId);
      mutations[index].updatedAt = new Date().toISOString();
      
      localStorage.setItem(MUTATION_STORAGE_KEY, JSON.stringify(mutations));
      return docWithId;
    } catch (error) {
      console.error('Error adding document to mutation:', error);
      throw new Error('Failed to add document');
    }
  },

  // Remove document from mutation
  removeDocumentFromMutation: (mutationId, documentId) => {
    try {
      const mutations = mutationTrackingService.getAllMutations();
      const index = mutations.findIndex(m => m.id === mutationId);
      
      if (index === -1) {
        throw new Error('Mutation not found');
      }
      
      mutations[index].documents = (mutations[index].documents || [])
        .filter(doc => doc.id !== documentId);
      mutations[index].updatedAt = new Date().toISOString();
      
      localStorage.setItem(MUTATION_STORAGE_KEY, JSON.stringify(mutations));
      return true;
    } catch (error) {
      console.error('Error removing document from mutation:', error);
      throw new Error('Failed to remove document');
    }
  },

  // Get available PIC list
  getPICList: () => {
    try {
      const savedPICs = localStorage.getItem('bridgePICList');
      const customPICs = savedPICs ? JSON.parse(savedPICs) : [];
      
      // Combine default and custom PICs, removing duplicates
      const allPICs = [...DEFAULT_PIC_LIST];
      customPICs.forEach(pic => {
        if (!allPICs.includes(pic)) {
          allPICs.push(pic);
        }
      });
      
      return allPICs;
    } catch (error) {
      console.error('Error getting PIC list:', error);
      return DEFAULT_PIC_LIST;
    }
  },

  // Add custom PIC
  addPIC: (picName) => {
    try {
      const savedPICs = localStorage.getItem('bridgePICList');
      const customPICs = savedPICs ? JSON.parse(savedPICs) : [];
      
      if (!customPICs.includes(picName)) {
        customPICs.push(picName);
        localStorage.setItem('bridgePICList', JSON.stringify(customPICs));
      }
      
      return true;
    } catch (error) {
      console.error('Error adding PIC:', error);
      return false;
    }
  },

  // Create mutation with automatic dashboard notification
  createMutationWithDashboard: (mutationData, notifyDashboard = true) => {
    try {
      const mutation = mutationTrackingService.createMutation(mutationData);
      
      if (notifyDashboard) {
        // Trigger dashboard notification
        const event = new CustomEvent('mutationCreated', {
          detail: {
            mutation,
            timestamp: new Date().toISOString(),
            type: 'mutation_update'
          }
        });
        window.dispatchEvent(event);
      }
      
      return mutation;
    } catch (error) {
      console.error('Error creating mutation with dashboard notification:', error);
      throw error;
    }
  },

  // Handle document number and supporting documents
  createMutationWithDocuments: (mutationData, documents, documentNumber) => {
    try {
      const mutationWithDocs = {
        ...mutationData,
        documentNumber: documentNumber || '',
        documents: documents || [],
        hasSupportingDocuments: (documents && documents.length > 0)
      };
      
      return mutationTrackingService.createMutationWithDashboard(mutationWithDocs, true);
    } catch (error) {
      console.error('Error creating mutation with documents:', error);
      throw error;
    }
  },

  // Constants
  CONDITIONS,
  MUTATION_TYPES,
  DEFAULT_PIC_LIST
};

export default mutationTrackingService;