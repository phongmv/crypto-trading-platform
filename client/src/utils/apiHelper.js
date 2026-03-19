/**
 * API Helper
 * Utility functions for making authenticated API calls
 */

export const apiCall = async (endpoint, options = {}) => {
  const token = localStorage.getItem('token');

  const headers = {
    'Content-Type': 'application/json',
    ...options.headers,
  };

  if (token) {
    headers['Authorization'] = `Bearer ${token}`;
  }

  const config = {
    ...options,
    headers,
  };

  const response = await fetch(endpoint, config);
  return response;
};

export const apiGet = async (endpoint) => {
  return apiCall(endpoint, { method: 'GET' });
};

export const apiPost = async (endpoint, body) => {
  return apiCall(endpoint, {
    method: 'POST',
    body: JSON.stringify(body),
  });
};

export const apiPut = async (endpoint, body) => {
  return apiCall(endpoint, {
    method: 'PUT',
    body: JSON.stringify(body),
  });
};

