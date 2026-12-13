import fs from 'fs';
import path from 'path';
import { Response } from 'express';
import {
  User,
  UserRole,
  Product,
  Order,
  OrderItem,
  SellerProfile,
  TraceabilityRecord,
  Review,
  LedgerEntry,
  SellerPayout,
  SupportTicket,
  WholesaleInquiry,
  AuditLog,
  NotificationItem,
  ProductQA
} from '../types';
import {
  SEED_USERS,
  SEED_PRODUCTS,
  SEED_SELLERS,
  SEED_TRACEABILITY_RECORDS,
  SEED_ORDERS,
  SEED_REVIEWS,
  SEED_LEDGER_ENTRIES,
  SEED_PAYOUTS,
  SEED_TICKETS,
  SEED_WHOLESALE_LEADS,
  SEED_AUDIT_LOGS,
  SEED_NOTIFICATIONS
} from '../data/seedData';
import { hashPassword, verifyPassword, ROLE_PERMISSIONS, AuthTokenPayload } from './auth';

export interface DatabaseSchema {
  users: User[];
  products: Product[];
  sellers: SellerProfile[];
  traceabilityRecords: Record<string, TraceabilityRecord>;
  orders: Order[];
  reviews: Review[];
  qas: ProductQA[];
  ledgerEntries: LedgerEntry[];
  payouts: SellerPayout[];
  tickets: SupportTicket[];
  wholesaleLeads: WholesaleInquiry[];
  auditLogs: AuditLog[];
  notifications: NotificationItem[];
  meta: {
    version: string;
    lastSaved: string;
    totalMutations: number;
  };
}

const ALLOWED_STORE_CATEGORIES = ['SALAJEET', 'MOUNTAIN_FOODS', 'NATURAL_WELLNESS', 'SEASONAL_SPECIALS'];
const DEFAULT_PRODUCT_IMG = '/src/assets/images/product_dried_apricots_1794724686488.jpg';
const DEFAULT_HERO_IMG = '/src/assets/images/hero_minimal_artisan_1794724686602.jpg';

const sanitizeCategories = (cats?: string[]): string[] => {
  const valid = (cats || []).filter((c) => ALLOWED_STORE_CATEGORIES.includes(c));
  return valid.length > 0 ? valid : ['MOUNTAIN_FOODS', 'SALAJEET'];
};

const INITIAL_QAS: ProductQA[] = [
  {
    id: 'qa_1',
    productId: 'prod_apricot_halman',
    productName: 'Hunza Heirloom Royal Halman Sun-Dried Apricots (Sulfur-Free)',
    question: 'Are these apricots truly sulfur-free? Why are they dark amber rather than bright yellow?',
    askedBy: 'Taimur K. (Lahore)',
    askedDate: '2026-08-18',
    answer: 'Yes! Commercial bright orange apricots are treated with sulfur dioxide gas. Authentic organic apricots from Hunza sun-dry under mountain solar rays to a rich dark caramel-amber hue with zero chemicals and 100% natural sweetness.',
    answeredBy: 'Master Farooq Hunzai (Producer)',
    answeredDate: '2026-08-19'
  },
  {
    id: 'qa_2',
    productId: 'prod_shilajit_gold',
    productName: 'Karakoram Glacier Gold-Grade Salajeet (Shilajit) Resin (85% Fulvic Acid)',
    question: 'How can I verify the purity of your Gold-Grade Salajeet at home?',
    askedBy: 'Sana M. (Islamabad)',
    askedDate: '2026-08-20',
    answer: 'Pure Karakoram Salajeet dissolves completely in warm water or milk leaving zero sandy residue, turns pliable when warm, and hardens in the fridge. Every jar also includes a PCSIR QR trace code.',
    answeredBy: 'Ghulam Mehdi Balti (Collector)',
    answeredDate: '2026-08-21'
  }
];

const DB_VERSION = '4.1.0-salajeet-dryfruits-cod';
const DB_DIR = path.join(process.cwd(), 'data');
const DB_FILE = path.join(DB_DIR, 'marketplace_database.json');

if (!fs.existsSync(DB_DIR)) {
  fs.mkdirSync(DB_DIR, { recursive: true });
}

// Ensure default users have passwords and permissions
function sanitizeSeedUsers(): User[] {
  const defaultPasswordHash = hashPassword('Karakoram@2026');
  return SEED_USERS.map((u) => ({
    ...u,
    passwordHash: u.passwordHash || defaultPasswordHash,
    permissions: u.permissions || ROLE_PERMISSIONS[u.role] || [],
    isActive: u.isActive !== undefined ? u.isActive : true,
    isSuspended: false
  }));
}

function getInitialDbState(): DatabaseSchema {
  return {
    users: sanitizeSeedUsers(),
    products: [...SEED_PRODUCTS],
    sellers: [...SEED_SELLERS],
    traceabilityRecords: { ...SEED_TRACEABILITY_RECORDS },
    orders: [...SEED_ORDERS],
    reviews: [...SEED_REVIEWS],
    qas: [...INITIAL_QAS],
    ledgerEntries: [...SEED_LEDGER_ENTRIES],
    payouts: [...SEED_PAYOUTS],
    tickets: [...SEED_TICKETS],
    wholesaleLeads: [...SEED_WHOLESALE_LEADS],
    auditLogs: [...SEED_AUDIT_LOGS],
    notifications: [...SEED_NOTIFICATIONS],
    meta: {
      version: DB_VERSION,
      lastSaved: new Date().toISOString(),
      totalMutations: 0
    }
  };
}

let db: DatabaseSchema = loadDatabase();

function loadDatabase(): DatabaseSchema {
  try {
    if (fs.existsSync(DB_FILE)) {
      const data = fs.readFileSync(DB_FILE, 'utf-8');
      const parsed: DatabaseSchema = JSON.parse(data);
      if (parsed?.meta?.version === DB_VERSION) {
        const defaultPasswordHash = hashPassword('Karakoram@2026');
        parsed.users = parsed.users.map((u) => ({
          ...u,
          passwordHash: u.passwordHash || defaultPasswordHash,
          permissions: u.permissions || ROLE_PERMISSIONS[u.role] || []
        }));
        console.log(`[DB] Loaded persistent database (${DB_VERSION}) with ${parsed.products?.length || 0} products, ${parsed.sellers?.length || 0} stores.`);
        return parsed;
      }
      console.log(`[DB] Upgrading database from ${parsed?.meta?.version || 'legacy'} to ${DB_VERSION} cleanly.`);
    }
  } catch (err) {
    console.error('[DB] Error reading database file, initializing from seed:', err);
  }

  const initial = getInitialDbState();
  saveDatabaseSync(initial);
  return initial;
}

function saveDatabaseSync(data: DatabaseSchema) {
  try {
    data.meta.lastSaved = new Date().toISOString();
    fs.writeFileSync(DB_FILE, JSON.stringify(data, null, 2), 'utf-8');
  } catch (err) {
    console.error('[DB] Failed to save database to disk:', err);
  }
}

let saveTimeout: NodeJS.Timeout | null = null;
export function persistDb(immediate = false) {
  db.meta.totalMutations += 1;
  db.meta.lastSaved = new Date().toISOString();

  if (immediate) {
    if (saveTimeout) clearTimeout(saveTimeout);
    saveDatabaseSync(db);
    return;
  }

  if (saveTimeout) clearTimeout(saveTimeout);
  saveTimeout = setTimeout(() => {
    saveDatabaseSync(db);
  }, 100);
}

// ----------------------------------------------------
// REAL-TIME SERVER-SENT EVENTS (SSE) SCOPED MANAGER
// ----------------------------------------------------
export interface SSEClient {
  id: string;
  res: Response;
  user?: AuthTokenPayload;
  connectedAt: string;
}

const sseClients: Map<string, SSEClient> = new Map();

