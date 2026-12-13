import React, { useState, useMemo, useEffect } from 'react';
import { useApp } from '../context/AppContext';
import { ProductCard } from '../components/common/ProductCard';
import { SlidersHorizontal, X, Search, RotateCcw, Check } from 'lucide-react';

interface ShopPageProps {
  initialCategory?: string;
  navigate: (route: string, param?: string) => void;
}

export const ShopPage: React.FC<ShopPageProps> = ({ initialCategory, navigate }) => {
  const {
    products,
    sellers,
    searchQuery,
    setSearchQuery,
    searchCategory,
    setPortal
  } = useApp();

  const [selectedCategory, setSelectedCategory] = useState<string>(
    initialCategory || (searchCategory !== 'ALL' ? searchCategory : 'ALL')
  );
  const [selectedDistrict, setSelectedDistrict] = useState<string>('ALL');
  const [minPrice, setMinPrice] = useState<string>('');
  const [maxPrice, setMaxPrice] = useState<string>('');
  const [selectedGrade, setSelectedGrade] = useState<string>('ALL');
  const [dealsOnly, setDealsOnly] = useState<boolean>(false);
  const [inStockOnly, setInStockOnly] = useState<boolean>(false);
  const [sortBy, setSortBy] = useState<'POPULARITY' | 'PRICE_ASC' | 'PRICE_DESC' | 'RATING' | 'NEWEST'>('POPULARITY');
  const [mobileFilterOpen, setMobileFilterOpen] = useState(false);

  useEffect(() => {
    setSelectedCategory(initialCategory || (searchCategory !== 'ALL' ? searchCategory : 'ALL'));
  }, [initialCategory, searchCategory]);

  const categories = [
    { label: 'All Categories', value: 'ALL' },
    { label: 'Pure Salajeet', value: 'SALAJEET' },
    { label: 'Organic Dry Fruits', value: 'MOUNTAIN_FOODS' },
    { label: 'Honey & Natural Wellness', value: 'NATURAL_WELLNESS' },
    { label: 'Seasonal Specials', value: 'SEASONAL_SPECIALS' }
  ];

  const districts = ['ALL', 'Hunza', 'Skardu', 'Shigar', 'Nagar', 'Ghizer', 'Astore', 'Gilgit'];
  const grades = ['ALL', 'GI Certified', 'Organic Certified', 'Imperial Reserve', 'Master Artisan Grade', 'Premium Select'];

  const filteredProducts = useMemo(() => {
    return products
      .filter((p) => {
        if (p.status !== 'APPROVED') return false;
        const seller = sellers.find((s) => s.id === p.sellerId);
        if (seller && seller.status !== 'APPROVED') return false;

        if (selectedCategory !== 'ALL' && p.category !== selectedCategory) return false;

        if (selectedDistrict !== 'ALL' && !p.district.toLowerCase().includes(selectedDistrict.toLowerCase())) {
          return false;
        }

        if (selectedGrade !== 'ALL' && p.grade !== selectedGrade) {
          return false;
        }

        if (inStockOnly && p.stockQuantity <= 0) return false;
        if (dealsOnly && !(p.compareAtPricePKR && p.compareAtPricePKR > p.pricePKR)) return false;

        if (minPrice && p.pricePKR < Number(minPrice)) return false;
        if (maxPrice && p.pricePKR > Number(maxPrice)) return false;

        if (searchQuery.trim()) {
          const query = searchQuery.toLowerCase();
          const haystack = `${p.name} ${p.shortDescription} ${p.longDescription} ${p.valley} ${p.district} ${p.producerName} ${p.sellerName}`.toLowerCase();
          if (!haystack.includes(query)) return false;
        }

        return true;
      })
      .sort((a, b) => {
        if (sortBy === 'PRICE_ASC') return a.pricePKR - b.pricePKR;
        if (sortBy === 'PRICE_DESC') return b.pricePKR - a.pricePKR;
        if (sortBy === 'RATING') return b.rating - a.rating;
        if (sortBy === 'NEWEST') return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
        return b.reviewCount - a.reviewCount;
      });
  }, [products, sellers, selectedCategory, selectedDistrict, selectedGrade, inStockOnly, dealsOnly, minPrice, maxPrice, searchQuery, sortBy]);

  const clearAllFilters = () => {
    setSelectedCategory('ALL');
    setSelectedDistrict('ALL');
    setSelectedGrade('ALL');
    setInStockOnly(false);
    setDealsOnly(false);
    setMinPrice('');
    setMaxPrice('');
    setSearchQuery('');
    setSortBy('POPULARITY');
  };

  const getCategoryTitle = () => {
    const found = categories.find((c) => c.value === selectedCategory);
    return found ? found.label : 'All Products';
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8 font-sans">
      {/* Breadcrumb */}
      <div className="flex items-center gap-2 text-xs text-[#6E6E6A]">
        <button
          onClick={() => {
            setPortal('customer');
            navigate('home');
          }}
          className="hover:text-[#141413]"
        >
          Home
        </button>
        <span>/</span>
        <button onClick={() => setSelectedCategory('ALL')} className="hover:text-[#141413]">
          Shop
        </button>
        {selectedCategory !== 'ALL' && (
          <>
            <span>/</span>
            <span className="text-[#141413] font-medium">{getCategoryTitle()}</span>
          </>
        )}
      </div>

      {/* Header */}
      <div className="border-b border-[#E5E5E0] pb-6 flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <span className="text-xs font-mono uppercase tracking-wider text-[#6E6E6A]">
            Gilgit-Baltistan Marketplace
          </span>
          <h1 className="text-3xl font-semibold text-[#141413] tracking-tight mt-1">
            {getCategoryTitle()}
          </h1>
          <p className="text-sm text-[#6E6E6A] max-w-2xl mt-1">
            Gold-grade Karakoram Salajeet, raw mountain honey, and sun-dried organic fruits direct from Gilgit-Baltistan valleys.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <span className="text-xs text-[#6E6E6A] font-mono tabular-nums">
            {filteredProducts.length} {filteredProducts.length === 1 ? 'item' : 'items'}
          </span>

          <button
            onClick={() => setMobileFilterOpen(!mobileFilterOpen)}
            className="lg:hidden px-3.5 py-2 rounded-lg bg-[#15332B] text-white text-xs font-medium inline-flex items-center gap-1.5"
          >
            <SlidersHorizontal className="w-3.5 h-3.5" />
            <span>Filters</span>
          </button>
        </div>
      </div>

      {/* Main Content */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        <aside
          className={`lg:col-span-3 space-y-6 bg-white p-5 rounded-2xl border border-[#E5E5E0] ${
            mobileFilterOpen ? 'block' : 'hidden lg:block'
          }`}
        >
          <div className="flex items-center justify-between border-b border-[#E5E5E0] pb-3">
            <h3 className="text-sm font-semibold text-[#141413]">Filter Products</h3>
            <button
              onClick={clearAllFilters}
              className="text-xs text-[#6E6E6A] hover:text-[#141413] inline-flex items-center gap-1"
            >
              <RotateCcw className="w-3 h-3" />
              <span>Reset</span>
            </button>
          </div>

          <div className="space-y-2">
            <label className="text-xs font-medium text-[#6E6E6A] block">Category</label>
            <div className="space-y-1">
              {categories.map((c) => (
                <button
                  key={c.value}
                  onClick={() => setSelectedCategory(c.value)}
                  className={`w-full text-left px-3 py-2 rounded-lg text-xs transition-colors flex items-center justify-between ${
                    selectedCategory === c.value
                      ? 'bg-[#15332B] text-white font-medium'
                      : 'text-[#141413] hover:bg-[#F4F4F2]'
                  }`}
                >
                  <span>{c.label}</span>
                  {selectedCategory === c.value && <Check className="w-3.5 h-3.5" />}
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-2 pt-3 border-t border-[#E5E5E0]">
            <label className="text-xs font-medium text-[#6E6E6A] block">Origin District</label>
            <div className="flex flex-wrap gap-1.5">
              {districts.map((d) => (
                <button
                  key={d}
                  onClick={() => setSelectedDistrict(d)}
                  className={`px-2.5 py-1 rounded-md text-xs transition-colors ${
                    selectedDistrict === d
                      ? 'bg-[#15332B] text-white font-medium'
                      : 'bg-[#F4F4F2] text-[#141413] hover:bg-[#E5E5E0]'
                  }`}
                >
                  {d === 'ALL' ? 'All Valleys' : d}
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-2 pt-3 border-t border-[#E5E5E0]">
            <label className="text-xs font-medium text-[#6E6E6A] block">Quality Grade</label>
            <select
              value={selectedGrade}
              onChange={(e) => setSelectedGrade(e.target.value)}
              className="w-full py-2 px-3 bg-[#FAFAFA] border border-[#E5E5E0] rounded-lg text-xs text-[#141413] focus:outline-none focus:border-[#15332B]"
            >
              {grades.map((g) => (
                <option key={g} value={g}>
                  {g === 'ALL' ? 'All Grades' : g}
                </option>
              ))}
            </select>
          </div>

          <div className="space-y-2 pt-3 border-t border-[#E5E5E0]">
            <label className="text-xs font-medium text-[#6E6E6A] block">Price Range (PKR)</label>
            <div className="grid grid-cols-2 gap-2">
              <input
                type="number"
                placeholder="Min"
                value={minPrice}
                onChange={(e) => setMinPrice(e.target.value)}
                className="w-full py-1.5 px-3 bg-[#FAFAFA] border border-[#E5E5E0] rounded-lg text-xs text-[#141413] focus:outline-none focus:border-[#15332B]"
              />
              <input
                type="number"
                placeholder="Max"
                value={maxPrice}
                onChange={(e) => setMaxPrice(e.target.value)}
                className="w-full py-1.5 px-3 bg-[#FAFAFA] border border-[#E5E5E0] rounded-lg text-xs text-[#141413] focus:outline-none focus:border-[#15332B]"
              />
            </div>
          </div>

          <div className="space-y-2 pt-3 border-t border-[#E5E5E0] text-xs">
            <label className="flex items-center gap-2 cursor-pointer text-[#141413]">
              <input
                type="checkbox"
                checked={dealsOnly}
                onChange={(e) => setDealsOnly(e.target.checked)}
                className="rounded border-[#E5E5E0] text-[#15332B] focus:ring-[#15332B]"
              />
              <span>On Sale / Flash Deals Only</span>
            </label>
            <label className="flex items-center gap-2 cursor-pointer text-[#141413]">
              <input
                type="checkbox"
                checked={inStockOnly}
                onChange={(e) => setInStockOnly(e.target.checked)}
                className="rounded border-[#E5E5E0] text-[#15332B] focus:ring-[#15332B]"
              />
              <span>In Stock Only</span>
            </label>
          </div>
        </aside>

        <main className="lg:col-span-9 space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-4 bg-white px-4 py-3 rounded-xl border border-[#E5E5E0] text-xs">
            <div className="flex items-center gap-2">
              {searchQuery && (
                <div className="inline-flex items-center gap-1.5 px-2.5 py-1 bg-[#F4F4F2] text-[#141413] rounded-md text-xs font-medium">
                  <span>Search: &ldquo;{searchQuery}&rdquo;</span>
                  <button onClick={() => setSearchQuery('')} className="hover:text-rose-600">
                    <X className="w-3.5 h-3.5" />
                  </button>
                </div>
              )}
            </div>

            <div className="flex items-center gap-2 ml-auto">
              <span className="text-[#6E6E6A]">Sort:</span>
              <select
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value as any)}
                className="py-1.5 px-3 bg-[#FAFAFA] border border-[#E5E5E0] rounded-lg text-xs text-[#141413] focus:outline-none focus:border-[#15332B] font-medium"
              >
                <option value="POPULARITY">Most Popular</option>
                <option value="PRICE_ASC">Price: Low to High</option>
                <option value="PRICE_DESC">Price: High to Low</option>
                <option value="RATING">Highest Rated</option>
                <option value="NEWEST">Newest Arrivals</option>
              </select>
            </div>
          </div>

          {filteredProducts.length > 0 ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
              {filteredProducts.map((product) => (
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
            <div className="bg-white rounded-2xl p-12 text-center border border-[#E5E5E0] space-y-4">
              <div className="w-12 h-12 rounded-xl bg-[#F4F4F2] text-[#6E6E6A] mx-auto flex items-center justify-center">
                <Search className="w-5 h-5" />
              </div>
              <h3 className="text-lg font-semibold text-[#141413]">No matching products</h3>
              <p className="text-sm text-[#6E6E6A] max-w-md mx-auto">
                Try clearing your filters or searching for pure Salajeet, dried apricots, walnuts, or wild honey.
              </p>
              <button
                onClick={clearAllFilters}
                className="px-5 py-2.5 rounded-lg bg-[#15332B] text-white text-xs font-medium hover:bg-[#0F241E] transition-colors"
              >
                Reset Filters
              </button>
            </div>
          )}
        </main>
      </div>
    </div>
  );
};
