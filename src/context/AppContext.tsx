import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import {
  User,
  UserRole,
  CartItem,
  Product,
  CurrencyCode,
  Order,
  Review,
  SupportTicket,
  SellerProfile,
  PortalType,
  Voucher,
  ProductQA,
  NotificationItem,
  AuditLog,
  SavedAddress
} from '../types';
import {
  SEED_PRODUCTS,
  SEED_ORDERS,
  SEED_REVIEWS,
  SEED_TICKETS,
  SEED_SELLERS,
  SEED_USERS
} from '../data/seedData';

export interface ImpersonationState {
  isImpersonating: boolean;
  impersonatedBy?: string;
  originalUserId?: string;
  reason?: string;
}

export interface AuthModalOptions {
  tab?: 'login' | 'register';
  reason?: string;
  onSuccess?: () => void;
}

interface AppContextType {
  // Authentication & Session
  authToken: string | null;
  currentUser: User | null;
  isAuthenticated: boolean;
  impersonation: ImpersonationState;
  authModalOpen: boolean;
  authModalTab: 'login' | 'register';
  authModalReason?: string;
  authModalOnSuccess?: () => void;
  openAuthModal: (options?: AuthModalOptions) => void;
  closeAuthModal: () => void;
  login: (email: string, password: string) => Promise<{ success: boolean; error?: string }>;
  register: (data: {
    name: string;
    email: string;
    password: string;
    phone?: string;
    role?: UserRole;
    sellerDetails?: any;
  }) => Promise<{ success: boolean; error?: string }>;
  logout: () => void;
  impersonateUser: (targetUserId: string, reason: string) => Promise<{ success: boolean; error?: string }>;
  exitImpersonation: () => Promise<void>;

  // Real-time Database Status
  isRealTimeConnected: boolean;
  lastRealTimeEvent: string | null;
  resetDatabase: () => Promise<void>;

  // Portal & Role
  portal: PortalType;
  setPortal: (portal: PortalType) => void;

  // Currency & Formatting
  currency: CurrencyCode;
  setCurrency: (curr: CurrencyCode) => void;
  formatPrice: (amountPKR: number) => string;

  // Dynamic Products
  products: Product[];
  addProduct: (newProd: Partial<Product>) => Promise<Product>;
  updateProduct: (id: string, updates: Partial<Product>) => Promise<Product>;
  deleteProduct: (id: string) => Promise<boolean>;
  setProductStatus: (id: string, status: Product['status'], notes?: string) => Promise<Product>;

  // Dynamic Orders
  orders: Order[];
  createOrder: (orderData: Partial<Order>) => Promise<Order>;
  updateOrderStatus: (orderId: string, status: Order['status'], shipmentInfo?: any) => Promise<Order>;
  updateOrderTracking: (orderId: string, payload: { trackingNumber: string; carrierName?: string; status?: Order['status']; notes?: string }) => Promise<Order>;
  verifyOrderPayment: (orderId: string, payload: { paymentStatus: Order['paymentStatus']; transactionId?: string; notes?: string }) => Promise<Order>;
  cancelOrder: (orderId: string) => Promise<Order>;

  // Dynamic Sellers
  sellers: SellerProfile[];
  applySeller: (sellerData: Partial<SellerProfile>) => Promise<SellerProfile>;
  updateSellerStatus: (sellerId: string, status: SellerProfile['status'], commission?: number, notes?: string) => Promise<SellerProfile>;
  requestSellerPayout: (amountPKR: number, bankAccount?: any) => Promise<any>;

  // Dynamic Reviews & Q&A
  reviews: Review[];
  addReview: (review: Omit<Review, 'id' | 'createdAt'>) => Promise<Review>;
  replyToReview: (reviewId: string, replyText: string) => Promise<Review>;
  qas: ProductQA[];
  askQuestion: (productId: string, question: string) => Promise<ProductQA>;
  answerQuestion: (qaId: string, answer: string) => Promise<ProductQA>;

  // Dynamic Support Tickets
  tickets: SupportTicket[];
  createTicket: (ticket: Partial<SupportTicket>) => Promise<SupportTicket>;
  replyTicket: (ticketId: string, text: string, status?: SupportTicket['status']) => Promise<SupportTicket>;

  // Notifications
  notifications: NotificationItem[];
  markNotificationRead: (id: string) => Promise<void>;
  markAllNotificationsRead: () => Promise<void>;

  // Vouchers & Promotions
  vouchers: Voucher[];
  appliedVoucher: Voucher | null;
  applyVoucher: (code: string) => { success: boolean; message: string };
  removeVoucher: () => void;
  calculateDiscount: (subtotal: number) => number;

  // Delivery Location
  deliveryCity: string;
  setDeliveryCity: (city: string) => void;
  deliveryDaysEstimate: string;

  // Search & Navigation
  searchQuery: string;
  setSearchQuery: (q: string) => void;
  searchCategory: string;
  setSearchCategory: (cat: string) => void;

