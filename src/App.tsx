import React, { useState, useEffect, useCallback } from 'react';
import { AppProvider, useApp } from './context/AppContext';
import { ImpersonationBanner } from './components/layout/ImpersonationBanner';
import { Navbar } from './components/layout/Navbar';
import { Footer } from './components/layout/Footer';
import { Toast } from './components/common/Toast';
import { CartDrawer } from './components/cart/CartDrawer';
import { PortalGate } from './components/common/PortalGate';
import { AuthModal } from './components/common/AuthModal';
import { MobileBottomNav } from './components/layout/MobileBottomNav';
import { UserRole } from './types';
import { ShieldCheck, Lock, ArrowLeft, LogOut, ExternalLink, KeyRound, Eye, EyeOff } from 'lucide-react';

import { HomePage } from './pages/HomePage';
import { ShopPage } from './pages/ShopPage';
import { ProductDetailPage } from './pages/ProductDetailPage';
import { CheckoutPage } from './pages/CheckoutPage';
import { TracePage } from './pages/TracePage';
import { DiscoverGBPage } from './pages/DiscoverGBPage';
import { ProducersPage } from './pages/ProducersPage';
import { StoriesPage } from './pages/StoriesPage';
import { WholesalePage } from './pages/WholesalePage';
import { BuyerAccountPage } from './pages/BuyerAccountPage';
import { AdminDashboard } from './pages/AdminDashboard';

const ADMIN_ROLES: UserRole[] = [
  'SUPER_ADMIN',
  'ADMIN',
  'OPERATIONS_MANAGER',
  'QUALITY_MANAGER',
  'FINANCE_MANAGER',
  'CUSTOMER_SUPPORT'
];

function parsePathToRoute(pathname: string): { route: string; param?: string } {
  const clean = pathname.replace(/\/+$/, '') || '/';
  if (clean === '/') return { route: 'home' };
  const parts = clean.slice(1).split('/');
  const head = parts[0];
  const rest = parts[1] ? decodeURIComponent(parts.slice(1).join('/')) : undefined;

  switch (head) {
    case 'admin':
      return { route: 'admin', param: rest };
    case 'shop':
      return { route: 'shop', param: rest };
    case 'product':
      return { route: 'product', param: rest };
    case 'checkout':
      return { route: 'checkout', param: rest };
    case 'account':
      return { route: 'account', param: rest };
    case 'trace':
      return { route: 'trace', param: rest };
    case 'discover':
      return { route: 'discover', param: rest };
    case 'producers':
      return { route: 'producers', param: rest };
    case 'stories':
      return { route: 'stories', param: rest };
    case 'wholesale':
      return { route: 'wholesale', param: rest };
    default:
      return { route: 'home' };
  }
}

function routeToPath(route: string, param?: string): string {
  if (route === 'home') return '/';
  if (param) return `/${route}/${encodeURIComponent(param)}`;
  return `/${route}`;
}

