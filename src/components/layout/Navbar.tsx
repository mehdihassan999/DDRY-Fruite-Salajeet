import React, { useState, useRef, useEffect } from 'react';
import { useApp } from '../../context/AppContext';
import {
  ShoppingBag,
  Search,
  ChevronDown,
  User as UserIcon,
  Menu,
  X,
  LogOut,
  Package,
  Heart,
  QrCode,
  Globe
} from 'lucide-react';
import { CurrencyCode, PortalType } from '../../types';
import { AuthModal } from '../common/AuthModal';

interface NavbarProps {
  currentRoute: string;
  navigate: (route: string, param?: string) => void;
}

export const Navbar: React.FC<NavbarProps> = ({ currentRoute, navigate }) => {
  const {
    setPortal,
    currentUser,
    logout,
    currency,
    setCurrency,
    formatPrice,
    cartCount,
    setIsCartOpen,
    wishlist,
    searchQuery,
    setSearchQuery,
    products,
    sellers
  } = useApp();

  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [accountDropdownOpen, setAccountDropdownOpen] = useState(false);
  const [currencyDropdownOpen, setCurrencyDropdownOpen] = useState(false);
  const [showSearchSuggestions, setShowSearchSuggestions] = useState(false);
  const [authModalOpen, setAuthModalOpen] = useState(false);

  const searchContainerRef = useRef<HTMLDivElement>(null);
  const accountRef = useRef<HTMLDivElement>(null);
  const currencies: CurrencyCode[] = ['PKR', 'USD', 'AED', 'GBP', 'EUR'];

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (searchContainerRef.current && !searchContainerRef.current.contains(event.target as Node)) {
        setShowSearchSuggestions(false);
      }
      if (accountRef.current && !accountRef.current.contains(event.target as Node)) {
        setAccountDropdownOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const openAuth = () => {
    setAuthModalOpen(true);
    setAccountDropdownOpen(false);
  };

  const handlePortalSwitch = (targetPortal: PortalType, routeName: string) => {
    setPortal(targetPortal);
    navigate(routeName);
    setAccountDropdownOpen(false);
    setMobileMenuOpen(false);
  };

  const handleSearchSubmit = (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    setShowSearchSuggestions(false);
    setPortal('customer');
    navigate('shop');
  };

  const isSellerApproved = (sellerId: string) => {
    const found = sellers.find((s) => s.id === sellerId);
    return !found || found.status === 'APPROVED';
  };

  const searchSuggestions = searchQuery.trim()
    ? products
        .filter((p) => {
          if (p.status !== 'APPROVED' || !isSellerApproved(p.sellerId)) return false;
          const haystack = `${p.name} ${p.shortDescription} ${p.valley} ${p.sellerName}`.toLowerCase();
          return haystack.includes(searchQuery.toLowerCase());
        })
        .slice(0, 5)
    : [];

  return (
    <header className="sticky top-0 z-40 bg-white/95 backdrop-blur-md border-b border-[#E5E5E0] font-sans">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4">
        {/* Zone 1: Brand + Primary Nav Links */}
        <div className="flex items-center gap-7 min-w-0">
          <button
            onClick={() => {
              setPortal('customer');
              navigate('home');
            }}
            className="flex items-center gap-2 shrink-0 text-left"
          >
            <div className="w-8 h-8 rounded-lg bg-[#15332B] text-white flex items-center justify-center font-semibold text-sm tracking-tight">
              S
            </div>
            <div className="leading-none">
              <span className="font-semibold text-lg tracking-[0.16em] text-[#141413] block">
                SARO
              </span>
              <span className="text-[9px] tracking-[0.18em] text-[#6E6E6A] uppercase block mt-0.5">
                Gilgit-Baltistan
              </span>
            </div>
          </button>

          <nav className="hidden lg:flex items-center gap-5 text-sm font-medium text-[#6E6E6A]">
            <button
              onClick={() => {
                setPortal('customer');
                navigate('shop');
              }}
              className={`whitespace-nowrap shrink-0 hover:text-[#141413] transition-colors ${
                currentRoute === 'shop' ? 'text-[#141413] font-semibold' : ''
              }`}
            >
              Shop
            </button>
            <button
              onClick={() => {
                setPortal('customer');
                navigate('shop', 'MOUNTAIN_FOODS');
              }}
              className="whitespace-nowrap shrink-0 hover:text-[#141413] transition-colors"
            >
              Dry Fruits
            </button>
            <button
              onClick={() => {
                setPortal('customer');
                navigate('shop', 'SALAJEET');
              }}
              className="whitespace-nowrap shrink-0 hover:text-[#15332B] transition-colors font-medium"
            >
              Salajeet
            </button>
            <button
              onClick={() => handlePortalSwitch('trace', 'trace')}
              className={`whitespace-nowrap shrink-0 hover:text-[#141413] transition-colors flex items-center gap-1 ${
                currentRoute === 'trace' ? 'text-[#141413] font-semibold' : ''
              }`}
            >
              <QrCode className="w-3.5 h-3.5" />
              <span>Origin Trace</span>
            </button>
          </nav>
        </div>

        {/* Zone 2: Minimal Search Input */}
        <div ref={searchContainerRef} className="hidden md:block flex-1 max-w-sm relative">
          <form onSubmit={handleSearchSubmit} className="relative flex items-center">
            <Search className="w-4 h-4 text-[#6E6E6A] absolute left-3 pointer-events-none" />
            <input
              type="text"
              value={searchQuery}
              onFocus={() => setShowSearchSuggestions(true)}
              onChange={(e) => {
                setSearchQuery(e.target.value);
                setShowSearchSuggestions(true);
              }}
              placeholder="Search dry fruits, salajeet, raw honey..."
              className="w-full h-9 pl-9 pr-8 bg-[#F4F4F2] border border-transparent focus:border-[#E5E5E0] focus:bg-white rounded-lg text-xs text-[#141413] placeholder:text-[#6E6E6A] focus:outline-none transition-colors"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                className="absolute right-2.5 text-[#6E6E6A] hover:text-[#141413]"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </form>

          {showSearchSuggestions && searchQuery.trim().length > 0 && (
            <div className="absolute left-0 right-0 top-full mt-1.5 bg-white rounded-xl shadow-lg border border-[#E5E5E0] py-1.5 z-50 text-xs">
              {searchSuggestions.length > 0 ? (
                <div>
                  {searchSuggestions.map((prod) => (
                    <button
                      key={prod.id}
                      onClick={() => {
                        setShowSearchSuggestions(false);
                        setPortal('customer');
                        navigate('product', prod.slug);
                      }}
                      className="w-full text-left px-3 py-2 hover:bg-[#FAFAFA] flex items-center justify-between gap-2 border-b border-[#E5E5E0]/60 last:border-0"
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <img
                          src={prod.mainImage}
                          alt={prod.name}
                          className="w-8 h-8 rounded object-cover border border-[#E5E5E0] shrink-0"
                        />
                        <div className="min-w-0">
                          <p className="font-medium text-[#141413] truncate">{prod.name}</p>
                          <p className="text-[11px] text-[#6E6E6A] truncate">{prod.sellerName}</p>
                        </div>
                      </div>
                      <span className="font-mono font-semibold text-[#15332B] shrink-0 tabular-nums">
                        {formatPrice(prod.pricePKR)}
                      </span>
                    </button>
                  ))}
                  <button
                    onClick={() => handleSearchSubmit()}
                    className="w-full py-2 text-center text-xs font-medium text-[#15332B] hover:bg-[#F4F4F2]"
                  >
                    See all results
                  </button>
                </div>
              ) : (
                <div className="px-3 py-3 text-[#6E6E6A] text-center">
                  No matching products found.
                </div>
              )}
            </div>
          )}
        </div>

        {/* Zone 3: Currency, Account & Portals, Bag */}
        <div className="flex items-center gap-2 sm:gap-3 shrink-0">
          {/* Currency Selector */}
          <div className="relative hidden sm:block">
            <button
              onClick={() => setCurrencyDropdownOpen(!currencyDropdownOpen)}
              className="h-9 px-2.5 rounded-lg text-xs font-medium text-[#6E6E6A] hover:text-[#141413] hover:bg-[#F4F4F2] flex items-center gap-1 transition-colors whitespace-nowrap shrink-0"
            >
              <Globe className="w-3.5 h-3.5" />
              <span>{currency}</span>
              <ChevronDown className="w-3 h-3" />
            </button>
            {currencyDropdownOpen && (
              <div className="absolute right-0 mt-1.5 w-24 bg-white rounded-xl shadow-lg border border-[#E5E5E0] py-1 text-xs z-50">
                {currencies.map((c) => (
                  <button
                    key={c}
                    onClick={() => {
                      setCurrency(c);
                      setCurrencyDropdownOpen(false);
                    }}
                    className={`w-full text-left px-3 py-1.5 hover:bg-[#F4F4F2] flex items-center justify-between ${
                      currency === c ? 'font-semibold text-[#15332B]' : 'text-[#141413]'
                    }`}
                  >
                    <span>{c}</span>
                    {currency === c && <span>✓</span>}
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Account & Panels Menu */}
          <div ref={accountRef} className="relative">
            <button
              onClick={() => setAccountDropdownOpen(!accountDropdownOpen)}
              className="h-9 px-3 rounded-lg border border-[#E5E5E0] bg-white hover:bg-[#F4F4F2] text-xs font-medium text-[#141413] flex items-center gap-2 transition-colors whitespace-nowrap shrink-0"
            >
              <UserIcon className="w-3.5 h-3.5 text-[#15332B]" />
              <span className="hidden sm:inline max-w-[100px] truncate">
                {currentUser ? currentUser.name.split(' ')[0] : 'Sign In'}
              </span>
              <ChevronDown className="w-3 h-3 text-[#6E6E6A]" />
            </button>

            {accountDropdownOpen && (
              <div className="absolute right-0 mt-2 w-64 bg-white rounded-xl shadow-lg border border-[#E5E5E0] py-2 text-xs text-[#141413] z-50">
                {currentUser ? (
                  <div className="px-4 py-2.5 border-b border-[#E5E5E0]">
                    <p className="font-semibold text-[#141413] truncate">{currentUser.name}</p>
                    <p className="text-[11px] text-[#6E6E6A] truncate">{currentUser.email}</p>
                    <span className="inline-block mt-1.5 text-[10px] font-mono uppercase tracking-wider text-[#15332B] bg-[#F4F4F2] px-2 py-0.5 rounded">
                      {currentUser.role.replace(/_/g, ' ')}
                    </span>
                  </div>
                ) : (
                  <div className="px-4 py-3 border-b border-[#E5E5E0] space-y-2">
                    <p className="font-semibold text-[#141413]">Welcome to SARO</p>
                    <p className="text-[11px] text-[#6E6E6A]">
                      Sign in to track Cash on Delivery orders &amp; saved addresses.
                    </p>
                    <button
                      onClick={() => openAuth()}
                      className="w-full py-2 bg-[#15332B] hover:bg-[#0F241E] text-white font-medium rounded-lg text-xs transition-colors"
                    >
                      Sign In / Create Account
                    </button>
                  </div>
                )}

                <div className="p-1.5 space-y-0.5">
                  <button
                    onClick={() => {
                      setPortal('customer');
                      navigate('account', 'orders');
                      setAccountDropdownOpen(false);
                    }}
                    className="w-full text-left px-3 py-2 rounded-lg hover:bg-[#F4F4F2] flex items-center justify-between"
                  >
                    <span className="flex items-center gap-2">
                      <Package className="w-3.5 h-3.5 text-[#6E6E6A]" />
                      Buyer Panel &amp; Orders
                    </span>
                  </button>

                  <button
                    onClick={() => {
                      setPortal('customer');
                      navigate('account', 'wishlist');
                      setAccountDropdownOpen(false);
                    }}
                    className="w-full text-left px-3 py-2 rounded-lg hover:bg-[#F4F4F2] flex items-center justify-between"
                  >
                    <span className="flex items-center gap-2">
                      <Heart className="w-3.5 h-3.5 text-[#6E6E6A]" />
                      Saved Wishlist
                    </span>
                    <span className="font-mono text-[11px] text-[#6E6E6A] tabular-nums">
                      {wishlist.length}
                    </span>
                  </button>

                  {currentUser && (
                    <>
                      <div className="my-1 border-t border-[#E5E5E0]" />
                      <button
                        onClick={() => {
                          logout();
                          setAccountDropdownOpen(false);
                        }}
                        className="w-full text-left px-3 py-2 rounded-lg hover:bg-rose-50 text-rose-700 flex items-center gap-2 font-medium"
                      >
                        <LogOut className="w-3.5 h-3.5" />
                        <span>Sign Out</span>
                      </button>
                    </>
                  )}
                </div>
              </div>
            )}
          </div>

          {/* Bag Button */}
          <button
            onClick={() => setIsCartOpen(true)}
            className="h-9 px-3.5 rounded-lg bg-[#15332B] hover:bg-[#0F241E] text-white text-xs font-medium flex items-center gap-2 transition-colors whitespace-nowrap shrink-0 tabular-nums"
          >
            <ShoppingBag className="w-4 h-4" />
            <span>Bag ({cartCount})</span>
          </button>

          {/* Mobile Drawer Trigger */}
          <button
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            className="lg:hidden p-2 text-[#141413] hover:bg-[#F4F4F2] rounded-lg"
            aria-label="Toggle navigation"
          >
            {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {/* Mobile Menu */}
      {mobileMenuOpen && (
        <div className="lg:hidden bg-white border-t border-[#E5E5E0] px-4 py-4 space-y-3 text-sm">
          <form onSubmit={handleSearchSubmit} className="relative flex items-center">
            <Search className="w-4 h-4 text-[#6E6E6A] absolute left-3" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search dry fruits, salajeet & honey..."
              className="w-full h-10 pl-9 pr-4 bg-[#F4F4F2] rounded-lg text-sm text-[#141413] focus:outline-none"
            />
          </form>

          <div className="grid grid-cols-2 gap-2 text-xs font-medium">
            <button
              onClick={() => handlePortalSwitch('customer', 'shop')}
              className="p-2.5 rounded-lg bg-[#FAFAFA] border border-[#E5E5E0] text-left"
            >
              All Products
            </button>
            <button
              onClick={() => {
                setPortal('customer');
                navigate('shop', 'MOUNTAIN_FOODS');
                setMobileMenuOpen(false);
              }}
              className="p-2.5 rounded-lg bg-[#FAFAFA] border border-[#E5E5E0] text-left"
            >
              Dry Fruits
            </button>
            <button
              onClick={() => {
                setPortal('customer');
                navigate('shop', 'SALAJEET');
                setMobileMenuOpen(false);
              }}
              className="p-2.5 rounded-lg bg-[#FAFAFA] border border-[#E5E5E0] text-left text-[#15332B] font-semibold"
            >
              Salajeet
            </button>
            <button
              onClick={() => handlePortalSwitch('trace', 'trace')}
              className="p-2.5 rounded-lg bg-[#FAFAFA] border border-[#E5E5E0] text-left"
            >
              Origin Trace
            </button>
          </div>
        </div>
      )}

      <AuthModal
        isOpen={authModalOpen}
        onClose={() => setAuthModalOpen(false)}
        targetPortal="buyer"
      />
    </header>
  );
};
