/**
 * London's Imports - API Client
 * Axios instance with JWT token handling
 */
import axios from 'axios';
import { siteConfig } from '@/config/site';

const API_BASE_URL = siteConfig.apiUrl;

export const api = axios.create({
  baseURL: API_BASE_URL,
  withCredentials: true, // Send cookies with requests
  timeout: 15000, // 15 seconds standard client timeout
  headers: {
    'Content-Type': 'application/json',
  },
});

// Request interceptor: No need to attach Authorization header. Cookies are sent automatically with withCredentials: true.
api.interceptors.request.use((config) => {
  if (typeof window !== 'undefined') {
    // CRITICAL FIX: If data is FormData, let browser set Content-Type (multipart)
    if (config.data instanceof FormData) {
      delete config.headers['Content-Type'];
    }
  }
  return config;
});

// Handle token refresh on 401
let isRefreshing = false;
let refreshSubscribers: ((err?: unknown) => void)[] = [];

function subscribeTokenRefresh(cb: (err?: unknown) => void) {
  refreshSubscribers.push(cb);
}

function onRefreshed() {
  refreshSubscribers.forEach((cb) => cb());
  refreshSubscribers = [];
}

function onRefreshFailed(err: unknown) {
  refreshSubscribers.forEach((cb) => cb(err));
  refreshSubscribers = [];
}

api.interceptors.response.use(
  (response) => response,
  async (error) => {
    const originalRequest = error.config;

    const isAuthRequest = originalRequest?.url?.includes('/login/') || 
                          originalRequest?.url?.includes('/register/') || 
                          originalRequest?.url?.includes('/token/refresh/');

    if (error.response?.status === 401 && !originalRequest._retry && !isAuthRequest) {
      if (isRefreshing) {
        return new Promise((resolve, reject) => {
          subscribeTokenRefresh((err) => {
            if (err) {
              reject(err);
            } else {
              resolve(api(originalRequest));
            }
          });
        });
      }

      originalRequest._retry = true;
      isRefreshing = true;

      const isAgentRequest = originalRequest.url?.includes('/checkers/agent/');

      if (isAgentRequest) {
        try {
          // Attempt agent token refresh with 10s timeout
          await axios.post(`${API_BASE_URL}/checkers/agent/token/refresh/`, {}, { withCredentials: true, timeout: 10000 });
          
          onRefreshed();
          isRefreshing = false;

          return api(originalRequest);
        } catch (refreshError: unknown) {
          isRefreshing = false;
          onRefreshFailed(refreshError);
          
          // Agent refresh failed - Agent session is fully expired
          const err = refreshError as { response?: { status?: number } };
          const status = err.response?.status;
          
          if (err.response && (status === 400 || status === 401)) {
            const { useAgentAuthStore } = await import('@/stores/agentAuthStore');
            useAgentAuthStore.getState().logout();
            
            if (typeof window !== 'undefined' && !window.location.pathname.includes('/checker/agent/login')) {
              window.location.href = '/checker/agent/login?expired=true';
            }
          }
          return Promise.reject(refreshError);
        }
      } else {
        try {
          // Attempt customer token refresh with 15s timeout
          await axios.post(`${API_BASE_URL}/auth/token/refresh/`, {}, { withCredentials: true, timeout: 15000 });
          
          onRefreshed();
          isRefreshing = false;

          return api(originalRequest);
        } catch (refreshError: unknown) {
          isRefreshing = false;
          onRefreshFailed(refreshError);
          
          // Customer refresh failed - Customer session is fully expired
          const err = refreshError as { response?: { status?: number } };
          const status = err.response?.status;
          
          if (err.response && (status === 400 || status === 401)) {
            const { useAuthStore } = await import('@/stores/authStore');
            useAuthStore.getState().logout();
            
            if (typeof window !== 'undefined' && !window.location.pathname.includes('/login') && !window.location.pathname.includes('/checker/agent')) {
              window.location.href = '/login?expired=true';
            }
          }
          return Promise.reject(refreshError);
        }
      }
    }

    return Promise.reject(error);
  }
);

