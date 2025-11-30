/**
 * Bridge Component Styling Constants
 * Provides consistent styling across all Bridge modules
 */

export const BRIDGE_COLORS = {
  PRIMARY: '#1976d2',        // Sidebar blue color (Material-UI)
  TEXT_PRIMARY: 'rgb(0, 0, 0, 0.87)',
  TEXT_SECONDARY: 'rgb(0, 0, 0, 0.6)',
  BORDER: '2px solid #1976d2',
  BOX_SHADOW: '0 1px 3px rgba(0,0,0,0.08)'
};

export const BRIDGE_TYPOGRAPHY = {
  HEADER: {
    variant: 'h5',
    sx: { 
      fontWeight: '700', 
      color: BRIDGE_COLORS.PRIMARY, 
      mb: 0.5, 
      fontSize: '1.5rem', 
      fontFamily: 'Roboto, sans-serif' 
    }
  },
  SUBTITLE: {
    variant: 'body2',
    sx: { 
      color: BRIDGE_COLORS.TEXT_SECONDARY, 
      fontFamily: 'Roboto, sans-serif' 
    }
  },
  TABLE_HEADER: {
    color: 'white',
    fontWeight: 'bold',
    fontSize: '0.85rem',
    fontFamily: 'Roboto, sans-serif'
  },
  BODY_DEFAULT: {
    fontFamily: 'Roboto, sans-serif'
  }
};

export const BRIDGE_STYLES = {
  HEADER_CONTAINER: {
    mb: 3, 
    pb: 2, 
    borderBottom: BRIDGE_COLORS.BORDER
  },
  TABLE_PAPER: {
    mb: 3, 
    boxShadow: BRIDGE_COLORS.BOX_SHADOW
  },
  TABLE_HEAD_ROW: {
    backgroundColor: BRIDGE_COLORS.PRIMARY
  },
  TABLE_CELL_HEADER: {
    color: 'white',
    fontWeight: 'bold',
    fontSize: '0.85rem',
    fontFamily: 'Roboto, sans-serif'
  },
  TABLE_ROW_DENSE: {
    py: 1
  },
  BUTTON_PRIMARY: {
    backgroundColor: BRIDGE_COLORS.PRIMARY
  }
};

// Helper function to create header container
export const createHeaderContainer = () => BRIDGE_STYLES.HEADER_CONTAINER;

// Helper function to create table header cell
export const createTableHeaderCell = () => BRIDGE_STYLES.TABLE_CELL_HEADER;
