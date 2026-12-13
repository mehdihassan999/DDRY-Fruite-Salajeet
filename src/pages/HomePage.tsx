import React, { useState, useMemo } from 'react';
import { useApp } from '../context/AppContext';
import { ProductCard } from '../components/common/ProductCard';
import { SEED_REGIONS } from '../data/seedData';
import {
  ArrowRight,
  Banknote,
  ShieldCheck,
  QrCode,
  Truck,
  MapPin
} from 'lucide-react';
import { ProductCategory } from '../types';

interface HomePageProps {
  navigate: (route: string, param?: string) => void;
}

export const HomePage: React.FC<HomePageProps> = ({ navigate }) => {
  const { products, sellers, setPortal } = useApp();
  const [activeTab, setActiveTab] = useState<'ALL' | 'SALAJEET' | 'MOUNTAIN_FOODS' | 'NATURAL_WELLNESS'>('ALL');
  const [selectedRegionId, setSelectedRegionId] = useState<string>('reg_hunza');

  const selectedRegion = SEED_REGIONS.find((r) => r.id === selectedRegionId) || SEED_REGIONS[0];

  const approvedProducts = useMemo(() => {
    return products.filter((p) => {
      if (p.status !== 'APPROVED') return false;
      const seller = sellers.find((s) => s.id === p.sellerId);
      return !seller || seller.status === 'APPROVED';
    });
  }, [products, sellers]);

  const filteredProducts = useMemo(() => {
    if (activeTab === 'ALL') return approvedProducts;
    return approvedProducts.filter((p) => p.category === activeTab);
  }, [approvedProducts, activeTab]);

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

      {/* 3. Three Core Categories */}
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

      {/* 4. Curated Product Catalog */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-[#E5E5E0] pb-4">
          <div>
            <span className="text-xs font-mono uppercase tracking-wider text-[#6E6E6A]">
              Approved Marketplace Listings
            </span>
            <h2 className="text-2xl font-semibold text-[#141413] tracking-tight mt-1">
              Featured Products
            </h2>
          </div>

          <div className="flex items-center gap-1.5 overflow-x-auto text-xs font-medium">
            {[
              { id: 'ALL', label: 'All' },
              { id: 'SALAJEET', label: 'Salajeet' },
              { id: 'MOUNTAIN_FOODS', label: 'Dry Fruits' },
              { id: 'NATURAL_WELLNESS', label: 'Honey & Wellness' }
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