const AdminRouterShell: React.FC<{ navigate: (route: string, param?: string) => void }> = ({ navigate }) => {
  const { currentUser, isAuthenticated, login, logout } = useApp();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const isAdminUser = Boolean(isAuthenticated && currentUser && ADMIN_ROLES.includes(currentUser.role));

  const handleAdminLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      const res = await login(email, password);
      if (!res.success) {
        setError(res.error || 'Invalid admin email or password');
      }
    } finally {
      setSubmitting(false);
    }
  };

  const fillTestAdminCredentials = async () => {
    setEmail('admin@karakoramorigin.com');
    setPassword('Karakoram@2026');
    setError('');
    setSubmitting(true);
    try {
      const res = await login('admin@karakoramorigin.com', 'Karakoram@2026');
      if (!res.success) {
        setError(res.error || 'Test admin sign-in failed');
      }
    } finally {
      setSubmitting(false);
    }
  };

  if (!isAdminUser) {
    return (
      <div className="min-h-screen bg-[#F4F4F2] flex flex-col justify-center items-center px-4 py-12 font-sans">
        <div className="w-full max-w-md bg-white rounded-2xl border border-[#E5E5E0] shadow-sm overflow-hidden">
          <div className="bg-[#15332B] text-white px-6 py-5 flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 rounded-lg bg-white/10 flex items-center justify-center">
                <ShieldCheck className="w-5 h-5" />
              </div>
              <div>
                <p className="text-[11px] font-mono uppercase tracking-wider text-white/75">
                  SARO Control Plane
                </p>
                <h1 className="text-lg font-semibold tracking-tight">Admin Router Sign In</h1>
              </div>
            </div>
            <span className="text-[11px] font-mono px-2 py-1 rounded bg-white/10">/admin</span>
          </div>

          <div className="p-6 space-y-5">
            {isAuthenticated && currentUser && !ADMIN_ROLES.includes(currentUser.role) && (
              <div className="p-3 rounded-xl bg-amber-50 border border-amber-200 text-xs text-amber-900">
                Currently signed in as Buyer (<strong>{currentUser.email}</strong>). Sign in with an Admin account below to access the Admin Panel.
              </div>
            )}

            {error && (
              <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-xs font-medium text-rose-800">
                {error}
              </div>
            )}

            <form onSubmit={handleAdminLogin} className="space-y-4">
              <div>
                <label className="block text-xs font-medium text-[#6E6E6A] mb-1">
                  Admin Email Address
                </label>
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="admin@karakoramorigin.com"
                  className="w-full px-3.5 py-2.5 bg-[#FAFAFA] border border-[#E5E5E0] rounded-lg text-sm text-[#141413] focus:outline-none focus:border-[#15332B]"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-[#6E6E6A] mb-1">
                  Password
                </label>
                <div className="relative">
                  <input
                    type={showPassword ? 'text' : 'password'}
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="••••••••••••"
                    className="w-full px-3.5 py-2.5 pr-10 bg-[#FAFAFA] border border-[#E5E5E0] rounded-lg text-sm text-[#141413] focus:outline-none focus:border-[#15332B]"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-3 top-2.5 text-[#6E6E6A] hover:text-[#141413]"
                    aria-label="Toggle password visibility"
                  >
                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="w-full py-2.5 px-4 bg-[#15332B] hover:bg-[#0F241E] disabled:opacity-50 text-white font-semibold rounded-lg text-sm flex items-center justify-center gap-2 transition-colors"
              >
                <Lock className="w-4 h-4" />
                <span>{submitting ? 'Verifying...' : 'Sign In to Admin Panel'}</span>
              </button>
            </form>

            {/* Test Admin Credentials Box */}
            <div className="p-4 rounded-xl bg-[#FAFAFA] border border-[#E5E5E0] space-y-2.5">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-mono uppercase tracking-wider text-[#15332B] font-semibold">
                  Test Admin Credentials
                </span>
                <button
                  type="button"
                  onClick={() => {
                    setEmail('admin@karakoramorigin.com');
                    setPassword('Karakoram@2026');
                  }}
                  className="text-[11px] font-medium text-[#15332B] hover:underline"
                >
                  Fill inputs
                </button>
              </div>
              <div className="text-xs font-mono text-[#141413] space-y-1 bg-white p-2.5 rounded-lg border border-[#E5E5E0]">
                <div>
                  <span className="text-[#6E6E6A]">Email: </span>
                  <span className="select-all font-semibold">admin@karakoramorigin.com</span>
                </div>
                <div>
                  <span className="text-[#6E6E6A]">Password: </span>
                  <span className="select-all font-semibold">Karakoram@2026</span>
                </div>
              </div>
              <button
                type="button"
                onClick={fillTestAdminCredentials}
                disabled={submitting}
                className="w-full py-2 px-3 bg-[#F4F4F2] hover:bg-[#E5E5E0] text-[#141413] font-medium rounded-lg text-xs flex items-center justify-center gap-1.5 transition-colors"
              >
                <KeyRound className="w-3.5 h-3.5 text-[#15332B]" />
                <span>One-Click Sign In with Test Admin</span>
              </button>
            </div>

            <button
              type="button"
              onClick={() => navigate('home')}
              className="w-full py-2 text-xs font-medium text-[#6E6E6A] hover:text-[#141413] flex items-center justify-center gap-1.5"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>Return to Buyer Storefront</span>
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex flex-col bg-[#FAFAFA] text-[#141413] font-sans antialiased">
      {/* Standalone Admin Header */}
      <header className="sticky top-0 z-40 bg-white border-b border-[#E5E5E0]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 rounded-lg bg-[#15332B] text-white flex items-center justify-center">
              <ShieldCheck className="w-4 h-4" />
            </div>
            <div>
              <span className="font-display font-bold text-base tracking-tight text-[#141413]">
                SARO <span className="text-[#15332B] font-medium">Admin</span>
              </span>
              <span className="hidden sm:inline-block ml-2 px-2 py-0.5 text-[10px] font-mono bg-[#F4F4F2] text-[#6E6E6A] rounded">
                /admin
              </span>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <div className="hidden sm:block text-right">
              <p className="text-xs font-semibold text-[#141413]">{currentUser?.name}</p>
              <p className="text-[10px] font-mono text-[#6E6E6A]">{currentUser?.email}</p>
            </div>
            <button
              onClick={() => navigate('home')}
              className="px-3 py-1.5 bg-[#F4F4F2] hover:bg-[#E5E5E0] text-[#141413] text-xs font-medium rounded-lg inline-flex items-center gap-1.5"
            >
              <ExternalLink className="w-3.5 h-3.5" />
              <span>Storefront</span>
            </button>
            <button
              onClick={() => logout()}
              className="px-3 py-1.5 bg-white border border-[#E5E5E0] hover:bg-rose-50 hover:text-rose-700 hover:border-rose-200 text-xs font-medium rounded-lg inline-flex items-center gap-1.5"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span>Sign Out</span>
            </button>
          </div>
        </div>
      </header>

      <main className="flex-1">
        <AdminDashboard navigate={navigate} />
      </main>
      <Toast />
    </div>
  );
};

const MainContent: React.FC = () => {
  const {
    setPortal,
    authModalOpen,
    authModalTab,
    authModalReason,
    authModalOnSuccess,
    closeAuthModal
  } = useApp();
  const initialParsed = parsePathToRoute(window.location.pathname);
  const [currentRoute, setCurrentRoute] = useState<string>(initialParsed.route);
  const [routeParam, setRouteParam] = useState<string | undefined>(initialParsed.param);

  const navigate = useCallback(
    (route: string, param?: string) => {
      setCurrentRoute(route);
      setRouteParam(param);

      const nextPath = routeToPath(route, param);
      if (window.location.pathname !== nextPath) {
        window.history.pushState({ route, param }, '', nextPath);
      }

      if (route === 'admin') {
        setPortal('admin');
      } else if (route === 'wholesale') {
        setPortal('wholesale');
      } else if (route === 'trace') {
        setPortal('trace');
      } else {
        setPortal('customer');
      }

      window.scrollTo({ top: 0, behavior: 'smooth' });
    },
    [setPortal]
  );

  useEffect(() => {
    const onPopState = () => {
      const parsed = parsePathToRoute(window.location.pathname);
      setCurrentRoute(parsed.route);
      setRouteParam(parsed.param);
      setPortal(parsed.route === 'admin' ? 'admin' : parsed.route === 'wholesale' ? 'wholesale' : parsed.route === 'trace' ? 'trace' : 'customer');
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, [setPortal]);

  if (currentRoute === 'admin') {
    return <AdminRouterShell navigate={navigate} />;
  }

  return (
    <div className="min-h-screen flex flex-col bg-[#FAFAFA] text-[#141413] font-sans antialiased selection:bg-[#15332B] selection:text-white">
      <ImpersonationBanner />
      <Navbar currentRoute={currentRoute} navigate={navigate} />

      <main className="flex-1">
        {currentRoute === 'home' && <HomePage navigate={navigate} />}
        {currentRoute === 'shop' && <ShopPage initialCategory={routeParam} navigate={navigate} />}
        {currentRoute === 'product' && <ProductDetailPage slug={routeParam || ''} navigate={navigate} />}
        {currentRoute === 'checkout' && <CheckoutPage navigate={navigate} />}
        {currentRoute === 'trace' && <TracePage initialCode={routeParam} navigate={navigate} />}
        {currentRoute === 'discover' && <DiscoverGBPage initialSlug={routeParam} navigate={navigate} />}
        {currentRoute === 'producers' && <ProducersPage navigate={navigate} />}
        {currentRoute === 'stories' && <StoriesPage navigate={navigate} />}
        {currentRoute === 'wholesale' && <WholesalePage navigate={navigate} />}

        {currentRoute === 'account' && (
          <PortalGate portal="customer" requiredRole="BUYER" navigate={navigate}>
            <BuyerAccountPage initialTab={routeParam} navigate={navigate} />
          </PortalGate>
        )}
      </main>

      <Footer navigate={navigate} setPortal={setPortal} />
      <CartDrawer navigate={navigate} />
      <MobileBottomNav currentRoute={currentRoute} navigate={navigate} />
      <AuthModal
        isOpen={authModalOpen}
        onClose={closeAuthModal}
        initialTab={authModalTab}
        reason={authModalReason}
        onSuccess={authModalOnSuccess}
      />
      <Toast />
    </div>
  );
};

export default function App() {
  return (
    <AppProvider>
      <MainContent />
    </AppProvider>
  );
}