// API endpoints
export const authAPI = {
  register: (data: unknown) => api.post('/auth/register/', data),
  registerVendor: (data: unknown) => api.post('/auth/register/vendor/', data),
  registerPartner: (data: unknown) => api.post('/auth/register/partner/', data),
  login: (data: { username: string; password: string }) => api.post('/auth/login/', data),
  logout: () => api.post('/auth/logout/', {}), // No refresh token needed in body
  me: () => api.get('/auth/me/'),
  profile: () => api.get('/auth/profile/'),
  updateProfile: (data: unknown) => api.patch('/auth/profile/', data),
  changePassword: (data: unknown) => api.post('/auth/change-password/', data),
  registerAdmin: (data: unknown) => api.post('/auth/register/admin/', data),
  requestPasswordReset: (data: unknown) => api.post('/auth/password/reset/', data),
  confirmPasswordReset: (data: unknown) => api.post('/auth/password/reset/confirm/', data),
  googleLogin: (idToken: string) => api.post('/auth/google/', { id_token: idToken }),
  verifyEmail: (code: string) => api.post('/auth/verify-email/', { code }),
  resendOTP: () => api.post('/auth/resend-otp/', {}),
  updateBirthday: (dob: string) => api.patch('/auth/me/birthday/', { date_of_birth: dob }),
};

export const productsAPI = {
  list: (params?: unknown) => api.get('/products/', { params }),
  preview: (params?: unknown) => api.get('/products/preview/', { params }),
  categories: () => api.get('/products/categories/'),
  detail: (slug: string) => api.get(`/products/${slug}/`),
  getTrendingSearches: () => api.get('/products/trending/'),
  recordSearch: (query: string) => api.post('/products/record-search/', { query }),
  addReview: (slug: string, data: { rating: number; comment: string }) => 
    api.post(`/products/${slug}/reviews/`, data),
  deliveryPhotos: (params?: unknown) => api.get('/products/delivery-photos/', { params }),
  latestReviews: () => api.get('/products/reviews/latest/'),
};

export const ordersAPI = {
  cart: (params?: Record<string, unknown>) => 
    api.get('/orders/cart/', { 
      params,
      headers: {
        'Cache-Control': 'no-cache, no-store, must-revalidate',
        'Pragma': 'no-cache',
        'Expires': '0'
      }
    }),
  addToCart: (productId: string, quantity: number, selectedSize?: string, selectedColor?: string, variantId?: string) =>
    api.post('/orders/cart/', { product_id: productId, quantity, selected_size: selectedSize, selected_color: selectedColor, variant_id: variantId }),
  removeFromCart: (itemId: string) =>
    api.delete('/orders/cart/', { params: { item_id: itemId } }),
  clearCart: () =>
    api.delete('/orders/cart/', { params: { item_id: 'all' } }),
  updateCartItem: (itemId: string, quantity: number) =>
    api.patch('/orders/cart/', { item_id: itemId, quantity }),
  checkout: (data: unknown) => api.post('/orders/checkout/', data),
  list: () => api.get('/orders/'),
  detail: (orderNumber: string) => api.get(`/orders/${orderNumber}/`),
  track: (orderNumber: string) => api.get(`/orders/${orderNumber}/track/`),
  cancelOrder: (orderNumber: string, reason?: string) => 
    api.post(`/orders/${orderNumber}/cancel/`, { reason }),
  verifyPayment: (orderNumber: string) => 
    api.post(`/orders/${orderNumber}/verify-payment/`, {}),
  // Puts an unpaid order's items back in the cart (only if nothing was paid).
  restoreToCart: (orderNumber: string) =>
    api.post<{ restored: boolean; paid?: boolean; state: string }>(`/orders/${orderNumber}/restore-to-cart/`, {}),
  getPublicStats: () => api.get('/orders/stats/'),
};

