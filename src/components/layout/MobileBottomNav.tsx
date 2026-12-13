import React from 'react';
import { useApp } from '../../context/AppContext';
import { Home, Compass, ShoppingBag, Mountain, User } from 'lucide-react';

interface MobileBottomNavProps {
  currentRoute: string;
  navigate: (route: string, param?: string) => void;
}

export const MobileBottomNav: React.FC<MobileBottomNavProps> = ({ currentRoute, navigate }) => {
  const { cartCount, setIsCartOpen, setPortal } = useApp();

  if (currentRoute === 'product' || currentRoute === 'checkout') return null;

  return (
    <div className="md:hidden fixed bottom-0 inset-x-0 bg-white/95 backdrop-blur-md border-t border-[#E5E5E0] z-30 px-3 py-2 flex items-center justify-around font-sans">
      <button
        onClick={() => {
          setPortal('customer');
          navigate('home');
        }}
        className={`flex flex-col items-center gap-1 py-1 px-2 text-[10px] ${
          currentRoute === 'home' ? 'text-[#15332B] font-semibold' : 'text-[#6E6E6A]'
        }`}
      >
        <Home className="w-5 h-5" />
        <span>Home</span>
      </button>

      <button
        onClick={() => {
          setPortal('customer');
          navigate('shop');
        }}
        className={`flex flex-col items-center gap-1 py-1 px-2 text-[10px] ${
          currentRoute === 'shop' ? 'text-[#15332B] font-semibold' : 'text-[#6E6E6A]'
        }`}
      >
        <Compass className="w-5 h-5" />
        <span>Shop</span>
      </button>

      <button
        onClick={() => {
          setPortal('customer');
          navigate('shop', 'SALAJEET');
        }}
        className="flex flex-col items-center gap-1 py-1 px-2 text-[10px] text-[#6E6E6A]"
      >
        <Mountain className="w-5 h-5" />
        <span>Salajeet</span>
      </button>

      <button
        onClick={() => setIsCartOpen(true)}
        className="relative flex flex-col items-center gap-1 py-1 px-2 text-[10px] text-[#6E6E6A]"
      >
        <ShoppingBag className="w-5 h-5" />
        <span>Bag</span>
        {cartCount > 0 && (
          <span className="absolute -top-0.5 right-0.5 px-1.5 rounded-full text-[9px] font-bold bg-[#15332B] text-white tabular-nums">
            {cartCount}
          </span>
        )}
      </button>

      <button
        onClick={() => {
          setPortal('customer');
          navigate('account', 'profile');
        }}
        className={`flex flex-col items-center gap-1 py-1 px-2 text-[10px] ${
          currentRoute === 'account' ? 'text-[#15332B] font-semibold' : 'text-[#6E6E6A]'
        }`}
      >
        <User className="w-5 h-5" />
        <span>Account</span>
      </button>
    </div>
  );
};
