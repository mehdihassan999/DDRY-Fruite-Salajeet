import React, { useState, useEffect } from 'react';
import { useApp } from '../context/AppContext';
import {
  Package,
  Heart,
  MapPin,
  LifeBuoy,
  Truck,
  QrCode,
  Send,
  Plus,
  ShoppingBag,
  X,
  Copy,
  ExternalLink,
  Search,
  Trash2,
  Home,
  Briefcase,
  CheckCircle2,
  RotateCcw,
  Star,
  Lock
} from 'lucide-react';
import { StatusBadge } from '../components/common/StatusBadge';
import { Order } from '../types';

interface BuyerAccountPageProps {
  initialTab?: string;
  navigate: (route: string, param?: string) => void;
}

export const BuyerAccountPage: React.FC<BuyerAccountPageProps> = ({ initialTab, navigate }) => {
  const {
    currentUser,
    isAuthenticated,
    openAuthModal,
    orders,
    cancelOrder,
    products,
    wishlist,
    addToCart,
    setIsCartOpen,
    toggleWishlist,
    tickets,
    createTicket,
    replyTicket,
    savedAddresses,
    addSavedAddress,
    deleteSavedAddress,
    setDefaultAddress,
    formatPrice,
    deliveryCity,
    showToast
  } = useApp();

  const resolveTab = (t?: string): 'orders' | 'wishlist' | 'tickets' | 'addresses' => {
    if (t && ['orders', 'wishlist', 'tickets', 'addresses'].includes(t)) {
      return t as 'orders' | 'wishlist' | 'tickets' | 'addresses';
    }
    return 'orders';
  };

  const [activeTab, setActiveTab] = useState<'orders' | 'wishlist' | 'tickets' | 'addresses'>(
    resolveTab(initialTab)
  );
  const [orderStatusFilter, setOrderStatusFilter] = useState<'ALL' | 'ACTIVE' | 'DELIVERED' | 'CANCELLED'>('ALL');
  const [selectedOrderTracking, setSelectedOrderTracking] = useState<any>(null);
  const [lookupInput, setLookupInput] = useState('');
  const [lookupResult, setLookupResult] = useState<any>(null);
  const [lookupError, setLookupError] = useState<string | null>(null);
  const [ticketReplyText, setTicketReplyText] = useState('');
  const [selectedTicketId, setSelectedTicketId] = useState<string | null>(tickets[0]?.id || null);
  const [isOpeningTicket, setIsOpeningTicket] = useState(false);
  const [newTicketSubject, setNewTicketSubject] = useState('');
  const [newTicketCategory, setNewTicketCategory] = useState<'ORDER' | 'PAYMENT' | 'SHIPPING' | 'PRODUCT'>('ORDER');

  // Saved Address modal form
  const [isAddingAddress, setIsAddingAddress] = useState(false);
  const [addrName, setAddrName] = useState(currentUser?.name || '');
  const [addrPhone, setAddrPhone] = useState(currentUser?.phone || '');
  const [addrEmail, setAddrEmail] = useState(currentUser?.email || '');
  const [addrProvince, setAddrProvince] = useState('Islamabad Capital Territory');
  const [addrCity, setAddrCity] = useState('Islamabad');
  const [addrArea, setAddrArea] = useState('');
  const [addrStreet, setAddrStreet] = useState('');
  const [addrLabel, setAddrLabel] = useState<'HOME' | 'OFFICE'>('HOME');
  const [addrInstructions, setAddrInstructions] = useState('');

  useEffect(() => {
    if (initialTab) {
      setActiveTab(resolveTab(initialTab));
    }
  }, [initialTab]);

  const wishlistedProducts = products.filter((p) => wishlist.includes(p.id));
  const activeTicket = tickets.find((t) => t.id === selectedTicketId) || tickets[0];
  const userName = currentUser?.name || 'Valued Patron';
  const initials = userName
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((n) => n[0]?.toUpperCase() || '')
    .join('') || 'S';

  const copyTrackingId = (id: string) => {
    if (navigator.clipboard) {
      navigator.clipboard.writeText(id).catch(() => {});
    }
    showToast(`TCS Tracking ID copied: ${id}`);
  };

  const handleOrderLookup = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!lookupInput.trim()) return;
    setLookupError(null);
    setLookupResult(null);
    try {
      const res = await fetch(`/api/orders/track/${encodeURIComponent(lookupInput.trim())}`);
      if (!res.ok) {
        setLookupError('No order found with that Order Number or TCS Tracking ID.');
        return;
      }
      const data = await res.json();
      setLookupResult(data);
    } catch {
      setLookupError('Unable to look up tracking right now.');
    }
  };

  const handleSendTicketReply = (e: React.FormEvent) => {
    e.preventDefault();
    if (!ticketReplyText.trim() || !activeTicket) return;
    replyTicket(activeTicket.id, ticketReplyText.trim());
    setTicketReplyText('');
  };

  const handleCreateTicketSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTicketSubject.trim()) return;
    createTicket({
      category: newTicketCategory,
      subject: newTicketSubject.trim(),
      priority: 'MEDIUM'
    });
    setNewTicketSubject('');
    setIsOpeningTicket(false);
  };

  const handleBuyAgain = (ord: Order) => {
    let addedCount = 0;
    ord.items.forEach((item) => {
      const matched = products.find((p) => p.id === item.productId || p.name === item.productName);
      if (matched && matched.stockQuantity > 0) {
        addToCart(matched, item.quantity, false);
        addedCount++;
      }
    });
    if (addedCount > 0) {
      setIsCartOpen(true);
      showToast(`Added ${addedCount} item(s) from #${ord.orderNumber} to your bag.`);
    } else {
      showToast('Items from this order are currently unavailable.');
    }
  };

  const filteredBuyerOrders = orders.filter((ord) => {
    if (orderStatusFilter === 'ALL') return true;
    if (orderStatusFilter === 'DELIVERED') return ord.status === 'DELIVERED';
    if (orderStatusFilter === 'CANCELLED') return ord.status === 'CANCELLED';
    return ord.status !== 'DELIVERED' && ord.status !== 'CANCELLED';
  });

  return (
    <div className="bg-[#FAFAFA] min-h-screen py-8 pb-20">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-6">
        {!isAuthenticated && (
          <div className="bg-[#15332B] text-white rounded-2xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex items-start gap-3">
              <div className="w-9 h-9 rounded-lg bg-white/15 flex items-center justify-center shrink-0">
                <Lock className="w-4 h-4" />
              </div>
              <div>
                <h2 className="text-sm font-semibold">Sign in to access your personal order history</h2>
                <p className="text-xs text-white/80 mt-0.5">
                  Log in with your email and password to sync your orders, TCS tracking IDs, and saved addresses across sessions.
                </p>
              </div>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <button
                onClick={() => openAuthModal({ tab: 'login' })}
                className="px-4 py-2 bg-white text-[#15332B] hover:bg-[#F4F4F2] text-xs font-semibold rounded-lg"
              >
                Sign In
              </button>
              <button
                onClick={() => openAuthModal({ tab: 'register' })}
                className="px-4 py-2 bg-white/15 hover:bg-white/25 text-white text-xs font-medium rounded-lg"
              >
                Register
              </button>
            </div>
          </div>
        )}

        {/* Account Header */}
        <div className="bg-white p-6 rounded-2xl border border-[#E5E5E0] flex flex-col md:flex-row md:items-center justify-between gap-5">
          <div className="flex items-center gap-4">
            <div className="w-14 h-14 rounded-full bg-[#15332B] text-white flex items-center justify-center font-semibold text-base shrink-0">
              {initials}
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="text-xl font-semibold text-[#141413] tracking-tight">{userName}</h1>
                <span className="px-2 py-0.5 rounded bg-[#F4F4F2] border border-[#E5E5E0] text-[#15332B] text-[10px] font-semibold uppercase tracking-wider">
                  {currentUser?.role || 'GUEST'}
                </span>
              </div>
              <p className="text-xs text-[#6B6A65] mt-1">
                {currentUser?.email || 'Sign in to link email'} • {currentUser?.phone || '+92 300 5551234'} • Primary: {deliveryCity}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <div className="px-4 py-2.5 bg-[#FAFAFA] rounded-xl border border-[#E5E5E0] text-center min-w-[82px]">
              <div className="font-semibold text-base text-[#141413] tabular-nums">{orders.length}</div>
              <div className="text-[11px] text-[#6B6A65]">Orders</div>
            </div>
            <div className="px-4 py-2.5 bg-[#FAFAFA] rounded-xl border border-[#E5E5E0] text-center min-w-[82px]">
              <div className="font-semibold text-base text-[#141413] tabular-nums">{wishlist.length}</div>
              <div className="text-[11px] text-[#6B6A65]">Wishlist</div>
            </div>
            <div className="px-4 py-2.5 bg-[#FAFAFA] rounded-xl border border-[#E5E5E0] text-center min-w-[82px]">
              <div className="font-semibold text-base text-[#141413] tabular-nums">{savedAddresses.length}</div>
              <div className="text-[11px] text-[#6B6A65]">Addresses</div>
            </div>
          </div>
        </div>

        {/* Tab Navigation */}
        <div className="bg-white rounded-2xl border border-[#E5E5E0] px-5 pt-3 overflow-x-auto scrollbar-none">
          <div className="flex gap-6 text-xs font-medium whitespace-nowrap">
            {[
              { id: 'orders', label: `Orders & Tracking (${orders.length})`, icon: Package },
              { id: 'wishlist', label: `Saved Wishlist (${wishlist.length})`, icon: Heart },
              { id: 'tickets', label: `Support Tickets (${tickets.length})`, icon: LifeBuoy },
              { id: 'addresses', label: 'Delivery Addresses', icon: MapPin }
            ].map((tab) => {
              const Icon = tab.icon;
              return (
                <button
                  key={tab.id}
                  onClick={() => setActiveTab(tab.id as 'orders' | 'wishlist' | 'tickets' | 'addresses')}
                  className={`pb-3 border-b-2 flex items-center gap-1.5 transition-colors ${
                    activeTab === tab.id
                      ? 'border-[#15332B] text-[#141413] font-semibold'
                      : 'border-transparent text-[#6B6A65] hover:text-[#141413]'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5" />
                  <span>{tab.label}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* TAB 1: Orders & Tracking */}
        {activeTab === 'orders' && (
          <div className="space-y-4">
            {/* Quick Order / TCS Tracking Lookup */}
            <div className="bg-white rounded-2xl border border-[#E5E5E0] p-4 space-y-3">
              <form onSubmit={handleOrderLookup} className="flex flex-col sm:flex-row gap-2">
                <div className="relative flex-1">
                  <input
                    type="text"
                    value={lookupInput}
                    onChange={(e) => setLookupInput(e.target.value)}
                    placeholder="Track any order by Order # (e.g. KO-2026-08819) or TCS Tracking ID"
                    className="w-full pl-9 pr-3 py-2 bg-[#FAFAFA] border border-[#E5E5E0] rounded-xl text-xs font-mono text-[#141413] focus:outline-none focus:border-[#15332B]"
                  />
                  <Search className="w-3.5 h-3.5 text-[#6B6A65] absolute left-3 top-1/2 -translate-y-1/2" />
                </div>
                <button
                  type="submit"
                  className="px-4 py-2 bg-[#15332B] hover:bg-[#1D463B] text-white text-xs font-medium rounded-xl transition-colors"
                >
                  Track Order
                </button>
              </form>

              {lookupError && <p className="text-xs text-rose-600">{lookupError}</p>}
              {lookupResult && (
                <div className="p-3.5 bg-[#FAFAFA] rounded-xl border border-[#E5E5E0] flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
                  <div className="space-y-1">
                    <div className="flex items-center gap-2">
                      <span className="font-mono font-semibold text-[#141413]">#{lookupResult.orderNumber}</span>
                      <StatusBadge status={lookupResult.status} />
                      <StatusBadge status={lookupResult.paymentStatus} />
                    </div>
                    <div className="text-[#6B6A65]">
                      TCS Tracking ID:{' '}
                      {lookupResult.shipments?.[0]?.trackingNumber ? (
                        <button
                          onClick={() => copyTrackingId(lookupResult.shipments[0].trackingNumber)}
                          className="font-mono font-semibold text-[#15332B] hover:underline inline-flex items-center gap-1"
                        >
                          <span>{lookupResult.shipments[0].trackingNumber}</span>
                          <Copy className="w-3 h-3" />
                        </button>
                      ) : (
                        <span>Awaiting TCS dispatch from Gilgit hub</span>
                      )}
                    </div>
                  </div>
                  {lookupResult.shipments?.[0]?.trackingNumber && (
                    <a
                      href="https://www.tcsexpress.com/tracking"
                      target="_blank"
                      rel="noopener noreferrer"
                      className="px-3.5 py-2 bg-[#15332B] text-white rounded-lg text-xs font-medium inline-flex items-center gap-1.5 self-start sm:self-auto"
                    >
                      <span>Track on TCS</span>
                      <ExternalLink className="w-3 h-3" />
                    </a>
                  )}
                </div>
              )}
            </div>

            {/* Daraz-Style Order Filter Pills */}
            <div className="flex flex-wrap gap-2 text-xs font-medium">
              {[
                { id: 'ALL', label: `All Orders (${orders.length})` },
                { id: 'ACTIVE', label: 'To Receive / In Transit' },
                { id: 'DELIVERED', label: 'Delivered' },
                { id: 'CANCELLED', label: 'Cancelled' }
              ].map((st) => (
                <button
                  key={st.id}
                  onClick={() => setOrderStatusFilter(st.id as any)}
                  className={`px-3.5 py-1.5 rounded-lg border transition-colors ${
                    orderStatusFilter === st.id
                      ? 'bg-[#15332B] text-white border-[#15332B]'
                      : 'bg-white text-[#6B6A65] border-[#E5E5E0] hover:text-[#141413]'
                  }`}
                >
                  {st.label}
                </button>
              ))}
            </div>

            {filteredBuyerOrders.length > 0 ? (
              filteredBuyerOrders.map((ord) => {
                const shipment = ord.shipments?.[0];
                const tcsTrackingId = shipment?.trackingNumber;
                return (
                  <div key={ord.id} className="bg-white rounded-2xl border border-[#E5E5E0] p-5 space-y-4 text-xs">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-[#E5E5E0] pb-3">
                      <div className="flex flex-wrap items-center gap-3">
                        <span className="font-mono font-semibold text-sm text-[#141413]">
                          Order #{ord.orderNumber}
                        </span>
                        <span className="text-[#E5E5E0]">•</span>
                        <span className="text-[#6B6A65]">
                          Placed {new Date(ord.createdAt).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })}
                        </span>
                      </div>

                      <div className="flex flex-wrap items-center gap-2">
                        <span className="px-2 py-0.5 rounded bg-[#F4F4F2] border border-[#E5E5E0] text-[#141413] text-[10px] font-medium">
                          {ord.paymentMethod.replace(/_/g, ' ')} • {ord.paymentStatus}
                        </span>
                        <StatusBadge status={ord.status} />
                      </div>
                    </div>

                    {/* Prominent TCS Tracking Banner */}
                    <div className="p-3 rounded-xl bg-[#FAFAFA] border border-[#E5E5E0] flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <Truck className="w-4 h-4 text-[#15332B] shrink-0" />
                        <div>
                          <span className="text-[11px] text-[#6B6A65] block">
                            {shipment?.carrierName || 'TCS Express Pakistan'} Tracking ID
                          </span>
                          {tcsTrackingId ? (
                            <span className="font-mono font-semibold text-sm text-[#141413]">
                              {tcsTrackingId}
                            </span>
                          ) : (
                            <span className="text-xs text-amber-700 font-medium">
                              Awaiting TCS dispatch from Gilgit hub
                            </span>
                          )}
                        </div>
                      </div>

                      {tcsTrackingId && (
                        <div className="flex items-center gap-2">
                          <button
                            onClick={() => copyTrackingId(tcsTrackingId)}
                            className="px-3 py-1.5 bg-white border border-[#E5E5E0] hover:bg-[#F4F4F2] text-[#141413] font-medium rounded-lg inline-flex items-center gap-1"
                          >
                            <Copy className="w-3 h-3" />
                            <span>Copy ID</span>
                          </button>
                          <a
                            href={shipment?.trackingUrl || 'https://www.tcsexpress.com/tracking'}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="px-3 py-1.5 bg-[#15332B] hover:bg-[#1D463B] text-white font-medium rounded-lg inline-flex items-center gap-1"
                          >
                            <span>Use on TCS</span>
                            <ExternalLink className="w-3 h-3" />
                          </a>
                        </div>
                      )}
                    </div>

                    <div className="space-y-3">
                      {ord.items.map((item) => {
                        const matchedProduct = products.find(
                          (p) => p.id === item.productId || p.name === item.productName
                        );
                        return (
                          <div key={item.id} className="flex gap-3.5 items-center">
                            <img
                              src={item.productImage}
                              alt={item.productName}
                              onClick={() => matchedProduct && navigate('product', matchedProduct.slug)}
                              className={`w-14 h-14 rounded-xl object-cover bg-[#F4F4F2] border border-[#E5E5E0] shrink-0 ${
                                matchedProduct ? 'cursor-pointer' : ''
                              }`}
                            />
                            <div className="flex-1 min-w-0">
                              <h4
                                onClick={() => matchedProduct && navigate('product', matchedProduct.slug)}
                                className={`font-medium text-[#141413] text-xs sm:text-sm truncate ${
                                  matchedProduct ? 'cursor-pointer hover:text-[#15332B]' : ''
                                }`}
                              >
                                {item.productName}
                              </h4>
                              <div className="text-[11px] text-[#6B6A65] flex flex-wrap items-center gap-2 mt-0.5">
                                <span>Qty: {item.quantity}</span>
                                <span>•</span>
                                <span>Store: {item.sellerName}</span>
                                {item.traceCode && (
                                  <button
                                    onClick={() => navigate('trace', item.traceCode)}
                                    className="text-[#15332B] font-medium hover:underline flex items-center gap-1 ml-1"
                                  >
                                    <QrCode className="w-3 h-3" />
                                    <span>Trace Provenance</span>
                                  </button>
                                )}
                                {ord.status === 'DELIVERED' && matchedProduct && (
                                  <button
                                    onClick={() => navigate('product', matchedProduct.slug)}
                                    className="text-amber-700 font-medium hover:underline flex items-center gap-1 ml-1"
                                  >
                                    <Star className="w-3 h-3" />
                                    <span>Write Review</span>
                                  </button>
                                )}
                              </div>
                            </div>
                            <div className="font-semibold text-[#141413] sm:text-sm text-right tabular-nums">
                              {formatPrice(item.totalPricePKR)}
                            </div>
                          </div>
                        );
                      })}
                    </div>

                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-t border-[#E5E5E0] pt-3 bg-[#FAFAFA] -mx-5 -mb-5 p-4 rounded-b-2xl">
                      <div className="text-[#6B6A65] space-y-0.5">
                        <div>
                          Destination: <strong className="text-[#141413] font-medium">{ord.shippingAddress.addressLine1}, {ord.shippingAddress.city}</strong>
                        </div>
                        <div className="font-semibold text-[#141413] text-sm tabular-nums">
                          Total: {formatPrice(ord.totalAmountPKR)}
                          {ord.paymentReference && (
                            <span className="ml-2 text-[11px] font-mono font-normal text-[#6B6A65]">
                              (Bank Ref: {ord.paymentReference})
                            </span>
                          )}
                        </div>
                      </div>

                      <div className="flex flex-wrap gap-2">
                        <button
                          onClick={() => handleBuyAgain(ord)}
                          className="px-3.5 py-2 bg-white border border-[#E5E5E0] hover:border-[#15332B] text-[#141413] font-medium rounded-xl flex items-center gap-1.5 transition-colors"
                        >
                          <RotateCcw className="w-3.5 h-3.5 text-[#15332B]" />
                          <span>Buy Again</span>
                        </button>

                        <button
                          onClick={() => setSelectedOrderTracking(ord)}
                          className="px-4 py-2 bg-[#15332B] hover:bg-[#1D463B] text-white font-medium rounded-xl flex items-center gap-1.5 transition-colors"
                        >
                          <Truck className="w-3.5 h-3.5" />
                          <span>Shipment Timeline</span>
                        </button>

                        {ord.status === 'CONFIRMED' && (
                          <button
                            onClick={() => cancelOrder(ord.id)}
                            className="px-3.5 py-2 bg-white border border-[#E5E5E0] hover:bg-rose-50 text-rose-700 font-medium rounded-xl transition-colors"
                          >
                            Cancel Order
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })
            ) : (
              <div className="bg-white rounded-2xl p-12 text-center border border-[#E5E5E0]">
                <Package className="w-10 h-10 text-[#9B9A94] mx-auto mb-3" />
                <h3 className="font-medium text-[#141413] text-sm">
                  {orders.length > 0 ? 'No orders match this status filter' : "You haven't placed any orders yet"}
                </h3>
                <button
                  onClick={() => navigate('shop')}
                  className="mt-4 px-5 py-2.5 bg-[#15332B] text-white font-medium rounded-xl text-xs hover:bg-[#1D463B] transition-colors"
                >
                  Explore Marketplace
                </button>
              </div>
            )}
          </div>
        )}

        {/* TAB 2: Saved Wishlist */}
        {activeTab === 'wishlist' && (
          <div className="bg-white rounded-2xl border border-[#E5E5E0] p-6 space-y-4">
            <h3 className="font-medium text-sm text-[#141413]">Saved Products</h3>
            {wishlistedProducts.length > 0 ? (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                {wishlistedProducts.map((p) => (
                  <div key={p.id} className="p-3.5 bg-[#FAFAFA] rounded-xl border border-[#E5E5E0] flex gap-3.5 text-xs">
                    <img src={p.mainImage} alt={p.name} className="w-20 h-20 rounded-lg object-cover bg-white border border-[#E5E5E0] shrink-0" />
                    <div className="flex-1 flex flex-col justify-between min-w-0">
                      <div>
                        <h4
                          onClick={() => navigate('product', p.slug)}
                          className="font-medium text-[#141413] line-clamp-2 cursor-pointer hover:text-[#15332B]"
                        >
                          {p.name}
                        </h4>
                        <div className="font-semibold text-[#141413] mt-1 tabular-nums">{formatPrice(p.pricePKR)}</div>
                      </div>

                      <div className="flex items-center gap-3 pt-2">
                        <button
                          onClick={() => addToCart(p, 1)}
                          className="px-3 py-1.5 bg-[#15332B] hover:bg-[#1D463B] text-white font-medium rounded-lg text-[11px] flex items-center gap-1 transition-colors"
                        >
                          <ShoppingBag className="w-3 h-3" />
                          <span>Add to Bag</span>
                        </button>
                        <button
                          onClick={() => toggleWishlist(p.id)}
                          className="text-[#6B6A65] hover:text-red-600 font-medium text-[11px]"
                        >
                          Remove
                        </button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="text-center py-10 text-[#6B6A65] text-xs">Your wishlist is currently empty.</div>
            )}
          </div>
        )}

        {/* TAB 3: Customer Care Tickets */}
        {activeTab === 'tickets' && (
          <div className="bg-white rounded-2xl border border-[#E5E5E0] p-6 space-y-5">
            <div className="flex items-center justify-between">
              <h3 className="font-medium text-sm text-[#141413]">Support &amp; Order Inquiries</h3>
              <button
                onClick={() => setIsOpeningTicket(true)}
                className="px-3.5 py-2 bg-[#15332B] hover:bg-[#1D463B] text-white font-medium rounded-xl text-xs flex items-center gap-1.5 transition-colors"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Open Ticket</span>
              </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="space-y-2">
                {tickets.map((t) => (
                  <div
                    key={t.id}
                    onClick={() => setSelectedTicketId(t.id)}
                    className={`p-3.5 rounded-xl border cursor-pointer text-xs space-y-1 transition-colors ${
                      selectedTicketId === t.id ? 'border-[#15332B] bg-[#F4F4F2]' : 'border-[#E5E5E0] hover:bg-[#FAFAFA]'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <span className="font-mono font-medium text-[#141413]">{t.ticketNumber}</span>
                      <StatusBadge status={t.status} />
                    </div>
                    <p className="font-medium text-[#141413] line-clamp-1">{t.subject}</p>
                    <span className="text-[10px] text-[#6B6A65]">{t.category}</span>
                  </div>
                ))}
                {tickets.length === 0 && (
                  <p className="text-xs text-[#6B6A65] py-4">No open support tickets.</p>
                )}
              </div>

              {activeTicket && (
                <div className="md:col-span-2 border border-[#E5E5E0] rounded-xl p-4 flex flex-col justify-between space-y-4 bg-[#FAFAFA]">
                  <div className="border-b border-[#E5E5E0] pb-2.5">
                    <h4 className="font-medium text-[#141413] text-xs sm:text-sm">{activeTicket.subject}</h4>
                    <span className="text-[11px] text-[#6B6A65]">Ticket #{activeTicket.ticketNumber} • Priority: {activeTicket.priority}</span>
                  </div>

                  <div className="space-y-3 max-h-60 overflow-y-auto pr-1">
                    {activeTicket.messages?.map((msg) => (
                      <div
                        key={msg.id}
                        className={`p-3 rounded-xl text-xs space-y-1 max-w-[85%] ${
                          msg.senderName === userName
                            ? 'bg-[#15332B] text-white ml-auto'
                            : 'bg-white text-[#141413] border border-[#E5E5E0]'
                        }`}
                      >
                        <div className="font-medium text-[11px] opacity-85">{msg.senderName} ({msg.senderRole})</div>
                        <p>{msg.text}</p>
                      </div>
                    ))}
                  </div>

                  <form onSubmit={handleSendTicketReply} className="flex gap-2 pt-2">
                    <input
                      type="text"
                      value={ticketReplyText}
                      onChange={(e) => setTicketReplyText(e.target.value)}
                      placeholder="Write a reply..."
                      className="flex-1 px-3 py-2 text-xs bg-white border border-[#E5E5E0] rounded-xl focus:border-[#15332B] focus:outline-none"
                    />
                    <button
                      type="submit"
                      className="px-4 py-2 bg-[#15332B] text-white font-medium text-xs rounded-xl hover:bg-[#1D463B]"
                    >
                      <Send className="w-3.5 h-3.5" />
                    </button>
                  </form>
                </div>
              )}
            </div>
          </div>
        )}

        {/* TAB 4: Delivery Addresses */}
        {activeTab === 'addresses' && (
          <div className="bg-white rounded-2xl border border-[#E5E5E0] p-6 space-y-5 text-xs">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-[#E5E5E0] pb-4">
              <div>
                <h3 className="font-semibold text-sm text-[#141413]">Saved Delivery Addresses</h3>
                <p className="text-[#6B6A65] mt-0.5">
                  Manage your home and office addresses for quick Cash on Delivery checkout.
                </p>
              </div>
              <button
                onClick={() => setIsAddingAddress(true)}
                className="px-4 py-2 bg-[#15332B] hover:bg-[#1D463B] text-white font-medium rounded-xl inline-flex items-center gap-1.5 self-start sm:self-auto"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Add New Address</span>
              </button>
            </div>

            {savedAddresses.length > 0 ? (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {savedAddresses.map((addr) => (
                  <div
                    key={addr.id}
                    className={`p-4 rounded-xl border space-y-2.5 ${
                      addr.isDefault ? 'border-[#15332B] bg-[#FAFAFA]' : 'border-[#E5E5E0] bg-white'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2 min-w-0">
                        <span className="font-semibold text-sm text-[#141413] truncate">{addr.fullName}</span>
                        <span className="px-2 py-0.5 rounded bg-[#F4F4F2] border border-[#E5E5E0] text-[#141413] text-[10px] font-semibold inline-flex items-center gap-1">
                          {addr.deliveryLabel === 'OFFICE' ? <Briefcase className="w-3 h-3" /> : <Home className="w-3 h-3" />}
                          {addr.deliveryLabel || 'HOME'}
                        </span>
                      </div>
                      {addr.isDefault && (
                        <span className="px-2 py-0.5 rounded bg-[#15332B] text-white text-[10px] font-medium shrink-0">
                          DEFAULT
                        </span>
                      )}
                    </div>

                    <p className="text-[#6B6A65] leading-relaxed">
                      {addr.addressLine1}
                      {addr.area ? `, ${addr.area}` : ''}, {addr.city}, {addr.provinceState}
                    </p>
                    <div className="text-[#141413] font-mono text-[11px]">{addr.phone}</div>

                    <div className="flex items-center justify-between pt-2 border-t border-[#E5E5E0]">
                      {!addr.isDefault ? (
                        <button
                          onClick={() => setDefaultAddress(addr.id)}
                          className="text-[#15332B] font-medium hover:underline inline-flex items-center gap-1"
                        >
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          <span>Set as Default</span>
                        </button>
                      ) : (
                        <span className="text-[11px] text-[#6B6A65]">Primary COD address</span>
                      )}
                      <button
                        onClick={() => deleteSavedAddress(addr.id)}
                        className="text-[#6B6A65] hover:text-rose-600 inline-flex items-center gap-1 font-medium"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        <span>Delete</span>
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="text-center py-10 space-y-2 text-[#6B6A65]">
                <MapPin className="w-8 h-8 text-[#9B9A94] mx-auto" />
                <p>No saved delivery addresses yet. Add your address now or save one during checkout.</p>
              </div>
            )}
          </div>
        )}

        {/* Shipment Tracking Modal */}
        {selectedOrderTracking && (
          <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4">
            <div className="bg-white rounded-2xl max-w-lg w-full p-6 space-y-4 border border-[#E5E5E0] shadow-xl">
              <div className="flex items-center justify-between border-b border-[#E5E5E0] pb-3">
                <div>
                  <h3 className="font-semibold text-base text-[#141413] flex items-center gap-2">
                    <Truck className="w-4 h-4 text-[#15332B]" />
                    <span>TCS Shipment Tracking</span>
                  </h3>
                  <p className="text-xs text-[#6B6A65]">Order #{selectedOrderTracking.orderNumber}</p>
                </div>
                <button onClick={() => setSelectedOrderTracking(null)} className="text-[#6B6A65] hover:text-[#141413]">
                  <X className="w-5 h-5" />
                </button>
              </div>

              <div className="p-3.5 bg-[#FAFAFA] rounded-xl border border-[#E5E5E0] text-xs space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-[#6B6A65]">TCS Tracking ID:</span>
                  {selectedOrderTracking.shipments?.[0]?.trackingNumber ? (
                    <button
                      onClick={() => copyTrackingId(selectedOrderTracking.shipments[0].trackingNumber)}
                      className="font-mono font-semibold text-[#15332B] inline-flex items-center gap-1 hover:underline"
                    >
                      <span>{selectedOrderTracking.shipments[0].trackingNumber}</span>
                      <Copy className="w-3 h-3" />
                    </button>
                  ) : (
                    <span className="text-amber-700 font-medium">Awaiting TCS Waybill</span>
                  )}
                </div>
                <div className="text-[#6B6A65]">
                  Carrier: {selectedOrderTracking.shipments?.[0]?.carrierName || 'TCS Express Pakistan'}
                </div>
                {selectedOrderTracking.shipments?.[0]?.trackingNumber && (
                  <a
                    href={selectedOrderTracking.shipments[0].trackingUrl || 'https://www.tcsexpress.com/tracking'}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 text-[#15332B] font-medium hover:underline pt-1"
                  >
                    <span>Open Official TCS Tracking Portal</span>
                    <ExternalLink className="w-3 h-3" />
                  </a>
                )}
              </div>

              <div className="space-y-3 text-xs pl-3 border-l-2 border-[#15332B]">
                <div className="space-y-0.5">
                  <div className="font-medium text-[#15332B]">
                    Current Status: {selectedOrderTracking.status.replace(/_/g, ' ')}
                  </div>
                  <div className="text-[11px] text-[#6B6A65]">
                    Destination: {selectedOrderTracking.shippingAddress?.city}
                  </div>
                </div>
                <div className="space-y-0.5">
                  <div className="font-medium text-[#141413]">Dispatch Origin</div>
                  <div className="text-[11px] text-[#6B6A65]">
                    {selectedOrderTracking.items?.[0]?.sellerName || 'SARO Gilgit-Baltistan Dispatch Hub'}
                  </div>
                </div>
                <div className="space-y-0.5">
                  <div className="font-medium text-[#141413]">Payment Method</div>
                  <div className="text-[11px] text-[#6B6A65]">
                    {selectedOrderTracking.paymentMethod.replace(/_/g, ' ')} ({selectedOrderTracking.paymentStatus})
                  </div>
                </div>
              </div>

              <button
                onClick={() => setSelectedOrderTracking(null)}
                className="w-full py-2.5 bg-[#141413] text-white font-medium rounded-xl text-xs hover:bg-[#15332B] transition-colors"
              >
                Close
              </button>
            </div>
          </div>
        )}

        {/* Add Delivery Address Modal */}
        {isAddingAddress && (
          <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4">
            <div className="bg-white rounded-2xl max-w-md w-full p-6 space-y-4 border border-[#E5E5E0] shadow-xl">
              <div className="flex items-center justify-between">
                <h3 className="font-semibold text-sm text-[#141413]">Add Delivery Address</h3>
                <button onClick={() => setIsAddingAddress(false)} className="text-[#6B6A65] hover:text-[#141413]">
                  <X className="w-4 h-4" />
                </button>
              </div>
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  if (!addrName.trim() || !addrPhone.trim() || !addrArea.trim() || !addrStreet.trim()) return;
                  addSavedAddress({
                    fullName: addrName.trim(),
                    phone: addrPhone.trim(),
                    email: addrEmail.trim() || currentUser?.email || 'buyer@example.com',
                    provinceState: addrProvince,
                    city: addrCity.trim() || 'Islamabad',
                    area: addrArea.trim(),
                    addressLine1: addrStreet.trim(),
                    postalCode: '',
                    country: 'Pakistan',
                    deliveryLabel: addrLabel,
                    deliveryInstructions: addrInstructions.trim(),
                    isDefault: savedAddresses.length === 0
                  });
                  setAddrArea('');
                  setAddrStreet('');
                  setAddrInstructions('');
                  setIsAddingAddress(false);
                }}
                className="space-y-3 text-xs"
              >
                <div className="grid grid-cols-2 gap-2.5">
                  <div>
                    <label className="font-medium text-[#141413] block mb-1">Full Name *</label>
                    <input
                      type="text"
                      required
                      value={addrName}
                      onChange={(e) => setAddrName(e.target.value)}
                      className="w-full px-3 py-2 bg-[#FAFAFA] border border-[#E5E5E0] rounded-xl"
                    />
                  </div>
                  <div>
                    <label className="font-medium text-[#141413] block mb-1">Mobile Number *</label>
                    <input
                      type="tel"
                      required
                      value={addrPhone}
                      onChange={(e) => setAddrPhone(e.target.value)}
                      placeholder="03XX-XXXXXXX"
                      className="w-full px-3 py-2 bg-[#FAFAFA] border border-[#E5E5E0] rounded-xl font-mono"
                    />
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-2.5">
                  <div>
                    <label className="font-medium text-[#141413] block mb-1">Province *</label>
                    <select
                      value={addrProvince}
                      onChange={(e) => setAddrProvince(e.target.value)}
                      className="w-full px-3 py-2 bg-[#FAFAFA] border border-[#E5E5E0] rounded-xl"
                    >
                      <option value="Islamabad Capital Territory">Islamabad Capital Territory</option>
                      <option value="Punjab">Punjab</option>
                      <option value="Sindh">Sindh</option>
                      <option value="Khyber Pakhtunkhwa">Khyber Pakhtunkhwa</option>
                      <option value="Gilgit-Baltistan">Gilgit-Baltistan</option>
                      <option value="Azad Kashmir">Azad Kashmir</option>
                      <option value="Balochistan">Balochistan</option>
                    </select>
                  </div>
                  <div>
                    <label className="font-medium text-[#141413] block mb-1">City *</label>
                    <input
                      type="text"
                      required
                      value={addrCity}
                      onChange={(e) => setAddrCity(e.target.value)}
                      placeholder="Lahore, Islamabad..."
                      className="w-full px-3 py-2 bg-[#FAFAFA] border border-[#E5E5E0] rounded-xl"
                    />
                  </div>
                </div>
                <div>
                  <label className="font-medium text-[#141413] block mb-1">Area / Sector / Tehsil *</label>
                  <input
                    type="text"
                    required
                    value={addrArea}
                    onChange={(e) => setAddrArea(e.target.value)}
                    placeholder="e.g. Sector F-7/2, DHA Phase 6"
                    className="w-full px-3 py-2 bg-[#FAFAFA] border border-[#E5E5E0] rounded-xl"
                  />
                </div>
                <div>
                  <label className="font-medium text-[#141413] block mb-1">Street / House Address &amp; Landmark *</label>
                  <input
                    type="text"
                    required
                    value={addrStreet}
                    onChange={(e) => setAddrStreet(e.target.value)}
                    placeholder="House 42, Street 18"
                    className="w-full px-3 py-2 bg-[#FAFAFA] border border-[#E5E5E0] rounded-xl"
                  />
                </div>
                <div className="grid grid-cols-2 gap-2.5">
                  <button
                    type="button"
                    onClick={() => setAddrLabel('HOME')}
                    className={`py-2 rounded-xl border font-medium flex items-center justify-center gap-1.5 ${
                      addrLabel === 'HOME'
                        ? 'bg-[#15332B] text-white border-[#15332B]'
                        : 'bg-[#FAFAFA] text-[#141413] border-[#E5E5E0]'
                    }`}
                  >
                    <Home className="w-3.5 h-3.5" /> HOME
                  </button>
                  <button
                    type="button"
                    onClick={() => setAddrLabel('OFFICE')}
                    className={`py-2 rounded-xl border font-medium flex items-center justify-center gap-1.5 ${
                      addrLabel === 'OFFICE'
                        ? 'bg-[#15332B] text-white border-[#15332B]'
                        : 'bg-[#FAFAFA] text-[#141413] border-[#E5E5E0]'
                    }`}
                  >
                    <Briefcase className="w-3.5 h-3.5" /> OFFICE
                  </button>
                </div>
                <div>
                  <label className="font-medium text-[#141413] block mb-1">Delivery Instructions (Optional)</label>
                  <input
                    type="text"
                    value={addrInstructions}
                    onChange={(e) => setAddrInstructions(e.target.value)}
                    placeholder="Call before delivery"
                    className="w-full px-3 py-2 bg-[#FAFAFA] border border-[#E5E5E0] rounded-xl"
                  />
                </div>
                <div className="flex justify-end gap-2 pt-2">
                  <button
                    type="button"
                    onClick={() => setIsAddingAddress(false)}
                    className="px-4 py-2 bg-[#F4F4F2] text-[#141413] font-medium rounded-xl"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="px-4 py-2 bg-[#15332B] text-white font-medium rounded-xl hover:bg-[#1D463B]"
                  >
                    Save Address
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}

        {/* Open Ticket Modal */}
        {isOpeningTicket && (
          <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4">
            <div className="bg-white rounded-2xl max-w-md w-full p-6 space-y-4 border border-[#E5E5E0] shadow-xl">
              <div className="flex items-center justify-between">
                <h3 className="font-semibold text-sm text-[#141413]">Open Support Ticket</h3>
                <button onClick={() => setIsOpeningTicket(false)} className="text-[#6B6A65] hover:text-[#141413]">
                  <X className="w-4 h-4" />
                </button>
              </div>
              <form onSubmit={handleCreateTicketSubmit} className="space-y-3 text-xs">
                <div>
                  <label className="font-medium text-[#141413] block mb-1">Inquiry Category</label>
                  <select
                    value={newTicketCategory}
                    onChange={(e) => setNewTicketCategory(e.target.value as 'ORDER' | 'PAYMENT' | 'SHIPPING' | 'PRODUCT')}
                    className="w-full px-3 py-2 bg-[#FAFAFA] border border-[#E5E5E0] rounded-xl focus:outline-none focus:border-[#15332B]"
                  >
                    <option value="ORDER">Order Status / Delay</option>
                    <option value="PAYMENT">Cash on Delivery Inquiry</option>
                    <option value="SHIPPING">TCS Express Delivery</option>
                    <option value="PRODUCT">Product Quality / Lab Assay</option>
                  </select>
                </div>

                <div>
                  <label className="font-medium text-[#141413] block mb-1">Subject &amp; Details</label>
                  <textarea
                    rows={3}
                    required
                    value={newTicketSubject}
                    onChange={(e) => setNewTicketSubject(e.target.value)}
                    placeholder="Describe how our support team can help..."
                    className="w-full px-3 py-2 bg-[#FAFAFA] border border-[#E5E5E0] rounded-xl focus:border-[#15332B] focus:outline-none"
                  />
                </div>

                <div className="flex justify-end gap-2 pt-2">
                  <button
                    type="button"
                    onClick={() => setIsOpeningTicket(false)}
                    className="px-4 py-2 bg-[#F4F4F2] text-[#141413] font-medium rounded-xl"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="px-4 py-2 bg-[#15332B] text-white font-medium rounded-xl hover:bg-[#1D463B]"
                  >
                    Submit Ticket
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
