import axios from 'axios';

const API_BASE_URL = import.meta.env.VITE_API_URL || '/api';

export const TOKEN_STORAGE_KEY = 'perkpost_token';

const api = axios.create({
  baseURL: API_BASE_URL,
  timeout: 25000,
});

// Attach Bearer JWT automatically when present
api.interceptors.request.use((config) => {
  const token = localStorage.getItem(TOKEN_STORAGE_KEY);
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

/**
 * Extract a clean user-facing error message from an Axios error.
 */
export function getApiErrorMessage(error, fallback = 'Something went wrong. Please try again.') {
  if (error?.response?.data?.message) {
    return error.response.data.message;
  }
  if (error?.message === 'Network Error') {
    return 'Unable to reach the server. Please check if the backend is running.';
  }
  return error?.message || fallback;
}

export default api;
