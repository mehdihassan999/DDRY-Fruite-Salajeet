import React, { useState, useEffect } from 'react';
import { useApp } from '../context/AppContext';
import {
  ShieldCheck,
  Truck,
  Banknote,
  CheckCircle2,
  MapPin,
  Home,
  Briefcase,
  Plus,
  ShoppingBag,
  ArrowLeft,
  Tag,
  Lock,
  Trash2
} from 'lucide-react';
import { Order, PaymentMethod, SavedAddress } from '../types';
import { ProductCard } from '../components/common/ProductCard';

interface CheckoutPageProps {
  navigate: (route: string, param?: string) => void;
}

const PAKISTAN_PROVINCES: Record<string, string[]> = {
  'Islamabad Capital Territory': ['Islamabad'],
  Punjab: ['Lahore', 'Rawalpindi', 'Multan', 'Faisalabad', 'Sialkot', 'Gujranwala', 'Bahawalpur', 'Sargodha'],
  Sindh: ['Karachi', 'Hyderabad', 'Sukkur', 'Larkana'],
  'Khyber Pakhtunkhwa': ['Peshawar', 'Abbottabad', 'Mardan', 'Swat', 'Mansehra'],
  'Gilgit-Baltistan': ['Gilgit', 'Skardu', 'Hunza', 'Ghizer', 'Ghanche', 'Diamer'],
  'Azad Kashmir': ['Muzaffarabad', 'Mirpur', 'Rawalakot'],
  Balochistan: ['Quetta', 'Gwadar', 'Turbat']
};

