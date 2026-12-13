export type UserRole =
  | 'SUPER_ADMIN'
  | 'ADMIN'
  | 'OPERATIONS_MANAGER'
  | 'QUALITY_MANAGER'
  | 'FINANCE_MANAGER'
  | 'CUSTOMER_SUPPORT'
  | 'SELLER'
  | 'BUYER';

export type PortalType = 'buyer' | 'admin' | 'wholesale' | 'trace' | 'customer';

export type SellerStatus =
  | 'DRAFT'
  | 'SUBMITTED'
  | 'UNDER_REVIEW'
  | 'VERIFICATION_REQUIRED'
  | 'APPROVED'
  | 'REJECTED'
  | 'SUSPENDED';

export type ProductStatus =
  | 'DRAFT'
  | 'SUBMITTED'
  | 'PENDING_APPROVAL'
  | 'APPROVED'
  | 'REJECTED'
  | 'SUSPENDED'
  | 'ARCHIVED';

export type ProductCategory =
  | 'SALAJEET'
  | 'MOUNTAIN_FOODS'
  | 'NATURAL_WELLNESS'
  | 'SEASONAL_SPECIALS';

export type ProductGrade =
  | 'Standard'
  | 'Premium Select'
  | 'Master Artisan Grade'
  | 'Imperial Reserve'
  | 'GI Certified'
  | 'Organic Certified'
  | 'Master Reserve'
  | string;

export type OwnershipModel = 'PLATFORM_OWNED' | 'THIRD_PARTY_SELLER';

export type OrderStatus =
  | 'PENDING_PAYMENT'
  | 'PAID'
  | 'CONFIRMED'
  | 'PROCESSING'
  | 'READY_TO_SHIP'
  | 'SHIPPED'
  | 'IN_TRANSIT'
  | 'OUT_FOR_DELIVERY'
  | 'DELIVERED'
  | 'CANCELLED'
  | 'RETURN_REQUESTED'
  | 'RETURNED'
  | 'REFUNDED'
  | 'PARTIALLY_REFUNDED';

export type PaymentStatus =
  | 'INITIATED'
  | 'PENDING'
  | 'AUTHORIZED'
  | 'PAID'
  | 'FAILED'
  | 'CANCELLED'
  | 'REFUNDED'
  | 'PARTIALLY_REFUNDED';

export type QCStatus =
  | 'PENDING'
  | 'INSPECTION'
  | 'PASSED'
  | 'FAILED'
  | 'CONDITIONAL'
  | 'EXPIRED';

export type PayoutStatus =
  | 'EARNED'
  | 'HOLD'
  | 'AVAILABLE'
  | 'PAYOUT_REQUESTED'
  | 'PROCESSING'
  | 'PAID'
  | 'COMPLETED';

export type ReturnStatus =
  | 'REQUESTED'
  | 'UNDER_REVIEW'
  | 'APPROVED'
  | 'REJECTED'
  | 'IN_TRANSIT'
  | 'RECEIVED'
  | 'INSPECTED'
  | 'REFUND_PENDING'
  | 'REFUNDED'
  | 'CLOSED';

export type TicketStatus =
  | 'OPEN'
  | 'IN_PROGRESS'
  | 'WAITING_FOR_CUSTOMER'
  | 'RESOLVED'
  | 'CLOSED';

export type CurrencyCode = 'PKR' | 'USD' | 'AED' | 'SAR' | 'GBP' | 'EUR' | 'CAD';

export type PaymentMethod =
  | 'CREDIT_DEBIT_CARD'
  | 'BANK_TRANSFER'
  | 'EASYPAISA'
  | 'JAZZCASH'
  | 'CASH_ON_DELIVERY'
  | 'RAAST_IBFT'
  | 'CARD';

export const PaymentMethod = {
  CREDIT_DEBIT_CARD: 'CREDIT_DEBIT_CARD' as const,
  BANK_TRANSFER: 'BANK_TRANSFER' as const,
  EASYPAISA: 'EASYPAISA' as const,
  JAZZCASH: 'JAZZCASH' as const,
  CASH_ON_DELIVERY: 'CASH_ON_DELIVERY' as const,
  RAAST_IBFT: 'RAAST_IBFT' as const,
  CARD: 'CARD' as const
};

export interface User {
  id: string;
  name: string;
  email: string;
  phone?: string;
  role: UserRole;
  avatar?: string;
  sellerId?: string;
  isActive: boolean;
  isSuspended?: boolean;
  passwordHash?: string;
  permissions?: string[];
  createdAt: string;
  updatedAt: string;
}

export interface GBRegion {
  id: string;
  name: string;
  slug: string;
  tagline: string;
  description: string;
  heroImage: string;
  altitude: string;
  districts: string[];
  keyValleys: string[];
  signatureProducts: string[];
  artisanTraditions: string[];
  glacialSource?: string;
  keySpecialties?: string[];
  harvestSeason?: string;
}