  // Cart, Wishlist & Saved Addresses
  cart: CartItem[];
  addToCart: (product: Product, quantity?: number, openDrawer?: boolean) => void;
  removeFromCart: (productId: string) => void;
  updateCartQuantity: (productId: string, quantity: number) => void;
  clearCart: () => void;
  cartCount: number;
  cartSubtotalPKR: number;
  wishlist: string[];
  toggleWishlist: (productId: string) => void;
  isWishlisted: (productId: string) => boolean;
  isCartOpen: boolean;
  setIsCartOpen: (open: boolean) => void;
  savedAddresses: SavedAddress[];
  addSavedAddress: (addr: Omit<SavedAddress, 'id'>) => SavedAddress;
  deleteSavedAddress: (id: string) => void;
  setDefaultAddress: (id: string) => void;

  // Flash Sale Timer
  flashSaleEndsAt: Date;

  // Toast Notifications
  toastMessage: string | null;
  showToast: (msg: string) => void;

  // Refresh helper
  refreshData: () => Promise<void>;
}

const CURRENCY_SYMBOLS: Record<CurrencyCode, string> = {
  PKR: 'Rs.',
  USD: '$',
  AED: 'AED ',
  SAR: 'SAR ',
  GBP: '£',
  EUR: '€',
  CAD: 'CA$'
};

const CURRENCY_CONVERSION: Record<CurrencyCode, number> = {
  PKR: 1,
  USD: 0.0036,
  AED: 0.0132,
  SAR: 0.0135,
  GBP: 0.0028,
  EUR: 0.0033,
  CAD: 0.0049
};

const INITIAL_VOUCHERS: Voucher[] = [
  {
    code: 'KARAKORAM10',
    discountType: 'PERCENT',
    discountValue: 10,
    minSpendPKR: 2500,
    description: '10% OFF on authentic dry fruits & pure Salajeet',
    expiresAt: '2026-12-31'
  },
  {
    code: 'HUNZAGOLD',
    discountType: 'FIXED',
    discountValue: 500,
    minSpendPKR: 4000,
    description: 'Flat Rs. 500 OFF on orders above Rs. 4,000',
    expiresAt: '2026-12-31'
  },
  {
    code: 'FREESHIP',
    discountType: 'FREE_SHIPPING',
    discountValue: 350,
    minSpendPKR: 3000,
    description: 'Free TCS Air Express Shipping on orders above Rs. 3,000',
    expiresAt: '2026-12-31',
    isFlashDeal: true
  }
];

const AppContext = createContext<AppContextType | undefined>(undefined);