export const paymentsAPI = {
  initiate: (orderNumber: string, payment_type: string, amount?: number) =>
    api.post('/payments/initiate/', { order_number: orderNumber, payment_type, amount }),
  initiateHubtel: (orderNumber: string, payment_type: string, amount?: number) =>
    api.post('/payments/hubtel/initiate/', { order_number: orderNumber, payment_type, amount }),
  verify: (data: string | object) =>
    api.post('/payments/verify/', typeof data === 'string' ? { reference: data } : data),
  hubtelVerify: (clientReference: string) =>
    api.get(`/payments/hubtel/verify/${clientReference}/`),
  syncManual: (orderNumber: string, reference: string) =>
    api.post('/payments/sync-manual/', { order_number: orderNumber, reference }),
  orderPayments: (orderNumber: string) => api.get(`/payments/order/${orderNumber}/`),
  reconcileHubtelScan: (data: { start_date?: string; end_date?: string; references?: string; dry_run?: boolean }) =>
    api.post('/payments/admin/reconcile-scan/', data),
};

export const vendorsAPI = {
  dashboard: () => api.get('/vendors/dashboard/'),
  getProfile: () => api.get('/vendors/profile/'),
  updateProfile: (data: unknown) => {
    const isFormData = data instanceof FormData;
    return api.patch('/vendors/profile/', data, {
      headers: isFormData ? { 'Content-Type': 'multipart/form-data' } : undefined
    });
  },
  payouts: () => api.get('/vendors/payouts/'),
  products: () => api.get('/products/vendor/products/'),
  createProduct: (data: unknown) => {
    const isFormData = data instanceof FormData;
    return api.post('/products/vendor/products/', data, {
      headers: isFormData ? { 'Content-Type': 'multipart/form-data' } : undefined
    });
  },
  getProduct: (id: string) => api.get(`/products/vendor/products/${id}/`),
  updateProduct: (id: string, data: unknown) => {
    const isFormData = data instanceof FormData;
    return api.patch(`/products/vendor/products/${id}/`, data, {
      headers: isFormData ? { 'Content-Type': 'multipart/form-data' } : undefined
    });
  },
  deleteProduct: (id: string) => api.delete(`/products/vendor/products/${id}/`),
  orders: () => api.get('/orders/vendor/orders/'),
  orderDetail: (orderNumber: string) => api.get(`/orders/vendor/orders/${orderNumber}/`),
  getBySlug: (slug: string) => api.get(`/vendors/${slug}/`),
};

