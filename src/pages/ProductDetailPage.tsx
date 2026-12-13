import React, { useState, useEffect } from 'react';
import { useApp } from '../context/AppContext';
import {
  ShieldCheck,
  Truck,
  MapPin,
  QrCode,
  Heart,
  ShoppingBag,
  ChevronRight,
  HelpCircle,
  Compass,
  ArrowRight,
  Banknote,
  RotateCcw,
  X,
  Star
} from 'lucide-react';
import { ProductCard } from '../components/common/ProductCard';
import { SEED_TRACEABILITY_RECORDS } from '../data/seedData';

interface ProductDetailPageProps {
  slug: string;
  navigate: (route: string, param?: string) => void;
}

const DELIVERY_CITIES = [
  'Islamabad, Pakistan',
  'Lahore, Pakistan',
  'Karachi, Pakistan',
  'Rawalpindi, Pakistan',
  'Peshawar, Pakistan',
  'Multan, Pakistan',
  'Faisalabad, Pakistan',
  'Gilgit, Gilgit-Baltistan',
  'Skardu, Gilgit-Baltistan',
  'Quetta, Pakistan'
];

export const ProductDetailPage: React.FC<ProductDetailPageProps> = ({ slug, navigate }) => {
  const {
    products,
    sellers,
    formatPrice,
    addToCart,
    toggleWishlist,
    isWishlisted,
    reviews,
    addReview,
    qas,
    askQuestion,
    currentUser,
    isAuthenticated,
    openAuthModal,
    deliveryCity,
    setDeliveryCity,
    setIsCartOpen,
    showToast,
    setPortal
  } = useApp();

  const approvedProducts = products.filter((p) => {
    if (p.status !== 'APPROVED') return false;
    const seller = sellers.find((s) => s.id === p.sellerId);
    return !seller || seller.status === 'APPROVED';
  });

  const product = products.find((p) => p.slug === slug) || approvedProducts[0] || products[0];

  const [selectedImage, setSelectedImage] = useState<string>(product?.mainImage || '');
  const [quantity, setQuantity] = useState<number>(1);
  const [activeTab, setActiveTab] = useState<'DETAILS' | 'ORIGIN' | 'TRACE' | 'REVIEWS' | 'QA'>('DETAILS');

  const [newQuestion, setNewQuestion] = useState('');
  const [reviewRating, setReviewRating] = useState(5);
  const [reviewTitle, setReviewTitle] = useState('');
  const [reviewComment, setReviewComment] = useState('');
  const [showReviewModal, setShowReviewModal] = useState(false);

  useEffect(() => {
    if (product?.mainImage) {
      setSelectedImage(product.mainImage);
      setQuantity(1);
    }
  }, [product?.id, product?.mainImage]);

  if (!product) {
    return (
      <div className="max-w-4xl mx-auto px-4 py-16 text-center space-y-4">
        <h2 className="text-xl font-semibold text-[#141413]">Product not found</h2>
        <button
          onClick={() => navigate('shop')}
          className="px-5 py-2.5 bg-[#15332B] text-white text-sm rounded-lg"
        >
          Back to Shop
        </button>
      </div>
    );
  }

  const isFav = isWishlisted(product.id);
  const traceData = product.traceCode ? SEED_TRACEABILITY_RECORDS[product.traceCode] : null;
  const productReviews = reviews.filter((r) => r.productId === product.id);
  const productQAs = qas.filter((q) => q.productId === product.id);
  const relatedProducts = approvedProducts
    .filter((p) => p.category === product.category && p.id !== product.id)
    .slice(0, 4);

  const handleAddToCart = () => {
    addToCart(product, quantity, true);
  };

  const handleBuyNow = () => {
    addToCart(product, quantity, false);
    setIsCartOpen(false);
    if (!isAuthenticated) {
      openAuthModal({
        tab: 'login',
        reason: 'Please sign in with your email and password to complete your purchase.',
        onSuccess: () => {
          setIsCartOpen(false);
          setPortal('customer');
          navigate('checkout');
        }
      });
      return;
    }
    setPortal('customer');
    navigate('checkout');
  };

  const handleQuestionSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newQuestion.trim()) return;
    await askQuestion(product.id, newQuestion.trim());
    setNewQuestion('');
  };

  const handleReviewSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!reviewTitle.trim() || !reviewComment.trim()) return;
    await addReview({
      productId: product.id,
      productName: product.name,
      buyerId: currentUser?.id || 'guest_buyer',
      buyerName: currentUser?.name || 'Verified Buyer',
      rating: reviewRating,
      title: reviewTitle.trim(),
      comment: reviewComment.trim(),
      isVerifiedPurchase: true,
      status: 'PUBLISHED'
    });
    setShowReviewModal(false);
    setReviewTitle('');
    setReviewComment('');
    showToast('Review published.');
  };

  const allImages = Array.from(new Set([product.mainImage, ...(product.galleryImages || [])].filter(Boolean)));
  const hasDiscount = Boolean(product.compareAtPricePKR && product.compareAtPricePKR > product.pricePKR);
  const discountPercent = hasDiscount
    ? Math.round(((product.compareAtPricePKR! - product.pricePKR) / product.compareAtPricePKR!) * 100)
    : 0;

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-12 font-sans pb-24">
      {/* Breadcrumb */}
      <div className="flex items-center gap-2 text-xs text-[#6E6E6A]">
        <button onClick={() => navigate('home')} className="hover:text-[#141413]">
          Home
        </button>
        <span>/</span>
        <button onClick={() => navigate('shop')} className="hover:text-[#141413]">
          Shop
        </button>
        <span>/</span>
        <button onClick={() => navigate('shop', product.category)} className="hover:text-[#141413]">
          {product.category.replace(/_/g, ' ')}
        </button>
        <span>/</span>
        <span className="text-[#141413] font-medium truncate max-w-xs">{product.name}</span>
      </div>

      {/* Main Product Split */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12">
        {/* Image Gallery */}
        <div className="lg:col-span-7 space-y-3">
          <div className="relative aspect-4/3 rounded-2xl overflow-hidden bg-white border border-[#E5E5E0]">
            <img
              src={selectedImage || product.mainImage}
              alt={product.name}
              className="w-full h-full object-cover"
            />
            <button
              onClick={() => toggleWishlist(product.id)}
              className={`absolute top-4 right-4 p-2.5 rounded-full transition-colors ${
                isFav
                  ? 'bg-[#15332B] text-white'
                  : 'bg-white/90 text-[#6E6E6A] hover:text-[#141413]'
              }`}
              aria-label="Toggle wishlist"
            >
              <Heart className={`w-4 h-4 ${isFav ? 'fill-current' : ''}`} />
            </button>
          </div>

          {allImages.length > 1 && (
            <div className="flex gap-3 overflow-x-auto pb-1">
              {allImages.map((img, idx) => (
                <button
                  key={idx}
                  onClick={() => setSelectedImage(img)}
                  className={`w-20 h-16 rounded-lg overflow-hidden shrink-0 border-2 transition-colors ${
                    selectedImage === img
                      ? 'border-[#15332B]'
                      : 'border-transparent opacity-70 hover:opacity-100'
                  }`}
                >
                  <img src={img} alt="" className="w-full h-full object-cover" />
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Product Info */}
        <div className="lg:col-span-5 space-y-6">
          <div className="space-y-3">
            <div className="flex items-center justify-between text-xs text-[#6E6E6A]">
              <button
                onClick={() => navigate('discover', product.district.toLowerCase())}
                className="inline-flex items-center gap-1 font-medium text-[#15332B] hover:underline"
              >
                <MapPin className="w-3.5 h-3.5" />
                <span>
                  {product.valley}, {product.district}
                </span>
              </button>
              {product.grade && <span className="font-mono">{product.grade}</span>}
            </div>

            <h1 className="text-2xl sm:text-3xl font-semibold text-[#141413] tracking-tight leading-snug">
              {product.name}
            </h1>

            <div className="flex flex-wrap items-center gap-3 text-xs">
              <button
                type="button"
                onClick={() => setActiveTab('REVIEWS')}
                className="inline-flex items-center gap-1 text-[#141413] font-medium hover:text-[#15332B]"
              >
                <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-400" />
                <span>{(product.rating || 5).toFixed(1)}</span>
                <span className="text-[#6E6E6A]">({productReviews.length || product.reviewCount || 0} Reviews)</span>
              </button>
              <span className="text-[#E5E5E0]">|</span>
              <button
                type="button"
                onClick={() => setActiveTab('QA')}
                className="text-[#15332B] hover:underline font-medium"
              >
                {productQAs.length} Answered Questions
              </button>
              {product.weightGrams && (
                <>
                  <span className="text-[#E5E5E0]">|</span>
                  <span className="font-mono text-[#6E6E6A]">{product.weightGrams}g Net Pack</span>
                </>
              )}
            </div>

            <p className="text-sm text-[#6E6E6A] leading-relaxed">{product.shortDescription}</p>
          </div>

          <div className="pt-4 border-t border-[#E5E5E0]">
            <div className="flex items-baseline gap-3 tabular-nums flex-wrap">
              <span className="text-3xl font-semibold text-[#141413]">
                {formatPrice(product.pricePKR)}
              </span>
              {hasDiscount && (
                <>
                  <span className="text-sm text-[#6E6E6A] line-through">
                    {formatPrice(product.compareAtPricePKR!)}
                  </span>
                  <span className="px-2 py-0.5 rounded bg-[#15332B] text-white text-xs font-mono font-semibold">
                    -{discountPercent}%
                  </span>
                </>
              )}
            </div>
            <p className="text-xs text-[#6E6E6A] mt-1.5 flex items-center gap-1.5">
              <Truck className="w-3.5 h-3.5" />
              <span>
                Insured TCS Air Express •{' '}
                {product.stockQuantity > 0 ? (
                  <strong className="text-emerald-700 font-medium">{product.stockQuantity} in stock</strong>
                ) : (
                  <strong className="text-rose-700 font-medium">Out of stock</strong>
                )}
              </span>
            </p>
          </div>

          <div className="space-y-3 pt-2">
            <div className="flex items-center gap-3">
              <div className="flex items-center border border-[#E5E5E0] rounded-lg bg-white p-1">
                <button
                  onClick={() => setQuantity(Math.max(1, quantity - 1))}
                  className="w-8 h-8 flex items-center justify-center text-[#6E6E6A] hover:text-[#141413] font-medium"
                >
                  -
                </button>
                <span className="w-8 text-center text-sm font-medium tabular-nums">{quantity}</span>
                <button
                  onClick={() => setQuantity(Math.min(product.stockQuantity || 99, quantity + 1))}
                  className="w-8 h-8 flex items-center justify-center text-[#6E6E6A] hover:text-[#141413] font-medium"
                >
                  +
                </button>
              </div>

              <button
                onClick={handleAddToCart}
                disabled={product.stockQuantity <= 0}
                className="flex-1 py-3 px-6 rounded-lg bg-[#15332B] hover:bg-[#0F241E] disabled:opacity-50 text-white font-medium text-sm transition-colors inline-flex items-center justify-center gap-2"
              >
                <ShoppingBag className="w-4 h-4" />
                <span>{product.stockQuantity > 0 ? 'Add to Bag' : 'Out of Stock'}</span>
              </button>
            </div>

            <button
              onClick={handleBuyNow}
              disabled={product.stockQuantity <= 0}
              className="w-full py-3 rounded-lg bg-[#F4F4F2] hover:bg-[#E5E5E0] disabled:opacity-50 text-[#141413] font-semibold text-sm transition-colors inline-flex items-center justify-center gap-2"
            >
              <span>Buy Now (Cash on Delivery)</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>

          {/* Daraz-style Delivery & COD Service Assurance */}
          <div className="p-4 rounded-xl bg-white border border-[#E5E5E0] space-y-3 text-xs">
            <div className="flex items-center justify-between gap-2">
              <span className="text-[11px] font-semibold uppercase tracking-wider text-[#6E6E6A]">
                Delivery &amp; Service
              </span>
              <select
                value={deliveryCity}
                onChange={(e) => setDeliveryCity(e.target.value)}
                className="px-2 py-1 rounded bg-[#FAFAFA] border border-[#E5E5E0] text-[11px] font-medium text-[#141413] focus:outline-none focus:border-[#15332B]"
                aria-label="Select delivery city"
              >
                {DELIVERY_CITIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>
            <div className="flex items-start gap-2.5">
              <Truck className="w-4 h-4 text-[#15332B] shrink-0 mt-0.5" />
              <div className="flex-1 flex items-center justify-between gap-2">
                <div>
                  <div className="font-medium text-[#141413]">Standard Delivery to {deliveryCity.split(',')[0]}</div>
                  <div className="text-[11px] text-[#6E6E6A]">Guaranteed in 3–5 business days via TCS Express</div>
                </div>
                <span className="font-mono font-semibold text-[#141413] shrink-0">
                  {product.pricePKR >= 5000 ? 'Free' : formatPrice(250)}
                </span>
              </div>
            </div>
            <div className="flex items-start gap-2.5 pt-2 border-t border-[#E5E5E0]">
              <Banknote className="w-4 h-4 text-emerald-700 shrink-0 mt-0.5" />
              <div>
                <div className="font-medium text-[#141413]">Cash on Delivery Available</div>
                <div className="text-[11px] text-[#6E6E6A]">Pay cash at your doorstep when TCS delivers your sealed parcel</div>
              </div>
            </div>
            <div className="flex items-start gap-2.5 pt-2 border-t border-[#E5E5E0]">
              <RotateCcw className="w-4 h-4 text-[#15332B] shrink-0 mt-0.5" />
              <div>
                <div className="font-medium text-[#141413]">7-Day Purity &amp; Seal Guarantee</div>
                <div className="text-[11px] text-[#6E6E6A]">100% lab-verified origin batch from {product.valley}, Gilgit-Baltistan</div>
              </div>
            </div>
          </div>

          {/* Store Card */}
          <div className="p-4 rounded-xl bg-white border border-[#E5E5E0] flex items-center justify-between gap-4">
            <div className="flex items-center gap-3 min-w-0">
              <div className="w-10 h-10 rounded-lg bg-[#15332B] text-white flex items-center justify-center font-semibold text-xs shrink-0">
                {(product.producerName || product.sellerName || 'GB').slice(0, 2).toUpperCase()}
              </div>
              <div className="min-w-0">
                <div className="flex items-center gap-1.5 text-sm font-medium text-[#141413]">
                  <span className="truncate">{product.sellerName}</span>
                  <ShieldCheck className="w-4 h-4 text-emerald-600 shrink-0" />
                </div>
                <p className="text-xs text-[#6E6E6A] truncate">
                  {product.village || product.valley}, Gilgit-Baltistan
                </p>
              </div>
            </div>
            <button
              onClick={() => navigate('producers')}
              className="text-xs font-medium text-[#15332B] hover:underline inline-flex items-center gap-0.5 shrink-0"
            >
              <span>Producers</span>
              <ChevronRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </div>

      {/* Tabs */}
      <div className="pt-8 border-t border-[#E5E5E0] space-y-6">
        <div className="flex items-center gap-6 overflow-x-auto border-b border-[#E5E5E0] text-xs font-medium">
          {[
            { id: 'DETAILS', label: 'Details & Craft' },
            { id: 'ORIGIN', label: 'Origin Valley' },
            { id: 'TRACE', label: 'Batch Traceability' },
            { id: 'REVIEWS', label: `Reviews (${productReviews.length})` },
            { id: 'QA', label: `Q&A (${productQAs.length})` }
          ].map((t) => (
            <button
              key={t.id}
              onClick={() => setActiveTab(t.id as any)}
              className={`pb-3 border-b-2 transition-colors whitespace-nowrap shrink-0 ${
                activeTab === t.id
                  ? 'border-[#15332B] text-[#141413] font-semibold'
                  : 'border-transparent text-[#6E6E6A] hover:text-[#141413]'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>

        <div className="bg-white rounded-2xl p-6 sm:p-8 border border-[#E5E5E0]">
          {activeTab === 'DETAILS' && (
            <div className="space-y-5 max-w-3xl text-sm text-[#141413] leading-relaxed">
              <p className="text-[#6E6E6A]">{product.longDescription || product.shortDescription}</p>
              {product.ingredients && product.ingredients.length > 0 && (
                <div className="pt-4 border-t border-[#E5E5E0]">
                  <h4 className="text-xs font-semibold uppercase tracking-wider text-[#6E6E6A] mb-1">
                    Composition
                  </h4>
                  <p className="text-sm">{product.ingredients.join(', ')}</p>
                </div>
              )}
              {product.processingMethod && (
                <div className="pt-4 border-t border-[#E5E5E0]">
                  <h4 className="text-xs font-semibold uppercase tracking-wider text-[#6E6E6A] mb-1">
                    Preparation &amp; Craft Method
                  </h4>
                  <p className="text-sm text-[#6E6E6A]">{product.processingMethod}</p>
                </div>
              )}
            </div>
          )}

          {activeTab === 'ORIGIN' && (
            <div className="space-y-5 max-w-3xl">
              <p className="text-sm text-[#6E6E6A] leading-relaxed">
                Crafted and harvested in {product.village || product.valley}, {product.district}, Gilgit-Baltistan at {product.altitudeMeters || 2400}m elevation.
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div className="p-4 rounded-xl bg-[#FAFAFA] border border-[#E5E5E0]">
                  <span className="text-[11px] text-[#6E6E6A] block">Altitude</span>
                  <p className="font-mono text-sm font-semibold mt-0.5">{product.altitudeMeters || 2400}m</p>
                </div>
                <div className="p-4 rounded-xl bg-[#FAFAFA] border border-[#E5E5E0]">
                  <span className="text-[11px] text-[#6E6E6A] block">District</span>
                  <p className="text-sm font-semibold mt-0.5">{product.district}</p>
                </div>
                <div className="p-4 rounded-xl bg-[#FAFAFA] border border-[#E5E5E0]">
                  <span className="text-[11px] text-[#6E6E6A] block">Harvest Year</span>
                  <p className="font-mono text-sm font-semibold mt-0.5">{product.harvestYear || 2026}</p>
                </div>
              </div>
              <button
                onClick={() => navigate('discover', product.district.toLowerCase())}
                className="px-5 py-2.5 rounded-lg bg-[#15332B] text-white text-xs font-medium inline-flex items-center gap-2"
              >
                <Compass className="w-4 h-4" />
                <span>Explore {product.valley}</span>
              </button>
            </div>
          )}

          {activeTab === 'TRACE' && (
            <div className="space-y-5">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-[#E5E5E0] pb-4">
                <div>
                  <h3 className="text-base font-semibold text-[#141413]">Provenance &amp; Lab Assays</h3>
                  <p className="text-xs text-[#6E6E6A] font-mono mt-0.5">
                    Trace Code: {product.traceCode || 'GB-HNZ-APR-2026-09'}
                  </p>
                </div>
                <button
                  onClick={() => {
                    setPortal('trace');
                    navigate('trace', product.traceCode || 'GB-HNZ-APR-2026-09');
                  }}
                  className="px-4 py-2 rounded-lg bg-[#15332B] text-white text-xs font-medium inline-flex items-center gap-1.5 self-start"
                >
                  <QrCode className="w-4 h-4" />
                  <span>Inspect Full Record</span>
                </button>
              </div>

              {traceData?.labTestResults ? (
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead>
                      <tr className="border-b border-[#E5E5E0] text-[#6E6E6A]">
                        <th className="py-2.5 font-medium">Parameter</th>
                        <th className="py-2.5 font-medium">Result</th>
                        <th className="py-2.5 font-medium">Benchmark</th>
                        <th className="py-2.5 font-medium">Status</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#E5E5E0]/60 font-mono">
                      {traceData.labTestResults.map((t, idx) => (
                        <tr key={idx}>
                          <td className="py-3 font-sans font-medium text-[#141413]">{t.parameter}</td>
                          <td className="py-3 font-semibold text-[#15332B]">{t.result}</td>
                          <td className="py-3 text-[#6E6E6A]">{t.benchmark}</td>
                          <td className="py-3">
                            <span className="px-2 py-0.5 rounded bg-emerald-50 text-emerald-700 text-[10px] font-semibold">
                              PASS
                            </span>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              ) : (
                <p className="text-xs text-[#6E6E6A]">
                  Verified against Gilgit-Baltistan origin and food safety standards.
                </p>
              )}
            </div>
          )}

          {activeTab === 'REVIEWS' && (
            <div className="space-y-5">
              <div className="flex items-center justify-between border-b border-[#E5E5E0] pb-4">
                <div>
                  <h3 className="text-base font-semibold text-[#141413]">Customer Reviews</h3>
                  <p className="text-xs text-[#6E6E6A]">Feedback from verified buyers</p>
                </div>
                <button
                  onClick={() => {
                    if (!isAuthenticated) {
                      openAuthModal({
                        tab: 'login',
                        reason: 'Sign in with your email and password to write a verified customer review.',
                        onSuccess: () => setShowReviewModal(true)
                      });
                      return;
                    }
                    setShowReviewModal(true);
                  }}
                  className="px-4 py-2 rounded-lg bg-[#15332B] text-white text-xs font-medium hover:bg-[#0F241E]"
                >
                  Write a Review
                </button>
              </div>

              {productReviews.length > 0 ? (
                <div className="space-y-3">
                  {productReviews.map((r) => (
                    <div key={r.id} className="p-4 rounded-xl bg-[#FAFAFA] border border-[#E5E5E0] space-y-1.5">
                      <div className="flex items-center justify-between text-xs">
                        <span className="font-semibold text-[#141413]">{r.buyerName}</span>
                        <span className="text-amber-500">
                          {'★'.repeat(r.rating)}
                          {'☆'.repeat(5 - r.rating)}
                        </span>
                      </div>
                      {r.title && <p className="text-sm font-medium text-[#141413]">{r.title}</p>}
                      <p className="text-xs text-[#6E6E6A] leading-relaxed">{r.comment}</p>
                      {r.sellerReply && (
                        <div className="mt-2 p-3 rounded-lg bg-white border border-[#E5E5E0] text-xs">
                          <span className="font-semibold text-[#15332B] block mb-0.5">
                            SARO Quality Team ({product.sellerName})
                          </span>
                          <p className="text-[#6E6E6A]">{r.sellerReply}</p>
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-xs text-[#6E6E6A] py-6 text-center">No reviews yet.</p>
              )}
            </div>
          )}

          {activeTab === 'QA' && (
            <div className="space-y-5">
              <form onSubmit={handleQuestionSubmit} className="flex gap-2">
                <input
                  type="text"
                  value={newQuestion}
                  onChange={(e) => setNewQuestion(e.target.value)}
                  placeholder="Ask about Salajeet purity, harvest batch, packaging, or delivery..."
                  className="flex-1 px-4 py-2.5 rounded-lg bg-[#FAFAFA] border border-[#E5E5E0] text-xs text-[#141413] focus:outline-none focus:border-[#15332B]"
                />
                <button
                  type="submit"
                  className="px-5 py-2.5 rounded-lg bg-[#15332B] text-white text-xs font-medium hover:bg-[#0F241E]"
                >
                  Ask
                </button>
              </form>

              <div className="space-y-3">
                {productQAs.map((qa) => (
                  <div key={qa.id} className="p-4 rounded-xl bg-[#FAFAFA] border border-[#E5E5E0] space-y-2 text-xs">
                    <p className="font-medium text-[#141413] flex items-center gap-1.5">
                      <HelpCircle className="w-3.5 h-3.5 text-[#15332B]" />
                      <span>{qa.question}</span>
                    </p>
                    <p className="text-[11px] text-[#6E6E6A]">
                      Asked by {qa.askedBy} • {qa.askedDate}
                    </p>
                    {qa.answer && (
                      <div className="p-3 rounded-lg bg-white border border-[#E5E5E0] space-y-1">
                        <span className="font-semibold text-[#15332B] block">
                          Answer from {qa.answeredBy}:
                        </span>
                        <p className="text-[#6E6E6A]">{qa.answer}</p>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Related Products */}
      {relatedProducts.length > 0 && (
        <div className="pt-8 border-t border-[#E5E5E0] space-y-6">
          <h2 className="text-xl font-semibold text-[#141413]">Related Products</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {relatedProducts.map((p) => (
              <ProductCard
                key={p.id}
                product={p}
                onSelect={(s) => navigate('product', s)}
              />
            ))}
          </div>
        </div>
      )}

      {/* Review Modal */}
      {showReviewModal && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4">
          <form
            onSubmit={handleReviewSubmit}
            className="bg-white rounded-2xl max-w-md w-full p-6 border border-[#E5E5E0] space-y-4"
          >
            <div className="flex items-center justify-between border-b border-[#E5E5E0] pb-3">
              <h3 className="text-base font-semibold text-[#141413]">Write a Review</h3>
              <button
                type="button"
                onClick={() => setShowReviewModal(false)}
                className="text-[#6E6E6A] hover:text-[#141413]"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div>
              <label className="block text-xs font-medium text-[#6E6E6A] mb-1">Rating</label>
              <div className="flex gap-1">
                {[1, 2, 3, 4, 5].map((star) => (
                  <button
                    key={star}
                    type="button"
                    onClick={() => setReviewRating(star)}
                    className={`text-xl ${star <= reviewRating ? 'text-amber-500' : 'text-[#E5E5E0]'}`}
                  >
                    ★
                  </button>
                ))}
              </div>
            </div>
            <div>
              <label className="block text-xs font-medium text-[#6E6E6A] mb-1">Title</label>
              <input
                type="text"
                required
                value={reviewTitle}
                onChange={(e) => setReviewTitle(e.target.value)}
                placeholder="Summary of your experience"
                className="w-full px-3 py-2 bg-[#FAFAFA] border border-[#E5E5E0] rounded-lg text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#6E6E6A] mb-1">Review</label>
              <textarea
                rows={3}
                required
                value={reviewComment}
                onChange={(e) => setReviewComment(e.target.value)}
                placeholder="Share details on quality, aroma, or craftsmanship..."
                className="w-full px-3 py-2 bg-[#FAFAFA] border border-[#E5E5E0] rounded-lg text-sm"
              />
            </div>
            <button
              type="submit"
              className="w-full py-2.5 bg-[#15332B] text-white text-sm font-medium rounded-lg hover:bg-[#0F241E]"
            >
              Publish Review
            </button>
          </form>
        </div>
      )}
    </div>
  );
};