export interface Producer {
  id: string;
  name: string;
  title: string;
  village: string;
  valley: string;
  district: string;
  region: string;
  heritageStory: string;
  experienceYears: number;
  specialty: string;
  avatar: string;
  coverImage: string;
  verifiedSince: string;
  isPlatformDirect: boolean;
  cooperativeName?: string;
  cooperativeSize?: number;
  certifications: string[];
}

export interface SellerProfile {
  id: string;
  userId: string;
  businessName: string;
  ownerName: string;
  contactPerson?: string;
  email: string;
  phone: string;
  cnicNumber: string;
  businessRegNumber?: string;
  district: string;
  valley: string;
  region: string;
  address: string;
  categories: string[];
  description: string;
  status: SellerStatus;
  statusReason?: string;
  commissionRate: number;
  bankDetails?: {
    bankName: string;
    accountTitle: string;
    accountNumber: string;
    iban: string;
    branchCity: string;
  };
  bankAccount?: string;
  altitude?: string;
  logo: string;
  banner: string;
  documents?: {
    id: string;
    type: 'CNIC_FRONT' | 'CNIC_BACK' | 'BUSINESS_REG' | 'GB_DOMICILE' | 'TAX_CERT';
    url: string;
    verified: boolean;
    name: string;
  }[];
  rating: number;
  totalSalesCount: number;
  totalRevenuePKR: number;
  joinedAt: string;
}

export interface Product {
  id: string;
  name: string;
  slug: string;
  sku: string;
  shortDescription: string;
  longDescription: string;
  category: ProductCategory;
  subcategory?: string;
  brand?: string;
  sellerId: string;
  sellerName: string;
  producerId?: string;
  producerName: string;
  ownershipModel?: OwnershipModel;
  
  // Pricing
  pricePKR: number;
  compareAtPricePKR?: number;
  costPKR?: number;
  commissionPercent?: number;
  
  // Inventory
  stockQuantity: number;
  reservedQuantity?: number;
  minOrderQuantity?: number;
  maxOrderQuantity?: number;
  
  // Origin
  country?: string;
  provinceRegion?: string;
  district: string;
  valley: string;
  village?: string;
  altitudeMeters?: number;
  
  // Quality & Traceability
  grade: ProductGrade;
  ingredients?: string[];
  weightGrams?: number;
  dimensionsCm?: string;
  processingMethod?: string;
  harvestYear?: number;
  batchNumber?: string;
  traceCode?: string;
  qualityStatus?: QCStatus;
  certifications?: string[];
  
  // Media
  mainImage: string;
  galleryImages: string[];
  videoUrl?: string;
  
