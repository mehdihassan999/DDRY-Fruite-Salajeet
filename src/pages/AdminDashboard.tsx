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
  Banknote,
  Pencil,
  Upload,
  ImagePlus,
  Link as LinkIcon,
  Star,
  X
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

const compressImageFile = (file: File): Promise<string> =>
  new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Could not read image file'));
    reader.onload = () => {
      const result = typeof reader.result === 'string' ? reader.result : '';
      if (!result) {
        reject(new Error('Empty image data'));
        return;
      }
      const img = new Image();
      img.onerror = () => resolve(result);
      img.onload = () => {
        try {
          const maxDim = 960;
          let { width, height } = img;
          if (width > maxDim || height > maxDim) {
            if (width >= height) {
              height = Math.round((height * maxDim) / width);
              width = maxDim;
            } else {
              width = Math.round((width * maxDim) / height);
              height = maxDim;
            }
          }
          const canvas = document.createElement('canvas');
          canvas.width = width;
          canvas.height = height;
          const ctx = canvas.getContext('2d');
          if (!ctx) {
            resolve(result);
            return;
          }
          ctx.drawImage(img, 0, 0, width, height);
          const compressed = canvas.toDataURL('image/jpeg', 0.84);
          resolve(compressed);
        } catch {
          resolve(result);
        }
      };
      img.src = result;
    };
    reader.readAsDataURL(file);
  });

const createEmptyProductForm = () => ({
  name: '',
  category: 'SALAJEET' as ProductCategory,
  pricePKR: '3500',
  compareAtPricePKR: '4200',
  stockQuantity: '50',
  weightGrams: '30',
  valley: 'Upper Hunza (Gojal)',
  district: 'Hunza',
  grade: 'Imperial Reserve',
  shortDescription: '',
  longDescription: '',
  mainImage: IMAGE_PRESETS[0].url,
  galleryImages: [IMAGE_PRESETS[0].url] as string[],
  isFeatured: true
});

