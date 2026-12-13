import React, { useState } from 'react';
import { SEED_REGIONS } from '../data/seedData';
import { useApp } from '../context/AppContext';
import { Mountain, MapPin, Compass, ArrowRight, Droplets, Sun } from 'lucide-react';
import { ProductCard } from '../components/common/ProductCard';

interface DiscoverGBPageProps {
  initialSlug?: string;
  navigate: (route: string, param?: string) => void;
}

export const DiscoverGBPage: React.FC<DiscoverGBPageProps> = ({ initialSlug, navigate }) => {
  const { products, sellers, setPortal } = useApp();
  const [activeSlug, setActiveSlug] = useState<string>(initialSlug || 'hunza-valley');

  const approvedSellerIds = new Set(sellers.filter((s) => s.status === 'APPROVED').map((s) => s.id));
  const activeRegion = SEED_REGIONS.find((r) => r.slug === activeSlug) || SEED_REGIONS[0];
  const regionProducts = products.filter(
    (p) =>
      p.status === 'APPROVED' &&
      approvedSellerIds.has(p.sellerId) &&
      (p.district.toLowerCase().includes(activeRegion.name.split(' ')[0].toLowerCase()) ||
        p.valley.toLowerCase().includes(activeRegion.name.split(' ')[0].toLowerCase()))
  );

  return (
    <div className="bg-[#FAFAFA] min-h-screen py-8 pb-20">
      <div className="max-w-7xl mx-auto px-4 sm:px-8 space-y-10">
        {/* Breadcrumb */}
        <div className="flex items-center gap-2 text-xs text-[#6B6A65]">
          <button onClick={() => { setPortal('customer'); navigate('home'); }} className="hover:text-[#141413]">
            Home
          </button>
          <span>/</span>
          <span className="text-[#141413] font-medium">Origin Valleys</span>
        </div>

        {/* Header */}
        <div className="text-center max-w-2xl mx-auto space-y-3">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded bg-[#F4F4F2] border border-[#E5E5E0] text-[#15332B] text-[11px] font-medium uppercase tracking-wider">
            <Compass className="w-3.5 h-3.5" />
            <span>Mountain Terroir Index</span>
          </div>
          <h1 className="text-3xl sm:text-4xl font-semibold text-[#141413] tracking-tight">
            Explore Origin Valleys
          </h1>
          <p className="text-xs sm:text-sm text-[#6B6A65] leading-relaxed">
            Every valley across Gilgit-Baltistan sustains distinct heirloom dry-fruit orchards, wild honey flora, and high-altitude Salajeet mineral cliffs.
          </p>
        </div>

        {/* Valley Selector */}
        <div className="flex items-center gap-2 overflow-x-auto pb-3 border-b border-[#E5E5E0] scrollbar-none">
          {SEED_REGIONS.map((region) => {
            const isSelected = region.slug === activeSlug;
            return (
              <button
                key={region.id}
                onClick={() => setActiveSlug(region.slug)}
                className={`px-4 py-2 rounded-xl text-xs font-medium whitespace-nowrap transition-colors flex items-center gap-1.5 border ${
                  isSelected
                    ? 'bg-[#15332B] text-white border-[#15332B]'
                    : 'bg-white text-[#141413] hover:bg-[#F4F4F2] border-[#E5E5E0]'
                }`}
              >
                <MapPin className="w-3.5 h-3.5" />
                <span>{region.name}</span>
              </button>
            );
          })}
        </div>

        {/* Active Region Editorial Card */}
        <div className="bg-white rounded-2xl overflow-hidden border border-[#E5E5E0] grid grid-cols-1 lg:grid-cols-12">
          <div className="lg:col-span-7 p-6 sm:p-10 space-y-6 flex flex-col justify-between">
            <div className="space-y-4">
              <div className="flex items-center gap-2 text-xs font-mono text-[#6B6A65]">
                <span>TERROIR: {activeRegion.slug.toUpperCase()}</span>
                <span>•</span>
                <span>ALTITUDE: {activeRegion.altitude}</span>
              </div>

              <h2 className="text-2xl sm:text-3xl font-semibold text-[#141413] tracking-tight">
                {activeRegion.name}
              </h2>

              <p className="text-xs sm:text-sm text-[#6B6A65] leading-relaxed">
                {activeRegion.description}
              </p>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-2">
                <div className="p-3.5 rounded-xl bg-[#FAFAFA] border border-[#E5E5E0] space-y-1">
                  <div className="flex items-center gap-1 text-[10px] font-semibold uppercase text-[#6B6A65]">
                    <Mountain className="w-3 h-3 text-[#15332B]" />
                    <span>Altitude</span>
                  </div>
                  <p className="font-semibold text-sm text-[#141413]">{activeRegion.altitude}</p>
                </div>

                <div className="p-3.5 rounded-xl bg-[#FAFAFA] border border-[#E5E5E0] space-y-1">
                  <div className="flex items-center gap-1 text-[10px] font-semibold uppercase text-[#6B6A65]">
                    <Droplets className="w-3 h-3 text-[#15332B]" />
                    <span>Glacial Source</span>
                  </div>
                  <p className="font-semibold text-xs text-[#141413] truncate">
                    {activeRegion.glacialSource || 'Glacial Melt'}
                  </p>
                </div>

                <div className="p-3.5 rounded-xl bg-[#FAFAFA] border border-[#E5E5E0] space-y-1">
                  <div className="flex items-center gap-1 text-[10px] font-semibold uppercase text-[#6B6A65]">
                    <Sun className="w-3 h-3 text-[#15332B]" />
                    <span>Climate</span>
                  </div>
                  <p className="font-semibold text-xs text-[#141413]">Dry High Alpine</p>
                </div>
              </div>

              <div className="space-y-2 pt-2">
                <span className="text-[10px] font-semibold uppercase tracking-wider text-[#6B6A65]">
                  Signature Harvests & Crafts
                </span>
                <div className="flex flex-wrap gap-1.5">
                  {activeRegion.signatureProducts.map((p, i) => (
                    <span
                      key={i}
                      className="px-2.5 py-1 rounded-lg text-xs bg-[#F4F4F2] text-[#141413] border border-[#E5E5E0]"
                    >
                      {p}
                    </span>
                  ))}
                  {activeRegion.artisanTraditions.map((t, i) => (
                    <span
                      key={i}
                      className="px-2.5 py-1 rounded-lg text-xs bg-[#15332B]/10 text-[#15332B] font-medium"
                    >
                      {t}
                    </span>
                  ))}
                </div>
              </div>
            </div>

            <div className="pt-4 border-t border-[#E5E5E0] flex items-center justify-between">
              <span className="text-xs text-[#6B6A65] font-mono">
                {regionProducts.length} Approved Catalog Items
              </span>
              <button
                onClick={() => {
                  setPortal('customer');
                  navigate('shop');
                }}
                className="text-xs font-medium text-[#15332B] hover:underline flex items-center gap-1"
              >
                <span>Browse All from {activeRegion.name}</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>

          <div className="lg:col-span-5 relative min-h-[320px] lg:min-h-full bg-[#F4F4F2]">
            <img
              src={activeRegion.heroImage}
              alt={activeRegion.name}
              className="w-full h-full object-cover"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-transparent" />
            <div className="absolute bottom-6 left-6 right-6 text-white text-xs space-y-1">
              <span className="text-lg font-semibold block">{activeRegion.name}</span>
              <p className="text-white/80 text-xs">{activeRegion.tagline}</p>
            </div>
          </div>
        </div>

        {/* Region Products Grid */}
        <div className="space-y-5">
          <div className="flex items-center justify-between border-b border-[#E5E5E0] pb-3">
            <h3 className="text-xl font-semibold text-[#141413]">
              Salajeet, Dry Fruits &amp; Wellness from {activeRegion.name}
            </h3>
            <span className="text-xs text-[#6B6A65]">{regionProducts.length} items</span>
          </div>

          {regionProducts.length > 0 ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
              {regionProducts.map((product) => (
                <ProductCard
                  key={product.id}
                  product={product}
                  onSelect={(slug) => {
                    setPortal('customer');
                    navigate('product', slug);
                  }}
                />
              ))}
            </div>
          ) : (
            <div className="bg-white p-8 rounded-2xl text-center border border-[#E5E5E0] text-xs text-[#6B6A65]">
              <p>Seasonal harvests & crafts from {activeRegion.name} are currently being restocked by local stores.</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
