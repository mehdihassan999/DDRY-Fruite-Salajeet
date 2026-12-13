import React, { useState } from 'react';
import { useApp } from '../../context/AppContext';
import { UserRole } from '../../types';
import { Lock, ArrowLeft, KeyRound, ShieldAlert } from 'lucide-react';
import { AuthModal } from './AuthModal';

interface PortalGateProps {
  portal: string;
  requiredRole: 'ADMIN' | 'BUYER' | 'OPERATIONS' | 'QUALITY' | 'FINANCE' | 'SUPPORT' | 'ANY';
  navigate: (route: string, param?: string) => void;
  children: React.ReactNode;
}

export const PortalGate: React.FC<PortalGateProps> = ({
  portal,
  requiredRole,
  navigate,
  children
}) => {
  const { currentUser, isAuthenticated } = useApp();
  const [authModalOpen, setAuthModalOpen] = useState(false);

  const adminRoles: UserRole[] = [
    'SUPER_ADMIN',
    'ADMIN',
    'OPERATIONS_MANAGER',
    'QUALITY_MANAGER',
    'FINANCE_MANAGER',
    'CUSTOMER_SUPPORT'
  ];

  if (!isAuthenticated || !currentUser) {
    return (
      <div className="min-h-[70vh] flex items-center justify-center px-4 py-16 font-sans">
        <div className="max-w-md w-full bg-white rounded-2xl p-8 border border-[#E5E5E0] text-center space-y-5">
          <div className="w-12 h-12 rounded-xl bg-[#F4F4F2] text-[#15332B] flex items-center justify-center mx-auto">
            <Lock className="w-5 h-5" />
          </div>

          <div className="space-y-2">
            <span className="text-[11px] font-mono uppercase tracking-wider text-[#6E6E6A]">
              Authentication Required
            </span>
            <h2 className="text-xl font-semibold text-[#141413]">
              {portal === 'admin' ? 'Admin Panel' : 'Buyer Account'}
            </h2>
            <p className="text-sm text-[#6E6E6A] leading-relaxed">
              Sign in with your account credentials to view your orders, addresses, and wishlist.
            </p>
          </div>

          <div className="space-y-2 pt-2">
            <button
              onClick={() => setAuthModalOpen(true)}
              className="w-full py-2.5 px-4 bg-[#15332B] hover:bg-[#0F241E] text-white font-medium rounded-lg text-sm flex items-center justify-center gap-2 transition-colors"
            >
              <KeyRound className="w-4 h-4" />
              <span>Sign In</span>
            </button>

            <button
              onClick={() => navigate('home')}
              className="w-full py-2.5 px-4 text-[#6E6E6A] hover:text-[#141413] font-medium rounded-lg text-sm flex items-center justify-center gap-2 transition-colors"
            >
              <ArrowLeft className="w-4 h-4" />
              <span>Return to Storefront</span>
            </button>
          </div>
        </div>

        <AuthModal
          isOpen={authModalOpen}
          onClose={() => setAuthModalOpen(false)}
          targetPortal={portal as any}
        />
      </div>
    );
  }

  let hasAccess = false;
  if (requiredRole === 'ANY') {
    hasAccess = true;
  } else if (requiredRole === 'ADMIN') {
    hasAccess = adminRoles.includes(currentUser.role);
  } else if (requiredRole === 'BUYER') {
    hasAccess = true;
  } else if (requiredRole === 'OPERATIONS') {
    hasAccess = ['SUPER_ADMIN', 'ADMIN', 'OPERATIONS_MANAGER'].includes(currentUser.role);
  } else if (requiredRole === 'QUALITY') {
    hasAccess = ['SUPER_ADMIN', 'ADMIN', 'QUALITY_MANAGER'].includes(currentUser.role);
  } else if (requiredRole === 'FINANCE') {
    hasAccess = ['SUPER_ADMIN', 'ADMIN', 'FINANCE_MANAGER'].includes(currentUser.role);
  } else if (requiredRole === 'SUPPORT') {
    hasAccess = ['SUPER_ADMIN', 'ADMIN', 'CUSTOMER_SUPPORT'].includes(currentUser.role);
  }

  if (!hasAccess) {
    return (
      <div className="min-h-[70vh] flex items-center justify-center px-4 py-16 font-sans">
        <div className="max-w-md w-full bg-white rounded-2xl p-8 border border-[#E5E5E0] text-center space-y-5">
          <div className="w-12 h-12 rounded-xl bg-rose-50 text-rose-700 flex items-center justify-center mx-auto">
            <ShieldAlert className="w-5 h-5" />
          </div>

          <div className="space-y-2">
            <h2 className="text-xl font-semibold text-[#141413]">Access Restricted</h2>
            <p className="text-sm text-[#6E6E6A] leading-relaxed">
              Signed in as <strong>{currentUser.email}</strong> ({currentUser.role}). Please switch to an authorized account.
            </p>
          </div>

          <div className="space-y-2 pt-2">
            <button
              onClick={() => setAuthModalOpen(true)}
              className="w-full py-2.5 px-4 bg-[#F4F4F2] hover:bg-[#E5E5E0] text-[#141413] font-medium rounded-lg text-sm flex items-center justify-center gap-2 transition-colors"
            >
              <KeyRound className="w-4 h-4" />
              <span>Switch Account</span>
            </button>

            <button
              onClick={() => navigate('home')}
              className="w-full py-2.5 px-4 text-[#6E6E6A] hover:text-[#141413] font-medium rounded-lg text-sm flex items-center justify-center gap-2 transition-colors"
            >
              <ArrowLeft className="w-4 h-4" />
              <span>Return to Storefront</span>
            </button>
          </div>
        </div>

        <AuthModal
          isOpen={authModalOpen}
          onClose={() => setAuthModalOpen(false)}
          targetPortal={portal as any}
        />
      </div>
    );
  }

  return <>{children}</>;
};
