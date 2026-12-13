import crypto from 'crypto';
import { Request, Response, NextFunction } from 'express';
import { User, UserRole } from '../types';

const JWT_SECRET = process.env.JWT_SECRET || 'karakoram-enterprise-secret-key-2026-gb-origin';

export interface AuthTokenPayload {
  userId: string;
  email: string;
  name: string;
  role: UserRole;
  sellerId?: string;
  permissions: string[];
  impersonatedBy?: string;
  originalUserId?: string;
  impersonationReason?: string;
  iat: number;
  exp: number;
}

export interface AuthenticatedRequest extends Request {
  user?: AuthTokenPayload;
}

// Password hashing utility using PBKDF2 (standard crypto)
export function hashPassword(password: string, salt = 'karakoram_salt_2026'): string {
  return crypto.pbkdf2Sync(password, salt, 1000, 64, 'sha512').toString('hex');
}

export function verifyPassword(password: string, hash: string, salt = 'karakoram_salt_2026'): boolean {
  const computed = hashPassword(password, salt);
  return crypto.timingSafeEqual(Buffer.from(computed), Buffer.from(hash));
}

// Token generation & verification using HMAC-SHA256
export function generateToken(payload: Omit<AuthTokenPayload, 'iat' | 'exp'>, expiresInHours = 48): string {
  const iat = Math.floor(Date.now() / 1000);
  const exp = iat + expiresInHours * 3600;
  const fullPayload: AuthTokenPayload = { ...payload, iat, exp };

  const header = Buffer.from(JSON.stringify({ alg: 'HS256', typ: 'JWT' })).toString('base64url');
  const body = Buffer.from(JSON.stringify(fullPayload)).toString('base64url');
  const signature = crypto
    .createHmac('sha256', JWT_SECRET)
    .update(`${header}.${body}`)
    .digest('base64url');

  return `${header}.${body}.${signature}`;
}

export function verifyToken(token: string): AuthTokenPayload | null {
  try {
    const parts = token.split('.');
    if (parts.length !== 3) return null;

    const [header, body, signature] = parts;
    const expectedSignature = crypto
      .createHmac('sha256', JWT_SECRET)
      .update(`${header}.${body}`)
      .digest('base64url');

    if (!crypto.timingSafeEqual(Buffer.from(signature), Buffer.from(expectedSignature))) {
      return null;
    }

    const payload: AuthTokenPayload = JSON.parse(Buffer.from(body, 'base64url').toString('utf-8'));
    const now = Math.floor(Date.now() / 1000);
    if (payload.exp && payload.exp < now) {
      return null; // Expired
    }

    return payload;
  } catch (err) {
    return null;
  }
}

// Express Auth Middleware
export function authenticateToken(req: AuthenticatedRequest, res: Response, next: NextFunction) {
  const authHeader = req.headers['authorization'];
  const queryToken = typeof req.query.token === 'string' ? req.query.token : undefined;
  const token = (authHeader && authHeader.startsWith('Bearer ') ? authHeader.substring(7) : undefined) || queryToken;

  if (!token) {
    return res.status(401).json({
      error: 'Unauthorized: Authentication token required',
      code: 'AUTH_TOKEN_MISSING'
    });
  }

  const payload = verifyToken(token);
  if (!payload) {
    return res.status(401).json({
      error: 'Unauthorized: Invalid or expired authentication token',
      code: 'AUTH_TOKEN_INVALID'
    });
  }

  req.user = payload;
  next();
}

export function optionalAuth(req: AuthenticatedRequest, _res: Response, next: NextFunction) {
  const authHeader = req.headers['authorization'];
  const queryToken = typeof req.query.token === 'string' ? req.query.token : undefined;
  const token = (authHeader && authHeader.startsWith('Bearer ') ? authHeader.substring(7) : undefined) || queryToken;

  if (token) {
    const payload = verifyToken(token);
    if (payload) {
      req.user = payload;
    }
  }
  next();
}

// Role-based Access Control Middleware
export function requireRole(...allowedRoles: (UserRole | string)[]) {
  return (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
    if (!req.user) {
      return res.status(401).json({ error: 'Unauthorized: Authentication required', code: 'UNAUTHORIZED' });
    }

    // Super Admin has universal access
    if (req.user.role === 'SUPER_ADMIN') {
      return next();
    }

    if (!allowedRoles.includes(req.user.role)) {
      return res.status(403).json({
        error: `Forbidden: Access restricted. Required role: [${allowedRoles.join(', ')}]. Current role: ${req.user.role}`,
        code: 'FORBIDDEN'
      });
    }

    next();
  };
}

// Permission checking middleware
export function requirePermission(permission: string) {
  return (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
    if (!req.user) {
      return res.status(401).json({ error: 'Unauthorized', code: 'UNAUTHORIZED' });
    }

    if (req.user.role === 'SUPER_ADMIN') {
      return next();
    }

    if (!req.user.permissions || !req.user.permissions.includes(permission)) {
      return res.status(403).json({
        error: `Forbidden: Missing required permission "${permission}"`,
        code: 'PERMISSION_DENIED'
      });
    }

    next();
  };
}

// Default permissions map by user role
export const ROLE_PERMISSIONS: Record<UserRole, string[]> = {
  SUPER_ADMIN: [
    'ALL',
    'USERS_MANAGE',
    'IMPERSONATE',
    'SELLERS_APPROVE',
    'PRODUCTS_APPROVE',
    'ORDERS_MANAGE',
    'PAYOUTS_APPROVE',
    'FINANCE_VIEW',
    'AUDIT_VIEW',
    'SETTINGS_MANAGE'
  ],
  ADMIN: [
    'SELLERS_APPROVE',
    'PRODUCTS_APPROVE',
    'ORDERS_MANAGE',
    'PAYOUTS_APPROVE',
    'FINANCE_VIEW',
    'AUDIT_VIEW',
    'TICKETS_MANAGE'
  ],
  OPERATIONS_MANAGER: [
    'ORDERS_MANAGE',
    'SHIPMENTS_MANAGE',
    'INVENTORY_VIEW',
    'SELLERS_VIEW',
    'RETURNS_MANAGE'
  ],
  QUALITY_MANAGER: [
    'PRODUCTS_QC',
    'TRACEABILITY_MANAGE',
    'CERTIFICATES_ISSUE',
    'LAB_TESTS_RECORD',
    'PRODUCTS_APPROVE'
  ],
  FINANCE_MANAGER: [
    'PAYOUTS_APPROVE',
    'PAYOUTS_EXECUTE',
    'FINANCE_VIEW',
    'ESCROW_MANAGE',
    'REFUNDS_PROCESS',
    'COMMISSIONS_MANAGE'
  ],
  CUSTOMER_SUPPORT: [
    'TICKETS_MANAGE',
    'CUSTOMERS_VIEW',
    'ORDERS_VIEW',
    'RETURNS_VIEW',
    'DISPUTES_RESOLVE'
  ],
  SELLER: [
    'SELLER_PRODUCTS_MANAGE',
    'SELLER_ORDERS_VIEW',
    'SELLER_SHIPMENTS_DISPATCH',
    'SELLER_PAYOUTS_REQUEST',
    'SELLER_STORE_SETTINGS'
  ],
  BUYER: [
    'BUYER_ORDERS_VIEW',
    'BUYER_REVIEWS_WRITE',
    'BUYER_TICKETS_CREATE',
    'BUYER_ACCOUNT_MANAGE'
  ]
};
