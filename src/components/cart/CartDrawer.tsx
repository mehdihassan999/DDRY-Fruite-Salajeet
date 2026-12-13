import React, { useState, useMemo } from 'react';
import { useApp } from '../../context/AppContext';
import {
  ShoppingBag,
  X,
  Trash2,
  ArrowRight,
  Banknote,
  Truck,
  Plus,
  Tag,
  Lock
} from 'lucide-react';

interface CartDrawerProps {
  navigate: (route: string, param?: string) => void;
}

export const CartDrawer: React.FC<CartDrawerProps> = ({ navigate }) => {
  const {
    cart,
    products,
    sellers,
    addToCart,
    removeFromCart,
    updateCartQuantity,
    cartCount,
    cartSubtotalPKR,
    isCartOpen,
    setIsCartOpen,
    formatPrice,
    vouchers,
    appliedVoucher,
    applyVoucher,
    removeVoucher,
    calculateDiscount,
    showToast,
    setPortal,
    isAuthenticated,
    openAuthModal
  } = useApp();

  const [voucherInput, setVoucherInput] = useState('');
  const [voucherError, setVoucherError] = useState<string | null>(null);

  const recommendedProducts = useMemo(() => {
    return products
      .filter((p) => {
        if (p.status !== 'APPROVED' || p.stockQuantity <= 0) return false;
        const seller = sellers.find((s) => s.id === p.sellerId);
        return !seller || seller.status === 'APPROVED';
      })
      .slice(0, 4);
  }, [products, sellers]);

  if (!isCartOpen) return null;

  const discountPKR = calculateDiscount(cartSubtotalPKR);
  const freeShippingThreshold = 5000;
  const remainingForFreeShipping = Math.max(0, freeShippingThreshold - cartSubtotalPKR);
  const shippingFeePKR =
    cartSubtotalPKR >= freeShippingThreshold || appliedVoucher?.discountType === 'FREE_SHIPPING'
      ? 0
      : 250;
  const grandTotalPKR = Math.max(0, cartSubtotalPKR - discountPKR + shippingFeePKR);

  const handleApplyVoucher = (e: React.FormEvent) => {
    e.preventDefault();
    if (!voucherInput.trim()) return;
    const res = applyVoucher(voucherInput.trim());
    if (!res.success) {
      setVoucherError(res.message || 'Invalid or expired promo code.');
    } else {
      setVoucherError(null);
      setVoucherInput('');
      showToast(res.message);
    }
  };

  const handleQuickVoucher = (code: string) => {
    const res = applyVoucher(code);
    if (!res.success) {
      setVoucherError(res.message);
    } else {
      setVoucherError(null);
      showToast(res.message);
    }
  };

  const handleProceedToCheckout = () => {
    setIsCartOpen(false);
    if (!isAuthenticated) {
      openAuthModal({
        tab: 'login',
        reason: 'Please sign in with your email and password to continue to checkout.',
        onSuccess: () => {
          setPortal('customer');
          navigate('checkout');
        }
      });
      return;
    }
    setPortal('customer');
    navigate('checkout');
  };

  return (
    <div className="fixed inset-0 z-50 overflow-hidden font-sans">
      <div
        onClick={() => setIsCartOpen(false)}
        className="absolute inset-0 bg-black/40 backdrop-blur-xs transition-opacity"
      />

      <div className="absolute inset-y-0 right-0 max-w-full flex pl-10">
        <div className="w-screen max-w-md bg-white border-l border-[#E5E5E0] shadow-xl flex flex-col justify-between">
          {/* Header */}
          <div className="px-6 py-4 bg-white border-b border-[#E5E5E0] flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <ShoppingBag className="w-5 h-5 text-[#15332B]" />
              <h2 className="text-base font-semibold text-[#141413]">Shopping Bag</h2>
              <span className="text-xs font-mono text-[#6E6E6A] tabular-nums">({cartCount})</span>
            </div>
            <button
              onClick={() => setIsCartOpen(false)}
              className="p-1.5 rounded-lg text-[#6E6E6A] hover:text-[#141413] hover:bg-[#F4F4F2] transition-colors"
              aria-label="Close bag"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* Body Content */}
          <div className="flex-1 overflow-y-auto p-6 space-y-5 bg-[#FAFAFA]">
            {cart.length > 0 ? (
              <div className="space-y-3">
                {/* Free Shipping Progress */}
                <div className="p-3 rounded-xl bg-white border border-[#E5E5E0] text-xs space-y-1.5">
                  <div className="flex items-center justify-between text-[#141413]">
                    <span className="flex items-center gap-1.5 font-medium">
                      <Truck className="w-3.5 h-3.5 text-[#15332B]" />
                      {remainingForFreeShipping === 0 || appliedVoucher?.discountType === 'FREE_SHIPPING'
                        ? 'You unlocked Free TCS Air Express Delivery'
                        : `Add ${formatPrice(remainingForFreeShipping)} more for Free Delivery`}
                    </span>
                  </div>
                  <div className="w-full h-1.5 bg-[#F4F4F2] rounded-full overflow-hidden">
                    <div
                      className="h-full bg-[#15332B] transition-all"
                      style={{
                        width: `${Math.min(100, Math.round((cartSubtotalPKR / freeShippingThreshold) * 100))}%`
                      }}
                    />
                  </div>
                </div>

                {cart.map((item) => (
                  <div
                    key={item.productId}
                    className="flex gap-3 p-3 bg-white rounded-xl border border-[#E5E5E0] items-center"
                  >
                    <img
                      src={item.product.mainImage}
                      alt={item.product.name}
                      onClick={() => {
                        setIsCartOpen(false);
                        navigate('product', item.product.slug);
                      }}
                      className="w-16 h-16 rounded-lg object-cover border border-[#E5E5E0] shrink-0 cursor-pointer"
                    />
                    <div className="flex-1 min-w-0">
                      <h4
                        onClick={() => {
                          setIsCartOpen(false);
                          navigate('product', item.product.slug);
                        }}
                        className="font-medium text-sm text-[#141413] truncate cursor-pointer hover:text-[#15332B]"
                      >
                        {item.product.name}
                      </h4>
                      <div className="flex items-center justify-between mt-0.5 text-xs">
                        <span className="text-[#6E6E6A] font-mono tabular-nums">
                          {formatPrice(item.unitPricePKR)} each
                        </span>
                        <span className="font-mono font-semibold text-[#141413] tabular-nums">
                          {formatPrice(item.unitPricePKR * item.quantity)}
                        </span>
                      </div>
                      <div className="flex items-center justify-between mt-2">
                        <div className="flex items-center border border-[#E5E5E0] rounded-lg bg-[#FAFAFA]">
                          <button
                            onClick={() => updateCartQuantity(item.productId, item.quantity - 1)}
                            className="w-7 h-7 flex items-center justify-center text-[#6E6E6A] hover:text-[#141413]"
                            aria-label="Decrease quantity"
                          >
                            -
                          </button>
                          <span className="w-7 text-center text-xs font-medium tabular-nums">
                            {item.quantity}
                          </span>
                          <button
                            onClick={() =>
                              updateCartQuantity(
                                item.productId,
                                Math.min(item.product.stockQuantity, item.quantity + 1)
                              )
                            }
                            disabled={item.quantity >= item.product.stockQuantity}
                            className="w-7 h-7 flex items-center justify-center text-[#6E6E6A] hover:text-[#141413] disabled:opacity-40"
                            aria-label="Increase quantity"
                          >
                            +
                          </button>
                        </div>
                        <button
                          onClick={() => removeFromCart(item.productId)}
                          className="text-[#6E6E6A] hover:text-rose-600 p-1"
                          aria-label="Remove item"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  </div>
                ))}

                {/* Daraz-style Promo Code + Quick Collect Pills */}
                <div className="pt-2 space-y-2">
                  <form onSubmit={handleApplyVoucher} className="flex gap-2">
                    <input
                      type="text"
                      placeholder="Promo code (e.g. KARAKORAM10)"
                      value={voucherInput}
                      onChange={(e) => setVoucherInput(e.target.value)}
                      className="flex-1 px-3 py-2 bg-white border border-[#E5E5E0] rounded-lg text-xs uppercase font-mono text-[#141413] focus:outline-none focus:border-[#15332B]"
                    />
                    <button
                      type="submit"
                      className="px-4 py-2 bg-[#141413] text-white text-xs font-medium rounded-lg hover:bg-black"
                    >
                      Apply
                    </button>
                  </form>

                  <div className="flex flex-wrap gap-1.5">
                    {vouchers.map((v) => (
                      <button
                        key={v.code}
                        type="button"
                        onClick={() => handleQuickVoucher(v.code)}
                        className="px-2 py-1 rounded bg-white border border-[#E5E5E0] hover:border-[#15332B] text-[10px] font-mono text-[#15332B] inline-flex items-center gap-1"
                        title={v.description}
                      >
                        <Tag className="w-2.5 h-2.5" />
                        <span>{v.code}</span>
                      </button>
                    ))}
                  </div>
                </div>

                {voucherError && <p className="text-xs text-rose-600">{voucherError}</p>}
                {appliedVoucher && (
                  <div className="flex justify-between items-center text-xs text-emerald-700 bg-emerald-50 px-3 py-2 rounded-lg border border-emerald-200">
                    <span>Applied: {appliedVoucher.code}</span>
                    <button onClick={removeVoucher} className="font-medium hover:underline">
                      Remove
                    </button>
                  </div>
                )}
              </div>
            ) : (
              <div className="space-y-6">
                <div className="text-center py-8 bg-white rounded-2xl border border-[#E5E5E0] px-4 space-y-3">
                  <ShoppingBag className="w-10 h-10 text-[#6E6E6A]/40 mx-auto" />
                  <h3 className="text-lg font-semibold text-[#141413]">Your bag is empty</h3>
                  <p className="text-xs text-[#6E6E6A] max-w-xs mx-auto leading-relaxed">
                    Browse our full catalog or quick-add popular mountain items below to start shopping.
                  </p>
                  <button
                    onClick={() => {
                      setIsCartOpen(false);
                      setPortal('customer');
                      navigate('shop');
                    }}
                    className="px-5 py-2.5 bg-[#15332B] text-white text-xs font-medium rounded-lg hover:bg-[#0F241E] inline-flex items-center gap-1.5"
                  >
                    <span>Start Shopping</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                </div>

                {recommendedProducts.length > 0 && (
                  <div className="space-y-2.5">
                    <h4 className="text-xs font-semibold uppercase tracking-wider text-[#6E6E6A]">
                      Popular Picks — Quick Add
                    </h4>
                    <div className="space-y-2">
                      {recommendedProducts.map((p) => (
                        <div
                          key={p.id}
                          className="p-2.5 bg-white rounded-xl border border-[#E5E5E0] flex items-center gap-3"
                        >
                          <img
                            src={p.mainImage}
                            alt={p.name}
                            onClick={() => {
                              setIsCartOpen(false);
                              navigate('product', p.slug);
                            }}
                            className="w-12 h-12 rounded-lg object-cover border border-[#E5E5E0] shrink-0 cursor-pointer"
                          />
                          <div className="flex-1 min-w-0">
                            <p
                              onClick={() => {
                                setIsCartOpen(false);
                                navigate('product', p.slug);
                              }}
                              className="text-xs font-medium text-[#141413] truncate cursor-pointer hover:text-[#15332B]"
                            >
                              {p.name}
                            </p>
                            <p className="text-xs font-mono font-semibold text-[#15332B] mt-0.5 tabular-nums">
                              {formatPrice(p.pricePKR)}
                            </p>
                          </div>
                          <button
                            onClick={() => addToCart(p, 1, false)}
                            className="px-2.5 py-1.5 bg-[#F4F4F2] hover:bg-[#15332B] text-[#141413] hover:text-white rounded-lg text-[11px] font-medium inline-flex items-center gap-1 transition-colors shrink-0"
                          >
                            <Plus className="w-3 h-3" />
                            <span>Add</span>
                          </button>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>

          {cart.length > 0 && (
            <div className="p-6 bg-white border-t border-[#E5E5E0] space-y-3">
              <div className="space-y-1.5 text-xs text-[#6E6E6A] tabular-nums">
                <div className="flex justify-between">
                  <span>Subtotal</span>
                  <span className="font-mono text-[#141413]">{formatPrice(cartSubtotalPKR)}</span>
                </div>
                {discountPKR > 0 && (
                  <div className="flex justify-between text-emerald-700">
                    <span>Promo Discount</span>
                    <span className="font-mono">-{formatPrice(discountPKR)}</span>
                  </div>
                )}
                <div className="flex justify-between">
                  <span>Delivery Fee (TCS Air Express)</span>
                  <span className="font-mono text-[#141413]">
                    {shippingFeePKR === 0 ? 'Free' : formatPrice(shippingFeePKR)}
                  </span>
                </div>
                <div className="flex justify-between border-t border-[#E5E5E0] pt-2.5 font-semibold text-[#141413] text-sm">
                  <span>Total (Cash on Delivery)</span>
                  <span className="font-mono text-base text-[#15332B]">{formatPrice(grandTotalPKR)}</span>
                </div>
              </div>

              <div className="px-3 py-2 rounded-lg bg-[#FAFAFA] border border-[#E5E5E0] flex items-center gap-2 text-[11px] text-[#6E6E6A]">
                <Banknote className="w-3.5 h-3.5 text-emerald-700 shrink-0" />
                <span>Cash on Delivery (COD) — Pay when parcel arrives</span>
              </div>

              <button
                onClick={handleProceedToCheckout}
                className="w-full py-3 bg-[#15332B] hover:bg-[#0F241E] text-white font-medium text-sm rounded-lg transition-colors flex items-center justify-center gap-2"
              >
                {!isAuthenticated && <Lock className="w-4 h-4" />}
                <span>{isAuthenticated ? 'Proceed to Checkout' : 'Sign In & Proceed to Checkout'}</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
