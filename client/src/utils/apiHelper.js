/**
 * API Helper
 * Centralized authenticated API calls with JSON response handling
 */

/** fetch() with JSON headers and the JWT from localStorage. */
export const apiCall = async (endpoint, options = {}) => {
  const token = localStorage.getItem('token');

  const headers = {
    'Content-Type': 'application/json',
    ...options.headers,
  };

  if (token) {
    headers['Authorization'] = `Bearer ${token}`;
  }

  const response = await fetch(endpoint, { ...options, headers });
  return response;
};

/** Authenticated GET. */
export const apiGet = (endpoint) => apiCall(endpoint, { method: 'GET' });

/** Authenticated POST with a JSON body. */
export const apiPost = (endpoint, body) =>
  apiCall(endpoint, { method: 'POST', body: JSON.stringify(body) });

/** Authenticated PUT with a JSON body. */
export const apiPut = (endpoint, body) =>
  apiCall(endpoint, { method: 'PUT', body: JSON.stringify(body) });

/**
 * Fetch and parse JSON with content-type validation.
 * Returns { ok, status, data } on success or { ok, status, error } on failure.
 */
export const apiJson = async (endpoint, options = {}) => {
  const response = await apiCall(endpoint, options);

  const contentType = response.headers.get('content-type');
  if (!contentType || !contentType.includes('application/json')) {
    return { ok: false, status: response.status, error: 'Server error: Invalid response format' };
  }

  const data = await response.json();

  if (!response.ok) {
    return { ok: false, status: response.status, error: data.error || 'Request failed' };
  }

  return { ok: true, status: response.status, data };
};
