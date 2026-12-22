import axios from 'axios';

// Create axios instance with base URL (proxied to backend in dev via vite.config.js)
const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || '/api',
  timeout: 60000,
});

// Add request interceptor for debugging
api.interceptors.request.use((config) => {
  // console.log('API Request:', config.method?.toUpperCase(), config.url);
  return config;
}, (error) => {
  return Promise.reject(error);
});

// Add response interceptor for error handling
api.interceptors.response.use((response) => {
  return response.data;
}, (error) => {
  if (error.response) {
    // Server responded with error status
    const serverMessage = error.response.data?.error || error.response.data?.message;
    return Promise.reject(new Error(serverMessage || 'API request failed'));
  } else if (error.request) {
    // No response received
    return Promise.reject(new Error('No response from server. Please check that the backend is running on port 5000.'));
  } else {
    // Something else caused the error
    return Promise.reject(new Error(error.message || 'Request setup error'));
  }
});

export const analysisService = {
  // Analyze a client request
  analyze: async (requestText, projectType) => {
    const response = await api.post('/analyze', {
      requestText,
      projectType,
    });
    return response;
  },

  // Get sample requests
  getSampleRequests: async () => {
    const response = await api.get('/samples');
    return response;
  },

  // Check health
  checkHealth: async () => {
    const response = await api.get('/health');
    return response;
  },
};

export default api;