export function addSSEClient(clientId: string, res: Response, user?: AuthTokenPayload) {
  sseClients.set(clientId, {
    id: clientId,
    res,
    user,
    connectedAt: new Date().toISOString()
  });
  console.log(`[SSE] Client connected: ${clientId} (Role: ${user?.role || 'ANONYMOUS'}, User: ${user?.userId || 'None'}). Active: ${sseClients.size}`);
}

export function removeSSEClient(clientId: string) {
  sseClients.delete(clientId);
  console.log(`[SSE] Client disconnected: ${clientId}. Remaining: ${sseClients.size}`);
}

export interface SSEScope {
  targetUserId?: string;
  targetSellerId?: string;
  targetRoles?: (UserRole | string)[];
  public?: boolean;
}

export function broadcastSSE(eventType: string, payload: any, scope?: SSEScope) {
  const eventMessage = `event: ${eventType}\ndata: ${JSON.stringify(payload)}\n\n`;

  sseClients.forEach((client, clientId) => {
    try {
      if (scope) {
        // If explicit target user, only deliver to matching user
        if (scope.targetUserId && client.user?.userId !== scope.targetUserId && client.user?.role !== 'SUPER_ADMIN') {
          return;
        }
        // If explicit target seller, deliver to seller or platform admins
        if (scope.targetSellerId && client.user?.sellerId !== scope.targetSellerId && !['SUPER_ADMIN', 'ADMIN', 'OPERATIONS_MANAGER', 'FINANCE_MANAGER'].includes(client.user?.role || '')) {
          return;
        }
        // If role restricted
        if (scope.targetRoles && (!client.user || (!scope.targetRoles.includes(client.user.role) && client.user.role !== 'SUPER_ADMIN'))) {
          return;
        }
      }

      client.res.write(eventMessage);
    } catch (err) {
      console.error(`[SSE] Error sending event ${eventType} to client ${clientId}:`, err);
      sseClients.delete(clientId);
    }
  });
}

// ----------------------------------------------------
// AUDIT LOG & NOTIFICATIONS REPOSITORY
// ----------------------------------------------------
export function addAuditLog(
  actorName: string,
  actorRole: any,
  action: string,
  entity: string,
  entityId: string,
  details: string,
  actorId = 'system',
  reason?: string
) {
  const log: AuditLog = {
    id: `aud_${Date.now()}_${Math.random().toString(36).substr(2, 4)}`,
    actorId,
    actorName,
    actorRole,
    action,
    entity,
    entityId,
    details: reason ? `${details} (Reason: ${reason})` : details,
    timestamp: new Date().toISOString()
  };
  db.auditLogs.unshift(log);
  persistDb();
  broadcastSSE('AUDIT_LOG_ADDED', log, { targetRoles: ['SUPER_ADMIN', 'ADMIN', 'OPERATIONS_MANAGER'] });
  return log;
}

export function addNotification(
  userId: string,
  title: string,
  message: string,
  type: NotificationItem['type'] = 'INFO',
  linkUrl?: string
) {
  const notif: NotificationItem = {
    id: `notif_${Date.now()}_${Math.random().toString(36).substr(2, 4)}`,
    userId,
    title,
    message,
    type,
    isRead: false,
    read: false,
    linkUrl,
    createdAt: new Date().toISOString()
  };
  db.notifications.unshift(notif);
  persistDb();
  broadcastSSE('NOTIFICATION_ADDED', notif, { targetUserId: userId });
  return notif;
}

