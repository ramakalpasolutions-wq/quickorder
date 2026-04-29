/**
 * Frontend API Client
 * Centralized HTTP client for all API calls from React components
 * Handles auth headers, error parsing, and response normalization
 */

// ─── Base Configuration ───────────────────────────────────────────────────────
const BASE_URL = process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000';

// ─── Core Fetch Wrapper ───────────────────────────────────────────────────────

/**
 * Core fetch function with error handling and auth
 * All API functions use this internally
 */
async function apiFetch(endpoint, options = {}) {
  const url = `${BASE_URL}${endpoint}`;

  const config = {
    headers: {
      'Content-Type': 'application/json',
      ...options.headers
    },
    credentials: 'include', // Send cookies with every request
    ...options
  };

  try {
    const response = await fetch(url, config);
    const data     = await response.json();

    // Return data regardless of status - let callers handle
    return {
      ok:     response.ok,
      status: response.status,
      data:   data.data,
      message: data.message,
      error:  data.error,
      meta:   data.meta,
      success: data.success
    };
  } catch (error) {
    // Network error or JSON parse error
    return {
      ok:      false,
      status:  0,
      data:    null,
      message: 'Network error. Please check your connection.',
      error:   error.message,
      success: false
    };
  }
}

// ─── HTTP Method Helpers ──────────────────────────────────────────────────────

export const api = {
  get: (endpoint, params = {}) => {
    const searchParams = new URLSearchParams(params).toString();
    const url = searchParams ? `${endpoint}?${searchParams}` : endpoint;
    return apiFetch(url, { method: 'GET' });
  },

  post: (endpoint, body = {}) =>
    apiFetch(endpoint, {
      method: 'POST',
      body:   JSON.stringify(body)
    }),

  put: (endpoint, body = {}) =>
    apiFetch(endpoint, {
      method: 'PUT',
      body:   JSON.stringify(body)
    }),

  patch: (endpoint, body = {}) =>
    apiFetch(endpoint, {
      method: 'PATCH',
      body:   JSON.stringify(body)
    }),

  delete: (endpoint) =>
    apiFetch(endpoint, { method: 'DELETE' })
};

// ─── Auth API ─────────────────────────────────────────────────────────────────
export const authAPI = {
  sendOTP:   (phone)           => api.post('/api/auth/send-otp',   { phone }),
  verifyOTP: (phone, otp)      => api.post('/api/auth/verify-otp', { phone, otp }),
  refresh:   ()                => api.post('/api/auth/refresh'),
  logout:    ()                => api.post('/api/auth/logout')
};

// ─── Users API ────────────────────────────────────────────────────────────────
export const usersAPI = {
  getMe:           ()             => api.get('/api/users/me'),
  updateProfile:   (data)         => api.put('/api/users/me', data),
  getAddresses:    (userId)       => api.get(`/api/users/${userId}/addresses`),
  addAddress:      (userId, addr) => api.post(`/api/users/${userId}/addresses`, addr),
  updateAddress:   (userId, addrId, addr) => api.put(`/api/users/${userId}/addresses`, { addrId, ...addr }),
  deleteAddress:   (userId, addrId)       => api.delete(`/api/users/${userId}/addresses?addrId=${addrId}`)
};

// ─── Stores API ───────────────────────────────────────────────────────────────
export const storesAPI = {
  getAll:      (params = {})     => api.get('/api/stores', params),
  getById:     (id)              => api.get(`/api/stores/${id}`),
  getProducts: (id, params = {}) => api.get(`/api/stores/${id}/products`, params),
  getOrders:   (id, params = {}) => api.get(`/api/stores/${id}/orders`, params),
  getEarnings: (id, params = {}) => api.get(`/api/stores/${id}/earnings`, params),
  create:      (data)            => api.post('/api/stores', data),
  update:      (id, data)        => api.put(`/api/stores/${id}`, data),
  delete:      (id)              => api.delete(`/api/stores/${id}`)
};

// ─── Products API ─────────────────────────────────────────────────────────────
export const productsAPI = {
  getAll:   (params = {}) => api.get('/api/products', params),
  getById:  (id)          => api.get(`/api/products/${id}`),
  create:   (data)        => api.post('/api/products', data),
  update:   (id, data)    => api.put(`/api/products/${id}`, data),
  delete:   (id)          => api.delete(`/api/products/${id}`)
};

// ─── Orders API ───────────────────────────────────────────────────────────────
export const ordersAPI = {
  getAll:       (params = {})  => api.get('/api/orders', params),
  getById:      (id)           => api.get(`/api/orders/${id}`),
  create:       (data)         => api.post('/api/orders', data),
  updateStatus: (id, status, reason) =>
    api.patch(`/api/orders/${id}/status`, { status, reason }),
  cancel:       (id, reason)   =>
    api.patch(`/api/orders/${id}/status`, { status: 'cancelled', reason }),
  rate:         (id, ratings)  => api.post(`/api/orders/${id}/rate`, ratings)
};

