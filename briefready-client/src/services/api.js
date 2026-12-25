import axios from 'axios';

// Create axios instance with base URL (proxied to backend in dev via vite.config.js)
const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || '/api',
  timeout: 60000,
});

api.interceptors.response.use(
  (response) => response.data,
  (error) => {
    if (error.response) {
      const serverMessage = error.response.data?.error || error.response.data?.message;
      return Promise.reject(new Error(serverMessage || 'API request failed'));
    } else if (error.request) {
      return Promise.reject(
        new Error('No response from server. Please check that the backend is running.')
      );
    }
    return Promise.reject(new Error(error.message || 'Request setup error'));
  }
);

export const analysisService = {
  // Initial analysis (auto-persists project & v1 original brief on backend)
  analyze: (requestText, projectType) =>
    api.post('/analyze', { requestText, projectType }),

  // Sample requests
  getSampleRequests: () => api.get('/samples'),

  // Health check
  checkHealth: () => api.get('/health'),

  // Persistent Project History & Revisions
  listProjects: () => api.get('/projects'),
  getProject: (id) => api.get(`/projects/${id}`),
  updateProject: (id, payload) => api.patch(`/projects/${id}`, payload),
  deleteProject: (id) => api.delete(`/projects/${id}`),

  saveRevision: (id, payload) => api.post(`/projects/${id}/revisions`, payload),
  restoreRevision: (id, version) => api.post(`/projects/${id}/revisions/${version}/restore`),

  // Multi-turn clarification loop
  submitReply: (id, replyText) => api.post(`/projects/${id}/reply`, { replyText }),

  // Clarification workflow actions
  regenerateQuestions: (id, excludeQuestions = []) =>
    api.post(`/projects/${id}/questions/regenerate`, { excludeQuestions }),
  generateMessage: (id, { tone, format, questions }) =>
    api.post(`/projects/${id}/messages/generate`, { tone, format, questions }),
};

export default api;
