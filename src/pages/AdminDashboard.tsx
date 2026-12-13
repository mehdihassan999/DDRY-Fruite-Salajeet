import React, { useState, useEffect, useCallback } from 'react';
import { useApp } from '../context/AppContext';
import {
  XCircle,
  Search,
  Package,
  ShoppingBag,
  QrCode,
  Trash2,
  Ban,
  RotateCcw,
  Plus,
  Truck,
  Banknote
} from 'lucide-react';
import { StatusBadge } from '../components/common/StatusBadge';
import { Order, Product, ProductCategory, User, WholesaleInquiry } from '../types';
import { SEED_WHOLESALE_LEADS } from '../data/seedData';

interface AdminDashboardProps {
  navigate: (route: string, param?: string) => void;
}

const IMAGE_PRESETS = [
  { label: 'Salajeet / Honey Jar', url: '/src/assets/images/product_raw_honey_1794724686870.jpg' },
  { label: 'Sun-Dried Apricots', url: '/src/assets/images/product_dried_apricots_1794724686488.jpg' },
  { label: 'Mountain Walnuts & Nuts', url: '/src/assets/images/product_mountain_nuts_1794724686461.jpg' },
  { label: 'Karakoram Origin Hero', url: '/src/assets/images/hero_minimal_artisan_1794724686602.jpg' }
];