// ─── Cart API ─────────────────────────────────────────────────────────────────
export const cartAPI = {
  get:          ()           => api.get('/api/cart'),
  addItem:      (item)       => api.post('/api/cart', { action: 'add', item }),
  removeItem:   (productId)  => api.post('/api/cart', { action: 'remove', productId }),
  updateQty:    (productId, qty) => api.post('/api/cart', { action: 'update', productId, qty }),
  clear:        ()           => api.post('/api/cart', { action: 'clear' }),
  applyPromo:   (code)       => api.post('/api/cart', { action: 'promo', code }),
  removePromo:  ()           => api.post('/api/cart', { action: 'remove_promo' })
};

// ─── Payments API ─────────────────────────────────────────────────────────────
export const paymentsAPI = {
  createOrder: (data)                          => api.post('/api/payments/create-order', data),
  verify:      (razorpayData)                  => api.post('/api/payments/verify', razorpayData),
  refund:      (orderId, amount, reason)       => api.post('/api/payments/refund', { orderId, amount, reason })
};

// ─── Tracking API ─────────────────────────────────────────────────────────────
export const trackingAPI = {
  getTracking: (orderId) => api.get(`/api/tracking/${orderId}`)
};

// ─── Riders API ───────────────────────────────────────────────────────────────
export const ridersAPI = {
  getAll:          (params = {})  => api.get('/api/riders', params),
  getById:         (id)           => api.get(`/api/riders/${id}`),
  updateLocation:  (id, location) => api.patch(`/api/riders/${id}/location`, location),
  getEarnings:     (id, params)   => api.get(`/api/riders/${id}/earnings`, params),
  getScore:        (id)           => api.get(`/api/riders/${id}/score`),
  toggleOnline:    (id, isOnline) => api.patch(`/api/riders/${id}`, { isOnline }),
  assignOrder:     (data)         => api.post('/api/riders/assign', data)
};

// ─── Search API ───────────────────────────────────────────────────────────────
export const searchAPI = {
  search: (query, params = {}) => api.get('/api/search', { q: query, ...params })
};

// ─── Notifications API ────────────────────────────────────────────────────────
export const notificationsAPI = {
  getAll:   (params = {})   => api.get('/api/notifications', params),
  markRead: (id)            => api.patch('/api/notifications', { id }),
  markAllRead: ()           => api.patch('/api/notifications', { all: true }),
  delete:   (id)            => api.delete(`/api/notifications?id=${id}`)
};

// ─── Support Tickets API ──────────────────────────────────────────────────────
export const supportAPI = {
  getTickets:   (params = {})         => api.get('/api/support/tickets', params),
  getTicket:    (id)                  => api.get(`/api/support/tickets/${id}`),
  createTicket: (data)                => api.post('/api/support/tickets', data),
  updateTicket: (id, data)            => api.patch(`/api/support/tickets/${id}`, data),
  sendMessage:  (id, message)         => api.post(`/api/support/tickets/${id}/messages`, { message }),
  closeTicket:  (id)                  => api.patch(`/api/support/tickets/${id}`, { status: 'closed' })
};

// ─── Admin API ────────────────────────────────────────────────────────────────
export const adminAPI = {
  getDashboard: ()             => api.get('/api/admin/dashboard'),
  getUsers:     (params = {})  => api.get('/api/admin/users', params),
  getStores:    (params = {})  => api.get('/api/admin/stores', params),
  getRiders:    (params = {})  => api.get('/api/admin/riders', params),
  getOrders:    (params = {})  => api.get('/api/admin/orders', params),
  getAnalytics: (params = {})  => api.get('/api/admin/analytics', params),
  updateUser:   (id, data)     => api.patch(`/api/admin/users?id=${id}`, data),
  approveStore: (id)           => api.patch(`/api/admin/stores?id=${id}`, { action: 'approve' }),
  suspendStore: (id)           => api.patch(`/api/admin/stores?id=${id}`, { action: 'suspend' }),
  suspendRider: (id)           => api.patch(`/api/admin/riders?id=${id}`, { action: 'suspend' })
};

// ─── Regions API ─────────────────────────────────────────────────────────────
export const regionsAPI = {
  getAll:   (params = {}) => api.get('/api/regions', params),
  getById:  (id)          => api.get(`/api/regions/${id}`),
  create:   (data)        => api.post('/api/regions', data),
  update:   (id, data)    => api.put(`/api/regions/${id}`, data),
  delete:   (id)          => api.delete(`/api/regions/${id}`)
};

// ─── Upload API ───────────────────────────────────────────────────────────────
export const uploadAPI = {
  uploadImage: async (file, folder = 'general') => {
    const formData = new FormData();
    formData.append('file', file);
    formData.append('folder', folder);

    const response = await fetch(`${BASE_URL}/api/upload`, {
      method:      'POST',
      body:        formData,
      credentials: 'include'
      // Don't set Content-Type - browser sets it with boundary for FormData
    });

    const data = await response.json();
    return { ok: response.ok, ...data };
  }
};

// ─── Health Check ─────────────────────────────────────────────────────────────
export const healthAPI = {
  check: () => api.get('/api/health')
};

export default api;