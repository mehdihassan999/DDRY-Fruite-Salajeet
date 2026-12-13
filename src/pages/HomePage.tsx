import React, { useState, useMemo, useEffect } from 'react';
import { useApp } from '../context/AppContext';
import { ProductCard } from '../components/common/ProductCard';
import { SEED_REGIONS } from '../data/seedData';
import {
  ArrowRight,
  Banknote,
  ShieldCheck,
  QrCode,
  Truck,
  MapPin,
  Zap,
  TicketPercent,
  Check
} from 'lucide-react';
import { ProductCategory } from '../types';

interface HomePageProps {
  navigate: (route: string, param?: string) => void;
}

export const HomePage: React.FC<HomePageProps> = ({ navigate }) => {
  const {
    products,
    sellers,
    setPortal,
    flashSaleEndsAt,
    vouchers,
    appliedVoucher,
    applyVoucher,
    showToast
  } = useApp();
  const [activeTab, setActiveTab] = useState<'ALL' | 'SALAJEET' | 'MOUNTAIN_FOODS' | 'NATURAL_WELLNESS' | 'SEASONAL_SPECIALS'>('ALL');
  const [selectedRegionId, setSelectedRegionId] = useState<string>('reg_hunza');
  const [copiedCode, setCopiedCode] = useState<string | null>(null);
  const [countdown, setCountdown] = useState({ hours: '06', mins: '42', secs: '00' });

  useEffect(() => {
    const tick = () => {
      const diff = Math.max(0, flashSaleEndsAt.getTime() - Date.now());
      const hrs = Math.floor(diff / (1000 * 60 * 60));
      const mins = Math.floor((diff / (1000 * 60)) % 60);
      const secs = Math.floor((diff / 1000) % 60);
      setCountdown({
        hours: String(hrs).padStart(2, '0'),
        mins: String(mins).padStart(2, '0'),
        secs: String(secs).padStart(2, '0')
      });
    };
    tick();
    const timer = setInterval(tick, 1000);
    return () => clearInterval(timer);
  }, [flashSaleEndsAt]);

  const selectedRegion = SEED_REGIONS.find((r) => r.id === selectedRegionId) || SEED_REGIONS[0];

  const approvedProducts = useMemo(() => {
    return products.filter((p) => {
      if (p.status !== 'APPROVED') return false;
      const seller = sellers.find((s) => s.id === p.sellerId);
      return !seller || seller.status === 'APPROVED';
    });
  }, [products, sellers]);

  const flashDeals = useMemo(() => {
    return [...approvedProducts]
      .filter((p) => p.compareAtPricePKR && p.compareAtPricePKR > p.pricePKR && p.stockQuantity > 0)
      .sort((a, b) => {
        const discA = ((a.compareAtPricePKR! - a.pricePKR) / a.compareAtPricePKR!) * 100;
        const discB = ((b.compareAtPricePKR! - b.pricePKR) / b.compareAtPricePKR!) * 100;
        return discB - discA;
      })
      .slice(0, 4);
  }, [approvedProducts]);

  const filteredProducts = useMemo(() => {
    if (activeTab === 'ALL') return approvedProducts;
    return approvedProducts.filter((p) => p.category === activeTab);
  }, [approvedProducts, activeTab]);

  const handleCollectVoucher = (code: string) => {
    if (navigator.clipboard) {
      navigator.clipboard.writeText(code).catch(() => {});
    }
    setCopiedCode(code);
    const res = applyVoucher(code);
    if (res.success) {
      showToast(`Voucher ${code} applied to your bag!`);
    } else {
      showToast(`Voucher code ${code} copied — ${res.message}`);
    }
  };

  const CATEGORIES: {
    category: ProductCategory;
    title: string;
    subtitle: string;
    image: string;
  }[] = [
    {
      category: 'SALAJEET',
      title: 'Pure Mountain Salajeet',
      subtitle: 'Gold-grade 4,800m Karakoram Salajeet resin & liquid drops, PCSIR heavy-metal tested.',
      image: '/src/assets/images/product_raw_honey_1794724686870.jpg'
    },
    {
      category: 'MOUNTAIN_FOODS',
      title: 'Organic Dry Fruits',
      subtitle: 'Sun-dried Halman apricots, paper-shell walnuts, wild chilgoza & sweet almonds.',
      image: '/src/assets/images/product_dried_apricots_1794724686488.jpg'
    },
    {
      category: 'NATURAL_WELLNESS',
      title: 'Honey & Alpine Wellness',
      subtitle: 'Raw high-altitude wildflower honey & wild Tumuro mountain herbal teas.',
      image: '/src/assets/images/product_mountain_nuts_1794724686461.jpg'
    }
  ];

  return (
    <div className="bg-[#FAFAFA] text-[#141413] font-sans pb-20">
      {/* 1. Minimal Asymmetric Editorial Hero */}
      <section className="bg-white border-b border-[#E5E5E0]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 lg:py-16 grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
          <div className="lg:col-span-6 space-y-6">
            <span className="text-xs font-mono uppercase tracking-[0.18em] text-[#15332B]">
              Gilgit-Baltistan Origin Marketplace
            </span>

            <h1 className="text-4xl sm:text-5xl font-semibold text-[#141413] tracking-tight leading-[1.12]">
              Pure Salajeet &amp; Organic Dry Fruits Direct from the Karakoram.
            </h1>

            <p className="text-base text-[#6E6E6A] leading-relaxed max-w-xl">
              Discover PCSIR-verified Karakoram Gold Salajeet, sulfur-free Hunza Halman apricots, and raw alpine blossom honey delivered across Pakistan with Cash on Delivery.
            </p>

            <div className="flex flex-wrap items-center gap-3 pt-1">
              <button
                onClick={() => {
                  setPortal('customer');
                  navigate('shop');
                }}
                className="px-6 py-3 bg-[#15332B] hover:bg-[#0F241E] text-white text-sm font-medium rounded-lg transition-colors inline-flex items-center gap-2"
              >
                <span>Shop All Products</span>
                <ArrowRight className="w-4 h-4" />
              </button>

              <button
                onClick={() => {
                  setPortal('customer');
                  navigate('shop', 'SALAJEET');
                }}
                className="px-6 py-3 bg-[#F4F4F2] hover:bg-[#E5E5E0] text-[#141413] text-sm font-medium rounded-lg transition-colors inline-flex items-center gap-2"
              >
                <ShieldCheck className="w-4 h-4 text-[#15332B]" />
                <span>Shop Pure Salajeet</span>
              </button>
            </div>
          </div>

          <div className="lg:col-span-6">
            <div className="aspect-16/10 rounded-2xl overflow-hidden bg-[#F4F4F2] border border-[#E5E5E0]">
              <img
                src="/src/assets/images/hero_minimal_artisan_1794724686602.jpg"
                alt="Gilgit-Baltistan Pure Salajeet and Organic Dry Fruits"
                className="w-full h-full object-cover"
              />
            </div>
          </div>
        </div>
      </section>

      {/* 2. Minimal Service Commitments */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          {[
            { icon: Banknote, title: 'Cash on Delivery Only', desc: 'Pay cash safely at your doorstep nationwide' },
            { icon: ShieldCheck, title: 'PCSIR Lab Certified', desc: 'Heavy-metal tested Salajeet & sulfur-free fruits' },
            { icon: Truck, title: 'TCS Air Dispatch', desc: 'Free delivery on orders above Rs. 5,000' },
            { icon: QrCode, title: 'Batch Traceability', desc: 'Verify harvest origin with batch QR codes' }
          ].map((item) => (
            <div
              key={item.title}
              className="bg-white border border-[#E5E5E0] rounded-xl p-4 flex items-start gap-3"
            >
              <item.icon className="w-5 h-5 text-[#15332B] shrink-0 mt-0.5" />
              <div>
                <h3 className="text-xs font-semibold text-[#141413]">{item.title}</h3>
                <p className="text-xs text-[#6E6E6A] mt-0.5 leading-snug">{item.desc}</p>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* 3. Collectible Daraz-Style Vouchers Strip */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pb-6">
        <div className="bg-white border border-[#E5E5E0] rounded-2xl p-4 sm:p-5 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <TicketPercent className="w-4 h-4 text-[#15332B]" />
              <h2 className="text-sm font-semibold text-[#141413]">
                SARO Vouchers &amp; Harvest Savings
              </h2>
            </div>
            <span className="text-[11px] text-[#6E6E6A] hidden sm:inline">
              Click to copy &amp; apply at checkout
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            {vouchers.map((v) => {
              const isApplied = appliedVoucher?.code === v.code;
              const isCopied = copiedCode === v.code;
              return (
                <div
                  key={v.code}
                  className={`p-3.5 rounded-xl border flex items-center justify-between gap-3 transition-colors ${
                    isApplied
                      ? 'border-[#15332B] bg-[#F4F4F2]'
                      : 'border-[#E5E5E0] bg-[#FAFAFA] hover:border-[#15332B]/40'
                  }`}
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="font-mono font-semibold text-xs text-[#15332B]">
                        {v.code}
                      </span>
                      {v.isFlashDeal && (
                        <span className="text-[10px] font-medium px-1.5 py-0.5 rounded bg-amber-100 text-amber-800">
                          Hot
                        </span>
                      )}
                    </div>
                    <p className="text-[11px] text-[#6E6E6A] mt-0.5 line-clamp-1">
                      {v.description}
                    </p>
                  </div>

                  <button
                    onClick={() => handleCollectVoucher(v.code)}
                    className={`px-3 py-1.5 rounded-lg text-[11px] font-medium shrink-0 inline-flex items-center gap-1 transition-colors ${
                      isApplied || isCopied
                        ? 'bg-[#15332B] text-white'
                        : 'bg-white border border-[#E5E5E0] text-[#141413] hover:border-[#15332B]'
                    }`}
                  >
                    {(isApplied || isCopied) && <Check className="w-3 h-3" />}
                    <span>{isApplied ? 'Applied' : isCopied ? 'Copied' : 'Collect'}</span>
                  </button>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* 4. Daraz-Style Flash Sale / Hot Mountain Deals */}
      {flashDeals.length > 0 && (
        <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 space-y-5">
          <div className="bg-white border border-[#E5E5E0] rounded-2xl p-5 sm:p-6 space-y-5">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-[#E5E5E0] pb-4">
              <div className="flex flex-wrap items-center gap-4">
                <div className="flex items-center gap-2">
                  <div className="w-8 h-8 rounded-lg bg-[#15332B] text-white flex items-center justify-center">
                    <Zap className="w-4 h-4" />
                  </div>
                  <div>
                    <h2 className="text-lg font-semibold text-[#141413] tracking-tight">
                      Flash Sale Deals
                    </h2>
                    <p className="text-[11px] text-[#6E6E6A]">
                      Direct harvest savings • Limited batch stock
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-1.5 text-xs font-mono tabular-nums">
                  <span className="text-[#6E6E6A] font-sans text-[11px] mr-1">Ending in:</span>
                  <span className="px-2 py-1 rounded bg-[#141413] text-white font-semibold">
                    {countdown.hours}
                  </span>
                  <span className="text-[#141413] font-bold">:</span>
                  <span className="px-2 py-1 rounded bg-[#141413] text-white font-semibold">
                    {countdown.mins}
                  </span>
                  <span className="text-[#141413] font-bold">:</span>
                  <span className="px-2 py-1 rounded bg-[#15332B] text-white font-semibold">
                    {countdown.secs}
                  </span>
                </div>
              </div>

              <button
                onClick={() => {
                  setPortal('customer');
                  navigate('shop');
                }}
                className="text-xs font-medium text-[#15332B] hover:underline inline-flex items-center gap-1 self-start sm:self-auto"
              >
                <span>Shop All Deals</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
              {flashDeals.map((product) => (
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
          </div>
        </section>
      )}

      {/* 5. Three Core Categories */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
        <div className="flex items-end justify-between">
          <div>
            <span className="text-xs font-mono uppercase tracking-wider text-[#6E6E6A]">
              Curated Categories
            </span>
            <h2 className="text-2xl font-semibold text-[#141413] tracking-tight mt-1">
              Shop by Harvest &amp; Wellness
            </h2>
          </div>
          <button
            onClick={() => navigate('shop')}
            className="text-xs font-medium text-[#15332B] hover:underline inline-flex items-center gap-1"
          >
            <span>View all</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {CATEGORIES.map((cat) => (
            <div
              key={cat.category}
              onClick={() => {
                setPortal('customer');
                navigate('shop', cat.category);
              }}
              className="group cursor-pointer bg-white border border-[#E5E5E0] hover:border-[#141413]/30 rounded-2xl overflow-hidden transition-colors"
            >
              <div className="aspect-4/3 bg-[#F4F4F2] overflow-hidden">
                <img
                  src={cat.image}
                  alt={cat.title}
                  className="w-full h-full object-cover group-hover:scale-[1.03] transition-transform duration-500"
                />
              </div>
              <div className="p-5 flex items-center justify-between gap-4">
                <div>
                  <h3 className="text-base font-semibold text-[#141413]">{cat.title}</h3>
                  <p className="text-xs text-[#6E6E6A] mt-1 line-clamp-2">{cat.subtitle}</p>
                </div>
                <ArrowRight className="w-4 h-4 text-[#6E6E6A] group-hover:text-[#15332B] shrink-0" />
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* 6. Curated Product Catalog */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-[#E5E5E0] pb-4">
          <div>
            <span className="text-xs font-mono uppercase tracking-wider text-[#6E6E6A]">
              Approved Marketplace Listings
            </span>
            <h2 className="text-2xl font-semibold text-[#141413] tracking-tight mt-1">
              Just For You — Featured Harvest
            </h2>
          </div>

          <div className="flex items-center gap-1.5 overflow-x-auto text-xs font-medium">
            {[
              { id: 'ALL', label: 'All' },
              { id: 'SALAJEET', label: 'Salajeet' },
              { id: 'MOUNTAIN_FOODS', label: 'Dry Fruits' },
              { id: 'NATURAL_WELLNESS', label: 'Honey & Wellness' },
              { id: 'SEASONAL_SPECIALS', label: 'Seasonal' }
            ].map((tab) => (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id as any)}
                className={`px-3.5 py-1.5 rounded-lg transition-colors whitespace-nowrap shrink-0 ${
                  activeTab === tab.id
                    ? 'bg-[#15332B] text-white'
                    : 'bg-white border border-[#E5E5E0] text-[#6E6E6A] hover:text-[#141413]'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {filteredProducts.slice(0, 8).map((product) => (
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

        <div className="pt-4 text-center">
          <button
            onClick={() => {
              setPortal('customer');
              navigate('shop');
            }}
            className="px-6 py-2.5 bg-white border border-[#E5E5E0] hover:border-[#141413] text-[#141413] text-xs font-medium rounded-lg transition-colors inline-flex items-center gap-2"
          >
            <span>Browse Full Catalog ({approvedProducts.length} Items)</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>
      </section>

      {/* 5. Origin Valleys Switcher */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="bg-[#15332B] text-white rounded-2xl p-6 sm:p-10 grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
          <div className="lg:col-span-7 space-y-5">
            <div>
              <span className="text-xs font-mono uppercase tracking-wider text-white/70">
                Origin Terroir
              </span>
              <h2 className="text-2xl sm:text-3xl font-semibold mt-1">
                Explore the Valleys of Gilgit-Baltistan
              </h2>
            </div>

            <div className="flex flex-wrap gap-2">
              {SEED_REGIONS.map((region) => (
                <button
                  key={region.id}
                  onClick={() => setSelectedRegionId(region.id)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors inline-flex items-center gap-1.5 ${
                    selectedRegionId === region.id
                      ? 'bg-white text-[#15332B]'
                      : 'bg-white/10 text-white/80 hover:bg-white/20'
                  }`}
                >
                  <MapPin className="w-3 h-3" />
                  <span>{region.name}</span>
                </button>
              ))}
            </div>

            <div className="space-y-2 pt-2">
              <p className="text-xs font-mono text-white/70">
                Altitude: {selectedRegion.altitude}
              </p>
              <p className="text-sm text-white/90 leading-relaxed">
                {selectedRegion.description}
              </p>
              <p className="text-xs text-white/75 pt-1">
                <strong>Craft &amp; Harvest Specialties:</strong>{' '}
                {selectedRegion.signatureProducts.join(', ')}
              </p>
            </div>

            <button
              onClick={() => navigate('discover', selectedRegion.slug)}
              className="px-5 py-2.5 bg-white text-[#15332B] text-xs font-semibold rounded-lg hover:bg-[#F4F4F2] transition-colors inline-flex items-center gap-2"
            >
              <span>Read Valley Guide</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>

          <div className="lg:col-span-5">
            <div className="aspect-4/3 rounded-xl overflow-hidden border border-white/15 bg-black/20">
              <img
                src={selectedRegion.heroImage}
                alt={selectedRegion.name}
                className="w-full h-full object-cover"
              />
            </div>
          </div>
        </div>
      </section>
    </div>
  );
};
