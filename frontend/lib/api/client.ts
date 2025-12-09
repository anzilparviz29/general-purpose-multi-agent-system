/**
 * API Client Configuration
 * Centralized axios instance for API calls with proper error handling
 */

import axios, { AxiosInstance, AxiosError, InternalAxiosRequestConfig } from 'axios';

/**
 * Get API base URL from environment with fallback
 * In production, use the proxy route to avoid CORS issues
 */
const getApiBaseUrl = (): string => {
  // In production (deployed), use the proxy API route
  if (process.env.NODE_ENV === 'production' && typeof window !== 'undefined') {
    return '/api/proxy';
  }
  
  // In development or server-side, use direct backend URL
  return process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3001';
};

/**
 * Create axios instance with default configuration
 */
export const apiClient: AxiosInstance = axios.create({
  baseURL: getApiBaseUrl(),
  headers: {
    'Content-Type': 'application/json',
    Accept: 'application/json',
  },
  timeout: 30000, // 30 second timeout
});

/**
 * Request interceptor - Add authentication token if available
 */
apiClient.interceptors.request.use(
  (config: InternalAxiosRequestConfig) => {
    // Add auth token if available (from localStorage, cookies, etc.)
    const token = typeof window !== 'undefined' ? localStorage.getItem('auth_token') : null;
    if (token && config.headers) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => {
    return Promise.reject(error);
  }
);

/**
 * Response interceptor - Handle common errors
 */
apiClient.interceptors.response.use(
  (response) => {
    return response;
  },
  (error: AxiosError) => {
    // Handle network errors
    if (!error.response) {
      console.error('Network error:', error.message);
      return Promise.reject({
        message: 'Network error. Please check your connection.',
        status: 0,
      });
    }

    // Handle specific HTTP errors
    const status = error.response.status;
    const data = error.response.data as any;

    switch (status) {
      case 401:
        // Unauthorized - redirect to login or refresh token
        if (typeof window !== 'undefined') {
          console.error('Unauthorized access');
          // window.location.href = '/login';
        }
        break;
      case 403:
        console.error('Forbidden access');
        break;
      case 404:
        console.error('Resource not found');
        break;
      case 500:
        console.error('Server error');
        break;
      default:
        console.error(`API error ${status}:`, data);
    }

    return Promise.reject({
      message: data?.message || error.message || 'An error occurred',
      status,
      errors: data?.errors,
    });
  }
);

export default apiClient;