export const AdminDashboard: React.FC<AdminDashboardProps> = ({ navigate }) => {
  const {
    authToken,
    products,
    addProduct,
    updateProduct,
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
  const [orderSearchFilter, setOrderSearchFilter] = useState('');
  const [orderStatusFilter, setOrderStatusFilter] = useState<'ALL' | Order['status']>('ALL');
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

  const [productModalOpen, setProductModalOpen] = useState(false);
  const [editingProductId, setEditingProductId] = useState<string | null>(null);
  const [productForm, setProductForm] = useState(createEmptyProductForm);
  const [imageUrlInput, setImageUrlInput] = useState('');
  const [uploadingImages, setUploadingImages] = useState(false);
  const [savingProduct, setSavingProduct] = useState(false);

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

  const openCreateProductModal = () => {
    setEditingProductId(null);
    setProductForm(createEmptyProductForm());
    setImageUrlInput('');
    setProductModalOpen(true);
  };

  const openEditProductModal = (prod: Product) => {
    const imgs = Array.from(
      new Set([prod.mainImage, ...(prod.galleryImages || [])].filter(Boolean))
    );
    setEditingProductId(prod.id);
    setProductForm({
      name: prod.name,
      category: prod.category,
      pricePKR: String(prod.pricePKR),
      compareAtPricePKR: prod.compareAtPricePKR ? String(prod.compareAtPricePKR) : '',
      stockQuantity: String(prod.stockQuantity),
      weightGrams: prod.weightGrams ? String(prod.weightGrams) : '',
      valley: prod.valley || 'Hunza Valley',
      district: prod.district || 'Hunza',
      grade: prod.grade || 'Standard',
      shortDescription: prod.shortDescription || '',
      longDescription: prod.longDescription || prod.shortDescription || '',
      mainImage: prod.mainImage || imgs[0] || IMAGE_PRESETS[0].url,
      galleryImages: imgs.length > 0 ? imgs : [IMAGE_PRESETS[0].url],
      isFeatured: Boolean(prod.isFeatured)
    });
    setImageUrlInput('');
    setProductModalOpen(true);
  };

  const handleImageFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;
    setUploadingImages(true);
    try {
      const uploaded: string[] = [];
      for (let i = 0; i < files.length; i++) {
        const file = files.item(i);
        if (!file || !file.type.startsWith('image/')) continue;
        const dataUrl = await compressImageFile(file);
        uploaded.push(dataUrl);
      }
      if (uploaded.length > 0) {
        setProductForm((prev) => {
          const nextGallery = Array.from(new Set([...prev.galleryImages, ...uploaded]));
          const nextMain = prev.mainImage || nextGallery[0];
          return {
            ...prev,
            mainImage: nextMain,
            galleryImages: nextGallery
          };
        });
        showToast(`${uploaded.length} product image(s) added.`);
      }
    } catch (err: any) {
      showToast(err.message || 'Could not process selected image(s)');
    } finally {
      setUploadingImages(false);
      e.target.value = '';
    }
  };

  const handleAddImageUrl = () => {
    const clean = imageUrlInput.trim();
    if (!clean) return;
    if (!clean.startsWith('http://') && !clean.startsWith('https://') && !clean.startsWith('/') && !clean.startsWith('data:image/')) {
      showToast('Enter a valid image URL (https://... or /...)');
      return;
    }
    setProductForm((prev) => {
      const nextGallery = Array.from(new Set([...prev.galleryImages, clean]));
      return {
        ...prev,
        mainImage: prev.mainImage || clean,
        galleryImages: nextGallery
      };
    });
    setImageUrlInput('');
  };

  const handleAddPresetImage = (url: string) => {
    setProductForm((prev) => {
      const nextGallery = Array.from(new Set([...prev.galleryImages, url]));
      return {
        ...prev,
        mainImage: prev.mainImage || url,
        galleryImages: nextGallery
      };
    });
  };

  const handleSetMainImage = (url: string) => {
    setProductForm((prev) => ({
      ...prev,
      mainImage: url,
      galleryImages: [url, ...prev.galleryImages.filter((g) => g !== url)]
    }));
  };

  const handleRemoveImage = (url: string) => {
    setProductForm((prev) => {
      const remaining = prev.galleryImages.filter((g) => g !== url);
      const nextMain = prev.mainImage === url ? remaining[0] || '' : prev.mainImage;
      return {
        ...prev,
        mainImage: nextMain,
        galleryImages: remaining
      };
    });
  };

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

  const handleSaveProduct = async (e: React.FormEvent) => {
    e.preventDefault();
    const validGallery = productForm.galleryImages.filter(Boolean);
    const mainImg = productForm.mainImage || validGallery[0] || IMAGE_PRESETS[0].url;
    const gallery = validGallery.length > 0 ? Array.from(new Set([mainImg, ...validGallery])) : [mainImg];

    setSavingProduct(true);
    try {
      const payload: Partial<Product> = {
        name: productForm.name.trim(),
        category: productForm.category,
        pricePKR: Number(productForm.pricePKR) || 1000,
        compareAtPricePKR: productForm.compareAtPricePKR ? Number(productForm.compareAtPricePKR) : undefined,
        stockQuantity: Math.max(0, Number(productForm.stockQuantity) || 0),
        weightGrams: productForm.weightGrams ? Number(productForm.weightGrams) : undefined,
        valley: productForm.valley.trim() || 'Hunza Valley',
        district: productForm.district.trim() || 'Hunza',
        grade: productForm.grade.trim() || 'Standard',
        shortDescription: productForm.shortDescription.trim(),
        longDescription: productForm.longDescription.trim() || productForm.shortDescription.trim(),
        mainImage: mainImg,
        galleryImages: gallery,
        isFeatured: productForm.isFeatured
      };

      if (editingProductId) {
        await updateProduct(editingProductId, payload);
      } else {
        await addProduct({ ...payload, status: 'APPROVED' });
      }
      setProductModalOpen(false);
      setEditingProductId(null);
      setProductForm(createEmptyProductForm());
    } catch (err: any) {
      showToast(err.message || 'Failed to save product');
    } finally {
      setSavingProduct(false);
    }
  };

  const filteredOrders = orders.filter((o) => {
    if (orderStatusFilter !== 'ALL' && o.status !== orderStatusFilter) return false;
    if (!orderSearchFilter.trim()) return true;
    const q = orderSearchFilter.toLowerCase();
    const trk = o.shipments?.[0]?.trackingNumber || '';
    return (
      o.orderNumber.toLowerCase().includes(q) ||
      (o.buyerName || '').toLowerCase().includes(q) ||
      (o.buyerPhone || '').toLowerCase().includes(q) ||
      (o.shippingAddress?.city || '').toLowerCase().includes(q) ||
      trk.toLowerCase().includes(q)
    );
  });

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
              onClick={openCreateProductModal}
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
                  onClick={openCreateProductModal}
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
                    .map((p) => {
                      const imgCount = Array.from(new Set([p.mainImage, ...(p.galleryImages || [])].filter(Boolean))).length;
                      return (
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
                                <div className="text-[11px] font-mono text-[#6E6E6A]">
                                  {p.sku} • {imgCount} photo{imgCount === 1 ? '' : 's'}
                                </div>
                              </div>
                            </div>
                          </td>
                          <td className="p-3.5 text-[#141413]">{p.category.replace(/_/g, ' ')}</td>
                          <td className="p-3.5 text-[#6E6E6A]">{p.valley}</td>
                          <td className="p-3.5 font-mono tabular-nums">
                            <span className={p.stockQuantity <= 0 ? 'text-rose-600 font-semibold' : p.stockQuantity <= 10 ? 'text-amber-700 font-semibold' : ''}>
                              {p.stockQuantity}
                            </span>
                          </td>
                          <td className="p-3.5 font-mono font-semibold text-[#141413] tabular-nums">
                            <div>{formatPrice(p.pricePKR)}</div>
                            {p.compareAtPricePKR && p.compareAtPricePKR > p.pricePKR && (
                              <div className="text-[10px] text-[#6E6E6A] line-through font-normal">
                                {formatPrice(p.compareAtPricePKR)}
                              </div>
                            )}
                          </td>
                          <td className="p-3.5">
                            <StatusBadge status={p.status} />
                          </td>
                          <td className="p-3.5 text-right space-x-1.5 whitespace-nowrap">
                            <button
                              onClick={() => openEditProductModal(p)}
                              className="px-2.5 py-1.5 rounded-lg bg-white border border-[#E5E5E0] text-[#141413] hover:bg-[#F4F4F2] font-medium text-[11px] inline-flex items-center gap-1 align-middle"
                              title="Edit product & images"
                            >
                              <Pencil className="w-3 h-3" />
                              <span>Edit</span>
                            </button>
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
                      );
                    })}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* ORDERS TAB */}
        {activeTab === 'orders' && (
          <div className="bg-white rounded-2xl border border-[#E5E5E0] p-5 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <h3 className="text-sm font-semibold text-[#141413]">
                Buyer Orders, Cash on Delivery Reconciliation &amp; TCS Tracking
              </h3>
              <div className="relative">
                <input
                  type="text"
                  value={orderSearchFilter}
                  onChange={(e) => setOrderSearchFilter(e.target.value)}
                  placeholder="Search order #, buyer, city, TCS..."
                  className="px-3 py-1.5 pl-8 text-xs bg-[#FAFAFA] border border-[#E5E5E0] rounded-lg focus:outline-none focus:border-[#15332B] w-full sm:w-64"
                />
                <Search className="w-3.5 h-3.5 text-[#6E6E6A] absolute left-2.5 top-2" />
              </div>
            </div>

            <div className="flex flex-wrap gap-1.5 text-[11px] font-medium">
              {[
                { id: 'ALL', label: `All (${orders.length})` },
                { id: 'CONFIRMED', label: 'Confirmed' },
                { id: 'PROCESSING', label: 'Processing' },
                { id: 'SHIPPED', label: 'Shipped' },
                { id: 'OUT_FOR_DELIVERY', label: 'Out for Delivery' },
                { id: 'DELIVERED', label: 'Delivered' },
                { id: 'CANCELLED', label: 'Cancelled' }
              ].map((st) => (
                <button
                  key={st.id}
                  onClick={() => setOrderStatusFilter(st.id as any)}
                  className={`px-2.5 py-1 rounded-lg border transition-colors ${
                    orderStatusFilter === st.id
                      ? 'bg-[#15332B] text-white border-[#15332B]'
                      : 'bg-[#FAFAFA] text-[#6E6E6A] border-[#E5E5E0] hover:text-[#141413]'
                  }`}
                >
                  {st.label}
                </button>
              ))}
            </div>

            <div className="overflow-x-auto border border-[#E5E5E0] rounded-xl">
              <table className="w-full text-xs text-left">
                <thead className="bg-[#FAFAFA] text-[#6E6E6A] font-medium border-b border-[#E5E5E0]">
                  <tr>
                    <th className="p-3.5">Order &amp; Items</th>
                    <th className="p-3.5">Buyer &amp; Delivery Details</th>
                    <th className="p-3.5">Payment (COD)</th>
                    <th className="p-3.5">TCS Tracking ID</th>
                    <th className="p-3.5">Total</th>
                    <th className="p-3.5">Status</th>
                    <th className="p-3.5 text-right">Update Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E5E5E0]">
                  {filteredOrders.map((o) => {
                    const shipment = o.shipments?.[0];
                    const trk = shipment?.trackingNumber || '';
                    return (
                      <tr key={o.id} className="hover:bg-[#FAFAFA]">
                        <td className="p-3.5 align-top max-w-[220px]">
                          <div className="font-mono font-semibold text-[#141413]">{o.orderNumber}</div>
                          <div className="text-[10px] text-[#6E6E6A] mt-0.5">
                            {new Date(o.createdAt).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' })} • {o.items.length} item(s)
                          </div>
                          <ul className="mt-1.5 space-y-0.5 text-[11px] text-[#141413]">
                            {o.items.map((it) => (
                              <li key={it.id} className="truncate">
                                <span className="font-mono text-[#15332B] font-semibold">{it.quantity}x</span> {it.productName}
                              </li>
                            ))}
                          </ul>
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
                  {filteredOrders.length === 0 && (
                    <tr>
                      <td colSpan={7} className="p-8 text-center text-[#6E6E6A]">
                        No orders match the current filter.
                      </td>
                    </tr>
                  )}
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

        {/* Add / Edit Product Modal with Image Uploader & Gallery Manager */}
        {productModalOpen && (
          <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4">
            <form
              onSubmit={handleSaveProduct}
              className="bg-white rounded-2xl max-w-2xl w-full p-6 border border-[#E5E5E0] space-y-5 max-h-[92vh] overflow-y-auto shadow-xl"
            >
              <div className="flex items-center justify-between border-b border-[#E5E5E0] pb-3">
                <div>
                  <h3 className="text-base font-semibold text-[#141413]">
                    {editingProductId ? 'Edit Product & Gallery' : 'Add New Catalog Product'}
                  </h3>
                  <p className="text-[11px] text-[#6E6E6A]">
                    Upload product photos from your device, paste image URLs, and manage pricing &amp; stock.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setProductModalOpen(false);
                    setEditingProductId(null);
                  }}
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
                    value={productForm.name}
                    onChange={(e) => setProductForm({ ...productForm, name: e.target.value })}
                    placeholder="e.g. Gilgit High-Altitude Pure Salajeet Resin (50g)"
                    className="w-full px-3 py-2 bg-[#FAFAFA] border border-[#E5E5E0] rounded-lg text-[#141413] focus:outline-none focus:border-[#15332B]"
                  />
                </div>

                <div>
                  <label className="font-medium text-[#6E6E6A] block mb-1">Category *</label>
                  <select
                    value={productForm.category}
                    onChange={(e) => setProductForm({ ...productForm, category: e.target.value as ProductCategory })}
                    className="w-full px-3 py-2 bg-[#FAFAFA] border border-[#E5E5E0] rounded-lg text-[#141413]"
                  >
                    <option value="SALAJEET">Salajeet</option>
                    <option value="MOUNTAIN_FOODS">Dry Fruits &amp; Honey</option>
                    <option value="NATURAL_WELLNESS">Natural Wellness</option>
                    <option value="SEASONAL_SPECIALS">Seasonal Specials</option>
                  </select>
                </div>

                <div>
                  <label className="font-medium text-[#6E6E6A] block mb-1">Grade / Harvest Quality</label>
                  <input
                    type="text"
                    value={productForm.grade}
                    onChange={(e) => setProductForm({ ...productForm, grade: e.target.value })}
                    placeholder="e.g. Imperial Reserve / Sun-Dried Grade A"
                    className="w-full px-3 py-2 bg-[#FAFAFA] border border-[#E5E5E0] rounded-lg text-[#141413]"
                  />
                </div>

                <div>
                  <label className="font-medium text-[#6E6E6A] block mb-1">Sale Price (PKR) *</label>
                  <input
                    type="number"
                    required
                    min={100}
                    value={productForm.pricePKR}
                    onChange={(e) => setProductForm({ ...productForm, pricePKR: e.target.value })}
                    className="w-full px-3 py-2 bg-[#FAFAFA] border border-[#E5E5E0] rounded-lg text-[#141413] font-mono"
                  />
                </div>

                <div>
                  <label className="font-medium text-[#6E6E6A] block mb-1">
                    Original / Compare Price (PKR)
                  </label>
                  <input
                    type="number"
                    value={productForm.compareAtPricePKR}
                    onChange={(e) => setProductForm({ ...productForm, compareAtPricePKR: e.target.value })}
                    placeholder="Optional (for % OFF badge)"
                    className="w-full px-3 py-2 bg-[#FAFAFA] border border-[#E5E5E0] rounded-lg text-[#141413] font-mono"
                  />
                </div>

                <div>
                  <label className="font-medium text-[#6E6E6A] block mb-1">Stock Quantity *</label>
                  <input
                    type="number"
                    required
                    min={0}
                    value={productForm.stockQuantity}
                    onChange={(e) => setProductForm({ ...productForm, stockQuantity: e.target.value })}
                    className="w-full px-3 py-2 bg-[#FAFAFA] border border-[#E5E5E0] rounded-lg text-[#141413] font-mono"
                  />
                </div>

                <div>
                  <label className="font-medium text-[#6E6E6A] block mb-1">Net Weight (grams)</label>
                  <input
                    type="number"
                    value={productForm.weightGrams}
                    onChange={(e) => setProductForm({ ...productForm, weightGrams: e.target.value })}
                    className="w-full px-3 py-2 bg-[#FAFAFA] border border-[#E5E5E0] rounded-lg text-[#141413] font-mono"
                  />
                </div>

                <div>
                  <label className="font-medium text-[#6E6E6A] block mb-1">Origin Valley *</label>
                  <input
                    type="text"
                    required
                    value={productForm.valley}
                    onChange={(e) => setProductForm({ ...productForm, valley: e.target.value })}
                    className="w-full px-3 py-2 bg-[#FAFAFA] border border-[#E5E5E0] rounded-lg text-[#141413]"
                  />
                </div>

                <div>
                  <label className="font-medium text-[#6E6E6A] block mb-1">District *</label>
                  <input
                    type="text"
                    required
                    value={productForm.district}
                    onChange={(e) => setProductForm({ ...productForm, district: e.target.value })}
                    className="w-full px-3 py-2 bg-[#FAFAFA] border border-[#E5E5E0] rounded-lg text-[#141413]"
                  />
                </div>

                {/* Product Images Uploader & Gallery Manager */}
                <div className="sm:col-span-2 bg-[#FAFAFA] border border-[#E5E5E0] rounded-xl p-4 space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <span className="font-semibold text-[#141413] flex items-center gap-1.5">
                        <ImagePlus className="w-4 h-4 text-[#15332B]" />
                        <span>Product Photos ({productForm.galleryImages.length})</span>
                      </span>
                      <p className="text-[11px] text-[#6E6E6A]">
                        Upload images from your computer/phone, paste image URLs, or pick a preset. Click star to set Main cover.
                      </p>
                    </div>

                    <label className="cursor-pointer px-3 py-1.5 bg-[#15332B] hover:bg-[#0F241E] text-white font-medium rounded-lg inline-flex items-center gap-1.5 transition-colors">
                      <Upload className="w-3.5 h-3.5" />
                      <span>{uploadingImages ? 'Processing...' : 'Upload Photo(s)'}</span>
                      <input
                        type="file"
                        accept="image/*"
                        multiple
                        onChange={handleImageFileUpload}
                        className="hidden"
                      />
                    </label>
                  </div>

                  {/* Paste External Image URL */}
                  <div className="flex gap-2">
                    <div className="relative flex-1">
                      <LinkIcon className="w-3.5 h-3.5 text-[#6E6E6A] absolute left-3 top-1/2 -translate-y-1/2" />
                      <input
                        type="text"
                        value={imageUrlInput}
                        onChange={(e) => setImageUrlInput(e.target.value)}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') {
                            e.preventDefault();
                            handleAddImageUrl();
                          }
                        }}
                        placeholder="Or paste an image URL (https://...)"
                        className="w-full pl-8 pr-3 py-1.5 bg-white border border-[#E5E5E0] rounded-lg text-xs text-[#141413] focus:outline-none focus:border-[#15332B]"
                      />
                    </div>
                    <button
                      type="button"
                      onClick={handleAddImageUrl}
                      className="px-3 py-1.5 bg-white border border-[#E5E5E0] hover:bg-[#F4F4F2] text-[#141413] font-medium rounded-lg shrink-0"
                    >
                      Add URL
                    </button>
                  </div>

                  {/* Quick Studio Presets */}
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className="text-[10px] font-mono uppercase tracking-wider text-[#6E6E6A] mr-1">
                      Studio Presets:
                    </span>
                    {IMAGE_PRESETS.map((preset) => (
                      <button
                        key={preset.url}
                        type="button"
                        onClick={() => handleAddPresetImage(preset.url)}
                        className="px-2 py-1 rounded-md bg-white border border-[#E5E5E0] hover:border-[#15332B] text-[11px] text-[#141413] inline-flex items-center gap-1.5"
                      >
                        <img src={preset.url} alt="" className="w-4 h-4 rounded object-cover" />
                        <span>{preset.label}</span>
                      </button>
                    ))}
                  </div>

                  {/* Uploaded & Gallery Thumbnails */}
                  {productForm.galleryImages.length > 0 ? (
                    <div className="grid grid-cols-3 sm:grid-cols-5 gap-2.5 pt-1">
                      {productForm.galleryImages.map((imgUrl, idx) => {
                        const isMain = productForm.mainImage === imgUrl || (!productForm.mainImage && idx === 0);
                        return (
                          <div
                            key={`${imgUrl.slice(0, 40)}-${idx}`}
                            className={`relative group rounded-lg overflow-hidden border bg-white aspect-square ${
                              isMain ? 'border-[#15332B] ring-2 ring-[#15332B]/20' : 'border-[#E5E5E0]'
                            }`}
                          >
                            <img src={imgUrl} alt={`Product ${idx + 1}`} className="w-full h-full object-cover" />
                            {isMain && (
                              <span className="absolute top-1 left-1 px-1.5 py-0.5 rounded bg-[#15332B] text-white text-[9px] font-semibold">
                                MAIN
                              </span>
                            )}
                            <div className="absolute inset-x-1 bottom-1 flex items-center justify-between gap-1">
                              {!isMain && (
                                <button
                                  type="button"
                                  onClick={() => handleSetMainImage(imgUrl)}
                                  className="px-1.5 py-0.5 rounded bg-black/75 text-white text-[9px] font-medium inline-flex items-center gap-0.5 hover:bg-[#15332B]"
                                  title="Set as main cover"
                                >
                                  <Star className="w-2.5 h-2.5" />
                                  <span>Main</span>
                                </button>
                              )}
                              <button
                                type="button"
                                onClick={() => handleRemoveImage(imgUrl)}
                                className="ml-auto p-1 rounded bg-black/75 text-white hover:bg-rose-600"
                                title="Remove photo"
                              >
                                <X className="w-3 h-3" />
                              </button>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  ) : (
                    <div className="py-4 text-center text-[11px] text-[#6E6E6A] border border-dashed border-[#E5E5E0] rounded-lg bg-white">
                      No product images added yet. Upload a photo or choose a studio preset above.
                    </div>
                  )}
                </div>

                <div className="sm:col-span-2">
                  <label className="font-medium text-[#6E6E6A] block mb-1">Short Summary *</label>
                  <textarea
                    rows={2}
                    required
                    value={productForm.shortDescription}
                    onChange={(e) => setProductForm({ ...productForm, shortDescription: e.target.value })}
                    placeholder="Key purity details, harvest altitude, and benefits..."
                    className="w-full px-3 py-2 bg-[#FAFAFA] border border-[#E5E5E0] rounded-lg text-[#141413]"
                  />
                </div>

                <div className="sm:col-span-2">
                  <label className="font-medium text-[#6E6E6A] block mb-1">Detailed Product Story &amp; Usage</label>
                  <textarea
                    rows={2}
                    value={productForm.longDescription}
                    onChange={(e) => setProductForm({ ...productForm, longDescription: e.target.value })}
                    placeholder="Optional detailed harvest notes, dosage, and storage instructions..."
                    className="w-full px-3 py-2 bg-[#FAFAFA] border border-[#E5E5E0] rounded-lg text-[#141413]"
                  />
                </div>

                <div className="sm:col-span-2 flex items-center gap-2 pt-1">
                  <input
                    id="featuredToggle"
                    type="checkbox"
                    checked={productForm.isFeatured}
                    onChange={(e) => setProductForm({ ...productForm, isFeatured: e.target.checked })}
                    className="accent-[#15332B]"
                  />
                  <label htmlFor="featuredToggle" className="text-xs font-medium text-[#141413] cursor-pointer">
                    Feature this product on Storefront &amp; Deals
                  </label>
                </div>
              </div>

              <div className="flex justify-end gap-2 pt-2 border-t border-[#E5E5E0]">
                <button
                  type="button"
                  onClick={() => {
                    setProductModalOpen(false);
                    setEditingProductId(null);
                  }}
                  className="px-4 py-2 bg-[#F4F4F2] text-[#141413] text-xs font-medium rounded-lg"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={savingProduct}
                  className="px-5 py-2 bg-[#15332B] text-white text-xs font-medium rounded-lg hover:bg-[#0F241E] disabled:opacity-60"
                >
                  {savingProduct
                    ? 'Saving...'
                    : editingProductId
                      ? 'Save Product Changes'
                      : 'Publish Product'}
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
