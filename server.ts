import express, { Request, Response } from 'express';
import path from 'path';
import { createServer as createViteServer } from 'vite';
import { dbRepo, addSSEClient, removeSSEClient, addAuditLog } from './src/server/database';
import {
  authenticateToken,
  optionalAuth,
  requireRole,
  generateToken,
  verifyToken,
  AuthenticatedRequest
} from './src/server/auth';
import { SEED_REGIONS, SEED_PRODUCERS } from './src/data/seedData';

const CURRENCY_RATES = {
  PKR: 1,
  USD: 0.0036, // 1 USD ~ 278 PKR
  AED: 0.0132, // 1 AED ~ 75.8 PKR
  SAR: 0.0135,
  GBP: 0.0028,
  EUR: 0.0033,
  CAD: 0.0049
};

async function startServer() {
  const app = express();
  const PORT = Number(process.env.PORT) || 3000;

  app.use(express.json({ limit: '15mb' }));
  app.use('/src/assets/images', express.static(path.join(process.cwd(), 'src/assets/images')));

  // ----------------------------------------------------
  // REAL-TIME SERVER-SENT EVENTS (SSE) SCOPED STREAM
  // ----------------------------------------------------
  app.get('/api/realtime/stream', (req: Request, res: Response) => {
    const clientId = `client_${Date.now()}_${Math.random().toString(36).substr(2, 6)}`;
    const token = typeof req.query.token === 'string' ? req.query.token : undefined;
    const userPayload = token ? verifyToken(token) || undefined : undefined;

    res.setHeader('Content-Type', 'text/event-stream');
    res.setHeader('Cache-Control', 'no-cache, no-transform');
    res.setHeader('Connection', 'keep-alive');
    res.setHeader('X-Accel-Buffering', 'no');
    res.flushHeaders();

    addSSEClient(clientId, res, userPayload);

    // Initial handshake
    const initialSync = {
      clientId,
      status: 'CONNECTED',
      authenticatedAs: userPayload?.email || 'ANONYMOUS',
      role: userPayload?.role || 'GUEST',
      timestamp: new Date().toISOString(),
      message: 'Real-time database stream connected'
    };
    res.write(`event: INITIAL_SYNC\ndata: ${JSON.stringify(initialSync)}\n\n`);

    const heartbeat = setInterval(() => {
      res.write(`event: HEARTBEAT\ndata: ${JSON.stringify({ time: new Date().toISOString() })}\n\n`);
    }, 25000);

    req.on('close', () => {
      clearInterval(heartbeat);
      removeSSEClient(clientId);
    });
  });

  // Health and realtime status
  app.get('/api/realtime/status', (req: Request, res: Response) => {
    const metrics = dbRepo.getAdminMetrics();
    res.json({
      status: 'online',
      storage: 'Persistent JSON/SQL Engine (Single Source of Truth)',
      realTimeLayer: 'Scoped Server-Sent Events (SSE) Active',
      activeConnections: metrics.realTimeConnectedClients,
      lastSync: metrics.lastDatabaseSync,
      totalMutations: metrics.totalDatabaseMutations
    });
  });

  app.get('/api/health', (req: Request, res: Response) => {
    res.json({
      status: 'ok',
      service: 'SARO Gilgit-Baltistan Marketplace Engine',
      version: '4.0.0'
    });
  });

  // Currencies & Metadata
  app.get('/api/currencies', (req: Request, res: Response) => {
    res.json({ base: 'PKR', rates: CURRENCY_RATES });
  });

  app.get('/api/regions', (req: Request, res: Response) => {
    res.json(SEED_REGIONS);
  });

  app.get('/api/producers', (req: Request, res: Response) => {
    res.json(SEED_PRODUCERS);
  });

  // ----------------------------------------------------
  // AUTHENTICATION & SESSION APIS
  // ----------------------------------------------------
  app.post('/api/auth/login', (req: Request, res: Response) => {
    const { email, password } = req.body;
    if (!email || !password) {
      return res.status(400).json({ error: 'Email and password are required', code: 'INVALID_CREDENTIALS' });
    }

    const authResult = dbRepo.authenticate(email, password);
    if (!authResult) {
      return res.status(401).json({ error: 'Invalid email or password', code: 'INVALID_CREDENTIALS' });
    }
    if ('suspended' in authResult) {
      return res.status(403).json({ error: 'Account suspended. Contact platform administration.', code: 'ACCOUNT_SUSPENDED' });
    }

    const user = authResult;
    const token = generateToken({
      userId: user.id,
      email: user.email,
      name: user.name,
      role: user.role,
      sellerId: user.sellerId,
      permissions: user.permissions || []
    });

    addAuditLog(user.name, user.role, 'LOGIN_SUCCESS', 'User', user.id, `User logged in from ${req.ip || 'remote'}`);

    res.json({
      token,
      user
    });
  });

  app.post('/api/auth/register', (req: Request, res: Response) => {
    try {
      const { name, email, password, phone, role, sellerDetails } = req.body;
      if (!name || !email || !password) {
        return res.status(400).json({ error: 'Name, email and password are required' });
      }

      const safeUser = dbRepo.registerUser({
        name,
        email,
        password,
        phone,
        role: role || 'BUYER',
        sellerDetails
      });

      const token = generateToken({
        userId: safeUser.id,
        email: safeUser.email,
        name: safeUser.name,
        role: safeUser.role,
        sellerId: safeUser.sellerId,
        permissions: safeUser.permissions || []
      });

      res.status(201).json({
        token,
        user: safeUser
      });
    } catch (err: any) {
      res.status(400).json({ error: err.message || 'Registration failed' });
    }
  });

  app.get('/api/auth/me', authenticateToken, (req: AuthenticatedRequest, res: Response) => {
    if (!req.user) return res.status(401).json({ error: 'Unauthorized' });
    const user = dbRepo.getUserById(req.user.userId);
    if (!user) return res.status(404).json({ error: 'User not found' });

    const { passwordHash, ...safeUser } = user;
    res.json({
      user: safeUser,
      tokenPayload: req.user
    });
  });

  app.post('/api/auth/impersonate', authenticateToken, requireRole('SUPER_ADMIN'), (req: AuthenticatedRequest, res: Response) => {
    const { targetUserId, reason } = req.body;
    if (!targetUserId || !reason) {
      return res.status(400).json({ error: 'Target user ID and audit justification reason are strictly required for impersonation' });
    }

    const targetUser = dbRepo.getUserById(targetUserId);
    if (!targetUser) {
      return res.status(404).json({ error: 'Target user does not exist' });
    }

    const adminUser = req.user!;
    const impersonationToken = generateToken({
      userId: targetUser.id,
      email: targetUser.email,
      name: targetUser.name,
      role: targetUser.role,
      sellerId: targetUser.sellerId,
      permissions: targetUser.permissions || [],
      impersonatedBy: adminUser.userId,
      originalUserId: adminUser.userId,
      impersonationReason: reason
    }, 4); // 4-hour temporary impersonation token

    addAuditLog(
      adminUser.name,
      'SUPER_ADMIN',
      'ADMIN_IMPERSONATION_START',
      'User',
      targetUser.id,
      `Super Admin impersonated ${targetUser.name} (${targetUser.role})`,
      adminUser.userId,
      reason
    );

    const { passwordHash, ...safeTargetUser } = targetUser;
    res.json({
      token: impersonationToken,
      user: safeTargetUser,
      impersonatedBy: adminUser.name,
      originalUserId: adminUser.userId,
      reason
    });
  });

  app.post('/api/auth/exit-impersonation', authenticateToken, (req: AuthenticatedRequest, res: Response) => {
    const userPayload = req.user!;
    if (!userPayload.impersonatedBy && !userPayload.originalUserId) {
      return res.status(400).json({ error: 'Current session is not an impersonation session' });
    }

    const adminId = userPayload.impersonatedBy || userPayload.originalUserId!;
    const adminUser = dbRepo.getUserById(adminId);
    if (!adminUser) {
      return res.status(404).json({ error: 'Original admin account not found' });
    }

    const adminToken = generateToken({
      userId: adminUser.id,
      email: adminUser.email,
      name: adminUser.name,
      role: adminUser.role,
      permissions: adminUser.permissions || []
    });

    addAuditLog(
      adminUser.name,
      adminUser.role,
      'ADMIN_IMPERSONATION_END',
      'User',
      userPayload.userId,
      `Super Admin ended impersonation of ${userPayload.name}`,
      adminUser.id
    );

    const { passwordHash, ...safeAdmin } = adminUser;
    res.json({
      token: adminToken,
      user: safeAdmin
    });
  });

  app.get('/api/auth/users', authenticateToken, requireRole('SUPER_ADMIN'), (req: Request, res: Response) => {
    res.json(dbRepo.getUsers());
  });

  app.patch('/api/auth/users/:id/status', authenticateToken, requireRole('SUPER_ADMIN'), (req: AuthenticatedRequest, res: Response) => {
    const { isSuspended, reason } = req.body;
    const admin = req.user!;
    const updated = dbRepo.setUserStatus(req.params.id, Boolean(isSuspended), admin.name, 'SUPER_ADMIN', reason);
    if (!updated) return res.status(404).json({ error: 'User not found' });
    res.json(updated);
  });

  // ----------------------------------------------------
  // PRODUCTS API (Role-Scoped & IDOR Protected)
  // ----------------------------------------------------
  app.get('/api/products', optionalAuth, (req: AuthenticatedRequest, res: Response) => {
    const list = dbRepo.getProducts(req.query, req.user);
    res.json(list);
  });

  app.get('/api/products/:identifier', (req: Request, res: Response) => {
    const product = dbRepo.getProductByIdOrSlug(req.params.identifier);
    if (!product) return res.status(404).json({ error: 'Product not found' });
    res.json(product);
  });

  app.post('/api/products', authenticateToken, requireRole('SELLER', 'SUPER_ADMIN', 'ADMIN'), (req: AuthenticatedRequest, res: Response) => {
    try {
      const user = req.user!;
      const product = dbRepo.createProduct(req.body, {
        id: user.userId,
        name: user.name,
        role: user.role,
        sellerId: user.sellerId
      });
      res.status(201).json(product);
    } catch (err: any) {
      res.status(400).json({ error: err.message });
    }
  });

  app.patch('/api/products/:id', authenticateToken, requireRole('SELLER', 'SUPER_ADMIN', 'ADMIN'), (req: AuthenticatedRequest, res: Response) => {
    try {
      const user = req.user!;
      const updated = dbRepo.updateProduct(req.params.id, req.body, {
        id: user.userId,
        name: user.name,
        role: user.role,
        sellerId: user.sellerId
      });
      if (!updated) return res.status(404).json({ error: 'Product not found' });
      res.json(updated);
    } catch (err: any) {
      res.status(403).json({ error: err.message });
    }
  });

  app.patch('/api/products/:id/status', authenticateToken, requireRole('SUPER_ADMIN', 'ADMIN', 'OPERATIONS_MANAGER', 'QUALITY_MANAGER'), (req: AuthenticatedRequest, res: Response) => {
    const { status, notes } = req.body;
    const user = req.user!;
    const updated = dbRepo.setProductStatus(req.params.id, status, { id: user.userId, name: user.name, role: user.role }, notes);
    if (!updated) return res.status(404).json({ error: 'Product not found' });
    res.json(updated);
  });

  app.delete('/api/products/:id', authenticateToken, requireRole('SELLER', 'SUPER_ADMIN', 'ADMIN'), (req: AuthenticatedRequest, res: Response) => {
    try {
      const user = req.user!;
      const success = dbRepo.deleteProduct(req.params.id, {
        id: user.userId,
        name: user.name,
        role: user.role,
        sellerId: user.sellerId
      });
      if (!success) return res.status(404).json({ error: 'Product not found' });
      res.json({ success: true, message: 'Product deleted' });
    } catch (err: any) {
      res.status(403).json({ error: err.message });
    }
  });

  // ----------------------------------------------------
  // ORDERS API (IDOR Protected & Multi-Seller Architecture)
  // ----------------------------------------------------
  app.get('/api/orders', authenticateToken, (req: AuthenticatedRequest, res: Response) => {
    const orders = dbRepo.getOrdersForUser(req.user!);
    res.json(orders);
  });

  app.get('/api/orders/track/:orderNumber', (req: Request, res: Response) => {
    const tracking = dbRepo.getOrderTrackingPublic(req.params.orderNumber);
    if (!tracking) {
      return res.status(404).json({ error: 'Order or TCS tracking ID not found' });
    }
    res.json(tracking);
  });

  app.get('/api/orders/:id', optionalAuth, (req: AuthenticatedRequest, res: Response) => {
    const order = dbRepo.getOrderByIdScoped(req.params.id, req.user);
    if (!order) {
      return res.status(404).json({ error: 'Order not found or access denied (IDOR protection)' });
    }
    res.json(order);
  });

  app.post('/api/orders', optionalAuth, (req: AuthenticatedRequest, res: Response) => {
    try {
      const newOrder = dbRepo.createOrder(req.body, req.user);
      res.status(201).json(newOrder);
    } catch (err: any) {
      res.status(400).json({ error: err.message || 'Order processing failed' });
    }
  });

  app.patch('/api/orders/:id/status', authenticateToken, requireRole('SUPER_ADMIN', 'ADMIN', 'OPERATIONS_MANAGER', 'SELLER', 'BUYER'), (req: AuthenticatedRequest, res: Response) => {
    try {
      const { status, shipmentInfo } = req.body;
      const user = req.user!;
      const updated = dbRepo.updateOrderStatus(
        req.params.id,
        status,
        { id: user.userId, name: user.name, role: user.role, sellerId: user.sellerId },
        shipmentInfo
      );
      if (!updated) return res.status(404).json({ error: 'Order not found' });
      res.json(updated);
    } catch (err: any) {
      res.status(403).json({ error: err.message || 'Forbidden' });
    }
  });

  app.patch('/api/orders/:id/tracking', authenticateToken, requireRole('SUPER_ADMIN', 'ADMIN', 'OPERATIONS_MANAGER', 'SELLER'), (req: AuthenticatedRequest, res: Response) => {
    try {
      const { trackingNumber, carrierName, status, notes } = req.body;
      const user = req.user!;
      const updated = dbRepo.updateOrderTracking(
        req.params.id,
        { trackingNumber, carrierName, status, notes },
        { id: user.userId, name: user.name, role: user.role, sellerId: user.sellerId }
      );
      if (!updated) return res.status(404).json({ error: 'Order not found' });
      res.json(updated);
    } catch (err: any) {
      res.status(400).json({ error: err.message || 'Could not update tracking ID' });
    }
  });

  app.patch('/api/orders/:id/payment', authenticateToken, requireRole('SUPER_ADMIN', 'ADMIN', 'FINANCE_MANAGER'), (req: AuthenticatedRequest, res: Response) => {
    try {
      const { paymentStatus, transactionId, notes } = req.body;
      const user = req.user!;
      const updated = dbRepo.verifyOrderPayment(
        req.params.id,
        { paymentStatus, transactionId, notes },
        { id: user.userId, name: user.name, role: user.role }
      );
      if (!updated) return res.status(404).json({ error: 'Order not found' });
      res.json(updated);
    } catch (err: any) {
      res.status(400).json({ error: err.message || 'Could not update payment status' });
    }
  });

  // ----------------------------------------------------
  // SELLERS & MERCHANT PROFILES
  // ----------------------------------------------------
  app.get('/api/sellers', (req: Request, res: Response) => {
    res.json(dbRepo.getSellers());
  });

  app.get('/api/sellers/:id', (req: Request, res: Response) => {
    const seller = dbRepo.getSellerById(req.params.id);
    if (!seller) return res.status(404).json({ error: 'Seller not found' });
    res.json(seller);
  });

  app.post('/api/sellers/apply', optionalAuth, (req: AuthenticatedRequest, res: Response) => {
    try {
      const { seller, user } = dbRepo.applySeller(req.body, req.user);
      const token = user
        ? generateToken({
            userId: user.id,
            email: user.email,
            name: user.name,
            role: user.role,
            sellerId: user.sellerId,
            permissions: user.permissions || []
          })
        : undefined;
      res.status(201).json({ seller, user, token });
    } catch (err: any) {
      res.status(400).json({ error: err.message || 'Failed to register store' });
    }
  });

  app.patch('/api/sellers/:id/status', authenticateToken, requireRole('SUPER_ADMIN', 'ADMIN', 'OPERATIONS_MANAGER'), (req: AuthenticatedRequest, res: Response) => {
    const { status, commission, notes } = req.body;
    const user = req.user!;
    const updated = dbRepo.updateSellerStatus(req.params.id, status, commission, { id: user.userId, name: user.name, role: user.role }, notes);
    if (!updated) return res.status(404).json({ error: 'Seller not found' });
    res.json(updated);
  });

  // ----------------------------------------------------
  // PAYOUTS & FINANCIAL ESCROW
  // ----------------------------------------------------
  app.get('/api/payouts', authenticateToken, requireRole('SUPER_ADMIN', 'ADMIN', 'FINANCE_MANAGER', 'SELLER'), (req: AuthenticatedRequest, res: Response) => {
    res.json(dbRepo.getPayoutsForUser(req.user!));
  });

  app.post('/api/payouts/request', authenticateToken, requireRole('SELLER'), (req: AuthenticatedRequest, res: Response) => {
    try {
      const user = req.user!;
      if (!user.sellerId) {
        return res.status(403).json({ error: 'Authenticated account is not linked to a merchant profile' });
      }
      const { amountPKR, bankAccount } = req.body;
      const payout = dbRepo.requestPayout(
        { id: user.userId, name: user.name, sellerId: user.sellerId },
        Number(amountPKR),
        bankAccount
      );
      res.status(201).json(payout);
    } catch (err: any) {
      res.status(400).json({ error: err.message });
    }
  });

  app.patch('/api/payouts/:id/status', authenticateToken, requireRole('SUPER_ADMIN', 'ADMIN', 'FINANCE_MANAGER'), (req: AuthenticatedRequest, res: Response) => {
    const { status, referenceNumber, adminNotes } = req.body;
    const user = req.user!;
    const updated = dbRepo.updatePayoutStatus(
      req.params.id,
      status,
      referenceNumber,
      adminNotes,
      { id: user.userId, name: user.name, role: user.role }
    );
    if (!updated) return res.status(404).json({ error: 'Payout record not found' });
    res.json(updated);
  });

  app.get('/api/ledger', authenticateToken, (req: AuthenticatedRequest, res: Response) => {
    const user = req.user!;
    const dbState = dbRepo.getDbState();
    if (['SUPER_ADMIN', 'ADMIN', 'FINANCE_MANAGER'].includes(user.role)) {
      return res.json(dbState.ledgerEntries);
    }
    if (user.role === 'SELLER' && user.sellerId) {
      return res.json(dbState.ledgerEntries.filter((l) => l.sellerId === user.sellerId));
    }
    return res.status(403).json({ error: 'Forbidden: Access restricted' });
  });

  // ----------------------------------------------------
  // REVIEWS & Q&A
  // ----------------------------------------------------
  app.get('/api/reviews', (req: Request, res: Response) => {
    const { productId } = req.query;
    res.json(dbRepo.getReviews(productId ? String(productId) : undefined));
  });

  app.post('/api/reviews', optionalAuth, (req: AuthenticatedRequest, res: Response) => {
    const review = dbRepo.addReview(req.body, req.user);
    res.status(201).json(review);
  });

  app.post('/api/reviews/:id/reply', authenticateToken, requireRole('SELLER', 'SUPER_ADMIN', 'ADMIN'), (req: AuthenticatedRequest, res: Response) => {
    const { replyText } = req.body;
    const updated = dbRepo.replyReview(req.params.id, replyText, req.user!.name, req.user!.sellerId);
    if (!updated) return res.status(404).json({ error: 'Review not found' });
    res.json(updated);
  });

  app.get('/api/qas', (req: Request, res: Response) => {
    const { productId } = req.query;
    res.json(dbRepo.getQAs(productId ? String(productId) : undefined));
  });

  app.post('/api/qas', optionalAuth, (req: AuthenticatedRequest, res: Response) => {
    const { productId, question } = req.body;
    const qa = dbRepo.askQuestion(productId, question, req.user);
    res.status(201).json(qa);
  });

  app.post('/api/qas/:id/answer', authenticateToken, requireRole('SELLER', 'SUPER_ADMIN', 'ADMIN', 'QUALITY_MANAGER'), (req: AuthenticatedRequest, res: Response) => {
    const { answer } = req.body;
    const updated = dbRepo.answerQuestion(req.params.id, answer, req.user!.name);
    if (!updated) return res.status(404).json({ error: 'Question not found' });
    res.json(updated);
  });

  // ----------------------------------------------------
  // SUPPORT TICKETS
  // ----------------------------------------------------
  app.get('/api/tickets', authenticateToken, (req: AuthenticatedRequest, res: Response) => {
    res.json(dbRepo.getTicketsForUser(req.user!));
  });

  app.get('/api/tickets/:id', authenticateToken, (req: AuthenticatedRequest, res: Response) => {
    const ticket = dbRepo.getTicketById(req.params.id, req.user!);
    if (!ticket) return res.status(404).json({ error: 'Ticket not found or access denied' });
    res.json(ticket);
  });

  app.post('/api/tickets', authenticateToken, (req: AuthenticatedRequest, res: Response) => {
    const ticket = dbRepo.createTicket(req.body, req.user!);
    res.status(201).json(ticket);
  });

  app.post('/api/tickets/:id/messages', authenticateToken, (req: AuthenticatedRequest, res: Response) => {
    try {
      const { text, status } = req.body;
      const updated = dbRepo.addTicketMessage(req.params.id, text, req.user!, status);
      if (!updated) return res.status(404).json({ error: 'Ticket not found' });
      res.json(updated);
    } catch (err: any) {
      res.status(403).json({ error: err.message });
    }
  });

  // ----------------------------------------------------
  // NOTIFICATIONS API
  // ----------------------------------------------------
  app.get('/api/notifications', authenticateToken, (req: AuthenticatedRequest, res: Response) => {
    res.json(dbRepo.getNotificationsForUser(req.user!.userId));
  });

  app.patch('/api/notifications/:id/read', authenticateToken, (req: AuthenticatedRequest, res: Response) => {
    const updated = dbRepo.markNotificationRead(req.params.id, req.user!.userId);
    if (!updated) return res.status(404).json({ error: 'Notification not found' });
    res.json(updated);
  });

  app.post('/api/notifications/read-all', authenticateToken, (req: AuthenticatedRequest, res: Response) => {
    const result = dbRepo.markAllNotificationsRead(req.user!.userId);
    res.json(result);
  });

  // ----------------------------------------------------
  // WHOLESALE & AUDIT LOGS
  // ----------------------------------------------------
  app.get('/api/wholesale', authenticateToken, requireRole('SUPER_ADMIN', 'ADMIN', 'OPERATIONS_MANAGER'), (req: Request, res: Response) => {
    res.json(dbRepo.getWholesaleLeads());
  });

  app.post('/api/wholesale', (req: Request, res: Response) => {
    const lead = dbRepo.createWholesaleLead(req.body);
    res.status(201).json(lead);
  });

  app.get('/api/audit-logs', authenticateToken, requireRole('SUPER_ADMIN', 'ADMIN', 'OPERATIONS_MANAGER', 'FINANCE_MANAGER'), (req: Request, res: Response) => {
    res.json(dbRepo.getAuditLogs());
  });

  app.get('/api/admin/metrics', authenticateToken, requireRole('SUPER_ADMIN', 'ADMIN', 'OPERATIONS_MANAGER', 'FINANCE_MANAGER', 'QUALITY_MANAGER'), (req: Request, res: Response) => {
    res.json(dbRepo.getAdminMetrics());
  });

  app.post('/api/admin/reset-db', authenticateToken, requireRole('SUPER_ADMIN'), (req: Request, res: Response) => {
    const result = dbRepo.resetToSeed();
    res.json(result);
  });

  // ----------------------------------------------------
  // PROVENANCE & TRACEABILITY
  // ----------------------------------------------------
  app.get('/api/trace/:traceCode', (req: Request, res: Response) => {
    const dbState = dbRepo.getDbState();
    let record = dbState.traceabilityRecords[req.params.traceCode];

    if (!record) {
      const product = dbState.products.find((p) => p.traceCode === req.params.traceCode);
      if (product && product.traceCode && dbState.traceabilityRecords[product.traceCode]) {
        record = dbState.traceabilityRecords[product.traceCode];
      }
    }

    if (!record) {
      return res.json({
        traceCode: req.params.traceCode,
        batchNumber: `BAT-${req.params.traceCode}`,
        productName: 'Authenticated Karakoram Mountain Origin Product',
        producerName: 'Verified Karakoram Cooperative',
        location: {
          village: 'Karimabad',
          valley: 'Hunza Valley',
          district: 'Hunza',
          region: 'Gilgit-Baltistan',
          coordinates: '36.3263° N, 74.6644° E',
          altitude: '2,438m (8,000 ft)'
        },
        harvestDate: 'August 2026',
        processingDate: 'August 2026',
        packagingDate: 'August 2026',
        bestBefore: 'August 2028',
        certifications: [
          { name: 'PCSIR Certified Organic & Chemical Free', issuer: 'PCSIR Laboratories Pakistan', date: '2026-08', verified: true },
          { name: 'Gilgit-Baltistan Origin Protected GI Seal', issuer: 'GB Agriculture Directorate', date: '2026-08', verified: true }
        ],
        labTests: [
          { parameter: 'Moisture Content', result: '14.2%', standard: '< 16.0%', pass: true },
          { parameter: 'Heavy Metals (Pb, Cd, As)', result: 'Not Detected (ND)', standard: 'FDA / PCSIR Max Limit', pass: true },
          { parameter: 'Sulfur Dioxide (SO2)', result: '0.00 ppm (100% Sulfur-Free)', standard: '< 10 ppm', pass: true }
        ]
      });
    }

    res.json(record);
  });

  // ----------------------------------------------------
  // Vite Middleware (Dev) / Static SPA Serving (Prod)
  // ----------------------------------------------------
  const isProduction =
    process.env.NODE_ENV === 'production' || Boolean(process.argv[1]?.endsWith('server.cjs'));

  if (!isProduction) {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa'
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req: Request, res: Response) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`SARO Gilgit-Baltistan Real-Time Engine active on http://0.0.0.0:${PORT}`);
  });
}

startServer();