// Admin dashboard API
export const adminAPI = {
  // Dashboard stats
  stats: () => api.get('/admin/stats/'),

  // Users management
  users: (params?: unknown) => api.get('/admin/users/', { params }),
  getUser: (id: string) => api.get(`/admin/users/${id}/`),
  updateUser: (id: string, data: unknown) => api.patch(`/admin/users/${id}/`, data),
  deleteUser: (id: string) => api.delete(`/admin/users/${id}/`),

  // Orders management  
  orders: (params?: unknown) => api.get('/admin/orders/', { params }),
  getOrder: (id: string) => api.get(`/admin/orders/${id}/`),
  updateOrder: (id: string, data: unknown) => api.patch(`/admin/orders/${id}/`, data),
  deleteOrder: (id: string) => api.delete(`/admin/orders/${id}/`),
  transferPayment: (id: string, data: { target_order_id: string; amount: number; reason?: string }) => 
    api.post(`/admin/orders/${id}/transfer-payment/`, data),
  recordOrderPayment: (id: string, data: { 
    amount: number; 
    payment_method?: string; 
    reference?: string; 
    notes?: string;
    notify_customer?: boolean;
  }) => api.post(`/admin/orders/${id}/record-payment/`, data),
  revertPayment: (id: string, data?: { reason?: string }) => 
    api.post(`/admin/orders/${id}/revert-payment/`, data || {}),
  sendInvoice: (id: string) => 
    api.post(`/admin/orders/${id}/send-invoice/`),
  revalidateOrdersPricing: (data: { apply?: boolean; from_date?: string; to_date?: string }) =>
    api.post('/admin/orders/revalidate-pricing/', data, { timeout: 120000 }),

  // Products management
  products: (params?: unknown) => api.get('/admin/products/', { params }),
  createProduct: (data: unknown) => api.post('/admin/products/', data),
  updateProduct: (id: string, data: unknown) => api.patch(`/admin/products/${id}/`, data),
  approveProduct: (id: string) => api.post(`/admin/products/${id}/approve/`),
  featureProduct: (id: string, featured: boolean) => api.post(`/admin/products/${id}/feature/`, { featured }),
  getProduct: (id: string) => api.get(`/admin/products/${id}/`),
  deleteProduct: (id: string) => api.delete(`/admin/products/${id}/`),
  bulkActivateProducts: (weeks: number = 3) => api.post('/admin/products/bulk-activate/', { weeks }),
  exportProductsExcel: () => api.get('/products/admin/bulk-update/export/', { responseType: 'blob' }),
  importProductsExcel: (data: FormData) => api.post('/products/admin/bulk-update/import/', data, {
    headers: { 'Content-Type': 'multipart/form-data' }
  }),

  // Analytics
  analytics: (params?: unknown) => api.get('/admin/analytics/', { params }),
  exportAnalytics: (params?: { period: string }) => 
    api.get('/admin/analytics/export/', { params, responseType: 'blob' }),

  // Vendors management
  vendors: (params?: unknown) => api.get('/admin/vendors/', { params }),
  getVendor: (id: string) => api.get(`/admin/vendors/${id}/`),
  verifyVendor: (id: string) => api.post(`/admin/vendors/${id}/verify/`),
  rejectVendor: (id: string) => api.post(`/admin/vendors/${id}/reject/`),

  // Settings
  settings: () => api.get('/admin/settings/'),
  updateSettings: (data: unknown) => api.patch('/admin/settings/', data),
  sendBroadcastEmail: (data: { subject: string; message: string; target?: string; emails?: string[] }) => 
    api.post('/admin/broadcast/', data),
  sendBroadcastSMS: (data: { message: string; target?: string; phones?: string[] }) => 
    api.post('/admin/broadcast/sms/', data),
  getAudienceContacts: (target: string, channel: 'sms' | 'email' = 'sms') => 
    api.get('/admin/broadcast/contacts/', { params: { target, channel } }),

  // Maintenance
  recalculateReservations: () => api.post('/auth/admin/recalculate-reservations/'),

  // Blog management
  blogPosts: (params?: unknown) => api.get('/admin/blog/', { params }),
  createBlogPost: (data: unknown) => api.post('/admin/blog/', data),
  getBlogPost: (id: string) => api.get(`/admin/blog/${id}/`),
  updateBlogPost: (id: string, data: unknown) => api.patch(`/admin/blog/${id}/`, data),
  deleteBlogPost: (id: string) => api.delete(`/admin/blog/${id}/`),
  publishBlogPost: (id: string) => api.post(`/admin/blog/${id}/publish/`),

  // Delivery Photos Gallery management
  deliveryPhotos: (params?: unknown) => api.get('/products/admin/delivery-photos/', { params }),
  createDeliveryPhoto: (data: unknown) => api.post('/products/admin/delivery-photos/', data),
  updateDeliveryPhoto: (id: string, data: unknown) => api.patch(`/products/admin/delivery-photos/${id}/`, data),
  deleteDeliveryPhoto: (id: string) => api.delete(`/products/admin/delivery-photos/${id}/`),

  // Voucher Sales & Inventory Analytics
  checkerAnalytics: (params?: Record<string, unknown>) => api.get('/checkers/admin/analytics/', { params }),
  checkerAgentPayouts: (params?: { status?: string }) => api.get('/checkers/admin/payouts/', { params }),
  checkerMarkPayoutPaid: (payoutId: string) => api.post(`/checkers/admin/payouts/${payoutId}/mark-paid/`),
  checkerAgentsList: () => api.get('/checkers/admin/agents/'),
  checkerDirectPayout: (data: { agent_id: string; amount: number; notes?: string }) =>
    api.post('/checkers/admin/direct-payout/', data),

  // USSD & Payment Reconcile
  getUSSDClaims: () => api.get('/payments/admin/ussd-claims/'),
  resolveUSSDClaim: (data: { claim_id: string; action: 'approve' | 'reject'; amount?: number; notes?: string }) =>
    api.post('/payments/admin/ussd-claims/', data),
  forceSyncPayment: (data: { order_number: string; reference: string }) =>
    api.post('/payments/sync-manual/', data),
};