export const AppProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  // Authentication & Impersonation
  const [authToken, setAuthToken] = useState<string | null>(() => localStorage.getItem('ko_auth_token'));
  const [currentUser, setCurrentUser] = useState<User | null>(() => {
    const saved = localStorage.getItem('ko_user');
    return saved ? JSON.parse(saved) : null;
  });
  const [impersonation, setImpersonation] = useState<ImpersonationState>(() => {
    const saved = localStorage.getItem('ko_impersonation');
    return saved ? JSON.parse(saved) : { isImpersonating: false };
  });

  // Real-time connection
  const [isRealTimeConnected, setIsRealTimeConnected] = useState(false);
  const [lastRealTimeEvent, setLastRealTimeEvent] = useState<string | null>(null);

  // Portal & Currency
  const [portal, setPortal] = useState<PortalType>('customer');
  const [currency, setCurrency] = useState<CurrencyCode>('PKR');

  // Database State Collections
  const [products, setProducts] = useState<Product[]>(SEED_PRODUCTS);
  const [orders, setOrders] = useState<Order[]>(() => {
    try {
      const guestSaved = localStorage.getItem('ko_guest_orders');
      const guestOrders: Order[] = guestSaved ? JSON.parse(guestSaved) : [];
      return guestOrders.length > 0 ? [...guestOrders, ...SEED_ORDERS] : SEED_ORDERS;
    } catch {
      return SEED_ORDERS;
    }
  });
  const [sellers, setSellers] = useState<SellerProfile[]>(SEED_SELLERS);
  const [reviews, setReviews] = useState<Review[]>(SEED_REVIEWS);
  const [qas, setQas] = useState<ProductQA[]>([]);
  const [tickets, setTickets] = useState<SupportTicket[]>(SEED_TICKETS);
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);

  // Cart, Wishlist & Saved Addresses
  const [cart, setCart] = useState<CartItem[]>(() => {
    const saved = localStorage.getItem('ko_cart');
    return saved ? JSON.parse(saved) : [];
  });

  const [wishlist, setWishlist] = useState<string[]>(() => {
    const saved = localStorage.getItem('ko_wishlist');
    return saved ? JSON.parse(saved) : ['prod_apricot_halman', 'prod_shilajit_gold'];
  });

  const [savedAddresses, setSavedAddresses] = useState<SavedAddress[]>(() => {
    try {
      const saved = localStorage.getItem('ko_saved_addresses');
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });

  const [isCartOpen, setIsCartOpen] = useState(false);
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [authModalTab, setAuthModalTab] = useState<'login' | 'register'>('login');
  const [authModalReason, setAuthModalReason] = useState<string | undefined>(undefined);
  const [authModalOnSuccess, setAuthModalOnSuccess] = useState<(() => void) | undefined>(undefined);

  const openAuthModal = useCallback((options?: AuthModalOptions) => {
    setAuthModalTab(options?.tab || 'login');
    setAuthModalReason(options?.reason);
    setAuthModalOnSuccess(() => options?.onSuccess);
    setAuthModalOpen(true);
  }, []);

  const closeAuthModal = useCallback(() => {
    setAuthModalOpen(false);
    setAuthModalReason(undefined);
    setAuthModalOnSuccess(undefined);
  }, []);

  // Vouchers
  const [vouchers] = useState<Voucher[]>(INITIAL_VOUCHERS);
  const [appliedVoucher, setAppliedVoucher] = useState<Voucher | null>(null);

  // Search & Filters
  const [searchQuery, setSearchQuery] = useState('');
  const [searchCategory, setSearchCategory] = useState('ALL');

  // Delivery Location
  const [deliveryCity, setDeliveryCity] = useState<string>('Islamabad, Pakistan');

  // Flash Sale Timer
  const [flashSaleEndsAt] = useState<Date>(() => {
    const d = new Date();
    d.setHours(d.getHours() + 6);
    d.setMinutes(42);
    return d;
  });

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => {
      setToastMessage(null);
    }, 4000);
  };

  // Helper for authenticated fetch headers
  const getAuthHeaders = useCallback(() => {
    const headers: Record<string, string> = {
      'Content-Type': 'application/json'
    };
    if (authToken) {
      headers['Authorization'] = `Bearer ${authToken}`;
    }
    return headers;
  }, [authToken]);

  // ----------------------------------------------------
  // DATA HYDRATION FROM LIVE SERVER
  // ----------------------------------------------------
  const fetchAllData = useCallback(async () => {
    try {
      const headers = getAuthHeaders();
      const prodsPromise = fetch('/api/products?all=true', { headers });
      const sellersPromise = fetch('/api/sellers');
      const reviewsPromise = fetch('/api/reviews');
      const qasPromise = fetch('/api/qas');
      
      const ordersPromise = authToken ? fetch('/api/orders', { headers }) : Promise.resolve(null);
      const ticketsPromise = authToken ? fetch('/api/tickets', { headers }) : Promise.resolve(null);
      const notifsPromise = authToken ? fetch('/api/notifications', { headers }) : Promise.resolve(null);

      const [prodsRes, sellersRes, reviewsRes, qasRes, ordersRes, ticketsRes, notifsRes] = await Promise.all([
        prodsPromise,
        sellersPromise,
        reviewsPromise,
        qasPromise,
        ordersPromise,
        ticketsPromise,
        notifsPromise
      ]);

      if (prodsRes.ok) {
        const data = await prodsRes.json();
        if (Array.isArray(data)) setProducts(data);
      }
      if (sellersRes.ok) {
        const data = await sellersRes.json();
        if (Array.isArray(data)) setSellers(data);
      }
      if (reviewsRes.ok) {
        const data = await reviewsRes.json();
        if (Array.isArray(data)) setReviews(data);
      }
      if (qasRes.ok) {
        const data = await qasRes.json();
        if (Array.isArray(data)) setQas(data);
      }
      if (ordersRes && ordersRes.ok) {
        const data = await ordersRes.json();
        if (Array.isArray(data)) setOrders(data);
      }
      if (ticketsRes && ticketsRes.ok) {
        const data = await ticketsRes.json();
        if (Array.isArray(data)) setTickets(data);
      }
      if (notifsRes && notifsRes.ok) {
        const data = await notifsRes.json();
        if (Array.isArray(data)) setNotifications(data);
      }
    } catch (err) {
      console.error('[App] Error fetching initial data from backend:', err);
    }
  }, [authToken, getAuthHeaders]);

  useEffect(() => {
    fetchAllData();
  }, [fetchAllData]);

  // ----------------------------------------------------
  // AUTHENTICATED REAL-TIME SSE CONNECTION
  // ----------------------------------------------------
  useEffect(() => {
    let eventSource: EventSource | null = null;
    let reconnectTimeout: NodeJS.Timeout | null = null;

    const connectSSE = () => {
      try {
        const streamUrl = authToken ? `/api/realtime/stream?token=${encodeURIComponent(authToken)}` : '/api/realtime/stream';
        eventSource = new EventSource(streamUrl);

        eventSource.onopen = () => {
          setIsRealTimeConnected(true);
          console.log('[SSE] Scoped real-time connection active');
        };

        eventSource.onerror = () => {
          setIsRealTimeConnected(false);
          if (eventSource) {
            eventSource.close();
          }
          reconnectTimeout = setTimeout(connectSSE, 4000);
        };

        eventSource.addEventListener('PRODUCT_CREATED', (e: MessageEvent) => {
          const product = JSON.parse(e.data);
          setProducts((prev) => [product, ...prev.filter((p) => p.id !== product.id)]);
          setLastRealTimeEvent(`New Product: ${product.name}`);
        });

        eventSource.addEventListener('PRODUCT_UPDATED', (e: MessageEvent) => {
          const product = JSON.parse(e.data);
          setProducts((prev) => prev.map((p) => (p.id === product.id ? product : p)));
          setLastRealTimeEvent(`Updated Product: ${product.name}`);
        });

        eventSource.addEventListener('PRODUCT_STATUS_CHANGED', (e: MessageEvent) => {
          const product = JSON.parse(e.data);
          setProducts((prev) => prev.map((p) => (p.id === product.id ? product : p)));
          setLastRealTimeEvent(`QC Verified: ${product.name} (${product.status})`);
        });

        eventSource.addEventListener('PRODUCT_DELETED', (e: MessageEvent) => {
          const { id } = JSON.parse(e.data);
          setProducts((prev) => prev.filter((p) => p.id !== id));
          setLastRealTimeEvent('Product removed from catalog');
        });

        eventSource.addEventListener('ORDER_CREATED', (e: MessageEvent) => {
          const order = JSON.parse(e.data);
          setOrders((prev) => [order, ...prev.filter((o) => o.id !== order.id)]);
          setLastRealTimeEvent(`New Order Placed #${order.orderNumber}`);
        });

        eventSource.addEventListener('ORDER_STATUS_CHANGED', (e: MessageEvent) => {
          const order = JSON.parse(e.data);
          setOrders((prev) => prev.map((o) => (o.id === order.id ? order : o)));
          setLastRealTimeEvent(`Order #${order.orderNumber} status: ${order.status}`);
        });

        eventSource.addEventListener('SELLER_APPLICATION_SUBMITTED', (e: MessageEvent) => {
          const seller = JSON.parse(e.data);
          setSellers((prev) => [...prev.filter((s) => s.id !== seller.id), seller]);
          setLastRealTimeEvent(`New Store Registered: ${seller.businessName}`);
        });

        eventSource.addEventListener('SELLER_STATUS_CHANGED', (e: MessageEvent) => {
          const seller = JSON.parse(e.data);
          setSellers((prev) => prev.map((s) => (s.id === seller.id ? seller : s)));
          setLastRealTimeEvent(`Seller ${seller.businessName} updated to ${seller.status}`);
        });

        eventSource.addEventListener('NOTIFICATION_ADDED', (e: MessageEvent) => {
          const notif = JSON.parse(e.data);
          setNotifications((prev) => [notif, ...prev.filter((n) => n.id !== notif.id)]);
          showToast(`🔔 ${notif.title}: ${notif.message}`);
        });

        eventSource.addEventListener('DATABASE_RESET', () => {
          fetchAllData();
          setLastRealTimeEvent('Database synced with seed state');
        });
      } catch (err) {
        console.error('[SSE] Connection error:', err);
      }
    };

    connectSSE();

    return () => {
      if (reconnectTimeout) clearTimeout(reconnectTimeout);
      if (eventSource) eventSource.close();
    };
  }, [authToken, fetchAllData]);

  // Persist cart, wishlist & saved addresses
  useEffect(() => {
    localStorage.setItem('ko_cart', JSON.stringify(cart));
  }, [cart]);

  useEffect(() => {
    localStorage.setItem('ko_wishlist', JSON.stringify(wishlist));
  }, [wishlist]);

  useEffect(() => {
    localStorage.setItem('ko_saved_addresses', JSON.stringify(savedAddresses));
  }, [savedAddresses]);

  // ----------------------------------------------------
  // AUTHENTICATION METHODS
  // ----------------------------------------------------
  const login = async (email: string, password: string): Promise<{ success: boolean; error?: string }> => {
    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password })
      });

      const data = await res.json();
      if (!res.ok) {
        return { success: false, error: data.error || 'Login failed' };
      }

      setAuthToken(data.token);
      setCurrentUser(data.user);
      setImpersonation({ isImpersonating: false });

      localStorage.setItem('ko_auth_token', data.token);
      localStorage.setItem('ko_user', JSON.stringify(data.user));
      localStorage.removeItem('ko_impersonation');

      showToast(`Welcome back, ${data.user.name}!`);
      return { success: true };
    } catch (err: any) {
      return { success: false, error: err.message || 'Network error during login' };
    }
  };

  const register = async (data: {
    name: string;
    email: string;
    password: string;
    phone?: string;
    role?: UserRole;
    sellerDetails?: any;
  }): Promise<{ success: boolean; error?: string }> => {
    try {
      const res = await fetch('/api/auth/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data)
      });

      const result = await res.json();
      if (!res.ok) {
        return { success: false, error: result.error || 'Registration failed' };
      }

      setAuthToken(result.token);
      setCurrentUser(result.user);
      setImpersonation({ isImpersonating: false });

      localStorage.setItem('ko_auth_token', result.token);
      localStorage.setItem('ko_user', JSON.stringify(result.user));
      localStorage.removeItem('ko_impersonation');

      // Refresh sellers list if registering a store
      if (data.role === 'SELLER') {
        fetch('/api/sellers')
          .then((r) => (r.ok ? r.json() : null))
          .then((list) => {
            if (Array.isArray(list)) setSellers(list);
          })
          .catch(() => {});
      }

      showToast(`Welcome to SARO, ${result.user.name}! Your account is active.`);
      return { success: true };
    } catch (err: any) {
      return { success: false, error: err.message || 'Network error during registration' };
    }
  };

  const logout = () => {
    setAuthToken(null);
    setCurrentUser(null);
    setImpersonation({ isImpersonating: false });
    localStorage.removeItem('ko_auth_token');
    localStorage.removeItem('ko_user');
    localStorage.removeItem('ko_impersonation');
    showToast('You have been logged out securely.');
  };

  const impersonateUser = async (targetUserId: string, reason: string): Promise<{ success: boolean; error?: string }> => {
    try {
      const res = await fetch('/api/auth/impersonate', {
        method: 'POST',
        headers: getAuthHeaders(),
        body: JSON.stringify({ targetUserId, reason })
      });

      const data = await res.json();
      if (!res.ok) {
        return { success: false, error: data.error || 'Impersonation failed' };
      }

      const impState: ImpersonationState = {
        isImpersonating: true,
        impersonatedBy: data.impersonatedBy,
        originalUserId: data.originalUserId,
        reason: data.reason
      };

      setAuthToken(data.token);
      setCurrentUser(data.user);
      setImpersonation(impState);

      localStorage.setItem('ko_auth_token', data.token);
      localStorage.setItem('ko_user', JSON.stringify(data.user));
      localStorage.setItem('ko_impersonation', JSON.stringify(impState));

      showToast(`Now viewing as ${data.user.name} (${data.user.role})`);
      return { success: true };
    } catch (err: any) {
      return { success: false, error: err.message || 'Error executing impersonation' };
    }
  };

  const exitImpersonation = async () => {
    try {
      const res = await fetch('/api/auth/exit-impersonation', {
        method: 'POST',
        headers: getAuthHeaders()
      });

      const data = await res.json();
      if (res.ok) {
        setAuthToken(data.token);
        setCurrentUser(data.user);
        setImpersonation({ isImpersonating: false });

        localStorage.setItem('ko_auth_token', data.token);
        localStorage.setItem('ko_user', JSON.stringify(data.user));
        localStorage.removeItem('ko_impersonation');

        showToast(`Returned to Super Admin session (${data.user.name})`);
      } else {
        logout();
      }
    } catch (err) {
      logout();
    }
  };

  // ----------------------------------------------------
  // PRODUCT OPERATIONS
  // ----------------------------------------------------
  const addProduct = async (newProd: Partial<Product>): Promise<Product> => {
    const res = await fetch('/api/products', {
      method: 'POST',
      headers: getAuthHeaders(),
      body: JSON.stringify(newProd)
    });
    if (!res.ok) {
      const err = await res.json();
      throw new Error(err.error || 'Failed to create product');
    }
    const created: Product = await res.json();
    setProducts((prev) => [created, ...prev]);
    showToast(
      created.status === 'APPROVED'
        ? `Product "${created.name}" published to catalog`
        : `Product "${created.name}" submitted for verification`
    );
    return created;
  };

  const updateProduct = async (id: string, updates: Partial<Product>): Promise<Product> => {
    const res = await fetch(`/api/products/${id}`, {
      method: 'PATCH',
      headers: getAuthHeaders(),
      body: JSON.stringify(updates)
    });
    if (!res.ok) {
      const err = await res.json();
      throw new Error(err.error || 'Failed to update product');
    }
    const updated: Product = await res.json();
    setProducts((prev) => prev.map((p) => (p.id === id ? updated : p)));
    showToast(`Product "${updated.name}" updated successfully`);
    return updated;
  };

  const deleteProduct = async (id: string): Promise<boolean> => {
    const res = await fetch(`/api/products/${id}`, {
      method: 'DELETE',
      headers: getAuthHeaders()
    });
    if (!res.ok) {
      const err = await res.json();
      throw new Error(err.error || 'Failed to delete product');
    }
    setProducts((prev) => prev.filter((p) => p.id !== id));
    showToast('Product removed from marketplace');
    return true;
  };

  const setProductStatus = async (id: string, status: Product['status'], notes?: string): Promise<Product> => {
    const res = await fetch(`/api/products/${id}/status`, {
      method: 'PATCH',
      headers: getAuthHeaders(),
      body: JSON.stringify({ status, notes })
    });
    if (!res.ok) {
      const err = await res.json();
      throw new Error(err.error || 'Failed to update product status');
    }
    const updated: Product = await res.json();
    setProducts((prev) => prev.map((p) => (p.id === id ? updated : p)));
    showToast(`Product marked as ${status}`);
    return updated;
  };

  // ----------------------------------------------------
  // ORDER OPERATIONS
  // ----------------------------------------------------
  const createOrder = async (orderData: Partial<Order>): Promise<Order> => {
    const res = await fetch('/api/orders', {
      method: 'POST',
      headers: getAuthHeaders(),
      body: JSON.stringify(orderData)
    });
    if (!res.ok) {
      const err = await res.json();
      throw new Error(err.error || 'Failed to create order');
    }
    const created: Order = await res.json();
    setOrders((prev) => [created, ...prev.filter((o) => o.id !== created.id)]);
    if (!authToken) {
      try {
        const existing = JSON.parse(localStorage.getItem('ko_guest_orders') || '[]');
        localStorage.setItem('ko_guest_orders', JSON.stringify([created, ...existing]));
      } catch {
        // ignore storage errors
      }
    }
    clearCart();
    setAppliedVoucher(null);
    showToast(`Order #${created.orderNumber} confirmed (Cash on Delivery)!`);
    return created;
  };

  const updateOrderStatus = async (orderId: string, status: Order['status'], shipmentInfo?: any): Promise<Order> => {
    const res = await fetch(`/api/orders/${orderId}/status`, {
      method: 'PATCH',
      headers: getAuthHeaders(),
      body: JSON.stringify({ status, shipmentInfo })
    });
    if (!res.ok) {
      const err = await res.json();
      throw new Error(err.error || 'Failed to update order status');
    }
    const updated: Order = await res.json();
    setOrders((prev) => prev.map((o) => (o.id === orderId ? updated : o)));
    showToast(`Order status updated to ${status.replace(/_/g, ' ')}`);
    return updated;
  };

  const updateOrderTracking = async (
    orderId: string,
    payload: { trackingNumber: string; carrierName?: string; status?: Order['status']; notes?: string }
  ): Promise<Order> => {
    const res = await fetch(`/api/orders/${orderId}/tracking`, {
      method: 'PATCH',
      headers: getAuthHeaders(),
      body: JSON.stringify(payload)
    });
    if (!res.ok) {
      const err = await res.json();
      throw new Error(err.error || 'Failed to save TCS tracking ID');
    }
    const updated: Order = await res.json();
    setOrders((prev) => prev.map((o) => (o.id === orderId ? updated : o)));
    showToast(`TCS Tracking ID saved: ${payload.trackingNumber.trim()}`);
    return updated;
  };

  const verifyOrderPayment = async (
    orderId: string,
    payload: { paymentStatus: Order['paymentStatus']; transactionId?: string; notes?: string }
  ): Promise<Order> => {
    const res = await fetch(`/api/orders/${orderId}/payment`, {
      method: 'PATCH',
      headers: getAuthHeaders(),
      body: JSON.stringify(payload)
    });
    if (!res.ok) {
      const err = await res.json();
      throw new Error(err.error || 'Failed to update payment status');
    }
    const updated: Order = await res.json();
    setOrders((prev) => prev.map((o) => (o.id === orderId ? updated : o)));
    showToast(`Order payment marked as ${payload.paymentStatus}`);
    return updated;
  };

  const cancelOrder = async (orderId: string): Promise<Order> => {
    return updateOrderStatus(orderId, 'CANCELLED');
  };

  // ----------------------------------------------------
  // SELLER OPERATIONS
  // ----------------------------------------------------
  const applySeller = async (sellerData: Partial<SellerProfile>): Promise<SellerProfile> => {
    const res = await fetch('/api/sellers/apply', {
      method: 'POST',
      headers: getAuthHeaders(),
      body: JSON.stringify(sellerData)
    });
    if (!res.ok) {
      const err = await res.json();
      throw new Error(err.error || 'Failed to submit seller application');
    }
    const payload = await res.json();
    const created: SellerProfile = payload.seller || payload;

    if (payload.token && payload.user) {
      setAuthToken(payload.token);
      setCurrentUser(payload.user);
      localStorage.setItem('ko_auth_token', payload.token);
      localStorage.setItem('ko_user', JSON.stringify(payload.user));
    }

    setSellers((prev) => [...prev.filter((s) => s.id !== created.id), created]);
    showToast('Store registered! Awaiting Admin approval before listing products.');
    return created;
  };

  const updateSellerStatus = async (sellerId: string, status: SellerProfile['status'], commission?: number, notes?: string): Promise<SellerProfile> => {
    const res = await fetch(`/api/sellers/${sellerId}/status`, {
      method: 'PATCH',
      headers: getAuthHeaders(),
      body: JSON.stringify({ status, commission, notes })
    });
    if (!res.ok) {
      const err = await res.json();
      throw new Error(err.error || 'Failed to update seller status');
    }
    const updated: SellerProfile = await res.json();
    setSellers((prev) => prev.map((s) => (s.id === sellerId ? updated : s)));
    showToast(`Merchant status updated to ${status}`);
    return updated;
  };

  const requestSellerPayout = async (amountPKR: number, bankAccount?: any) => {
    const res = await fetch('/api/payouts/request', {
      method: 'POST',
      headers: getAuthHeaders(),
      body: JSON.stringify({ amountPKR, bankAccount })
    });
    if (!res.ok) {
      const err = await res.json();
      throw new Error(err.error || 'Failed to request payout');
    }
    const payout = await res.json();
    showToast(`Payout request of Rs. ${amountPKR.toLocaleString()} submitted`);
    return payout;
  };

  // ----------------------------------------------------
  // REVIEWS & Q&A
  // ----------------------------------------------------
  const addReview = async (review: Omit<Review, 'id' | 'createdAt'>): Promise<Review> => {
    const res = await fetch('/api/reviews', {
      method: 'POST',
      headers: getAuthHeaders(),
      body: JSON.stringify(review)
    });
    if (!res.ok) throw new Error('Failed to post review');
    const created: Review = await res.json();
    setReviews((prev) => [created, ...prev]);
    showToast('Thank you! Your verified review has been published.');
    return created;
  };

  const replyToReview = async (reviewId: string, replyText: string): Promise<Review> => {
    const res = await fetch(`/api/reviews/${reviewId}/reply`, {
      method: 'POST',
      headers: getAuthHeaders(),
      body: JSON.stringify({ replyText })
    });
    if (!res.ok) throw new Error('Failed to reply to review');
    const updated: Review = await res.json();
    setReviews((prev) => prev.map((r) => (r.id === reviewId ? updated : r)));
    showToast('Producer response published');
    return updated;
  };

  const askQuestion = async (productId: string, question: string): Promise<ProductQA> => {
    const res = await fetch('/api/qas', {
      method: 'POST',
      headers: getAuthHeaders(),
      body: JSON.stringify({ productId, question })
    });
    if (!res.ok) throw new Error('Failed to submit question');
    const created: ProductQA = await res.json();
    setQas((prev) => [created, ...prev]);
    showToast('Question submitted to producer');
    return created;
  };

  const answerQuestion = async (qaId: string, answer: string): Promise<ProductQA> => {
    const res = await fetch(`/api/qas/${qaId}/answer`, {
      method: 'POST',
      headers: getAuthHeaders(),
      body: JSON.stringify({ answer })
    });
    if (!res.ok) throw new Error('Failed to answer question');
    const updated: ProductQA = await res.json();
    setQas((prev) => prev.map((q) => (q.id === qaId ? updated : q)));
    showToast('Answer published');
    return updated;
  };

  // ----------------------------------------------------
  // SUPPORT TICKETS
  // ----------------------------------------------------
  const createTicket = async (ticket: Partial<SupportTicket>): Promise<SupportTicket> => {
    const res = await fetch('/api/tickets', {
      method: 'POST',
      headers: getAuthHeaders(),
      body: JSON.stringify(ticket)
    });
    if (!res.ok) throw new Error('Failed to create ticket');
    const created: SupportTicket = await res.json();
    setTickets((prev) => [created, ...prev]);
    showToast(`Support Ticket #${created.ticketNumber} opened`);
    return created;
  };

  const replyTicket = async (ticketId: string, text: string, status?: SupportTicket['status']): Promise<SupportTicket> => {
    const res = await fetch(`/api/tickets/${ticketId}/messages`, {
      method: 'POST',
      headers: getAuthHeaders(),
      body: JSON.stringify({ text, status })
    });
    if (!res.ok) throw new Error('Failed to reply to ticket');
    const updated: SupportTicket = await res.json();
    setTickets((prev) => prev.map((t) => (t.id === ticketId ? updated : t)));
    showToast('Ticket updated with your message');
    return updated;
  };

  // ----------------------------------------------------
  // NOTIFICATIONS
  // ----------------------------------------------------
  const markNotificationRead = async (id: string) => {
    await fetch(`/api/notifications/${id}/read`, {
      method: 'PATCH',
      headers: getAuthHeaders()
    });
    setNotifications((prev) => prev.map((n) => (n.id === id ? { ...n, isRead: true, read: true } : n)));
  };

  const markAllNotificationsRead = async () => {
    await fetch('/api/notifications/read-all', {
      method: 'POST',
      headers: getAuthHeaders()
    });
    setNotifications((prev) => prev.map((n) => ({ ...n, isRead: true, read: true })));
  };

  // ----------------------------------------------------
  // RESET DB (Dev/Admin)
  // ----------------------------------------------------
  const resetDatabase = async () => {
    const res = await fetch('/api/admin/reset-db', {
      method: 'POST',
      headers: getAuthHeaders()
    });
    if (!res.ok) {
      showToast('Super Admin login required to reset platform database.');
      return;
    }
    await fetchAllData();
    showToast('Database reset to authentic baseline state.');
  };

  // ----------------------------------------------------
  // CURRENCY CONVERSION & FORMATTING
  // ----------------------------------------------------
  const formatPrice = (amountPKR: number): string => {
    const rate = CURRENCY_CONVERSION[currency] || 1;
    const symbol = CURRENCY_SYMBOLS[currency] || 'Rs.';
    const converted = amountPKR * rate;

    if (currency === 'PKR') {
      return `${symbol} ${Math.round(converted).toLocaleString()}`;
    }
    return `${symbol}${converted.toFixed(2)}`;
  };

  // ----------------------------------------------------
  // CART & WISHLIST HELPERS
  // ----------------------------------------------------
  const addToCart = (product: Product, quantity = 1, openDrawer = true) => {
    if (product.stockQuantity <= 0) {
      showToast(`"${product.name}" is currently out of stock`);
      return;
    }
    setCart((prev) => {
      const existing = prev.find((item) => item.product.id === product.id);
      if (existing) {
        const nextQty = Math.min(product.stockQuantity, existing.quantity + quantity);
        return prev.map((item) =>
          item.product.id === product.id ? { ...item, quantity: nextQty } : item
        );
      }
      return [
        ...prev,
        {
          productId: product.id,
          product,
          quantity: Math.min(product.stockQuantity, quantity),
          unitPricePKR: product.pricePKR
        }
      ];
    });
    if (openDrawer) {
      setIsCartOpen(true);
    }
    showToast(`Added ${quantity}x "${product.name}" to bag`);
  };

  const removeFromCart = (productId: string) => {
    setCart((prev) => prev.filter((item) => item.product.id !== productId));
  };

  const updateCartQuantity = (productId: string, quantity: number) => {
    if (quantity <= 0) {
      removeFromCart(productId);
      return;
    }
    setCart((prev) =>
      prev.map((item) =>
        item.product.id === productId
          ? { ...item, quantity: Math.min(item.product.stockQuantity, quantity) }
          : item
      )
    );
  };

  const clearCart = () => {
    setCart([]);
  };

  const cartCount = cart.reduce((acc, item) => acc + item.quantity, 0);
  const cartSubtotalPKR = cart.reduce((acc, item) => acc + item.product.pricePKR * item.quantity, 0);

  const toggleWishlist = (productId: string) => {
    setWishlist((prev) => {
      const exists = prev.includes(productId);
      if (exists) {
        showToast('Removed from mountain wishlist');
        return prev.filter((id) => id !== productId);
      } else {
        showToast('Saved to mountain wishlist');
        return [...prev, productId];
      }
    });
  };

  const isWishlisted = (productId: string) => wishlist.includes(productId);

  const addSavedAddress = (addr: Omit<SavedAddress, 'id'>): SavedAddress => {
    const newAddr: SavedAddress = {
      ...addr,
      id: `addr_${Date.now()}_${Math.random().toString(36).substr(2, 4)}`,
      isDefault: addr.isDefault || savedAddresses.length === 0
    };
    setSavedAddresses((prev) => {
      const base = newAddr.isDefault ? prev.map((a) => ({ ...a, isDefault: false })) : prev;
      return [newAddr, ...base];
    });
    showToast('Delivery address saved to address book');
    return newAddr;
  };

  const deleteSavedAddress = (id: string) => {
    setSavedAddresses((prev) => {
      const next = prev.filter((a) => a.id !== id);
      if (next.length > 0 && !next.some((a) => a.isDefault)) {
        next[0] = { ...next[0], isDefault: true };
      }
      return next;
    });
    showToast('Address removed');
  };

  const setDefaultAddress = (id: string) => {
    setSavedAddresses((prev) => prev.map((a) => ({ ...a, isDefault: a.id === id })));
    showToast('Default delivery address updated');
  };

  // ----------------------------------------------------
  // VOUCHER MANAGEMENT
  // ----------------------------------------------------
  const applyVoucher = (code: string) => {
    const clean = code.trim().toUpperCase();
    const found = vouchers.find((v) => v.code === clean);
    if (!found) {
      return { success: false, message: 'Invalid promo code' };
    }
    if (found.minSpendPKR && cartSubtotalPKR < found.minSpendPKR) {
      return {
        success: false,
        message: `Minimum spend of Rs. ${found.minSpendPKR.toLocaleString()} required for this code`
      };
    }
    setAppliedVoucher(found);
    return { success: true, message: `Code "${found.code}" applied: ${found.description}` };
  };

  const removeVoucher = () => {
    setAppliedVoucher(null);
  };

  const calculateDiscount = (subtotal: number): number => {
    if (!appliedVoucher) return 0;
    if (appliedVoucher.discountType === 'PERCENT') {
      return Math.round((subtotal * appliedVoucher.discountValue) / 100);
    }
    if (appliedVoucher.discountType === 'FIXED') {
      return Math.min(subtotal, appliedVoucher.discountValue);
    }
    return 0;
  };

  return (
    <AppContext.Provider
      value={{
        authToken,
        currentUser,
        isAuthenticated: Boolean(authToken && currentUser),
        impersonation,
        authModalOpen,
        authModalTab,
        authModalReason,
        authModalOnSuccess,
        openAuthModal,
        closeAuthModal,
        login,
        register,
        logout,
        impersonateUser,
        exitImpersonation,
        isRealTimeConnected,
        lastRealTimeEvent,
        resetDatabase,
        portal,
        setPortal,
        currency,
        setCurrency,
        formatPrice,
        products,
        addProduct,
        updateProduct,
        deleteProduct,
        setProductStatus,
        orders,
        createOrder,
        updateOrderStatus,
        updateOrderTracking,
        verifyOrderPayment,
        cancelOrder,
        sellers,
        applySeller,
        updateSellerStatus,
        requestSellerPayout,
        reviews,
        addReview,
        replyToReview,
        qas,
        askQuestion,
        answerQuestion,
        tickets,
        createTicket,
        replyTicket,
        notifications,
        markNotificationRead,
        markAllNotificationsRead,
        vouchers,
        appliedVoucher,
        applyVoucher,
        removeVoucher,
        calculateDiscount,
        deliveryCity,
        setDeliveryCity,
        deliveryDaysEstimate: '3-4 Business Days (TCS Air Express)',
        searchQuery,
        setSearchQuery,
        searchCategory,
        setSearchCategory,
        cart,
        addToCart,
        removeFromCart,
        updateCartQuantity,
        clearCart,
        cartCount,
        cartSubtotalPKR,
        wishlist,
        toggleWishlist,
        isWishlisted,
        isCartOpen,
        setIsCartOpen,
        savedAddresses,
        addSavedAddress,
        deleteSavedAddress,
        setDefaultAddress,
        flashSaleEndsAt,
        toastMessage,
        showToast,
        refreshData: fetchAllData
      }}
    >
      {children}
    </AppContext.Provider>
  );
};

export const useApp = () => {
  const context = useContext(AppContext);
  if (!context) {
    throw new Error('useApp must be used within an AppProvider');
  }
  return context;
};