export const CheckoutPage: React.FC<CheckoutPageProps> = ({ navigate }) => {
  const {
    cart,
    products,
    sellers,
    cartSubtotalPKR,
    updateCartQuantity,
    removeFromCart,
    currentUser,
    isAuthenticated,
    openAuthModal,
    savedAddresses,
    addSavedAddress,
    vouchers,
    appliedVoucher,
    applyVoucher,
    removeVoucher,
    calculateDiscount,
    createOrder,
    formatPrice,
    showToast,
    setPortal
  } = useApp();

  const defaultSaved = savedAddresses.find((a) => a.isDefault) || savedAddresses[0];
  const [selectedAddressId, setSelectedAddressId] = useState<string>(defaultSaved?.id || 'NEW');

  const [fullName, setFullName] = useState(defaultSaved?.fullName || currentUser?.name || '');
  const [phone, setPhone] = useState(defaultSaved?.phone || currentUser?.phone || '');
  const [email, setEmail] = useState(defaultSaved?.email || currentUser?.email || '');
  const [provinceState, setProvinceState] = useState(defaultSaved?.provinceState || 'Islamabad Capital Territory');
  const [city, setCity] = useState(defaultSaved?.city || 'Islamabad');
  const [customCity, setCustomCity] = useState('');
  const [area, setArea] = useState(defaultSaved?.area || '');
  const [addressLine1, setAddressLine1] = useState(defaultSaved?.addressLine1 || '');
  const [deliveryLabel, setDeliveryLabel] = useState<'HOME' | 'OFFICE'>(defaultSaved?.deliveryLabel || 'HOME');
  const [deliveryInstructions, setDeliveryInstructions] = useState(defaultSaved?.deliveryInstructions || '');
  const [saveToAddressBook, setSaveToAddressBook] = useState(true);

  const [voucherInput, setVoucherInput] = useState('');
  const [voucherError, setVoucherError] = useState<string | null>(null);
  const [formError, setFormError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [confirmedOrder, setConfirmedOrder] = useState<Order | null>(null);

  useEffect(() => {
    if (selectedAddressId === 'NEW') return;
    const found = savedAddresses.find((a) => a.id === selectedAddressId);
    if (found) {
      applySavedAddressToForm(found);
    }
  }, [selectedAddressId, savedAddresses]);

  useEffect(() => {
    if (currentUser && selectedAddressId === 'NEW') {
      if (!fullName) setFullName(currentUser.name);
      if (!email) setEmail(currentUser.email);
      if (!phone && currentUser.phone) setPhone(currentUser.phone);
    }
  }, [currentUser]);

  const applySavedAddressToForm = (addr: SavedAddress) => {
    setFullName(addr.fullName);
    setPhone(addr.phone);
    setEmail(addr.email);
    const prov = PAKISTAN_PROVINCES[addr.provinceState] ? addr.provinceState : 'Punjab';
    setProvinceState(prov);
    if (PAKISTAN_PROVINCES[prov]?.includes(addr.city)) {
      setCity(addr.city);
      setCustomCity('');
    } else {
      setCity('OTHER');
      setCustomCity(addr.city);
    }
    setArea(addr.area || '');
    setAddressLine1(addr.addressLine1);
    setDeliveryLabel(addr.deliveryLabel || 'HOME');
    setDeliveryInstructions(addr.deliveryInstructions || '');
  };

  const handleProvinceChange = (prov: string) => {
    setProvinceState(prov);
    const cities = PAKISTAN_PROVINCES[prov] || [];
    setCity(cities[0] || 'OTHER');
    setCustomCity('');
  };

  const discountPKR = calculateDiscount(cartSubtotalPKR);
  const shippingFeePKR =
    cartSubtotalPKR >= 5000 || appliedVoucher?.discountType === 'FREE_SHIPPING' ? 0 : 250;
  const grandTotalPKR = Math.max(0, cartSubtotalPKR - discountPKR + shippingFeePKR);

  const handleApplyVoucher = (e: React.FormEvent) => {
    e.preventDefault();
    if (!voucherInput.trim()) return;
    const res = applyVoucher(voucherInput.trim());
    if (!res.success) {
      setVoucherError(res.message);
    } else {
      setVoucherError(null);
      setVoucherInput('');
      showToast(res.message);
    }
  };

  const handlePlaceOrder = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);

    if (!isAuthenticated) {
      openAuthModal({
        tab: 'login',
        reason: 'Please sign in with your email and password before placing an order.'
      });
      return;
    }

    const resolvedCity = city === 'OTHER' ? customCity.trim() : city;

    if (!fullName.trim() || !phone.trim() || !email.trim() || !resolvedCity || !area.trim() || !addressLine1.trim()) {
      setFormError('Please fill in all required Daraz delivery details marked with *.');
      return;
    }

    const phoneDigits = phone.replace(/\D/g, '');
    if (phoneDigits.length < 10) {
      setFormError('Please enter a valid Pakistani mobile number (e.g. 0300-1234567).');
      return;
    }

    setIsSubmitting(true);
    try {
      const shippingPayload = {
        fullName: fullName.trim(),
        phone: phone.trim(),
        email: email.trim(),
        area: area.trim(),
        addressLine1: addressLine1.trim(),
        city: resolvedCity,
        provinceState,
        postalCode: '',
        country: 'Pakistan',
        deliveryLabel,
        deliveryInstructions: deliveryInstructions.trim()
      };

      if (saveToAddressBook && selectedAddressId === 'NEW') {
        addSavedAddress({
          ...shippingPayload,
          isDefault: savedAddresses.length === 0
        });
      }

      const orderItems = cart.map((item, idx) => ({
        id: `oi_${Date.now()}_${idx}`,
        productId: item.productId,
        productName: item.product.name,
        productImage: item.product.mainImage,
        sellerId: item.product.sellerId,
        sellerName: item.product.sellerName,
        producerName: item.product.producerName,
        batchNumber: item.product.batchNumber,
        traceCode: item.product.traceCode,
        quantity: item.quantity,
        unitPricePKR: item.unitPricePKR,
        totalPricePKR: item.unitPricePKR * item.quantity
      }));

      const created = await createOrder({
        buyerId: currentUser?.id || 'guest_buyer',
        buyerName: fullName.trim(),
        buyerEmail: email.trim(),
        buyerPhone: phone.trim(),
        shippingAddress: shippingPayload,
        items: orderItems,
        subtotalPKR: cartSubtotalPKR,
        discountPKR,
        shippingFeePKR,
        totalAmountPKR: grandTotalPKR,
        paymentMethod: PaymentMethod.CASH_ON_DELIVERY,
        notes: deliveryInstructions.trim() || `${deliveryLabel} Delivery • Cash on Delivery`
      });

      setConfirmedOrder(created);
    } catch (err: any) {
      setFormError(err.message || 'Unable to place your order. Please verify stock and try again.');
    } finally {
      setIsSubmitting(false);
    }
  };

  if (confirmedOrder) {
    return (
      <div className="bg-[#FAFAFA] min-h-screen py-12 px-4 sm:px-6 lg:px-8 font-sans">
        <div className="max-w-2xl mx-auto bg-white rounded-2xl border border-[#E5E5E0] p-6 sm:p-10 space-y-6">
          <div className="text-center space-y-3">
            <div className="w-14 h-14 rounded-full bg-emerald-50 text-emerald-700 flex items-center justify-center mx-auto">
              <CheckCircle2 className="w-8 h-8" />
            </div>
            <span className="inline-block px-3 py-1 rounded-full bg-emerald-50 text-emerald-800 text-[11px] font-semibold uppercase tracking-wider">
              Cash on Delivery Confirmed
            </span>
            <h1 className="text-2xl sm:text-3xl font-semibold text-[#141413] tracking-tight">
              Thank You! Order #{confirmedOrder.orderNumber}
            </h1>
            <p className="text-sm text-[#6E6E6A]">
              Your sealed mountain parcel is being prepared for TCS Express dispatch. Your official TCS Tracking ID will appear in your Buyer Account once dispatched.
            </p>
          </div>

          <div className="bg-[#FAFAFA] rounded-xl border border-[#E5E5E0] p-5 space-y-3 text-xs">
            <div className="flex justify-between pb-2.5 border-b border-[#E5E5E0]">
              <span className="text-[#6E6E6A]">Payment Method</span>
              <span className="font-semibold text-emerald-700 flex items-center gap-1.5">
                <Banknote className="w-3.5 h-3.5" />
                Cash on Delivery (COD)
              </span>
            </div>
            <div className="flex justify-between pb-2.5 border-b border-[#E5E5E0]">
              <span className="text-[#6E6E6A]">Recipient</span>
              <span className="font-medium text-[#141413]">
                {confirmedOrder.shippingAddress.fullName} ({confirmedOrder.shippingAddress.phone})
              </span>
            </div>
            <div className="flex justify-between gap-4 pb-2.5 border-b border-[#E5E5E0]">
              <span className="text-[#6E6E6A] shrink-0">Delivery Address</span>
              <span className="text-right text-[#141413]">
                [{confirmedOrder.shippingAddress.deliveryLabel || 'HOME'}]{' '}
                {confirmedOrder.shippingAddress.addressLine1},{' '}
                {confirmedOrder.shippingAddress.area ? `${confirmedOrder.shippingAddress.area}, ` : ''}
                {confirmedOrder.shippingAddress.city}, {confirmedOrder.shippingAddress.provinceState}
              </span>
            </div>
            <div className="flex justify-between items-center pt-1 text-sm font-semibold text-[#141413]">
              <span>Payable on Delivery</span>
              <span className="font-mono text-lg text-[#15332B]">
                {formatPrice(confirmedOrder.totalAmountPKR)}
              </span>
            </div>
          </div>

          <div className="flex flex-col sm:flex-row gap-3 pt-2">
            <button
              onClick={() => {
                setPortal('customer');
                navigate('account', 'orders');
              }}
              className="flex-1 py-3 bg-[#15332B] hover:bg-[#0F241E] text-white text-sm font-medium rounded-xl transition-colors"
            >
              Track My Order
            </button>
            <button
              onClick={() => {
                setPortal('customer');
                navigate('shop');
              }}
              className="flex-1 py-3 bg-[#F4F4F2] hover:bg-[#E5E5E0] text-[#141413] text-sm font-medium rounded-xl transition-colors"
            >
              Continue Shopping
            </button>
          </div>
        </div>
      </div>
    );
  }

  if (cart.length === 0) {
    const recommendedProducts = products
      .filter((p) => {
        if (p.status !== 'APPROVED' || p.stockQuantity <= 0) return false;
        const s = sellers.find((sel) => sel.id === p.sellerId);
        return !s || s.status === 'APPROVED';
      })
      .slice(0, 4);

    return (
      <div className="bg-[#FAFAFA] min-h-screen py-12 px-4 sm:px-6 lg:px-8 font-sans pb-24">
        <div className="max-w-7xl mx-auto space-y-10">
          <div className="max-w-lg mx-auto bg-white rounded-2xl border border-[#E5E5E0] p-8 text-center space-y-4">
            <ShoppingBag className="w-10 h-10 text-[#6E6E6A]/50 mx-auto" />
            <h2 className="text-xl font-semibold text-[#141413]">Your shopping bag is empty</h2>
            <p className="text-xs text-[#6E6E6A] leading-relaxed">
              Add Pure Salajeet, sun-dried apricots, walnuts, or mountain honey to your bag to continue to Cash on Delivery checkout.
            </p>
            <button
              onClick={() => navigate('shop')}
              className="px-6 py-2.5 bg-[#15332B] text-white text-sm font-medium rounded-xl hover:bg-[#0F241E] transition-colors"
            >
              Continue Shopping
            </button>
          </div>

          {recommendedProducts.length > 0 && (
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <h3 className="text-lg font-semibold text-[#141413]">Just For You — Popular Picks</h3>
                <button
                  onClick={() => navigate('shop')}
                  className="text-xs font-medium text-[#15332B] hover:underline"
                >
                  View all products
                </button>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
                {recommendedProducts.map((p) => (
                  <ProductCard
                    key={p.id}
                    product={p}
                    onSelect={(s) => navigate('product', s)}
                  />
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    );
  }

  if (!isAuthenticated || !currentUser) {
    return (
      <div className="bg-[#FAFAFA] min-h-[75vh] py-16 px-4 flex items-center justify-center font-sans">
        <div className="max-w-md w-full bg-white rounded-2xl border border-[#E5E5E0] p-8 text-center space-y-5 shadow-sm">
          <div className="w-12 h-12 rounded-xl bg-[#15332B]/10 text-[#15332B] flex items-center justify-center mx-auto">
            <Lock className="w-5 h-5" />
          </div>
          <div className="space-y-1.5">
            <span className="text-[11px] font-mono uppercase tracking-wider text-[#15332B] font-semibold">
              Step 1 of 2 • Account Verification
            </span>
            <h2 className="text-xl font-semibold text-[#141413]">
              Sign In to Complete Your Purchase
            </h2>
            <p className="text-xs text-[#6E6E6A] leading-relaxed">
              Please sign in with your email and password (or create a free account) to place your Cash on Delivery order and track TCS shipping updates.
            </p>
          </div>

          <div className="p-3 rounded-xl bg-[#FAFAFA] border border-[#E5E5E0] text-xs flex items-center justify-between">
            <span className="text-[#6E6E6A]">
              Bag ({cart.reduce((s, i) => s + i.quantity, 0)} items)
            </span>
            <span className="font-mono font-semibold text-[#15332B]">
              {formatPrice(cartSubtotalPKR)}
            </span>
          </div>

          <div className="space-y-2.5 pt-1">
            <button
              type="button"
              onClick={() =>
                openAuthModal({
                  tab: 'login',
                  reason: 'Sign in with your email and password to proceed with Cash on Delivery checkout.'
                })
              }
              className="w-full py-3 bg-[#15332B] hover:bg-[#0F241E] text-white font-semibold text-sm rounded-xl transition-colors"
            >
              Sign In with Email &amp; Password
            </button>
            <button
              type="button"
              onClick={() =>
                openAuthModal({
                  tab: 'register',
                  reason: 'Create a buyer account to complete your purchase.'
                })
              }
              className="w-full py-2.5 bg-[#F4F4F2] hover:bg-[#E5E5E0] text-[#141413] font-medium text-xs rounded-xl transition-colors"
            >
              Create New Buyer Account
            </button>
            <button
              type="button"
              onClick={() => navigate('shop')}
              className="w-full py-2 text-xs text-[#6E6E6A] hover:text-[#141413]"
            >
              ← Return to Shopping
            </button>
          </div>
        </div>
      </div>
    );
  }

  const availableCities = PAKISTAN_PROVINCES[provinceState] || [];

  return (
    <div className="bg-[#FAFAFA] min-h-screen py-8 pb-24 font-sans">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <button
              onClick={() => navigate('shop')}
              className="text-xs text-[#6E6E6A] hover:text-[#141413] inline-flex items-center gap-1 mb-1"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>Continue Shopping</span>
            </button>
            <h1 className="text-2xl font-semibold text-[#141413] tracking-tight">
              Checkout • Cash on Delivery
            </h1>
          </div>
          <span className="hidden sm:inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white border border-[#E5E5E0] text-xs font-medium text-[#15332B]">
            <Banknote className="w-4 h-4" />
            <span>COD Only • Nationwide TCS Express</span>
          </span>
        </div>

        <form onSubmit={handlePlaceOrder} className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Left Column: Daraz Delivery Address + Items */}
          <div className="lg:col-span-8 space-y-6">
            {/* Saved Address Selector */}
            {savedAddresses.length > 0 && (
              <div className="bg-white rounded-2xl border border-[#E5E5E0] p-5 space-y-3">
                <div className="flex items-center justify-between">
                  <h2 className="text-sm font-semibold text-[#141413] flex items-center gap-2">
                    <MapPin className="w-4 h-4 text-[#15332B]" />
                    <span>Saved Delivery Addresses</span>
                  </h2>
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedAddressId('NEW');
                      setFullName(currentUser?.name || '');
                      setPhone(currentUser?.phone || '');
                      setEmail(currentUser?.email || '');
                      setArea('');
                      setAddressLine1('');
                      setDeliveryInstructions('');
                    }}
                    className={`text-xs font-medium inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border ${
                      selectedAddressId === 'NEW'
                        ? 'bg-[#15332B] text-white border-[#15332B]'
                        : 'bg-[#FAFAFA] text-[#141413] border-[#E5E5E0]'
                    }`}
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>New Address</span>
                  </button>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                  {savedAddresses.map((addr) => (
                    <button
                      key={addr.id}
                      type="button"
                      onClick={() => setSelectedAddressId(addr.id)}
                      className={`p-3.5 rounded-xl border text-left transition-colors space-y-1 ${
                        selectedAddressId === addr.id
                          ? 'border-[#15332B] bg-[#F4F4F2]'
                          : 'border-[#E5E5E0] bg-[#FAFAFA] hover:bg-white'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-semibold text-[#141413] truncate">{addr.fullName}</span>
                        <span className="px-2 py-0.5 rounded bg-white border border-[#E5E5E0] text-[10px] font-semibold text-[#15332B]">
                          {addr.deliveryLabel || 'HOME'}
                        </span>
                      </div>
                      <p className="text-[#6E6E6A] line-clamp-2">
                        {addr.addressLine1}, {addr.area ? `${addr.area}, ` : ''}
                        {addr.city}
                      </p>
                      <p className="font-mono text-[11px] text-[#141413]">{addr.phone}</p>
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* Daraz-style Delivery Form */}
            <div className="bg-white rounded-2xl border border-[#E5E5E0] p-6 space-y-5">
              <div className="border-b border-[#E5E5E0] pb-3 flex items-center justify-between">
                <div>
                  <h2 className="text-base font-semibold text-[#141413]">Delivery Information</h2>
                  <p className="text-xs text-[#6E6E6A]">
                    Enter your complete Pakistani shipping details for TCS courier delivery.
                  </p>
                </div>
              </div>

              {formError && (
                <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-xs text-rose-700">
                  {formError}
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
                <div>
                  <label className="block font-medium text-[#141413] mb-1">Full Name *</label>
                  <input
                    type="text"
                    required
                    value={fullName}
                    onChange={(e) => {
                      setSelectedAddressId('NEW');
                      setFullName(e.target.value);
                    }}
                    placeholder="Receiver's full name"
                    className="w-full px-3.5 py-2.5 bg-[#FAFAFA] border border-[#E5E5E0] rounded-xl text-sm text-[#141413] focus:outline-none focus:border-[#15332B]"
                  />
                </div>

                <div>
                  <label className="block font-medium text-[#141413] mb-1">Mobile Number *</label>
                  <input
                    type="tel"
                    required
                    value={phone}
                    onChange={(e) => {
                      setSelectedAddressId('NEW');
                      setPhone(e.target.value);
                    }}
                    placeholder="03XX-XXXXXXX"
                    className="w-full px-3.5 py-2.5 bg-[#FAFAFA] border border-[#E5E5E0] rounded-xl text-sm font-mono text-[#141413] focus:outline-none focus:border-[#15332B]"
                  />
                </div>

                <div className="sm:col-span-2">
                  <label className="block font-medium text-[#141413] mb-1">Email Address (for order updates) *</label>
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => {
                      setSelectedAddressId('NEW');
                      setEmail(e.target.value);
                    }}
                    placeholder="you@example.com"
                    className="w-full px-3.5 py-2.5 bg-[#FAFAFA] border border-[#E5E5E0] rounded-xl text-sm text-[#141413] focus:outline-none focus:border-[#15332B]"
                  />
                </div>

                <div>
                  <label className="block font-medium text-[#141413] mb-1">Province / Region *</label>
                  <select
                    value={provinceState}
                    onChange={(e) => {
                      setSelectedAddressId('NEW');
                      handleProvinceChange(e.target.value);
                    }}
                    className="w-full px-3.5 py-2.5 bg-[#FAFAFA] border border-[#E5E5E0] rounded-xl text-sm text-[#141413] focus:outline-none focus:border-[#15332B]"
                  >
                    {Object.keys(PAKISTAN_PROVINCES).map((prov) => (
                      <option key={prov} value={prov}>
                        {prov}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block font-medium text-[#141413] mb-1">City *</label>
                  <select
                    value={city}
                    onChange={(e) => {
                      setSelectedAddressId('NEW');
                      setCity(e.target.value);
                    }}
                    className="w-full px-3.5 py-2.5 bg-[#FAFAFA] border border-[#E5E5E0] rounded-xl text-sm text-[#141413] focus:outline-none focus:border-[#15332B]"
                  >
                    {availableCities.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                    <option value="OTHER">Other City</option>
                  </select>
                </div>

                {city === 'OTHER' && (
                  <div className="sm:col-span-2">
                    <label className="block font-medium text-[#141413] mb-1">Specify City / Town *</label>
                    <input
                      type="text"
                      required
                      value={customCity}
                      onChange={(e) => setCustomCity(e.target.value)}
                      placeholder="Enter your city or town name"
                      className="w-full px-3.5 py-2.5 bg-[#FAFAFA] border border-[#E5E5E0] rounded-xl text-sm text-[#141413] focus:outline-none focus:border-[#15332B]"
                    />
                  </div>
                )}

                <div className="sm:col-span-2">
                  <label className="block font-medium text-[#141413] mb-1">Area / Sector / Colony / Tehsil *</label>
                  <input
                    type="text"
                    required
                    value={area}
                    onChange={(e) => {
                      setSelectedAddressId('NEW');
                      setArea(e.target.value);
                    }}
                    placeholder="e.g. Sector F-7/2, DHA Phase 6, Gulberg III, Jutial"
                    className="w-full px-3.5 py-2.5 bg-[#FAFAFA] border border-[#E5E5E0] rounded-xl text-sm text-[#141413] focus:outline-none focus:border-[#15332B]"
                  />
                </div>

                <div className="sm:col-span-2">
                  <label className="block font-medium text-[#141413] mb-1">
                    House / Flat No., Building, Street &amp; Nearest Landmark *
                  </label>
                  <input
                    type="text"
                    required
                    value={addressLine1}
                    onChange={(e) => {
                      setSelectedAddressId('NEW');
                      setAddressLine1(e.target.value);
                    }}
                    placeholder="e.g. House 42, Street 18, near Central Mosque"
                    className="w-full px-3.5 py-2.5 bg-[#FAFAFA] border border-[#E5E5E0] rounded-xl text-sm text-[#141413] focus:outline-none focus:border-[#15332B]"
                  />
                </div>

                <div>
                  <label className="block font-medium text-[#141413] mb-1.5">
                    Select a label for effective delivery:
                  </label>
                  <div className="grid grid-cols-2 gap-2.5">
                    <button
                      type="button"
                      onClick={() => setDeliveryLabel('HOME')}
                      className={`py-2.5 px-3 rounded-xl border font-medium flex items-center justify-center gap-2 transition-colors ${
                        deliveryLabel === 'HOME'
                          ? 'bg-[#15332B] text-white border-[#15332B]'
                          : 'bg-[#FAFAFA] text-[#141413] border-[#E5E5E0] hover:bg-[#F4F4F2]'
                      }`}
                    >
                      <Home className="w-3.5 h-3.5" />
                      <span>HOME</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setDeliveryLabel('OFFICE')}
                      className={`py-2.5 px-3 rounded-xl border font-medium flex items-center justify-center gap-2 transition-colors ${
                        deliveryLabel === 'OFFICE'
                          ? 'bg-[#15332B] text-white border-[#15332B]'
                          : 'bg-[#FAFAFA] text-[#141413] border-[#E5E5E0] hover:bg-[#F4F4F2]'
                      }`}
                    >
                      <Briefcase className="w-3.5 h-3.5" />
                      <span>OFFICE</span>
                    </button>
                  </div>
                </div>

                <div>
                  <label className="block font-medium text-[#141413] mb-1.5">
                    Delivery Instructions (Optional)
                  </label>
                  <input
                    type="text"
                    value={deliveryInstructions}
                    onChange={(e) => setDeliveryInstructions(e.target.value)}
                    placeholder="e.g. Call before delivery, leave with gatekeeper"
                    className="w-full px-3.5 py-2.5 bg-[#FAFAFA] border border-[#E5E5E0] rounded-xl text-sm text-[#141413] focus:outline-none focus:border-[#15332B]"
                  />
                </div>
              </div>

              {selectedAddressId === 'NEW' && (
                <label className="flex items-center gap-2 text-xs text-[#6E6E6A] pt-1 cursor-pointer select-none">
                  <input
                    type="checkbox"
                    checked={saveToAddressBook}
                    onChange={(e) => setSaveToAddressBook(e.target.checked)}
                    className="rounded border-[#E5E5E0] text-[#15332B] focus:ring-[#15332B]"
                  />
                  <span>Save this delivery address to my Address Book for faster checkout</span>
                </label>
              )}
            </div>

            {/* Package Items Review */}
            <div className="bg-white rounded-2xl border border-[#E5E5E0] p-6 space-y-4">
              <div className="flex items-center justify-between border-b border-[#E5E5E0] pb-3">
                <h2 className="text-base font-semibold text-[#141413]">
                  Package Items ({cart.reduce((s, i) => s + i.quantity, 0)})
                </h2>
                <span className="text-xs text-[#15332B] font-medium flex items-center gap-1.5">
                  <Truck className="w-3.5 h-3.5" />
                  <span>TCS Air Express • Est. 3–5 Business Days</span>
                </span>
              </div>

              <div className="divide-y divide-[#E5E5E0]">
                {cart.map((item) => (
                  <div key={item.productId} className="py-3 first:pt-0 last:pb-0 flex items-center gap-4">
                    <img
                      src={item.product.mainImage}
                      alt={item.product.name}
                      className="w-16 h-16 rounded-xl object-cover border border-[#E5E5E0] shrink-0"
                    />
                    <div className="flex-1 min-w-0">
                      <h3 className="text-sm font-medium text-[#141413] truncate">{item.product.name}</h3>
                      <p className="text-xs text-[#6E6E6A]">
                        {item.product.valley}, {item.product.district} • {formatPrice(item.unitPricePKR)} each
                      </p>
                    </div>
                    <div className="flex items-center border border-[#E5E5E0] rounded-lg bg-[#FAFAFA]">
                      <button
                        type="button"
                        onClick={() => updateCartQuantity(item.productId, item.quantity - 1)}
                        className="w-7 h-7 flex items-center justify-center text-[#6E6E6A] hover:text-[#141413]"
                      >
                        -
                      </button>
                      <span className="w-7 text-center text-xs font-medium tabular-nums">{item.quantity}</span>
                      <button
                        type="button"
                        onClick={() =>
                          updateCartQuantity(
                            item.productId,
                            Math.min(item.product.stockQuantity, item.quantity + 1)
                          )
                        }
                        disabled={item.quantity >= item.product.stockQuantity}
                        className="w-7 h-7 flex items-center justify-center text-[#6E6E6A] hover:text-[#141413] disabled:opacity-40"
                      >
                        +
                      </button>
                    </div>
                    <div className="font-mono font-semibold text-sm text-[#141413] tabular-nums w-24 text-right">
                      {formatPrice(item.unitPricePKR * item.quantity)}
                    </div>
                    <button
                      type="button"
                      onClick={() => removeFromCart(item.productId)}
                      className="text-[#6E6E6A] hover:text-rose-600 p-1"
                      aria-label="Remove item"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Right Column: Cash on Delivery Payment & Summary */}
          <div className="lg:col-span-4 space-y-5">
            {/* Payment Method (Cash on Delivery Only) */}
            <div className="bg-white rounded-2xl border border-[#E5E5E0] p-5 space-y-3">
              <div className="flex items-center justify-between">
                <h2 className="text-sm font-semibold text-[#141413]">Payment Method</h2>
                <span className="text-[11px] font-medium text-emerald-700">COD Only</span>
              </div>

              <div className="p-4 rounded-xl bg-[#15332B] text-white space-y-1.5">
                <div className="flex items-center justify-between">
                  <span className="font-semibold text-sm flex items-center gap-2">
                    <Banknote className="w-4 h-4" />
                    <span>Cash on Delivery (COD)</span>
                  </span>
                  <CheckCircle2 className="w-4 h-4 text-emerald-300" />
                </div>
                <p className="text-xs text-white/80 leading-relaxed">
                  Pay in cash directly to the TCS courier rider upon inspecting your sealed parcel at your doorstep.
                </p>
              </div>

              <p className="text-[11px] text-[#6E6E6A]">
                Cash on Delivery is currently the sole payment method supported for all Gilgit-Baltistan orders.
              </p>
            </div>

            {/* Promo Code & Order Summary */}
            <div className="bg-white rounded-2xl border border-[#E5E5E0] p-5 space-y-4">
              <h2 className="text-sm font-semibold text-[#141413]">Order Summary</h2>

              {/* Voucher Input */}
              <div className="space-y-2">
                <div className="flex gap-2">
                  <div className="relative flex-1">
                    <Tag className="w-3.5 h-3.5 text-[#6E6E6A] absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      value={voucherInput}
                      onChange={(e) => setVoucherInput(e.target.value)}
                      placeholder="Voucher (KARAKORAM10)"
                      className="w-full pl-8 pr-3 py-2 bg-[#FAFAFA] border border-[#E5E5E0] rounded-lg text-xs font-mono uppercase text-[#141413] focus:outline-none focus:border-[#15332B]"
                    />
                  </div>
                  <button
                    type="button"
                    onClick={handleApplyVoucher}
                    className="px-3.5 py-2 bg-[#141413] text-white text-xs font-medium rounded-lg hover:bg-black"
                  >
                    Apply
                  </button>
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {vouchers.map((v) => (
                    <button
                      key={v.code}
                      type="button"
                      onClick={() => {
                        const res = applyVoucher(v.code);
                        if (!res.success) setVoucherError(res.message);
                        else {
                          setVoucherError(null);
                          showToast(res.message);
                        }
                      }}
                      className="px-2 py-1 rounded bg-[#FAFAFA] border border-[#E5E5E0] hover:border-[#15332B] text-[10px] font-mono text-[#15332B]"
                      title={v.description}
                    >
                      {v.code}
                    </button>
                  ))}
                </div>
                {voucherError && <p className="text-xs text-rose-600">{voucherError}</p>}
                {appliedVoucher && (
                  <div className="flex justify-between items-center text-xs text-emerald-700 bg-emerald-50 px-3 py-1.5 rounded-lg border border-emerald-200">
                    <span>Applied: {appliedVoucher.code}</span>
                    <button type="button" onClick={removeVoucher} className="font-medium hover:underline">
                      Remove
                    </button>
                  </div>
                )}
              </div>

              <div className="space-y-2 text-xs text-[#6E6E6A] border-t border-[#E5E5E0] pt-3 tabular-nums">
                <div className="flex justify-between">
                  <span>Items Subtotal</span>
                  <span className="font-mono text-[#141413]">{formatPrice(cartSubtotalPKR)}</span>
                </div>
                {discountPKR > 0 && (
                  <div className="flex justify-between text-emerald-700">
                    <span>Promo Discount</span>
                    <span className="font-mono">-{formatPrice(discountPKR)}</span>
                  </div>
                )}
                <div className="flex justify-between">
                  <span>Delivery Fee (TCS Express)</span>
                  <span className="font-mono text-[#141413]">
                    {shippingFeePKR === 0 ? 'Free' : formatPrice(shippingFeePKR)}
                  </span>
                </div>
                <div className="flex justify-between border-t border-[#E5E5E0] pt-3 text-sm font-semibold text-[#141413]">
                  <span>Total Payable (COD)</span>
                  <span className="font-mono text-lg text-[#15332B]">{formatPrice(grandTotalPKR)}</span>
                </div>
              </div>

              <button
                type="submit"
                disabled={isSubmitting}
                className="w-full py-3.5 bg-[#15332B] hover:bg-[#0F241E] disabled:opacity-50 text-white font-semibold text-sm rounded-xl transition-colors flex items-center justify-center gap-2"
              >
                <ShieldCheck className="w-4 h-4" />
                <span>{isSubmitting ? 'Placing Order...' : 'Place Order (Cash on Delivery)'}</span>
              </button>

              <p className="text-[11px] text-center text-[#6E6E6A]">
                Lab-verified origin batch with tamper-proof seal • Free shipping on orders over Rs. 5,000
              </p>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
};