// ====================================================
// REPOSITORY METHODS
// ====================================================
export const dbRepo = {
  getDbState: () => db,

  resetToSeed: () => {
    db = getInitialDbState();
    saveDatabaseSync(db);
    broadcastSSE('DATABASE_RESET', { timestamp: new Date().toISOString() });
    return { success: true, message: 'Database reset to seed data successfully.' };
  },

  // --------------------------------------------------
  // AUTHENTICATION & USERS
  // --------------------------------------------------
  getUsers: () => {
    return db.users.map(({ passwordHash, ...safeUser }) => safeUser);
  },

  getUserById: (id: string) => {
    return db.users.find((u) => u.id === id);
  },

  getUserByEmail: (email: string) => {
    return db.users.find((u) => u.email.toLowerCase() === email.toLowerCase().trim());
  },

  authenticate: (email: string, passwordAttempt: string) => {
    const user = db.users.find((u) => u.email.toLowerCase() === email.toLowerCase().trim());
    if (!user) return null;
    if (user.isSuspended || !user.isActive) return { suspended: true };

    const valid = user.passwordHash ? verifyPassword(passwordAttempt, user.passwordHash) : passwordAttempt === 'Karakoram@2026';
    if (!valid) return null;

    const { passwordHash, ...safeUser } = user;
    return safeUser;
  },

  registerUser: (data: {
    name: string;
    email: string;
    password: string;
    phone?: string;
    role?: UserRole;
    sellerDetails?: Partial<SellerProfile>;
  }) => {
    const existing = db.users.find((u) => u.email.toLowerCase() === data.email.toLowerCase().trim());
    if (existing) {
      throw new Error('User with this email address already exists');
    }

    const userId = `usr_${Date.now()}_${Math.random().toString(36).substr(2, 4)}`;
    const role: UserRole = 'BUYER';
    const sellerId: string | undefined = undefined;

    const newUser: User = {
      id: userId,
      name: data.name,
      email: data.email.toLowerCase().trim(),
      phone: data.phone || '',
      role,
      sellerId,
      passwordHash: hashPassword(data.password),
      permissions: ROLE_PERMISSIONS[role] || [],
      isActive: true,
      isSuspended: false,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    };

    db.users.push(newUser);
    persistDb(true);
    addAuditLog(newUser.name, newUser.role, 'USER_REGISTERED', 'User', newUser.id, `User registered with role ${newUser.role}`);

    const { passwordHash, ...safeUser } = newUser;
    return safeUser;
  },

  setUserStatus: (userId: string, isSuspended: boolean, actorName = 'Super Admin', actorRole = 'SUPER_ADMIN', reason = 'Admin decision') => {
    const user = db.users.find((u) => u.id === userId);
    if (!user) return null;

    user.isSuspended = isSuspended;
    user.updatedAt = new Date().toISOString();
    persistDb(true);

    addAuditLog(
      actorName,
      actorRole,
      isSuspended ? 'USER_SUSPENDED' : 'USER_ACTIVATED',
      'User',
      userId,
      `User ${user.name} (${user.email}) ${isSuspended ? 'suspended' : 'activated'}`,
      'usr_admin',
      reason
    );
    const { passwordHash, ...safeUser } = user;
    return safeUser;
  },

  // --------------------------------------------------
  // PRODUCTS REPOSITORY
  // --------------------------------------------------
  getProducts: (query?: any, authenticatedUser?: AuthTokenPayload) => {
    let list = [...db.products];
    const { category, search, status, region, minPrice, maxPrice, featured, sellerId, all } = query || {};

    // Filter by seller ownership if specified or requested
    if (sellerId) {
      list = list.filter((p) => p.sellerId === sellerId);
    }

    // Role-based visibility: Non-admins only see APPROVED products in public catalog
    if (status) {
      list = list.filter((p) => p.status === status);
    } else if (all !== 'true' && (!authenticatedUser || !['SUPER_ADMIN', 'ADMIN', 'OPERATIONS_MANAGER', 'QUALITY_MANAGER'].includes(authenticatedUser.role))) {
      list = list.filter((p) => p.status === 'APPROVED');
    }

    if (category && category !== 'ALL') {
      list = list.filter((p) => p.category === category);
    }
    if (featured === 'true') {
      list = list.filter((p) => p.isFeatured);
    }
    if (region) {
      list = list.filter(
        (p) =>
          p.district?.toLowerCase().includes(String(region).toLowerCase()) ||
          p.valley?.toLowerCase().includes(String(region).toLowerCase())
      );
    }
    if (minPrice) {
      list = list.filter((p) => p.pricePKR >= Number(minPrice));
    }
    if (maxPrice) {
      list = list.filter((p) => p.pricePKR <= Number(maxPrice));
    }
    if (search) {
      const q = String(search).toLowerCase();
      list = list.filter(
        (p) =>
          p.name.toLowerCase().includes(q) ||
          p.shortDescription.toLowerCase().includes(q) ||
          p.producerName?.toLowerCase().includes(q) ||
          p.valley?.toLowerCase().includes(q) ||
          p.subcategory?.toLowerCase().includes(q)
      );
    }
    return list;
  },

  getProductByIdOrSlug: (identifier: string) => {
    return db.products.find((p) => p.id === identifier || p.slug === identifier);
  },

  createProduct: (data: Partial<Product>, actor: { id: string; name: string; role: any; sellerId?: string }) => {
    const sellerIdToUse = actor.role === 'SELLER' ? actor.sellerId : (data.sellerId || actor.sellerId || 'sel_platform_direct');
    const sellerObj = sellerIdToUse ? db.sellers.find((s) => s.id === sellerIdToUse) : undefined;

    if (actor.role === 'SELLER') {
      if (!sellerObj) {
        throw new Error('No registered store profile was found for your account.');
      }
      if (sellerObj.status !== 'APPROVED') {
        throw new Error(`Your store "${sellerObj.businessName}" is currently ${sellerObj.status.replace(/_/g, ' ')}. Admin approval is required before you can list products.`);
      }
    }

    if ((data.category as string) === 'GEMSTONES' || (data.category as string) === 'HERITAGE_CRAFTS') {
      throw new Error('Allowed categories: Salajeet, Dry Fruits & Mountain Foods, Natural Wellness.');
    }

    const safeCategory = data.category && ALLOWED_STORE_CATEGORIES.includes(data.category)
      ? data.category
      : 'MOUNTAIN_FOODS';

    const isAdminActor = ['SUPER_ADMIN', 'ADMIN', 'OPERATIONS_MANAGER', 'QUALITY_MANAGER'].includes(actor.role);

    const newProduct: Product = {
      id: `prod_${Date.now()}_${Math.random().toString(36).substr(2, 4)}`,
      slug: `${(data.slug || data.name || 'mountain-item').toLowerCase().replace(/[^a-z0-9]+/g, '-')}-${Math.random().toString(36).substr(2, 3)}`,
      name: data.name || 'Mountain Product',
      shortDescription: data.shortDescription || '',
      longDescription: data.longDescription || '',
      category: safeCategory,
      subcategory: data.subcategory || (safeCategory === 'SALAJEET' ? 'Pure Salajeet' : safeCategory === 'NATURAL_WELLNESS' ? 'Alpine Wellness' : 'Dry Fruits'),
      grade: data.grade || 'Standard',
      sellerId: sellerObj?.id || sellerIdToUse || 'sel_platform_direct',
      sellerName: sellerObj?.businessName || data.sellerName || 'SARO Reserve Direct',
      producerId: data.producerId || 'prod_farooq_hunza',
      producerName: data.producerName || sellerObj?.ownerName || actor.name || 'Master Producer',
      valley: data.valley || sellerObj?.valley || 'Hunza Valley',
      district: data.district || sellerObj?.district || 'Hunza',
      altitudeMeters: data.altitudeMeters || 2400,
      weightGrams: data.weightGrams ? Number(data.weightGrams) : undefined,
      ownershipModel: data.ownershipModel || 'PLATFORM_OWNED',
      pricePKR: Number(data.pricePKR) || 1000,
      compareAtPricePKR: data.compareAtPricePKR ? Number(data.compareAtPricePKR) : undefined,
      sku: data.sku || `SR-GB-${Math.floor(100 + Math.random() * 900)}`,
      stockQuantity: typeof data.stockQuantity === 'number' ? data.stockQuantity : 25,
      reservedQuantity: 0,
      minOrderQuantity: data.minOrderQuantity || 1,
      mainImage: data.mainImage || DEFAULT_PRODUCT_IMG,
      galleryImages: data.galleryImages && data.galleryImages.length > 0 ? data.galleryImages : [data.mainImage || DEFAULT_PRODUCT_IMG],
      status: isAdminActor ? (data.status || 'APPROVED') : 'PENDING_APPROVAL',
      isFeatured: Boolean(data.isFeatured),
      rating: 5.0,
      reviewCount: 0,
      traceCode: data.traceCode || `GB-NEW-${Math.floor(1000 + Math.random() * 9000)}`,
      certifications: data.certifications || ['Origin Verified'],
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    };

    db.products.unshift(newProduct);
    persistDb(true);
    addAuditLog(actor.name, actor.role, 'PRODUCT_CREATED', 'Product', newProduct.id, `Created product "${newProduct.name}" (${newProduct.status})`, actor.id);
    broadcastSSE('PRODUCT_CREATED', newProduct, { public: true });
    return newProduct;
  },

  updateProduct: (id: string, updates: Partial<Product>, actor: { id: string; name: string; role: any; sellerId?: string }) => {
    const index = db.products.findIndex((p) => p.id === id);
    if (index === -1) return null;

    if (actor.role === 'SELLER' && db.products[index].sellerId !== actor.sellerId) {
      throw new Error('Forbidden: Cannot modify products belonging to another store');
    }

    if ((updates.category as string) === 'GEMSTONES') {
      throw new Error('Gemstone listings are disabled on this platform.');
    }

    db.products[index] = {
      ...db.products[index],
      ...updates,
      updatedAt: new Date().toISOString()
    };

    const updated = db.products[index];
    persistDb(true);
    addAuditLog(actor.name, actor.role, 'PRODUCT_UPDATED', 'Product', id, `Updated product "${updated.name}"`, actor.id);
    broadcastSSE('PRODUCT_UPDATED', updated);
    return updated;
  },

  setProductStatus: (id: string, status: Product['status'], actor: { id: string; name: string; role: any }, notes?: string) => {
    const index = db.products.findIndex((p) => p.id === id);
    if (index === -1) return null;

    db.products[index].status = status;
    db.products[index].updatedAt = new Date().toISOString();

    const updated = db.products[index];
    persistDb(true);
    addAuditLog(actor.name, actor.role, `PRODUCT_STATUS_${status}`, 'Product', id, notes || `Status changed to ${status}`, actor.id);
    
    const seller = db.sellers.find((s) => s.id === updated.sellerId);
    if (seller) {
      addNotification(
        seller.userId,
        `Product ${status === 'APPROVED' ? 'Approved' : 'Status Updated'}`,
        `Your product "${updated.name}" is now ${status.replace(/_/g, ' ').toLowerCase()}.${notes ? ` Note: ${notes}` : ''}`,
        status === 'APPROVED' ? 'QC' : 'INFO',
        `/seller/products`
      );
    }

    broadcastSSE('PRODUCT_STATUS_CHANGED', updated);
    return updated;
  },

  deleteProduct: (id: string, actor: { id: string; name: string; role: any; sellerId?: string }) => {
    const index = db.products.findIndex((p) => p.id === id);
    if (index === -1) return false;

    if (actor.role === 'SELLER' && db.products[index].sellerId !== actor.sellerId) {
      throw new Error('Forbidden: Cannot delete product belonging to another store');
    }

    const removed = db.products.splice(index, 1)[0];
    persistDb(true);
    addAuditLog(actor.name, actor.role, 'PRODUCT_DELETED', 'Product', id, `Deleted product "${removed.name}"`, actor.id);
    broadcastSSE('PRODUCT_DELETED', { id, name: removed.name });
    return true;
  },

  // --------------------------------------------------
  // MULTI-SELLER ORDERS & TRANSACTIONAL INVENTORY
  // --------------------------------------------------
  getOrdersForUser: (user: AuthTokenPayload) => {
    if (['SUPER_ADMIN', 'ADMIN', 'OPERATIONS_MANAGER', 'FINANCE_MANAGER'].includes(user.role)) {
      return db.orders;
    }

    if (user.role === 'SELLER' && user.sellerId) {
      // Return orders containing this seller's items, with other items isolated
      return db.orders
        .filter((o) => o.items.some((it) => it.sellerId === user.sellerId))
        .map((o) => {
          const sellerItems = o.items.filter((it) => it.sellerId === user.sellerId);
          const sellerShipments = (o.shipments || []).filter((s) => s.sellerId === user.sellerId);
          return {
            ...o,
            items: sellerItems,
            shipments: sellerShipments,
            subtotalPKR: sellerItems.reduce((acc, it) => acc + it.totalPricePKR, 0),
            totalAmountPKR: sellerItems.reduce((acc, it) => acc + it.totalPricePKR, 0)
          };
        });
    }

    if (user.role === 'BUYER') {
      return db.orders.filter(
        (o) =>
          o.buyerId === user.userId ||
          (o.buyerEmail && user.email && o.buyerEmail.toLowerCase() === user.email.toLowerCase())
      );
    }

    return [];
  },

  getOrderByIdScoped: (orderId: string, user?: AuthTokenPayload) => {
    const order = db.orders.find((o) => o.id === orderId || o.orderNumber === orderId);
    if (!order) return null;

    if (!user) return order; // Public status check or checkout confirmation

    if (['SUPER_ADMIN', 'ADMIN', 'OPERATIONS_MANAGER', 'FINANCE_MANAGER'].includes(user.role)) {
      return order;
    }

    if (user.role === 'BUYER') {
      if (order.buyerId === user.userId) return order;
      return null; // IDOR protected
    }

    if (user.role === 'SELLER' && user.sellerId) {
      const hasSellerItems = order.items.some((it) => it.sellerId === user.sellerId);
      if (!hasSellerItems) return null; // IDOR protected: Forbidden

      const sellerItems = order.items.filter((it) => it.sellerId === user.sellerId);
      const sellerShipments = (order.shipments || []).filter((s) => s.sellerId === user.sellerId);
      return {
        ...order,
        items: sellerItems,
        shipments: sellerShipments,
        subtotalPKR: sellerItems.reduce((acc, it) => acc + it.totalPricePKR, 0),
        totalAmountPKR: sellerItems.reduce((acc, it) => acc + it.totalPricePKR, 0)
      };
    }

    return null;
  },

  createOrder: (orderInput: any, authenticatedBuyer?: AuthTokenPayload) => {
    const rawItems = orderInput.items || [];
    if (rawItems.length === 0) {
      throw new Error('Order must contain at least one item');
    }

    // Normalize both OrderItem and CartItem payloads
    const items: OrderItem[] = rawItems.map((it: any, idx: number) => {
      const pId = it.productId || it.product?.id;
      const product = db.products.find((p) => p.id === pId);
      const unitPrice = Number(it.unitPricePKR || it.product?.pricePKR || product?.pricePKR || 0);
      const qty = Number(it.quantity || 1);
      return {
        id: it.id || `oi_${Date.now()}_${idx}`,
        productId: pId,
        productName: it.productName || it.product?.name || product?.name || 'SARO Product',
        productImage: it.productImage || it.product?.mainImage || product?.mainImage || DEFAULT_PRODUCT_IMG,
        sellerId: it.sellerId || it.product?.sellerId || product?.sellerId || 'sel_platform_direct',
        sellerName: it.sellerName || it.product?.sellerName || product?.sellerName || 'SARO Direct',
        producerName: it.producerName || it.product?.producerName || product?.producerName,
        batchNumber: it.batchNumber || product?.batchNumber,
        traceCode: it.traceCode || product?.traceCode,
        quantity: qty,
        unitPricePKR: unitPrice,
        totalPricePKR: Number(it.totalPricePKR) || unitPrice * qty,
        sellerCommissionRate: it.sellerCommissionRate,
        sellerPayoutAmountPKR: it.sellerPayoutAmountPKR
      };
    });

    // 1. Transactional Inventory Check & Safe Reservation Locking
    const outOfStockItems: string[] = [];
    items.forEach((it) => {
      const product = db.products.find((p) => p.id === it.productId);
      if (!product || product.stockQuantity < it.quantity) {
        outOfStockItems.push(`${it.productName} (Available: ${product?.stockQuantity || 0}, Requested: ${it.quantity})`);
      }
    });

    if (outOfStockItems.length > 0) {
      throw new Error(`Inventory Insufficient: ${outOfStockItems.join(', ')}`);
    }

    // 2. Decrement inventory safely
    items.forEach((it) => {
      const p = db.products.find((x) => x.id === it.productId);
      if (p) {
        p.stockQuantity -= it.quantity;
        p.reservedQuantity = (p.reservedQuantity || 0) + it.quantity;
        p.salesCount = (p.salesCount || 0) + it.quantity;
      }
    });

    const subtotalPKR = orderInput.subtotalPKR || items.reduce((acc, it) => acc + (it.totalPricePKR || 0), 0);
    const shippingFeePKR = typeof orderInput.shippingFeePKR === 'number' ? orderInput.shippingFeePKR : (subtotalPKR >= 5000 ? 0 : 250);
    const discountPKR = orderInput.discountPKR || 0;
    const totalAmountPKR = Math.max(0, subtotalPKR - discountPKR + shippingFeePKR);

    // 3. Decompose Shipments
    const sellerMap = new Map<string, OrderItem[]>();
    items.forEach((it) => {
      const existing = sellerMap.get(it.sellerId) || [];
      existing.push(it);
      sellerMap.set(it.sellerId, existing);
    });

    const addr = orderInput.shippingAddress || {};
    const shipments = Array.from(sellerMap.entries()).map(([selId, selItems], idx) => {
      const sellerObj = db.sellers.find((s) => s.id === selId);
      return {
        id: `shp_${Date.now()}_${idx}`,
        sellerId: selId,
        sellerName: sellerObj?.businessName || selItems[0]?.sellerName || 'SARO Reserve Direct',
        carrierName: 'TCS Express Pakistan',
        trackingNumber: '',
        trackingUrl: 'https://www.tcsexpress.com/tracking',
        status: 'PENDING' as const,
        items: selItems.map((i) => i.id || i.productId),
        estimatedDelivery: '3-5 Business Days',
        originHub: `${sellerObj?.valley || 'Hunza'}, Gilgit-Baltistan`,
        destinationCity: addr.city || 'Islamabad'
      };
    });

    // Cash on Delivery Only
    const method: Order['paymentMethod'] = 'CASH_ON_DELIVERY';

    const orderNumber = `KO-2026-${Math.floor(10000 + Math.random() * 90000)}`;
    const newOrder: Order = {
      id: `ord_${Date.now()}_${Math.random().toString(36).substr(2, 4)}`,
      orderNumber,
      buyerId: authenticatedBuyer?.userId || orderInput.buyerId || 'usr_buyer_guest',
      buyerName: orderInput.buyerName || authenticatedBuyer?.name || addr.fullName || 'Guest Customer',
      buyerEmail: orderInput.buyerEmail || authenticatedBuyer?.email || addr.email || 'customer@example.com',
      buyerPhone: orderInput.buyerPhone || addr.phone || '+92 300 1234567',
      items,
      shippingAddress: {
        fullName: addr.fullName || orderInput.buyerName || 'Customer',
        phone: addr.phone || orderInput.buyerPhone || '+92 300 1234567',
        email: addr.email || orderInput.buyerEmail || 'customer@example.com',
        addressLine1: addr.addressLine1 || addr.street || 'House 42, Street 18',
        addressLine2: addr.addressLine2,
        area: addr.area || '',
        city: addr.city || 'Islamabad',
        provinceState: addr.provinceState || addr.province || 'Islamabad Capital Territory',
        postalCode: addr.postalCode || '',
        country: addr.country || 'Pakistan',
        deliveryLabel: addr.deliveryLabel === 'OFFICE' ? 'OFFICE' : 'HOME',
        deliveryInstructions: addr.deliveryInstructions || orderInput.notes || ''
      },
      subtotalPKR,
      discountPKR,
      shippingFeePKR,
      totalAmountPKR,
      paymentMethod: method,
      paymentStatus: 'PENDING',
      paymentTransactionId: `COD-PK-${Math.floor(10000000 + Math.random() * 90000000)}`,
      status: 'CONFIRMED',
      shipments,
      notes: orderInput.notes || addr.deliveryInstructions || 'Cash on Delivery — Call before delivery',
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    };

    db.orders.unshift(newOrder);

    // 4. Create Escrow Ledger Entries per Seller
    sellerMap.forEach((selItems, selId) => {
      const sellerGross = selItems.reduce((acc, it) => acc + it.totalPricePKR, 0);
      const sellerObj = db.sellers.find((s) => s.id === selId);
      const commissionRate = sellerObj?.commissionRate || 10;
      const commissionAmount = (sellerGross * commissionRate) / 100;
      const netPayable = sellerGross - commissionAmount;

      const ledgerEntry: LedgerEntry = {
        id: `led_${Date.now()}_${Math.random().toString(36).substr(2, 4)}`,
        sellerId: selId,
        orderId: newOrder.id,
        orderNumber: newOrder.orderNumber,
        type: 'ORDER_CREDIT',
        amountPKR: sellerGross,
        commissionRate,
        commissionAmountPKR: commissionAmount,
        netPayoutPKR: netPayable,
        balanceAfterPKR: netPayable,
        description: `Escrow Credit for Order #${newOrder.orderNumber} (${selItems.length} items)`,
        status: 'AVAILABLE',
        createdAt: new Date().toISOString()
      };
      db.ledgerEntries.unshift(ledgerEntry);

      // Notify seller
      if (sellerObj) {
        sellerObj.totalSalesCount = (sellerObj.totalSalesCount || 0) + selItems.length;
        sellerObj.totalRevenuePKR = (sellerObj.totalRevenuePKR || 0) + sellerGross;

        addNotification(
          sellerObj.userId,
          `New Order Received #${newOrder.orderNumber}`,
          `You received a new order for ${selItems.map((i) => i.productName).join(', ')} worth PKR ${sellerGross.toLocaleString()}`,
          'ORDER',
          `/seller/orders`
        );
        broadcastSSE('ORDER_RECEIVED_SELLER', { orderId: newOrder.id, items: selItems }, { targetSellerId: selId });
      }
    });

    // Notify Buyer
    if (authenticatedBuyer?.userId) {
      addNotification(
        authenticatedBuyer.userId,
        `Order Confirmed #${newOrder.orderNumber}`,
        `Your Cash on Delivery order of PKR ${totalAmountPKR.toLocaleString()} is confirmed. Pay cash to the rider on delivery.`,
        'ORDER',
        `/account/orders`
      );
    }

    // Notify Operations & Finance
    broadcastSSE('ORDER_CREATED', newOrder, { targetRoles: ['SUPER_ADMIN', 'ADMIN', 'OPERATIONS_MANAGER', 'FINANCE_MANAGER'] });
    broadcastSSE('INVENTORY_CHANGED', { products: db.products.map((p) => ({ id: p.id, stock: p.stockQuantity })) });

    persistDb(true);
    addAuditLog(newOrder.buyerName, 'BUYER', 'ORDER_PLACED', 'Order', newOrder.id, `Placed order #${newOrder.orderNumber} (${method}) totaling PKR ${totalAmountPKR.toLocaleString()}`, newOrder.buyerId);

    return newOrder;
  },

  updateOrderStatus: (
    id: string,
    status: Order['status'],
    actor: { id: string; name: string; role: any; sellerId?: string },
    shipmentInfo?: any
  ) => {
    const index = db.orders.findIndex((o) => o.id === id);
    if (index === -1) return null;

    if (actor.role === 'BUYER' && (db.orders[index].buyerId !== actor.id || status !== 'CANCELLED')) {
      throw new Error('Forbidden: Buyers can only cancel their own orders');
    }

    // Handle cancellation: Restock inventory
    if (status === 'CANCELLED' && db.orders[index].status !== 'CANCELLED') {
      db.orders[index].items.forEach((it) => {
        const product = db.products.find((p) => p.id === it.productId);
        if (product) {
          product.stockQuantity += it.quantity;
          product.reservedQuantity = Math.max(0, (product.reservedQuantity || 0) - it.quantity);
        }
      });
      broadcastSSE('INVENTORY_CHANGED', { products: db.products.map((p) => ({ id: p.id, stock: p.stockQuantity })) });
    }

    db.orders[index].status = status;
    db.orders[index].updatedAt = new Date().toISOString();

    if (shipmentInfo && db.orders[index].shipments) {
      db.orders[index].shipments = db.orders[index].shipments.map((s) => {
        if (!actor.sellerId || s.sellerId === actor.sellerId) {
          return {
            ...s,
            ...shipmentInfo,
            trackingUrl: shipmentInfo.trackingUrl || s.trackingUrl || 'https://www.tcsexpress.com/tracking',
            shippedAt: (status === 'SHIPPED' || status === 'IN_TRANSIT') && !s.shippedAt ? new Date().toISOString() : s.shippedAt,
            status: status === 'DELIVERED' ? 'DELIVERED' : status === 'SHIPPED' || status === 'IN_TRANSIT' ? 'IN_TRANSIT' : s.status
          };
        }
        return s;
      });
    }

    const updated = db.orders[index];
    persistDb(true);
    addAuditLog(actor.name, actor.role, `ORDER_STATUS_${status}`, 'Order', id, `Order status updated to ${status}`, actor.id);

    // Notify buyer
    if (updated.buyerId) {
      const trk = updated.shipments?.find((s) => s.trackingNumber)?.trackingNumber;
      addNotification(
        updated.buyerId,
        `Order #${updated.orderNumber} Status: ${status.replace(/_/g, ' ')}`,
        trk
          ? `Order #${updated.orderNumber} is now ${status.replace(/_/g, ' ')}. TCS Tracking ID: ${trk}`
          : `Your order #${updated.orderNumber} is now marked as ${status.replace(/_/g, ' ')}.`,
        'ORDER',
        `/account/orders`
      );
    }

    broadcastSSE('ORDER_STATUS_CHANGED', updated);
    return updated;
  },

  updateOrderTracking: (
    id: string,
    payload: { trackingNumber: string; carrierName?: string; status?: Order['status']; notes?: string },
    actor: { id: string; name: string; role: any; sellerId?: string }
  ) => {
    const index = db.orders.findIndex((o) => o.id === id);
    if (index === -1) return null;

    const cleanTracking = (payload.trackingNumber || '').trim();
    if (!cleanTracking) {
      throw new Error('Please provide a valid TCS Tracking ID.');
    }

    const order = db.orders[index];
    if (actor.role === 'SELLER') {
      const ownsItem = order.items.some((it) => it.sellerId === actor.sellerId);
      if (!ownsItem) {
        throw new Error('Forbidden: Cannot update tracking for an order belonging to another store');
      }
    }

    const carrierName = (payload.carrierName || 'TCS Express Pakistan').trim();
    if (!order.shipments || order.shipments.length === 0) {
      order.shipments = [
        {
          id: `shp_${Date.now()}`,
          sellerId: actor.sellerId || order.items[0]?.sellerId,
          sellerName: order.items[0]?.sellerName || 'SARO Origin Store',
          carrierName,
          trackingNumber: cleanTracking,
          trackingUrl: 'https://www.tcsexpress.com/tracking',
          status: 'IN_TRANSIT',
          shippedAt: new Date().toISOString(),
          estimatedDelivery: '3-4 Business Days',
          originHub: 'Gilgit-Baltistan Hub',
          destinationCity: order.shippingAddress?.city || 'Islamabad',
          notes: payload.notes
        }
      ];
    } else {
      order.shipments = order.shipments.map((s) => {
        if (actor.role !== 'SELLER' || !actor.sellerId || s.sellerId === actor.sellerId) {
          return {
            ...s,
            carrierName,
            trackingNumber: cleanTracking,
            trackingUrl: 'https://www.tcsexpress.com/tracking',
            shippedAt: s.shippedAt || new Date().toISOString(),
            notes: payload.notes || s.notes,
            status: payload.status === 'DELIVERED' ? 'DELIVERED' : 'IN_TRANSIT'
          };
        }
        return s;
      });
    }

    if (payload.status) {
      order.status = payload.status;
    } else if (order.status === 'CONFIRMED' || order.status === 'PROCESSING' || order.status === 'READY_TO_SHIP') {
      order.status = 'IN_TRANSIT';
    }
    order.updatedAt = new Date().toISOString();

    persistDb(true);
    addAuditLog(actor.name, actor.role, 'ORDER_TRACKING_UPDATED', 'Order', id, `Assigned ${carrierName} Tracking ID ${cleanTracking} to Order #${order.orderNumber}`, actor.id);

    if (order.buyerId) {
      addNotification(
        order.buyerId,
        `TCS Tracking ID Added — #${order.orderNumber}`,
        `Your parcel has been assigned ${carrierName} Tracking ID: ${cleanTracking}.`,
        'ORDER',
        `/account/orders`
      );
    }

    broadcastSSE('ORDER_STATUS_CHANGED', order);
    return order;
  },

  verifyOrderPayment: (
    id: string,
    payload: { paymentStatus: Order['paymentStatus']; transactionId?: string; notes?: string },
    actor: { id: string; name: string; role: any }
  ) => {
    const index = db.orders.findIndex((o) => o.id === id);
    if (index === -1) return null;

    const order = db.orders[index];
    order.paymentStatus = payload.paymentStatus;
    if (payload.transactionId) {
      order.paymentTransactionId = payload.transactionId;
    }
    if (payload.paymentStatus === 'PAID') {
      order.paymentVerifiedAt = new Date().toISOString();
      order.paymentVerifiedBy = actor.name;
    }
    if (payload.notes) {
      order.notes = payload.notes;
    }
    order.updatedAt = new Date().toISOString();

    persistDb(true);
    addAuditLog(actor.name, actor.role, `PAYMENT_${payload.paymentStatus}`, 'Order', id, `Payment status marked ${payload.paymentStatus} for #${order.orderNumber}`, actor.id);

    if (order.buyerId) {
      addNotification(
        order.buyerId,
        `Payment ${payload.paymentStatus === 'PAID' ? 'Verified' : 'Updated'} — #${order.orderNumber}`,
        payload.paymentStatus === 'PAID'
          ? `Cash on Delivery payment (${order.paymentTransactionId}) has been marked collected.`
          : `Payment status updated to ${payload.paymentStatus}.`,
        'ORDER',
        `/account/orders`
      );
    }

    broadcastSSE('ORDER_STATUS_CHANGED', order);
    return order;
  },

  getOrderTrackingPublic: (orderNumber: string) => {
    const clean = (orderNumber || '').trim().toUpperCase();
    const order = db.orders.find(
      (o) =>
        o.orderNumber.toUpperCase() === clean ||
        (o.shipments || []).some((s) => (s.trackingNumber || '').toUpperCase() === clean)
    );
    if (!order) return null;
    return {
      orderNumber: order.orderNumber,
      status: order.status,
      paymentMethod: order.paymentMethod,
      paymentStatus: order.paymentStatus,
      destinationCity: order.shippingAddress?.city,
      createdAt: order.createdAt,
      updatedAt: order.updatedAt,
      shipments: (order.shipments || []).map((s) => ({
        carrierName: s.carrierName,
        trackingNumber: s.trackingNumber,
        trackingUrl: s.trackingUrl || 'https://www.tcsexpress.com/tracking',
        status: s.status,
        originHub: s.originHub,
        destinationCity: s.destinationCity,
        shippedAt: s.shippedAt,
        estimatedDelivery: s.estimatedDelivery
      }))
    };
  },

  // --------------------------------------------------
  // SELLERS REPOSITORY
  // --------------------------------------------------
  getSellers: () => db.sellers,
  getSellerById: (id: string) => db.sellers.find((s) => s.id === id || s.userId === id),

  applySeller: (data: Partial<SellerProfile>, user?: AuthTokenPayload) => {
    const userId = user?.userId || data.userId || `usr_sel_${Date.now()}`;
    const existingStore = db.sellers.find((s) => s.userId === userId);
    if (existingStore) {
      throw new Error(`You already have a registered store "${existingStore.businessName}" (${existingStore.status.replace(/_/g, ' ')}).`);
    }

    const newSeller: SellerProfile = {
      id: `sel_${Date.now()}_${Math.random().toString(36).substr(2, 4)}`,
      userId,
      businessName: data.businessName || 'New Mountain Store',
      ownerName: data.ownerName || user?.name || 'Merchant Name',
      contactPerson: data.ownerName || user?.name || 'Merchant Name',
      email: data.email || user?.email || 'seller@example.com',
      phone: data.phone || '+92 300 0000000',
      cnicNumber: data.cnicNumber || '71501-1234567-1',
      businessRegNumber: data.businessRegNumber || '',
      district: data.district || 'Hunza',
      valley: data.valley || 'Hunza Valley',
      region: data.region || 'Gilgit-Baltistan',
      address: data.address || 'Main Bazaar, Karimabad, Hunza',
      categories: sanitizeCategories(data.categories),
      description: data.description || 'Authentic Gilgit-Baltistan Salajeet and dry fruits collective.',
      logo: data.logo || DEFAULT_PRODUCT_IMG,
      banner: data.banner || DEFAULT_HERO_IMG,
      status: 'UNDER_REVIEW',
      commissionRate: 10,
      rating: 5.0,
      totalSalesCount: 0,
      totalRevenuePKR: 0,
      joinedAt: new Date().toISOString().split('T')[0],
      documents: data.documents || [],
      bankDetails: (data.bankDetails && 'branchCity' in data.bankDetails) ? data.bankDetails : {
        bankName: 'Habib Bank Limited (Gilgit Branch)',
        accountTitle: data.businessName || 'Merchant Account',
        accountNumber: '00123456789012',
        iban: 'PK00HABB0012345678901201',
        branchCity: 'Gilgit'
      }
    };

    db.sellers.push(newSeller);

    let safeUser: Omit<User, 'passwordHash'> | undefined;
    const userRec = db.users.find((u) => u.id === userId);
    if (userRec) {
      userRec.sellerId = newSeller.id;
      if (userRec.role === 'BUYER') {
        userRec.role = 'SELLER';
        userRec.permissions = ROLE_PERMISSIONS['SELLER'];
      }
      userRec.updatedAt = new Date().toISOString();
      const { passwordHash, ...rest } = userRec;
      safeUser = rest;
    }

    persistDb(true);
    addAuditLog(newSeller.ownerName, 'SELLER', 'SELLER_APPLICATION', 'SellerProfile', newSeller.id, `New store registration from "${newSeller.businessName}"`, userId);
    broadcastSSE('SELLER_APPLICATION_SUBMITTED', newSeller, { targetRoles: ['SUPER_ADMIN', 'ADMIN', 'OPERATIONS_MANAGER'] });
    return { seller: newSeller, user: safeUser };
  },

  updateSellerStatus: (
    id: string,
    status: SellerProfile['status'],
    commission?: number,
    actor = { id: 'admin', name: 'Super Admin', role: 'SUPER_ADMIN' },
    notes?: string
  ) => {
    const index = db.sellers.findIndex((s) => s.id === id);
    if (index === -1) return null;

    db.sellers[index].status = status;
    if (notes !== undefined) {
      db.sellers[index].statusReason = notes;
    }
    if (typeof commission === 'number') {
      db.sellers[index].commissionRate = commission;
    }

    const updated = db.sellers[index];
    persistDb(true);
    addAuditLog(actor.name, actor.role, `SELLER_STATUS_${status}`, 'SellerProfile', id, notes || `Store status updated to ${status}`, actor.id);

    addNotification(
      updated.userId,
      `Store ${status.replace(/_/g, ' ')}`,
      `Your store "${updated.businessName}" has been marked as ${status.replace(/_/g, ' ')}.${notes ? ` Note: ${notes}` : ''}`,
      'SECURITY',
      `/seller/dashboard`
    );

    broadcastSSE('SELLER_STATUS_CHANGED', updated);
    return updated;
  },

  // --------------------------------------------------
  // PAYOUTS & FINANCIAL DISBURSEMENTS
  // --------------------------------------------------
  getPayoutsForUser: (user: AuthTokenPayload) => {
    if (['SUPER_ADMIN', 'ADMIN', 'FINANCE_MANAGER'].includes(user.role)) {
      return db.payouts;
    }
    if (user.role === 'SELLER' && user.sellerId) {
      return db.payouts.filter((p) => p.sellerId === user.sellerId);
    }
    return [];
  },

  requestPayout: (seller: { id: string; name: string; sellerId: string }, amountPKR: number, bankAccount?: any) => {
    // Check available balance in ledger
    const sellerLedger = db.ledgerEntries.filter((l) => l.sellerId === seller.sellerId && l.type === 'ORDER_CREDIT');
    const existingPayouts = db.payouts.filter((p) => p.sellerId === seller.sellerId && p.status !== 'HOLD');
    const totalEarned = sellerLedger.reduce((acc, l) => acc + (l.netPayoutPKR || l.amountPKR || 0), 0);
    const totalPaidOut = existingPayouts.reduce((acc, p) => acc + p.amountPKR, 0);
    const availableBalance = Math.max(0, totalEarned - totalPaidOut);

    if (amountPKR > availableBalance && availableBalance > 0) {
      throw new Error(`Requested amount PKR ${amountPKR.toLocaleString()} exceeds available balance of PKR ${availableBalance.toLocaleString()}`);
    }

    const newPayout: SellerPayout = {
      id: `pay_${Date.now()}_${Math.random().toString(36).substr(2, 4)}`,
      sellerId: seller.sellerId,
      sellerName: seller.name,
      amountPKR,
      bankAccount: bankAccount || {
        bankName: 'HBL Gilgit Regional Branch',
        accountTitle: seller.name,
        accountNumber: '1234-5678-9012',
        iban: 'PK00HABB123456789012'
      },
      status: 'PAYOUT_REQUESTED',
      requestedAt: new Date().toISOString()
    };

    db.payouts.unshift(newPayout);
    persistDb();
    addAuditLog(seller.name, 'SELLER', 'PAYOUT_REQUESTED', 'SellerPayout', newPayout.id, `Requested payout disbursement of PKR ${amountPKR.toLocaleString()}`, seller.id);
    
    // Notify finance
    broadcastSSE('PAYOUT_REQUESTED', newPayout, { targetRoles: ['SUPER_ADMIN', 'FINANCE_MANAGER'] });
    return newPayout;
  },

  updatePayoutStatus: (
    id: string,
    status: SellerPayout['status'],
    referenceNumber?: string,
    adminNotes?: string,
    actor = { id: 'usr_fin', name: 'Finance Manager', role: 'FINANCE_MANAGER' }
  ) => {
    const index = db.payouts.findIndex((p) => p.id === id);
    if (index === -1) return null;

    db.payouts[index].status = status;
    if (referenceNumber) db.payouts[index].referenceNumber = referenceNumber;
    if (adminNotes) db.payouts[index].adminNotes = adminNotes;
    if (status === 'PAID') db.payouts[index].processedAt = new Date().toISOString();

    const updated = db.payouts[index];
    persistDb();
    addAuditLog(actor.name, actor.role, `PAYOUT_${status}`, 'SellerPayout', id, `Payout marked as ${status}${referenceNumber ? ` (Ref: ${referenceNumber})` : ''}`, actor.id);

    // Notify seller
    const seller = db.sellers.find((s) => s.id === updated.sellerId);
    if (seller) {
      addNotification(
        seller.userId,
        `Payout Disbursement ${status}`,
        `Your payout of PKR ${updated.amountPKR.toLocaleString()} has been processed.${referenceNumber ? ` Reference: ${referenceNumber}` : ''}`,
        'PAYOUT',
        `/seller/payouts`
      );
    }

    broadcastSSE('PAYOUT_STATUS_CHANGED', updated);
    return updated;
  },

  // --------------------------------------------------
  // REVIEWS & Q&A
  // --------------------------------------------------
  getReviews: (productId?: string) => {
    if (productId) {
      return db.reviews.filter((r) => r.productId === productId);
    }
    return db.reviews;
  },

  addReview: (data: Omit<Review, 'id' | 'createdAt'>, user?: AuthTokenPayload) => {
    const newReview: Review = {
      ...data,
      id: `rev_${Date.now()}_${Math.random().toString(36).substr(2, 4)}`,
      buyerId: user?.userId || data.buyerId,
      buyerName: user?.name || data.buyerName || 'Verified Buyer',
      status: 'PUBLISHED',
      isVerifiedPurchase: true,
      createdAt: new Date().toISOString()
    };

    db.reviews.unshift(newReview);

    // Update product rating average
    const productReviews = db.reviews.filter((r) => r.productId === data.productId);
    const avgRating = productReviews.reduce((acc, r) => acc + r.rating, 0) / productReviews.length;
    const pIndex = db.products.findIndex((p) => p.id === data.productId);
    if (pIndex !== -1) {
      db.products[pIndex].rating = Number(avgRating.toFixed(1));
      db.products[pIndex].reviewCount = productReviews.length;
    }

    persistDb();
    addAuditLog(newReview.buyerName, 'BUYER', 'REVIEW_ADDED', 'Review', newReview.id, `Submitted ${data.rating}★ review for "${data.productName}"`, user?.userId);
    broadcastSSE('REVIEW_ADDED', newReview);
    return newReview;
  },

  replyReview: (reviewId: string, replyText: string, sellerName = 'Verified Merchant', sellerId?: string) => {
    const index = db.reviews.findIndex((r) => r.id === reviewId);
    if (index === -1) return null;

    db.reviews[index].sellerReply = replyText;
    const updated = db.reviews[index];
    persistDb();
    broadcastSSE('REVIEW_REPLIED', updated);
    return updated;
  },

  getQAs: (productId?: string) => {
    if (productId) {
      return db.qas.filter((q) => q.productId === productId);
    }
    return db.qas;
  },

  askQuestion: (productId: string, question: string, user?: AuthTokenPayload) => {
    const product = db.products.find((p) => p.id === productId);
    const newQA: ProductQA = {
      id: `qa_${Date.now()}_${Math.random().toString(36).substr(2, 4)}`,
      productId,
      productName: product?.name || 'Mountain Product',
      question,
      askedBy: user?.name || 'Customer',
      askedDate: new Date().toISOString().split('T')[0]
    };

    db.qas.unshift(newQA);
    persistDb();
    broadcastSSE('QA_ASKED', newQA);
    return newQA;
  },

  answerQuestion: (qaId: string, answer: string, answeredBy = 'Producer / QC') => {
    const index = db.qas.findIndex((q) => q.id === qaId);
    if (index === -1) return null;

    db.qas[index].answer = answer;
    db.qas[index].answeredBy = answeredBy;
    db.qas[index].answeredDate = new Date().toISOString().split('T')[0];

    const updated = db.qas[index];
    persistDb();
    broadcastSSE('QA_ANSWERED', updated);
    return updated;
  },

  // --------------------------------------------------
  // SUPPORT TICKETS
  // --------------------------------------------------
  getTicketsForUser: (user: AuthTokenPayload) => {
    if (['SUPER_ADMIN', 'ADMIN', 'CUSTOMER_SUPPORT'].includes(user.role)) {
      return db.tickets;
    }
    return db.tickets.filter((t) => t.userId === user.userId);
  },

  getTicketById: (ticketId: string, user: AuthTokenPayload) => {
    const ticket = db.tickets.find((t) => t.id === ticketId || t.ticketNumber === ticketId);
    if (!ticket) return null;

    if (!['SUPER_ADMIN', 'ADMIN', 'CUSTOMER_SUPPORT'].includes(user.role) && ticket.userId !== user.userId) {
      return null; // IDOR protected
    }
    return ticket;
  },

  createTicket: (data: Partial<SupportTicket>, user: AuthTokenPayload) => {
    const newTicket: SupportTicket = {
      id: `tkt_${Date.now()}_${Math.random().toString(36).substr(2, 4)}`,
      ticketNumber: `TKT-2026-${Math.floor(100 + Math.random() * 900)}`,
      userId: user.userId,
      userName: user.name,
      userRole: user.role,
      userEmail: user.email,
      category: data.category || 'ORDER',
      subject: data.subject || 'Inquiry',
      status: 'OPEN',
      priority: data.priority || 'MEDIUM',
      relatedOrderId: data.relatedOrderId,
      messages: [
        {
          id: `msg_${Date.now()}`,
          senderId: user.userId,
          senderName: user.name,
          senderRole: user.role,
          text: (data as any).initialMessage || (data as any).message || 'I require assistance with this request.',
          createdAt: new Date().toISOString()
        }
      ],
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    };

    db.tickets.unshift(newTicket);
    persistDb();
    addAuditLog(user.name, user.role, 'TICKET_CREATED', 'SupportTicket', newTicket.id, `Created support ticket #${newTicket.ticketNumber}: "${newTicket.subject}"`, user.userId);
    broadcastSSE('TICKET_CREATED', newTicket, { targetRoles: ['SUPER_ADMIN', 'ADMIN', 'CUSTOMER_SUPPORT'] });
    return newTicket;
  },

  addTicketMessage: (ticketId: string, text: string, user: AuthTokenPayload, status?: SupportTicket['status']) => {
    const index = db.tickets.findIndex((t) => t.id === ticketId);
    if (index === -1) return null;

    const ticket = db.tickets[index];
    if (!['SUPER_ADMIN', 'ADMIN', 'CUSTOMER_SUPPORT'].includes(user.role) && ticket.userId !== user.userId) {
      throw new Error('Forbidden: Cannot message a ticket you do not own');
    }

    const message = {
      id: `msg_${Date.now()}_${Math.random().toString(36).substr(2, 4)}`,
      senderId: user.userId,
      senderName: user.name,
      senderRole: user.role,
      text,
      createdAt: new Date().toISOString()
    };

    db.tickets[index].messages.push(message);
    db.tickets[index].updatedAt = new Date().toISOString();
    if (status) db.tickets[index].status = status;

    const updated = db.tickets[index];
    persistDb();

    // If support replied, notify ticket creator
    if (user.role === 'CUSTOMER_SUPPORT' || user.role === 'ADMIN' || user.role === 'SUPER_ADMIN') {
      if (ticket.userId && ticket.userId !== user.userId) {
        addNotification(
          ticket.userId,
          `Reply on Support Ticket #${ticket.ticketNumber}`,
          `${user.name} replied: "${text.substring(0, 80)}${text.length > 80 ? '...' : ''}"`,
          'INFO',
          `/account/support`
        );
      }
    }

    broadcastSSE('TICKET_UPDATED', updated);
    return updated;
  },

  // --------------------------------------------------
  // NOTIFICATIONS REPOSITORY
  // --------------------------------------------------
  getNotificationsForUser: (userId: string) => {
    return db.notifications.filter((n) => n.userId === userId);
  },

  markNotificationRead: (id: string, userId: string) => {
    const notif = db.notifications.find((n) => n.id === id && n.userId === userId);
    if (!notif) return null;

    notif.isRead = true;
    notif.read = true;
    persistDb();
    return notif;
  },

  markAllNotificationsRead: (userId: string) => {
    db.notifications.forEach((n) => {
      if (n.userId === userId) {
        n.isRead = true;
        n.read = true;
      }
    });
    persistDb();
    return { success: true };
  },

  // --------------------------------------------------
  // WHOLESALE & AUDITS
  // --------------------------------------------------
  getWholesaleLeads: () => db.wholesaleLeads,

  createWholesaleLead: (data: Partial<WholesaleInquiry>) => {
    const newLead: WholesaleInquiry = {
      id: `whl_${Date.now()}_${Math.random().toString(36).substr(2, 4)}`,
      companyName: data.companyName || 'Corporate Buyer',
      contactPerson: data.contactPerson || 'Purchasing Director',
      email: data.email || 'wholesale@partner.com',
      phone: data.phone || '+92 300 0000000',
      country: data.country || 'Pakistan',
      businessType: data.businessType || 'DISTRIBUTOR',
      categoriesOfInterest: data.categoriesOfInterest || ['MOUNTAIN_FOODS'],
      estimatedVolume: data.estimatedVolume || '500 KG / month',
      customRequirements: data.customRequirements || 'Bulk food grade packaging with certificate of origin',
      status: 'NEW',
      createdAt: new Date().toISOString()
    };

    db.wholesaleLeads.unshift(newLead);
    persistDb();
    addAuditLog(newLead.contactPerson, 'BUYER', 'WHOLESALE_LEAD', 'WholesaleInquiry', newLead.id, `New B2B Lead from ${newLead.companyName} (${newLead.country})`);
    broadcastSSE('WHOLESALE_LEAD_CREATED', newLead, { targetRoles: ['SUPER_ADMIN', 'ADMIN', 'OPERATIONS_MANAGER'] });
    return newLead;
  },

  getAuditLogs: () => db.auditLogs,

  // --------------------------------------------------
  // METRICS & LIVE AGGREGATIONS
  // --------------------------------------------------
  getAdminMetrics: () => {
    const totalOrders = db.orders.length;
    const grossSalesPKR = db.orders.reduce((acc, o) => acc + (o.totalAmountPKR || 0), 0);
    const platformCommissionPKR = db.orders.reduce((acc, o) => {
      return (
        acc +
        o.items.reduce(
          (iAcc, it) => iAcc + (it.totalPricePKR * (it.sellerCommissionRate || 10)) / 100,
          0
        )
      );
    }, 0);

    const pendingSellers = db.sellers.filter(
      (s) => s.status === 'UNDER_REVIEW' || s.status === 'SUBMITTED'
    ).length;
    const pendingProducts = db.products.filter((p) => p.status === 'PENDING_APPROVAL').length;
    const pendingPayoutsPKR = db.payouts
      .filter((p) => p.status === 'PAYOUT_REQUESTED')
      .reduce((acc, p) => acc + p.amountPKR, 0);

    return {
      grossSalesPKR,
      netCommissionPKR: platformCommissionPKR,
      totalOrders,
      totalSellers: db.sellers.length,
      totalProducts: db.products.length,
      pendingSellers,
      pendingProducts,
      pendingPayoutsPKR,
      totalCustomers: db.users.filter((u) => u.role === 'BUYER').length,
      realTimeConnectedClients: sseClients.size,
      lastDatabaseSync: db.meta.lastSaved,
      totalDatabaseMutations: db.meta.totalMutations
    };
  }
};
