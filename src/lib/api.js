
import axios from 'axios';
import { supabase } from './supabase';

const DEFAULT_API = import.meta.env.DEV
  ? 'http://localhost:5000/api'
  : '/api';

const apiBase = (
  import.meta.env.VITE_API_BASE || DEFAULT_API
).replace(/\/+$/, '');

const api = axios.create({
  baseURL: apiBase,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Attach the current Supabase access token to every API request.
api.interceptors.request.use(
  async (config) => {
    const { data, error } = await supabase.auth.getSession();

    if (error) {
      console.error('Unable to retrieve Supabase session:', error.message);
      return Promise.reject(error);
    }

    const accessToken = data.session?.access_token;

    config.headers = config.headers || {};

    if (accessToken) {
      config.headers.Authorization = `Bearer ${accessToken}`;
    } else {
      delete config.headers.Authorization;
    }

    return config;
  },
  (error) => Promise.reject(error)
);

// Do not automatically sign out or redirect on API errors.
// A 401/403/503 should be handled by the page that made the request.
api.interceptors.response.use(
  (response) => response,
  (error) => {
    console.error('API request failed:', {
      message: error.message,
      status: error.response?.status,
      data: error.response?.data,
      url: error.config?.url,
    });

    return Promise.reject(error);
  }
);

export default api;
