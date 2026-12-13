import React from 'react';
import {
  OrderStatus,
  PaymentStatus,
  ProductStatus,
  SellerStatus,
  QCStatus,
  PayoutStatus,
  TicketStatus
} from '../../types';

interface StatusBadgeProps {
  status:
    | OrderStatus
    | PaymentStatus
    | ProductStatus
    | SellerStatus
    | QCStatus
    | PayoutStatus
    | TicketStatus
    | string;
  type?: 'order' | 'payment' | 'product' | 'seller' | 'qc' | 'payout' | 'ticket';
}

export const StatusBadge: React.FC<StatusBadgeProps> = ({ status }) => {
  const getStyle = () => {
    switch (status) {
      case 'APPROVED':
      case 'PAID':
      case 'DELIVERED':
      case 'PASSED':
      case 'RESOLVED':
      case 'PUBLISHED':
      case 'ACTIVE':
      case 'COMPLETED':
        return 'bg-emerald-50 text-emerald-700 border-emerald-200';

      case 'IN_TRANSIT':
      case 'OUT_FOR_DELIVERY':
      case 'SHIPPED':
      case 'PROCESSING':
      case 'INSPECTION':
      case 'IN_PROGRESS':
      case 'UNDER_REVIEW':
      case 'SUBMITTED':
      case 'PENDING_APPROVAL':
      case 'PAYOUT_REQUESTED':
        return 'bg-amber-50 text-amber-800 border-amber-200';

      case 'PENDING':
      case 'PENDING_PAYMENT':
      case 'CONFIRMED':
      case 'HOLD':
      case 'EARNED':
      case 'OPEN':
      case 'DRAFT':
        return 'bg-slate-100 text-slate-700 border-slate-200';

      case 'REJECTED':
      case 'CANCELLED':
      case 'FAILED':
      case 'SUSPENDED':
      case 'EXPIRED':
        return 'bg-rose-50 text-rose-700 border-rose-200';

      default:
        return 'bg-slate-100 text-slate-700 border-slate-200';
    }
  };

  return (
    <span
      className={`inline-flex items-center px-2 py-0.5 rounded-md text-[10px] font-semibold tracking-wide border uppercase whitespace-nowrap ${getStyle()}`}
    >
      {String(status).replace(/_/g, ' ')}
    </span>
  );
};