  // SEO & Status
  status: ProductStatus;
  isFeatured?: boolean;
  rating: number;
  reviewCount: number;
  salesCount?: number;
  isDarazMall?: boolean;
  isFlashSale?: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface TraceabilityTimelineEvent {
  title: string;
  location: string;
  date: string;
  actor: string;
  description: string;
  status: 'COMPLETED' | 'IN_PROGRESS' | 'PENDING';
  certificateDoc?: string;
  badge?: string;
}

export interface TraceabilityRecord {
  traceCode: string;
  productId: string;
  productName: string;
  batchNumber: string;
  producerName: string;
  producerVillage: string;
  producerValley: string;
  district: string;
  sellerName: string;
  harvestOrMiningDate: string;
  processingDate: string;
  qcInspectionDate: string;
  qcInspectorName: string;
  qcScore: number;
  certificateNumber: string;
  certificateIssuer: string;
  packagingDate: string;
  storageFacility: string;
  tamperProofSealId: string;
  sulfurResidue?: string;
  moistureContent?: string;
  gpsCoordinates: { lat: number; lng: number };
  timeline: TraceabilityTimelineEvent[];
  labTestResults: {
    parameter: string;
    result: string;
    benchmark: string;
    pass: boolean;
  }[];
}

export interface CartItem {
  productId: string;
  product: Product;
  quantity: number;
  unitPricePKR: number;
  selectedOption?: string;
}

export interface Voucher {
  code: string;
  discountType: 'PERCENTAGE' | 'FIXED_AMOUNT' | 'FREE_SHIPPING' | 'PERCENT' | 'FIXED';
  discountValue: number;
  minSpendPKR: number;
  description: string;
  expiryDate?: string;
  expiresAt?: string;
  isFlashDeal?: boolean;
}

export interface ProductQA {
  id: string;
  productId: string;
  productName?: string;
  question: string;
  askedBy: string;
  askedDate: string;
  answer?: string;
  answeredBy?: string;
  answeredDate?: string;
}

export interface Review {
  id: string;
  productId: string;
  productName: string;
  buyerId?: string;
  buyerName: string;
  rating: number;
  title?: string;
  comment: string;
  status?: string;
  createdAt: string;
  isVerifiedPurchase: boolean;
  sellerReply?: string;
}

export interface OrderItem {
  id: string;
  productId: string;
  productName: string;
  productImage: string;
  sellerId: string;
  sellerName: string;
  producerName?: string;
  batchNumber?: string;
  traceCode?: string;
  quantity: number;
  unitPricePKR: number;
  totalPricePKR: number;
  sellerCommissionRate?: number;
  sellerPayoutAmountPKR?: number;
}

export interface ShippingAddress {
  fullName: string;
  phone: string;
  email: string;
  addressLine1: string;
  addressLine2?: string;
  area?: string;
  city: string;
  provinceState: string;
  postalCode: string;
  country: string;
  deliveryLabel?: 'HOME' | 'OFFICE';
  deliveryInstructions?: string;
}

export interface SavedAddress extends ShippingAddress {
  id: string;
  isDefault?: boolean;
}

export interface Shipment {
  id: string;
  orderId?: string;
  sellerId?: string;
  sellerName?: string;
  carrierName: string;
  trackingNumber: string;
  trackingUrl?: string;
  status: 'PENDING' | 'DISPATCHED' | 'IN_TRANSIT' | 'OUT_FOR_DELIVERY' | 'DELIVERED' | 'PROCESSING';
  shippedAt?: string;
  estimatedDelivery?: string;
  originHub?: string;
  destinationCity?: string;
  items?: string[];
  notes?: string;
}

export interface Order {
  id: string;
  orderNumber: string;
  buyerId?: string;
  buyerName: string;
  buyerEmail: string;
  buyerPhone: string;
  items: OrderItem[];
  shippingAddress: ShippingAddress;
  subtotalPKR: number;
  discountPKR: number;
  shippingFeePKR: number;
  totalAmountPKR: number;
  paymentMethod: PaymentMethod;
  paymentStatus: PaymentStatus;
  paymentTransactionId?: string;
  paymentBankName?: string;
  paymentReference?: string;
  paymentVerifiedAt?: string;
  paymentVerifiedBy?: string;
  status: OrderStatus;
  shipments?: Shipment[];
  notes?: string;
  createdAt: string;
  updatedAt: string;
}

export interface TicketMessage {
  id: string;
  senderId?: string;
  senderName: string;
  senderRole: string;
  text?: string;
  message?: string;
  createdAt: string;
}

export interface SupportTicket {
  id: string;
  ticketNumber: string;
  userId?: string;
  userName?: string;
  userRole?: string;
  userEmail?: string;
  buyerName?: string;
  relatedOrderId?: string;
  category: 'ORDER' | 'PAYMENT' | 'SHIPPING' | 'PRODUCT' | string;
  subject: string;
  priority: 'LOW' | 'MEDIUM' | 'HIGH';
  status: TicketStatus;
  messages: TicketMessage[];
  createdAt: string;
  updatedAt?: string;
  notes?: string;
}

export interface LedgerEntry {
  id: string;
  orderId: string;
  orderNumber?: string;
  sellerId: string;
  sellerName?: string;
  type: 'CREDIT' | 'DEBIT' | 'COMMISSION' | 'PAYOUT' | 'ORDER_CREDIT' | 'COMMISSION_DEBIT' | string;
  grossAmountPKR?: number;
  amountPKR?: number;
  balanceAfterPKR?: number;
  description?: string;
  commissionRate?: number;
  commissionAmountPKR?: number;
  netPayoutPKR?: number;
  status?: PayoutStatus;
  createdAt: string;
  maturesAt?: string;
}

export interface SellerPayout {
  id: string;
  sellerId: string;
  sellerName: string;
  bankAccount: string;
  amountPKR: number;
  ordersIncluded?: string[];
  status: PayoutStatus;
  requestedAt: string;
  processedAt?: string;
  bankReferenceNumber?: string;
  referenceNumber?: string;
  adminNotes?: string;
  notes?: string;
}

export interface WholesaleInquiry {
  id: string;
  companyName: string;
  contactPerson: string;
  email: string;
  phone: string;
  country: string;
  businessType: string;
  categoriesOfInterest: string[];
  estimatedVolume: string;
  customRequirements?: string;
  status: 'NEW' | 'CONTACTED' | 'PROPOSAL_SENT' | 'CONTRACTED' | 'CLOSED' | 'QUALIFIED' | string;
  createdAt: string;
}

export interface AuditLog {
  id: string;
  userId?: string;
  userName?: string;
  userRole?: UserRole;
  actorId?: string;
  actorName?: string;
  actorRole?: string;
  action: string;
  targetType?: string;
  targetId?: string;
  entity?: string;
  entityId?: string;
  details: string;
  ipAddress?: string;
  createdAt?: string;
  timestamp?: string;
}

export interface NotificationItem {
  id: string;
  userId: string;
  title: string;
  message: string;
  type: 'INFO' | 'ORDER' | 'QC' | 'PAYOUT' | 'SECURITY' | 'SYSTEM' | string;
  isRead?: boolean;
  read?: boolean;
  linkUrl?: string;
  createdAt: string;
}
