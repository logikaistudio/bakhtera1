/**
 * Comprehensive Error Boundary System for Indonesian E-commerce Order Management
 * Prevents runtime component failures and provides graceful error handling
 */

import React, { Component, ReactNode } from 'react';
import {
  Box,
  Typography,
  Button,
  Card,
  CardContent,
  Alert,
  Collapse,
  IconButton
} from '@mui/material';
import {
  Error as ErrorIcon,
  Refresh as RefreshIcon,
  ExpandMore as ExpandMoreIcon,
  BugReport as BugReportIcon,
  Home as HomeIcon
} from '@mui/icons-material';
import { AppError } from '../types';

// Error Boundary Props Interface
interface ErrorBoundaryProps {
  children: ReactNode;
  fallback?: ReactNode;
  onError?: (error: Error, errorInfo: any) => void;
  level?: 'page' | 'component' | 'section';
  showDetails?: boolean;
  enableRetry?: boolean;
}

// Error Boundary State Interface
interface ErrorBoundaryState {
  hasError: boolean;
  error: Error | null;
  errorInfo: any | null;
  errorId: string;
  showDetails: boolean;
  retryCount: number;
}

// Custom Error Class for Application Errors
export class ApplicationError extends Error {
  public readonly code: string;
  public readonly details?: string;
  public readonly field?: string;
  public readonly timestamp: string;
  public readonly userId?: string;
  public readonly stackTrace?: string;

  constructor(error: AppError) {
    super(error.message);
    this.name = 'ApplicationError';
    this.code = error.code;
    this.details = error.details;
    this.field = error.field;
    this.timestamp = error.timestamp;
    this.userId = error.userId;
    this.stackTrace = new Error().stack;
  }
}

