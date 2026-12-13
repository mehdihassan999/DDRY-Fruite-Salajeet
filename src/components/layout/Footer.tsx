import React, { useState } from 'react';
import { QrCode, ShieldCheck, ArrowRight } from 'lucide-react';
import { PortalType } from '../../types';
import { useApp } from '../../context/AppContext';

interface FooterProps {
  navigate: (route: string, param?: string) => void;
  setPortal: (portal: PortalType) => void;
}

export const Footer: React.FC<FooterProps> = ({ navigate, setPortal }) => {
  const { showToast } = useApp();
  const [newsletterEmail, setNewsletterEmail] = useState('');

  const handleSubscribe = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newsletterEmail.trim()) return;
    showToast('Subscribed to seasonal harvest dispatches.');
    setNewsletterEmail('');
  };

  return (
    <footer className="bg-[#141413] text-[#FAFAFA]/80 font-sans border-t border-[#E5E5E0]/10">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-10">
          {/* Brand Column */}
          <div className="md:col-span-5 space-y-4">
            <div>
              <span className="font-semibold text-xl tracking-[0.18em] text-white block">
                SARO
              </span>
              <span className="text-[10px] tracking-[0.22em] text-white/50 uppercase block mt-1">
                Gilgit-Baltistan Cooperative Marketplace
              </span>
            </div>

            <p className="text-xs text-white/60 leading-relaxed max-w-sm">
              Connecting mountain orchards, high-altitude Salajeet collectors, and alpine apiaries across Hunza, Skardu, and Ghizer directly with buyers nationwide.
            </p>

            <form onSubmit={handleSubscribe} className="pt-2 flex gap-2 max-w-sm">
              <input
                type="email"
                value={newsletterEmail}
                onChange={(e) => setNewsletterEmail(e.target.value)}
                placeholder="Email for seasonal harvest notes"
                className="bg-white/10 border border-white/15 rounded-lg px-3 py-2 text-xs text-white placeholder:text-white/40 focus:outline-none focus:border-white/40 flex-1"
              />
              <button
                type="submit"
                className="px-4 py-2 bg-white text-[#141413] font-medium rounded-lg text-xs hover:bg-[#F4F4F2] transition-colors inline-flex items-center gap-1 shrink-0"
              >
                <span>Join</span>
                <ArrowRight className="w-3 h-3" />
              </button>
            </form>
          </div>

          {/* Categories */}
          <div className="md:col-span-2 space-y-3">
            <h5 className="text-white font-semibold text-xs uppercase tracking-wider">Catalog</h5>
            <ul className="space-y-2 text-xs text-white/60">
              <li>
                <button
                  onClick={() => {
                    setPortal('customer');
                    navigate('shop', 'MOUNTAIN_FOODS');
                  }}
                  className="hover:text-white transition-colors"
                >
                  Organic Dry Fruits
                </button>
              </li>
              <li>
                <button
                  onClick={() => {
                    setPortal('customer');
                    navigate('shop', 'SALAJEET');
                  }}
                  className="hover:text-white transition-colors"
                >
                  Pure Salajeet
                </button>
              </li>
              <li>
                <button
                  onClick={() => {
                    setPortal('customer');
                    navigate('shop', 'NATURAL_WELLNESS');
                  }}
                  className="hover:text-white transition-colors"
                >
                  Honey & Wellness
                </button>
              </li>
              <li>
                <button
                  onClick={() => {
                    setPortal('customer');
                    navigate('wholesale');
                  }}
                  className="hover:text-white transition-colors"
                >
                  B2B Wholesale
                </button>
              </li>
            </ul>
          </div>

          {/* Provenance */}
          <div className="md:col-span-2 space-y-3">
            <h5 className="text-white font-semibold text-xs uppercase tracking-wider">Origin</h5>
            <ul className="space-y-2 text-xs text-white/60">
              <li>
                <button
                  onClick={() => {
                    setPortal('customer');
                    navigate('discover');
                  }}
                  className="hover:text-white transition-colors"
                >
                  Valleys of GB
                </button>
              </li>
              <li>
                <button
                  onClick={() => {
                    setPortal('customer');
                    navigate('producers');
                  }}
                  className="hover:text-white transition-colors"
                >
                  Partner Artisans
                </button>
              </li>
              <li>
                <button
                  onClick={() => {
                    setPortal('customer');
                    navigate('stories');
                  }}
                  className="hover:text-white transition-colors"
                >
                  Harvest Journal
                </button>
              </li>
              <li>
                <button
                  onClick={() => {
                    setPortal('trace');
                    navigate('trace');
                  }}
                  className="hover:text-white transition-colors inline-flex items-center gap-1.5"
                >
                  <QrCode className="w-3.5 h-3.5" />
                  <span>Trace Batch</span>
                </button>
              </li>
            </ul>
          </div>

          {/* Panels */}
          <div className="md:col-span-3 space-y-3">
            <h5 className="text-white font-semibold text-xs uppercase tracking-wider">Customer &amp; Admin</h5>
            <ul className="space-y-2 text-xs text-white/60">
              <li>
                <button
                  onClick={() => {
                    setPortal('customer');
                    navigate('account');
                  }}
                  className="hover:text-white transition-colors"
                >
                  Buyer Panel &amp; Orders
                </button>
              </li>
              <li>
                <button
                  onClick={() => {
                    setPortal('customer');
                    navigate('checkout');
                  }}
                  className="hover:text-white transition-colors"
                >
                  Cash on Delivery Checkout
                </button>
              </li>
              <li>
                <button
                  onClick={() => {
                    setPortal('admin');
                    navigate('admin');
                  }}
                  className="hover:text-white transition-colors inline-flex items-center gap-1.5"
                >
                  <ShieldCheck className="w-3.5 h-3.5" />
                  <span>Admin Router (/admin)</span>
                </button>
              </li>
            </ul>
          </div>
        </div>

        <div className="pt-8 mt-10 border-t border-white/10 flex flex-col sm:flex-row items-center justify-between gap-4 text-[11px] text-white/45">
          <p>© {new Date().getFullYear()} SARO Gilgit-Baltistan Marketplace. All rights reserved.</p>
          <p>Pure Salajeet, Raw Honey &amp; Organic Dry Fruits — Cash on Delivery Nationwide</p>
        </div>
      </div>
    </footer>
  );
};