export const AdminDashboard: React.FC<AdminDashboardProps> = ({ navigate }) => {
  const {
    authToken,
    products,
    addProduct,
    setProductStatus,
    deleteProduct,
    orders,
    updateOrderStatus,
    updateOrderTracking,
    verifyOrderPayment,
    formatPrice,
    showToast
  } = useApp();

  const [activeTab, setActiveTab] = useState<'overview' | 'products' | 'orders' | 'users' | 'wholesale'>('overview');
  const [searchFilter, setSearchFilter] = useState('');
  const [wholesaleLeads, setWholesaleLeads] = useState<WholesaleInquiry[]>(SEED_WHOLESALE_LEADS);
  const [usersList, setUsersList] = useState<User[]>([]);

  const [rejectModal, setRejectModal] = useState<{ id: string; name: string } | null>(null);
  const [rejectReason, setRejectReason] = useState('');

  const [trackingModal, setTrackingModal] = useState<{
    orderId: string;
    orderNumber: string;
    trackingNumber: string;
    carrierName: string;
  } | null>(null);

  const [addProductOpen, setAddProductOpen] = useState(false);
  const [newProd, setNewProd] = useState<{
    name: string;
    category: ProductCategory;
    pricePKR: string;
    compareAtPricePKR: string;
    stockQuantity: string;
    weightGrams: string;
    valley: string;
    district: string;
    grade: string;
    shortDescription: string;
    mainImage: string;
  }>({
    name: '',
    category: 'SALAJEET',
    pricePKR: '3500',
    compareAtPricePKR: '4200',
    stockQuantity: '50',
    weightGrams: '30',
    valley: 'Upper Hunza (Gojal)',
    district: 'Hunza',
    grade: 'Imperial Reserve',
    shortDescription: '',
    mainImage: IMAGE_PRESETS[0].url
  });

  const loadAdminData = useCallback(async () => {
    const headers: Record<string, string> = {};
    if (authToken) headers['Authorization'] = `Bearer ${authToken}`;

    try {
      const [wsRes, usrRes] = await Promise.all([
        authToken ? fetch('/api/wholesale', { headers }) : Promise.resolve(null),
        authToken ? fetch('/api/auth/users', { headers }) : Promise.resolve(null)
      ]);

      if (wsRes && wsRes.ok) {
        const data = await wsRes.json();
        if (Array.isArray(data) && data.length > 0) setWholesaleLeads(data);
      }
      if (usrRes && usrRes.ok) {
        const data = await usrRes.json();
        if (Array.isArray(data)) setUsersList(data);
      }
    } catch {
      // keep safe defaults
    }
  }, [authToken]);

  useEffect(() => {
    loadAdminData();
  }, [loadAdminData]);

  const totalGMV = orders.reduce((sum, o) => sum + o.totalAmountPKR, 0);
  const pendingCodOrders = orders.filter((o) => o.paymentStatus === 'PENDING' && o.status !== 'CANCELLED');
  const pendingProducts = products.filter(
    (p) => p.status === 'SUBMITTED' || p.status === 'PENDING_APPROVAL' || p.status === 'DRAFT'
  );
  const salajeetCount = products.filter((p) => p.category === 'SALAJEET').length;

  const handleToggleUserSuspend = async (u: User) => {
    try {
      const headers: Record<string, string> = { 'Content-Type': 'application/json' };
      if (authToken) headers['Authorization'] = `Bearer ${authToken}`;

      const res = await fetch(`/api/auth/users/${u.id}/status`, {
        method: 'PATCH',
        headers,
        body: JSON.stringify({
          isSuspended: !u.isSuspended,
          reason: !u.isSuspended ? 'Suspended by Platform Admin' : 'Reactivated by Platform Admin'
        })
      });
      if (res.ok) {
        const updated = await res.json();
        setUsersList((prev) => prev.map((x) => (x.id === u.id ? updated : x)));
        showToast(`User ${u.name} ${updated.isSuspended ? 'suspended' : 'activated'}.`);
      } else {
        const err = await res.json();
        showToast(err.error || 'Could not update user status');
      }
    } catch (err: any) {
      showToast(err.message || 'Error updating user status');
    }
  };

  const confirmReject = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!rejectModal) return;
    await setProductStatus(
      rejectModal.id,
      'REJECTED',
      rejectReason.trim() || 'Product listing requires updated details or photos.'
    );
    setRejectModal(null);
    setRejectReason('');
  };

  const handleCreateProduct = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const payload: Partial<Product> = {
        name: newProd.name.trim(),
        category: newProd.category,
        pricePKR: Number(newProd.pricePKR) || 1000,
        compareAtPricePKR: newProd.compareAtPricePKR ? Number(newProd.compareAtPricePKR) : undefined,
        stockQuantity: Number(newProd.stockQuantity) || 25,
        weightGrams: newProd.weightGrams ? Number(newProd.weightGrams) : undefined,
        valley: newProd.valley,
        district: newProd.district,
        grade: newProd.grade,
        shortDescription: newProd.shortDescription.trim(),
        longDescription: newProd.shortDescription.trim(),
        mainImage: newProd.mainImage,
        status: 'APPROVED',
        isFeatured: true
      };
      await addProduct(payload);
      setAddProductOpen(false);
      setNewProd({
        name: '',
        category: 'SALAJEET',
        pricePKR: '3500',
        compareAtPricePKR: '4200',
        stockQuantity: '50',
        weightGrams: '30',
        valley: 'Upper Hunza (Gojal)',
        district: 'Hunza',
        grade: 'Imperial Reserve',
        shortDescription: '',
        mainImage: IMAGE_PRESETS[0].url
      });
    } catch (err: any) {
      showToast(err.message || 'Failed to add product');
    }
  };

  return (
    <div className="bg-[#FAFAFA] min-h-screen font-sans py-8">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-6">
        {/* Console Header */}
        <div className="bg-white p-6 rounded-2xl border border-[#E5E5E0] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <span className="text-[11px] font-mono uppercase tracking-wider text-[#15332B]">
              Admin Panel
            </span>
            <h1 className="text-2xl font-semibold text-[#141413] tracking-tight mt-0.5">
              Catalog, Inventory &amp; COD Order Operations
            </h1>
            <p className="text-xs text-[#6E6E6A] mt-1">
              Manage Salajeet, Organic Dry Fruits &amp; Wild Honey listings, dispatch TCS parcels, and reconcile Cash on Delivery orders.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 self-start sm:self-auto">
            <button
              onClick={() => setAddProductOpen(true)}
              className="px-4 py-2 bg-[#15332B] hover:bg-[#0F241E] text-white font-medium text-xs rounded-lg inline-flex items-center gap-1.5"
            >
              <Plus className="w-4 h-4" />
              <span>Add Product</span>
            </button>
            <button
              onClick={() => navigate('trace')}
              className="px-4 py-2 bg-[#F4F4F2] hover:bg-[#E5E5E0] text-[#141413] font-medium text-xs rounded-lg inline-flex items-center gap-1.5"
            >
              <QrCode className="w-4 h-4 text-[#15332B]" />
              <span>Batch Trace Inspector</span>
            </button>
          </div>
        </div>

        {/* KPI Row */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 tabular-nums">
          <div className="bg-white p-5 rounded-xl border border-[#E5E5E0] space-y-1">
            <span className="text-xs font-medium text-[#6E6E6A]">Gross Order Volume</span>
            <div className="text-2xl font-semibold text-[#141413]">{formatPrice(totalGMV)}</div>
            <p className="text-[11px] text-[#6E6E6A]">{orders.length} total orders</p>
          </div>

          <div
            onClick={() => setActiveTab('orders')}
            className="cursor-pointer bg-white p-5 rounded-xl border border-[#E5E5E0] hover:border-[#15332B] transition-colors space-y-1"
          >
            <span className="text-xs font-medium text-[#6E6E6A]">Pending COD Collection</span>
            <div className="text-2xl font-semibold text-amber-700">{pendingCodOrders.length}</div>
            <p className="text-[11px] text-[#6E6E6A]">Cash on Delivery orders active</p>
          </div>

          <div
            onClick={() => setActiveTab('products')}
            className="cursor-pointer bg-white p-5 rounded-xl border border-[#E5E5E0] hover:border-[#15332B] transition-colors space-y-1"
          >
            <span className="text-xs font-medium text-[#6E6E6A]">Live Catalog SKUs</span>
            <div className="text-2xl font-semibold text-[#15332B]">{products.length}</div>
            <p className="text-[11px] text-[#6E6E6A]">{salajeetCount} Salajeet • {pendingProducts.length} pending</p>
          </div>

          <div
            onClick={() => setActiveTab('users')}
            className="cursor-pointer bg-white p-5 rounded-xl border border-[#E5E5E0] hover:border-[#15332B] transition-colors space-y-1"
          >
            <span className="text-xs font-medium text-[#6E6E6A]">Registered Accounts</span>
            <div className="text-2xl font-semibold text-[#141413]">{usersList.length}</div>
            <p className="text-[11px] text-[#6E6E6A]">{wholesaleLeads.length} B2B wholesale inquiries</p>
          </div>
        </div>

        {/* Navigation Tabs */}
        <div className="bg-white rounded-xl border border-[#E5E5E0] px-4 pt-2 overflow-x-auto">
          <div className="flex gap-6 text-xs font-medium whitespace-nowrap">
            {[
              { id: 'overview', label: 'Overview' },
              { id: 'products', label: `Products (${products.length})` },
              { id: 'orders', label: `COD Orders (${orders.length})` },
              { id: 'users', label: `Users (${usersList.length})` },
              { id: 'wholesale', label: `Wholesale (${wholesaleLeads.length})` }
            ].map((tab) => (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id as any)}
                className={`pb-3 border-b-2 transition-colors ${
                  activeTab === tab.id
                    ? 'border-[#15332B] text-[#141413] font-semibold'
                    : 'border-transparent text-[#6E6E6A] hover:text-[#141413]'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        {/* OVERVIEW TAB */}
        {activeTab === 'overview' && (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Recent COD Orders */}
            <div className="bg-white rounded-2xl border border-[#E5E5E0] p-5 space-y-4">
              <div className="flex items-center justify-between border-b border-[#E5E5E0] pb-3">
                <div className="flex items-center gap-2">
                  <ShoppingBag className="w-4 h-4 text-[#15332B]" />
                  <h3 className="text-sm font-semibold text-[#141413]">
                    Recent Cash on Delivery Orders ({orders.length})
                  </h3>
                </div>
                <button
                  onClick={() => setActiveTab('orders')}
                  className="text-xs font-medium text-[#15332B] hover:underline"
                >
                  Manage all orders
                </button>
              </div>

              <div className="space-y-3">
                {orders.slice(0, 5).map((o) => (
                  <div
                    key={o.id}
                    className="p-4 rounded-xl bg-[#FAFAFA] border border-[#E5E5E0] flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                  >
                    <div className="space-y-0.5">
                      <div className="flex items-center gap-2">
                        <span className="font-mono font-semibold text-sm text-[#141413]">{o.orderNumber}</span>
                        <StatusBadge status={o.status} />
                      </div>
                      <p className="text-xs text-[#6E6E6A]">
                        {o.buyerName} • {o.shippingAddress?.city}, {o.shippingAddress?.provinceState}
                      </p>
                      <p className="text-[11px] font-mono text-[#15332B] font-semibold">
                        COD: {formatPrice(o.totalAmountPKR)} ({o.paymentStatus})
                      </p>
                    </div>
                    <button
                      onClick={() => setActiveTab('orders')}
                      className="px-3 py-1.5 bg-white border border-[#E5E5E0] hover:bg-[#F4F4F2] text-xs font-medium rounded-lg shrink-0"
                    >
                      Dispatch / Update
                    </button>
                  </div>
                ))}
              </div>
            </div>

            {/* Catalog Highlights */}
            <div className="bg-white rounded-2xl border border-[#E5E5E0] p-5 space-y-4">
              <div className="flex items-center justify-between border-b border-[#E5E5E0] pb-3">
                <div className="flex items-center gap-2">
                  <Package className="w-4 h-4 text-[#15332B]" />
                  <h3 className="text-sm font-semibold text-[#141413]">
                    Salajeet &amp; Dry Fruits Catalog ({products.length})
                  </h3>
                </div>
                <button
                  onClick={() => setActiveTab('products')}
                  className="text-xs font-medium text-[#15332B] hover:underline"
                >
                  Manage catalog
                </button>
              </div>

              <div className="space-y-3">
                {products.slice(0, 5).map((p) => (
                  <div
                    key={p.id}
                    className="p-3.5 rounded-xl bg-[#FAFAFA] border border-[#E5E5E0] flex items-center justify-between gap-3"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <img
                        src={p.mainImage}
                        alt={p.name}
                        className="w-11 h-11 rounded-lg object-cover border border-[#E5E5E0] shrink-0"
                      />
                      <div className="min-w-0">
                        <p className="font-semibold text-sm text-[#141413] truncate">{p.name}</p>
                        <p className="text-xs text-[#6E6E6A]">
                          {p.category.replace(/_/g, ' ')} • Stock: {p.stockQuantity} • {formatPrice(p.pricePKR)}
                        </p>
                      </div>
                    </div>
                    <StatusBadge status={p.status} />
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* PRODUCTS TAB */}
        {activeTab === 'products' && (
          <div className="bg-white rounded-2xl border border-[#E5E5E0] p-5 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <h3 className="text-sm font-semibold text-[#141413]">
                Product Catalog Management
              </h3>
              <div className="flex items-center gap-2">
                <div className="relative">
                  <input
                    type="text"
                    value={searchFilter}
                    onChange={(e) => setSearchFilter(e.target.value)}
                    placeholder="Search Salajeet, Apricots..."
                    className="px-3 py-1.5 pl-8 text-xs bg-[#FAFAFA] border border-[#E5E5E0] rounded-lg focus:outline-none focus:border-[#15332B]"
                  />
                  <Search className="w-3.5 h-3.5 text-[#6E6E6A] absolute left-2.5 top-2" />
                </div>
                <button
                  onClick={() => setAddProductOpen(true)}
                  className="px-3 py-1.5 bg-[#15332B] text-white text-xs font-medium rounded-lg inline-flex items-center gap-1"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Add SKU</span>
                </button>
              </div>
            </div>

            <div className="overflow-x-auto border border-[#E5E5E0] rounded-xl">
              <table className="w-full text-xs text-left">
                <thead className="bg-[#FAFAFA] text-[#6E6E6A] font-medium border-b border-[#E5E5E0]">
                  <tr>
                    <th className="p-3.5">Product</th>
                    <th className="p-3.5">Category</th>
                    <th className="p-3.5">Origin</th>
                    <th className="p-3.5">Stock</th>
                    <th className="p-3.5">Price</th>
                    <th className="p-3.5">Status</th>
                    <th className="p-3.5 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E5E5E0]">
                  {products
                    .filter(
                      (p) =>
                        p.name.toLowerCase().includes(searchFilter.toLowerCase()) ||
                        p.category.toLowerCase().includes(searchFilter.toLowerCase())
                    )
                    .map((p) => (
                      <tr key={p.id} className="hover:bg-[#FAFAFA]">
                        <td className="p-3.5">
                          <div className="flex items-center gap-3">
                            <img
                              src={p.mainImage}
                              alt={p.name}
                              className="w-10 h-10 rounded-lg object-cover border border-[#E5E5E0] shrink-0"
                            />
                            <div>
                              <div className="font-semibold text-[#141413]">{p.name}</div>
                              <div className="text-[11px] font-mono text-[#6E6E6A]">{p.sku}</div>
                            </div>
                          </div>
                        </td>
                        <td className="p-3.5 text-[#141413]">{p.category.replace(/_/g, ' ')}</td>
                        <td className="p-3.5 text-[#6E6E6A]">{p.valley}</td>
                        <td className="p-3.5 font-mono tabular-nums">{p.stockQuantity}</td>
                        <td className="p-3.5 font-mono font-semibold text-[#141413] tabular-nums">
                          {formatPrice(p.pricePKR)}
                        </td>
                        <td className="p-3.5">
                          <StatusBadge status={p.status} />
                        </td>
                        <td className="p-3.5 text-right space-x-1.5 whitespace-nowrap">
                          {p.status !== 'APPROVED' ? (
                            <>
                              <button
                                onClick={() => setProductStatus(p.id, 'APPROVED')}
                                className="px-2.5 py-1.5 rounded-lg bg-[#15332B] text-white font-medium text-[11px] hover:bg-[#0F241E]"
                              >
                                Publish
                              </button>
                              <button
                                onClick={() => setRejectModal({ id: p.id, name: p.name })}
                                className="px-2.5 py-1.5 rounded-lg bg-white border border-[#E5E5E0] text-rose-700 font-medium text-[11px] hover:bg-rose-50"
                              >
                                Reject
                              </button>
                            </>
                          ) : (
                            <button
                              onClick={() => setProductStatus(p.id, 'SUSPENDED', 'Paused by Admin')}
                              className="px-2.5 py-1.5 rounded-lg bg-white border border-[#E5E5E0] text-[#6E6E6A] hover:text-[#141413] font-medium text-[11px]"
                            >
                              Unpublish
                            </button>
                          )}
                          <button
                            onClick={() => deleteProduct(p.id)}
                            className="p-1.5 text-[#6E6E6A] hover:text-rose-700 inline-flex align-middle"
                            title="Delete listing"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </td>
                      </tr>
                    ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* ORDERS TAB */}
        {activeTab === 'orders' && (
          <div className="bg-white rounded-2xl border border-[#E5E5E0] p-5 space-y-4">
            <h3 className="text-sm font-semibold text-[#141413]">
              Buyer Orders, Cash on Delivery Reconciliation &amp; TCS Tracking
            </h3>
            <div className="overflow-x-auto border border-[#E5E5E0] rounded-xl">
              <table className="w-full text-xs text-left">
                <thead className="bg-[#FAFAFA] text-[#6E6E6A] font-medium border-b border-[#E5E5E0]">
                  <tr>
                    <th className="p-3.5">Order #</th>
                    <th className="p-3.5">Buyer &amp; Daraz Delivery Details</th>
                    <th className="p-3.5">Payment (COD)</th>
                    <th className="p-3.5">TCS Tracking ID</th>
                    <th className="p-3.5">Total</th>
                    <th className="p-3.5">Status</th>
                    <th className="p-3.5 text-right">Update Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E5E5E0]">
                  {orders.map((o) => {
                    const shipment = o.shipments?.[0];
                    const trk = shipment?.trackingNumber || '';
                    return (
                      <tr key={o.id} className="hover:bg-[#FAFAFA]">
                        <td className="p-3.5 font-mono font-semibold text-[#141413] align-top">
                          <div>{o.orderNumber}</div>
                          <div className="text-[10px] font-normal text-[#6E6E6A] mt-0.5">
                            {o.items.length} item(s)
                          </div>
                        </td>
                        <td className="p-3.5 align-top max-w-xs">
                          <div className="font-semibold text-[#141413]">
                            {o.shippingAddress?.fullName || o.buyerName}{' '}
                            {o.shippingAddress?.deliveryLabel && (
                              <span className="ml-1 px-1.5 py-0.5 bg-[#F4F4F2] border border-[#E5E5E0] rounded text-[10px] font-mono">
                                {o.shippingAddress.deliveryLabel}
                              </span>
                            )}
                          </div>
                          <div className="text-[11px] font-mono text-[#15332B]">
                            {o.shippingAddress?.phone || o.buyerPhone}
                          </div>
                          <div className="text-[11px] text-[#6E6E6A] mt-0.5">
                            {o.shippingAddress?.addressLine1}
                            {o.shippingAddress?.area ? `, ${o.shippingAddress.area}` : ''}, {o.shippingAddress?.city} ({o.shippingAddress?.provinceState})
                          </div>
                        </td>
                        <td className="p-3.5 space-y-1 align-top">
                          <div className="font-medium text-[#141413] inline-flex items-center gap-1">
                            <Banknote className="w-3.5 h-3.5 text-[#15332B]" />
                            <span>Cash on Delivery</span>
                          </div>
                          <div>
                            <StatusBadge status={o.paymentStatus} />
                          </div>
                          {o.paymentStatus === 'PENDING' && o.status !== 'CANCELLED' && (
                            <button
                              onClick={() => verifyOrderPayment(o.id, { paymentStatus: 'PAID' })}
                              className="mt-1 px-2 py-1 bg-[#15332B] text-white rounded text-[10px] font-medium hover:bg-[#0F241E]"
                            >
                              Mark COD Collected
                            </button>
                          )}
                        </td>
                        <td className="p-3.5 space-y-1.5 align-top">
                          {trk ? (
                            <div className="font-mono font-semibold text-[#15332B]">{trk}</div>
                          ) : (
                            <span className="text-[#6E6E6A] italic">Not assigned</span>
                          )}
                          <div>
                            <button
                              onClick={() =>
                                setTrackingModal({
                                  orderId: o.id,
                                  orderNumber: o.orderNumber,
                                  trackingNumber: trk,
                                  carrierName: shipment?.carrierName || 'TCS Express Pakistan'
                                })
                              }
                              className="px-2.5 py-1 bg-white border border-[#E5E5E0] hover:bg-[#F4F4F2] text-[#141413] rounded text-[11px] font-medium inline-flex items-center gap-1"
                            >
                              <Truck className="w-3 h-3" />
                              <span>{trk ? 'Edit TCS ID' : 'Assign TCS ID'}</span>
                            </button>
                          </div>
                        </td>
                        <td className="p-3.5 font-mono font-semibold text-[#141413] tabular-nums align-top">
                          {formatPrice(o.totalAmountPKR)}
                        </td>
                        <td className="p-3.5 align-top">
                          <StatusBadge status={o.status} />
                        </td>
                        <td className="p-3.5 text-right align-top">
                          <select
                            value={o.status}
                            onChange={(e) => updateOrderStatus(o.id, e.target.value as Order['status'])}
                            className="px-2.5 py-1.5 bg-[#FAFAFA] border border-[#E5E5E0] rounded-lg text-xs text-[#141413]"
                          >
                            <option value="CONFIRMED">Confirmed</option>
                            <option value="PROCESSING">Processing</option>
                            <option value="SHIPPED">Shipped</option>
                            <option value="IN_TRANSIT">In Transit</option>
                            <option value="OUT_FOR_DELIVERY">Out for Delivery</option>
                            <option value="DELIVERED">Delivered</option>
                            <option value="CANCELLED">Cancelled</option>
                          </select>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* USERS TAB */}
        {activeTab === 'users' && (
          <div className="bg-white rounded-2xl border border-[#E5E5E0] p-5 space-y-4">
            <h3 className="text-sm font-semibold text-[#141413]">Registered Accounts</h3>
            <div className="overflow-x-auto border border-[#E5E5E0] rounded-xl">
              <table className="w-full text-xs text-left">
                <thead className="bg-[#FAFAFA] text-[#6E6E6A] font-medium border-b border-[#E5E5E0]">
                  <tr>
                    <th className="p-3.5">User</th>
                    <th className="p-3.5">Role</th>
                    <th className="p-3.5">Status</th>
                    <th className="p-3.5 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E5E5E0]">
                  {usersList.map((u) => (
                    <tr key={u.id} className="hover:bg-[#FAFAFA]">
                      <td className="p-3.5">
                        <div className="font-medium text-[#141413]">{u.name}</div>
                        <div className="text-[11px] text-[#6E6E6A]">{u.email}</div>
                      </td>
                      <td className="p-3.5 font-mono text-[11px]">{u.role}</td>
                      <td className="p-3.5">
                        <StatusBadge status={u.isSuspended ? 'SUSPENDED' : 'ACTIVE'} />
                      </td>
                      <td className="p-3.5 text-right">
                        {u.role !== 'SUPER_ADMIN' && (
                          <button
                            onClick={() => handleToggleUserSuspend(u)}
                            className="px-3 py-1.5 rounded-lg border border-[#E5E5E0] text-xs font-medium hover:bg-[#F4F4F2] inline-flex items-center gap-1"
                          >
                            {u.isSuspended ? (
                              <>
                                <RotateCcw className="w-3 h-3" />
                                <span>Activate</span>
                              </>
                            ) : (
                              <>
                                <Ban className="w-3 h-3 text-rose-600" />
                                <span>Suspend</span>
                              </>
                            )}
                          </button>
                        )}
                      </td>
                    </tr>
                  ))}
                  {usersList.length === 0 && (
                    <tr>
                      <td colSpan={4} className="p-6 text-center text-[#6E6E6A]">
                        Sign in as Super Admin to inspect user accounts.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* WHOLESALE TAB */}
        {activeTab === 'wholesale' && (
          <div className="bg-white rounded-2xl border border-[#E5E5E0] p-5 space-y-4">
            <h3 className="text-sm font-semibold text-[#141413]">B2B Wholesale Inquiries</h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {wholesaleLeads.map((lead) => (
                <div key={lead.id} className="p-4 rounded-xl border border-[#E5E5E0] bg-[#FAFAFA] space-y-2 text-xs">
                  <div className="flex items-start justify-between">
                    <div>
                      <h4 className="font-semibold text-[#141413] text-sm">{lead.companyName}</h4>
                      <p className="text-[#6E6E6A]">
                        {lead.contactPerson} • {lead.country}
                      </p>
                    </div>
                    <StatusBadge status={lead.status} />
                  </div>
                  <p className="text-[#141413]">
                    <strong>Volume:</strong> {lead.estimatedVolume}
                  </p>
                  <p className="text-[#6E6E6A]">{lead.customRequirements}</p>
                  <div className="pt-2 flex justify-end">
                    <button
                      onClick={() => showToast(`Quote sent to ${lead.email}`)}
                      className="px-3 py-1.5 bg-[#15332B] text-white font-medium rounded-lg text-xs"
                    >
                      Send Proforma Quote
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Add Product Modal */}
        {addProductOpen && (
          <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4">
            <form
              onSubmit={handleCreateProduct}
              className="bg-white rounded-2xl max-w-lg w-full p-6 border border-[#E5E5E0] space-y-4 max-h-[90vh] overflow-y-auto"
            >
              <div className="flex items-center justify-between border-b border-[#E5E5E0] pb-3">
                <h3 className="text-base font-semibold text-[#141413]">Add New Catalog Product</h3>
                <button
                  type="button"
                  onClick={() => setAddProductOpen(false)}
                  className="text-[#6E6E6A] hover:text-[#141413]"
                >
                  <XCircle className="w-5 h-5" />
                </button>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                <div className="sm:col-span-2">
                  <label className="font-medium text-[#6E6E6A] block mb-1">Product Name *</label>
                  <input
                    type="text"
                    required
                    value={newProd.name}
                    onChange={(e) => setNewProd({ ...newProd, name: e.target.value })}
                    placeholder="e.g. Gilgit High-Altitude Pure Salajeet Resin (50g)"
                    className="w-full px-3 py-2 bg-[#FAFAFA] border border-[#E5E5E0] rounded-lg text-[#141413]"
                  />
                </div>

                <div>
                  <label className="font-medium text-[#6E6E6A] block mb-1">Category *</label>
                  <select
                    value={newProd.category}
                    onChange={(e) => setNewProd({ ...newProd, category: e.target.value as ProductCategory })}
                    className="w-full px-3 py-2 bg-[#FAFAFA] border border-[#E5E5E0] rounded-lg text-[#141413]"
                  >
                    <option value="SALAJEET">Salajeet</option>
                    <option value="MOUNTAIN_FOODS">Dry Fruits &amp; Honey</option>
                    <option value="NATURAL_WELLNESS">Natural Wellness</option>
                    <option value="SEASONAL_SPECIALS">Seasonal Specials</option>
                  </select>
                </div>

                <div>
                  <label className="font-medium text-[#6E6E6A] block mb-1">Price (PKR) *</label>
                  <input
                    type="number"
                    required
                    min={100}
                    value={newProd.pricePKR}
                    onChange={(e) => setNewProd({ ...newProd, pricePKR: e.target.value })}
                    className="w-full px-3 py-2 bg-[#FAFAFA] border border-[#E5E5E0] rounded-lg text-[#141413]"
                  />
                </div>

                <div>
                  <label className="font-medium text-[#6E6E6A] block mb-1">Compare At Price (PKR)</label>
                  <input
                    type="number"
                    value={newProd.compareAtPricePKR}
                    onChange={(e) => setNewProd({ ...newProd, compareAtPricePKR: e.target.value })}
                    className="w-full px-3 py-2 bg-[#FAFAFA] border border-[#E5E5E0] rounded-lg text-[#141413]"
                  />
                </div>

                <div>
                  <label className="font-medium text-[#6E6E6A] block mb-1">Stock Quantity *</label>
                  <input
                    type="number"
                    required
                    min={1}
                    value={newProd.stockQuantity}
                    onChange={(e) => setNewProd({ ...newProd, stockQuantity: e.target.value })}
                    className="w-full px-3 py-2 bg-[#FAFAFA] border border-[#E5E5E0] rounded-lg text-[#141413]"
                  />
                </div>

                <div>
                  <label className="font-medium text-[#6E6E6A] block mb-1">Weight (grams)</label>
                  <input
                    type="number"
                    value={newProd.weightGrams}
                    onChange={(e) => setNewProd({ ...newProd, weightGrams: e.target.value })}
                    className="w-full px-3 py-2 bg-[#FAFAFA] border border-[#E5E5E0] rounded-lg text-[#141413]"
                  />
                </div>

                <div>
                  <label className="font-medium text-[#6E6E6A] block mb-1">Origin Valley *</label>
                  <input
                    type="text"
                    required
                    value={newProd.valley}
                    onChange={(e) => setNewProd({ ...newProd, valley: e.target.value })}
                    className="w-full px-3 py-2 bg-[#FAFAFA] border border-[#E5E5E0] rounded-lg text-[#141413]"
                  />
                </div>

                <div className="sm:col-span-2">
                  <label className="font-medium text-[#6E6E6A] block mb-1">Product Image</label>
                  <select
                    value={newProd.mainImage}
                    onChange={(e) => setNewProd({ ...newProd, mainImage: e.target.value })}
                    className="w-full px-3 py-2 bg-[#FAFAFA] border border-[#E5E5E0] rounded-lg text-[#141413]"
                  >
                    {IMAGE_PRESETS.map((img) => (
                      <option key={img.url} value={img.url}>
                        {img.label}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="sm:col-span-2">
                  <label className="font-medium text-[#6E6E6A] block mb-1">Description *</label>
                  <textarea
                    rows={3}
                    required
                    value={newProd.shortDescription}
                    onChange={(e) => setNewProd({ ...newProd, shortDescription: e.target.value })}
                    placeholder="Key purity details, harvest altitude, and benefits..."
                    className="w-full px-3 py-2 bg-[#FAFAFA] border border-[#E5E5E0] rounded-lg text-[#141413]"
                  />
                </div>
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setAddProductOpen(false)}
                  className="px-4 py-2 bg-[#F4F4F2] text-[#141413] text-xs font-medium rounded-lg"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 bg-[#15332B] text-white text-xs font-medium rounded-lg hover:bg-[#0F241E]"
                >
                  Publish Product
                </button>
              </div>
            </form>
          </div>
        )}

        {/* Reject Reason Modal */}
        {rejectModal && (
          <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4">
            <form
              onSubmit={confirmReject}
              className="bg-white rounded-2xl max-w-md w-full p-6 border border-[#E5E5E0] space-y-4"
            >
              <div className="flex items-center justify-between border-b border-[#E5E5E0] pb-3">
                <h3 className="text-base font-semibold text-[#141413]">Reject Product</h3>
                <button
                  type="button"
                  onClick={() => setRejectModal(null)}
                  className="text-[#6E6E6A] hover:text-[#141413]"
                >
                  <XCircle className="w-5 h-5" />
                </button>
              </div>
              <p className="text-xs text-[#6E6E6A]">
                Provide a brief reason for rejecting <strong>{rejectModal.name}</strong>:
              </p>
              <textarea
                rows={3}
                required
                value={rejectReason}
                onChange={(e) => setRejectReason(e.target.value)}
                placeholder="Reason for rejection or requested updates..."
                className="w-full px-3 py-2 bg-[#FAFAFA] border border-[#E5E5E0] rounded-lg text-sm"
              />
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setRejectModal(null)}
                  className="px-4 py-2 bg-[#F4F4F2] text-[#141413] text-xs font-medium rounded-lg"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 bg-rose-600 text-white text-xs font-medium rounded-lg hover:bg-rose-700"
                >
                  Confirm Reject
                </button>
              </div>
            </form>
          </div>
        )}

        {/* Admin Add/Edit TCS Tracking ID Modal */}
        {trackingModal && (
          <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4">
            <form
              onSubmit={async (e) => {
                e.preventDefault();
                try {
                  await updateOrderTracking(trackingModal.orderId, {
                    trackingNumber: trackingModal.trackingNumber,
                    carrierName: trackingModal.carrierName
                  });
                  setTrackingModal(null);
                } catch (err: any) {
                  showToast(err.message || 'Could not update TCS ID');
                }
              }}
              className="bg-white rounded-2xl max-w-md w-full p-6 border border-[#E5E5E0] space-y-4"
            >
              <div className="flex items-center justify-between border-b border-[#E5E5E0] pb-3">
                <h3 className="text-base font-semibold text-[#141413]">
                  Assign TCS Tracking ID — #{trackingModal.orderNumber}
                </h3>
                <button
                  type="button"
                  onClick={() => setTrackingModal(null)}
                  className="text-[#6E6E6A] hover:text-[#141413]"
                >
                  <XCircle className="w-5 h-5" />
                </button>
              </div>
              <div className="space-y-3 text-xs">
                <div>
                  <label className="font-medium text-[#6E6E6A] block mb-1">Courier Carrier</label>
                  <select
                    value={trackingModal.carrierName}
                    onChange={(e) => setTrackingModal({ ...trackingModal, carrierName: e.target.value })}
                    className="w-full px-3 py-2 bg-[#FAFAFA] border border-[#E5E5E0] rounded-lg text-[#141413]"
                  >
                    <option value="TCS Express Pakistan">TCS Express Pakistan</option>
                    <option value="TCS Overnight Air">TCS Overnight Air</option>
                    <option value="TCS Overland">TCS Overland</option>
                    <option value="Leopards Courier">Leopards Courier</option>
                  </select>
                </div>
                <div>
                  <label className="font-medium text-[#6E6E6A] block mb-1">
                    TCS Tracking / Waybill Number *
                  </label>
                  <input
                    type="text"
                    required
                    value={trackingModal.trackingNumber}
                    onChange={(e) => setTrackingModal({ ...trackingModal, trackingNumber: e.target.value })}
                    placeholder="Enter consignment ID from TCS (e.g. 779123456789)"
                    className="w-full px-3 py-2 bg-[#FAFAFA] border border-[#E5E5E0] rounded-lg font-mono text-[#141413]"
                  />
                </div>
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setTrackingModal(null)}
                  className="px-4 py-2 bg-[#F4F4F2] text-[#141413] text-xs font-medium rounded-lg"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 bg-[#15332B] text-white text-xs font-medium rounded-lg hover:bg-[#0F241E]"
                >
                  Save Tracking ID
                </button>
              </div>
            </form>
          </div>
        )}
      </div>
    </div>
  );
};