// Error Boundary Component
export class ErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
  private readonly maxRetries = 3;

  constructor(props: ErrorBoundaryProps) {
    super(props);
    this.state = {
      hasError: false,
      error: null,
      errorInfo: null,
      errorId: '',
      showDetails: false,
      retryCount: 0
    };
  }

  static getDerivedStateFromError(error: Error): Partial<ErrorBoundaryState> {
    return {
      hasError: true,
      error,
      errorId: `error_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
      showDetails: false,
      retryCount: 0
    };
  }

  componentDidCatch(error: Error, errorInfo: any) {
    // Log error for monitoring
    this.logError(error, errorInfo);

    // Call custom error handler if provided
    if (this.props.onError) {
      this.props.onError(error, errorInfo);
    }

    this.setState({
      errorInfo
    });
  }

  private logError(error: Error, errorInfo: any) {
    const errorLog = {
      errorId: this.state.errorId,
      message: error.message,
      stack: error.stack,
      componentStack: errorInfo.componentStack,
      timestamp: new Date().toISOString(),
      userAgent: navigator.userAgent,
      url: window.location.href,
      level: this.props.level || 'component'
    };

    // In production, this would send to error monitoring service
    console.error('🚨 Error Boundary Caught Error:', errorLog);

    // Store error in localStorage for debugging (development only)
    if (process.env.NODE_ENV === 'development') {
      const errors = JSON.parse(localStorage.getItem('errorLogs') || '[]');
      errors.push(errorLog);
      // Keep only last 50 errors
      if (errors.length > 50) errors.shift();
      localStorage.setItem('errorLogs', JSON.stringify(errors));
    }
  }

  private handleRetry = () => {
    if (this.state.retryCount < this.maxRetries) {
      this.setState(prevState => ({
        hasError: false,
        error: null,
        errorInfo: null,
        retryCount: prevState.retryCount + 1
      }));
    }
  };

  private handleReload = () => {
    window.location.reload();
  };

  private handleGoHome = () => {
    window.location.href = '/';
  };

  private toggleDetails = () => {
    this.setState(prevState => ({
      showDetails: !prevState.showDetails
    }));
  };

  render() {
    if (this.state.hasError) {
      // Custom fallback UI
      if (this.props.fallback) {
        return this.props.fallback;
      }

      // Default error UI based on level
      return this.renderErrorUI();
    }

    return this.props.children;
  }

  private renderErrorUI() {
    const { level = 'component' } = this.props;
    const { error, errorInfo, errorId, showDetails, retryCount } = this.state;

    const canRetry = retryCount < this.maxRetries;

    // Page-level error (full page error)
    if (level === 'page') {
      return (
        <Box
          sx={{
            minHeight: '100vh',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            backgroundColor: '#f5f5f5',
            padding: 3
          }}
        >
          <Card sx={{ maxWidth: 600, width: '100%' }}>
            <CardContent sx={{ textAlign: 'center', py: 4 }}>
              <ErrorIcon sx={{ fontSize: 64, color: 'error.main', mb: 2 }} />
              <Typography variant="h4" gutterBottom>
                Oops! Something went wrong
              </Typography>
              <Typography variant="body1" color="text.secondary" sx={{ mb: 3 }}>
                We encountered an unexpected error. Our team has been notified and is working to fix it.
              </Typography>
              
              <Box sx={{ mb: 3 }}>
                <Typography variant="caption" color="text.secondary">
                  Error ID: {errorId}
                </Typography>
              </Box>

              <Box sx={{ display: 'flex', gap: 2, justifyContent: 'center', flexWrap: 'wrap' }}>
                <Button
                  variant="contained"
                  startIcon={<RefreshIcon />}
                  onClick={this.handleRetry}
                  disabled={!canRetry}
                >
                  {canRetry ? `Try Again (${this.maxRetries - retryCount} left)` : 'Max Retries Reached'}
                </Button>
                <Button
                  variant="outlined"
                  startIcon={<HomeIcon />}
                  onClick={this.handleGoHome}
                >
                  Go Home
                </Button>
                <Button
                  variant="outlined"
                  onClick={this.handleReload}
                >
                  Reload Page
                </Button>
              </Box>

              <Collapse in={showDetails} sx={{ mt: 3 }}>
                {this.renderErrorDetails()}
              </Collapse>

              <Button
                size="small"
                onClick={this.toggleDetails}
                sx={{ mt: 2 }}
              >
                <ExpandMoreIcon
                  sx={{
                    mr: 1,
                    transition: 'transform 0.2s',
                    transform: showDetails ? 'rotate(180deg)' : 'rotate(0deg)'
                  }}
                />
                {showDetails ? 'Hide' : 'Show'} Error Details
              </Button>
            </CardContent>
          </Card>
        </Box>
      );
    }

    // Component-level error (inline error)
    return (
      <Alert
        severity="error"
        action={
          <Box sx={{ display: 'flex', gap: 1 }}>
            {canRetry && (
              <IconButton
                color="inherit"
                size="small"
                onClick={this.handleRetry}
                title="Retry"
              >
                <RefreshIcon />
              </IconButton>
            )}
            <IconButton
              color="inherit"
              size="small"
              onClick={this.toggleDetails}
              title="Show Details"
            >
              <BugReportIcon />
            </IconButton>
          </Box>
        }
        sx={{ m: 1 }}
      >
        <Typography variant="body2">
          Component error occurred. Please try again or contact support if the problem persists.
        </Typography>
        
        <Collapse in={showDetails}>
          {this.renderErrorDetails()}
        </Collapse>
      </Alert>
    );
  }

  private renderErrorDetails() {
    const { error, errorInfo, errorId } = this.state;

    return (
      <Box sx={{ mt: 2, p: 2, bgcolor: 'grey.100', borderRadius: 1 }}>
        <Typography variant="subtitle2" gutterBottom>
          Error Details (Development Only)
        </Typography>
        
        <Typography variant="body2" sx={{ mb: 1 }}>
          <strong>Error ID:</strong> {errorId}
        </Typography>
        
        <Typography variant="body2" sx={{ mb: 1 }}>
          <strong>Message:</strong> {error?.message}
        </Typography>
        
        {error?.stack && (
          <Typography variant="body2" sx={{ mb: 1 }}>
            <strong>Stack Trace:</strong>
            <pre style={{ 
              margin: 0, 
              padding: '8px', 
              backgroundColor: '#f0f0f0', 
              borderRadius: '4px',
              fontSize: '12px',
              overflow: 'auto'
            }}>
              {error.stack}
            </pre>
          </Typography>
        )}
        
        {errorInfo?.componentStack && (
          <Typography variant="body2">
            <strong>Component Stack:</strong>
            <pre style={{ 
              margin: 0, 
              padding: '8px', 
              backgroundColor: '#f0f0f0', 
              borderRadius: '4px',
              fontSize: '12px',
              overflow: 'auto'
            }}>
              {errorInfo.componentStack}
            </pre>
          </Typography>
        )}
      </Box>
    );
  }
}

// Higher-order component for wrapping components with error boundaries
export function withErrorBoundary<P extends object>(
  Component: React.ComponentType<P>,
  errorBoundaryProps?: Omit<ErrorBoundaryProps, 'children'>
) {
  const WrappedComponent = (props: P) => (
    <ErrorBoundary {...errorBoundaryProps}>
      <Component {...props} />
    </ErrorBoundary>
  );

  WrappedComponent.displayName = `withErrorBoundary(${Component.displayName || Component.name})`;

  return WrappedComponent;
}

// Hook for error handling in functional components
export function useErrorHandler() {
  return (error: Error | AppError, context?: string) => {
    const errorLog = {
      message: error.message,
      stack: error.stack,
      context,
      timestamp: new Date().toISOString(),
      url: window.location.href,
      userAgent: navigator.userAgent
    };

    console.error('🚨 Application Error:', errorLog);

    // In production, send to error monitoring service
    if (process.env.NODE_ENV === 'production') {
      // Example: Sentry, LogRocket, etc.
      // errorMonitoring.captureException(error, { extra: errorLog });
    }
  };
}

// Error boundary for specific async operations
export function createAsyncErrorHandler<T extends any[]>(
  handler: (...args: T) => Promise<any>,
  errorMessage?: string
) {
  return async (...args: T) => {
    try {
      return await handler(...args);
    } catch (error) {
      const errorObj = error instanceof Error 
        ? error 
        : new Error(errorMessage || 'An unexpected error occurred');
      
      console.error('🚨 Async Operation Error:', {
        error: errorObj.message,
        stack: errorObj.stack,
        args,
        timestamp: new Date().toISOString()
      });

      throw errorObj;
    }
  };
}

// Export the enhanced error boundary for use throughout the application
export default ErrorBoundary;