// Public Blog API
export const blogAPI = {
  list: (params?: { category?: string; featured?: string }) => api.get('/blog/', { params }),
  detail: (slug: string) => api.get(`/blog/${slug}/`),
};

// Checkers API
export const checkersAPI = {
  getPricing: (agentSlug?: string) => api.get('/checkers/pricing/', {
    params: agentSlug ? { agent_slug: agentSlug } : undefined,
    headers: {
      'Cache-Control': 'no-cache, no-store, must-revalidate',
      'Pragma': 'no-cache',
      'Expires': '0'
    }
  }),
  initiate: (email: string, checker_type: string, quantity: number, agentSlug?: string) =>
    api.post('/checkers/initiate/', { email, checker_type, quantity, agent_slug: agentSlug }),
  verify: (clientRef: string) => api.get(`/checkers/verify/${clientRef}/`),
  retrieve: (email: string) => api.get('/checkers/retrieve/', {
    params: { email },
    headers: {
      'Cache-Control': 'no-cache, no-store, must-revalidate',
      'Pragma': 'no-cache',
      'Expires': '0'
    }
  }),
  sendRetrieveOtp: (email: string) => api.post('/checkers/retrieve/send-otp/', { email }),
  verifyRetrieveOtp: (email: string, otp: string) => api.post('/checkers/retrieve/verify-otp/', { email, otp }),
  
  // Reseller Agent Portal Endpoints
  agentRegister: (data: any) => api.post('/checkers/agent/register/', data),
  agentLogin: (data: any) => api.post('/checkers/agent/login/', data),
  agentLogout: () => api.post('/checkers/agent/logout/', {}),
  agentProfile: () => api.get('/checkers/agent/profile/'),
  agentUpdateProfile: (data: any) => api.put('/checkers/agent/profile/', data),
  agentPricing: () => api.get('/checkers/agent/pricing/'),
  agentUpdatePricing: (pricings: any) => api.put('/checkers/agent/pricing/', { pricings }),
  agentLedger: (page = 1) => api.get('/checkers/agent/ledger/', { params: { page } }),
  agentPayouts: () => api.get('/checkers/agent/payouts/'),
  agentRequestPayout: (data: { amount: number; momo_network?: string; momo_number?: string }) =>
    api.post('/checkers/agent/payouts/', data),
  agentDashboard: () => api.get('/checkers/agent/dashboard/'),
  agentPublicStore: (slug: string) => api.get(`/checkers/store/${slug}/`),
  agentRequestPasswordReset: (data: { email: string }) =>
    api.post('/checkers/agent/password/reset/', data),
  agentConfirmPasswordReset: (data: { uid: string; token: string; password: string }) =>
    api.post('/checkers/agent/password/reset/confirm/', data),
};

// FCM Push Notifications & Device Management (Android TWA / PWA)
export const deviceAPI = {
  register: (data: { fcm_token: string; platform?: 'android' | 'ios' | 'web'; device_name?: string }) =>
    api.post('/users/devices/register/', data),
  unregister: (fcm_token: string) =>
    api.delete('/users/devices/unregister/', { data: { fcm_token } }),
  testPush: () =>
    api.post('/users/devices/test-push/', {}),
};

export default api;

