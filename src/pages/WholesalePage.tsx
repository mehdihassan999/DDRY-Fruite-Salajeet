import React, { useState } from 'react';
import { useApp } from '../context/AppContext';
import {
  Building2,
  Plane,
  CheckCircle2,
  Send,
  Calculator,
  FileText
} from 'lucide-react';

interface WholesalePageProps {
  navigate: (route: string, param?: string) => void;
}

export const WholesalePage: React.FC<WholesalePageProps> = ({ navigate }) => {
  const { showToast, formatPrice, setPortal } = useApp();

  const [formData, setFormData] = useState({
    companyName: '',
    contactPerson: '',
    email: '',
    phone: '',
    country: 'Pakistan',
    businessType: 'Hospitality / Specialty Retail',
    categoriesOfInterest: ['MOUNTAIN_FOODS', 'SALAJEET'],
    estimatedVolume: '100 - 500 kg / month',
    customRequirements: ''
  });

  const [isSubmitted, setIsSubmitted] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const [rfqProduct, setRfqProduct] = useState<'apricot' | 'shilajit' | 'walnut' | 'honey'>('apricot');
  const [rfqQty, setRfqQty] = useState(250);

  const productPrices = {
    apricot: { name: 'Hunza Sun-Dried Halman Apricots', basePrice: 1850, unit: 'kg' },
    walnut: { name: 'Skardu Paper-Shell Walnuts', basePrice: 1700, unit: 'kg' },
    shilajit: { name: 'Pure Gold Salajeet Resin (30g Jars)', basePrice: 4200, unit: 'jars' },
    honey: { name: 'Raw Shigar Wildflower Honey (500g)', basePrice: 2950, unit: 'jars' }
  };

  const currentSelection = productPrices[rfqProduct];
  const discountPercent = rfqQty >= 500 ? 35 : rfqQty >= 200 ? 25 : 15;
  const unitPriceAfterDiscount = Math.round(currentSelection.basePrice * (1 - discountPercent / 100));
  const totalEstimatedCost = unitPriceAfterDiscount * rfqQty;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.companyName || !formData.email || !formData.phone) {
      showToast('Please fill all mandatory company details.');
      return;
    }
    setSubmitting(true);
    try {
      const res = await fetch('/api/wholesale', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...formData,
          estimatedMonthlySpendPKR: totalEstimatedCost
        })
      });
      if (!res.ok) throw new Error('Failed to submit inquiry');
      setIsSubmitted(true);
      showToast('Wholesale RFQ inquiry submitted successfully.');
    } catch {
      showToast('Could not submit inquiry right now. Please retry.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="bg-[#FAFAFA] min-h-screen py-8 pb-20">
      <div className="max-w-7xl mx-auto px-4 sm:px-8 space-y-10">
        {/* Breadcrumb */}
        <div className="flex items-center gap-2 text-xs text-[#6B6A65]">
          <button onClick={() => { setPortal('customer'); navigate('home'); }} className="hover:text-[#141413]">
            Home
          </button>
          <span>/</span>
          <span className="text-[#141413] font-medium">B2B Wholesale & Export</span>
        </div>

        {/* Hero Section */}
        <div className="bg-[#15332B] text-white rounded-3xl p-8 sm:p-12 grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
          <div className="lg:col-span-8 space-y-4">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded bg-white/10 text-white/90 text-[11px] font-medium uppercase tracking-wider">
              <Building2 className="w-3.5 h-3.5" />
              <span>Direct Cooperative Sourcing</span>
            </div>
            <h1 className="text-3xl sm:text-4xl font-semibold tracking-tight leading-tight">
              Bulk Dry Fruits, Raw Honey &amp; Pure Salajeet
            </h1>
            <p className="text-xs sm:text-sm text-white/75 max-w-2xl leading-relaxed">
              Supply hospitality chains, gourmet grocers, and wellness retailers directly from vetted Gilgit-Baltistan mountain cooperatives.
            </p>
          </div>

          <div className="lg:col-span-4 bg-white/10 p-6 rounded-2xl border border-white/15 space-y-2.5 text-xs">
            <div className="flex items-center gap-2 text-white font-semibold">
              <Plane className="w-4 h-4" />
              <span>Export & Phytosanitary Ready</span>
            </div>
            <p className="text-white/75 leading-relaxed">
              Full PCSIR moisture/sulfur test reports, tamper-sealed batch trace passports, and export air freight documentation included on bulk orders.
            </p>
          </div>
        </div>

        {/* Estimator & RFQ Form */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* Volume Estimator */}
          <div className="lg:col-span-5 bg-white p-6 sm:p-8 rounded-2xl border border-[#E5E5E0] space-y-6">
            <div className="border-b border-[#E5E5E0] pb-4 space-y-1">
              <div className="flex items-center gap-2 text-[#15332B] font-semibold text-xs uppercase tracking-wider">
                <Calculator className="w-4 h-4" />
                <span>Wholesale Tier Estimator</span>
              </div>
              <h2 className="text-xl font-semibold text-[#141413]">
                Bulk Pricing Calculator
              </h2>
            </div>

            <div className="space-y-2">
              <label className="text-xs font-medium text-[#6B6A65] block">
                Select Product Line
              </label>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {(['apricot', 'walnut', 'shilajit', 'honey'] as const).map((key) => (
                  <button
                    key={key}
                    type="button"
                    onClick={() => setRfqProduct(key)}
                    className={`p-3 rounded-xl text-left text-xs transition-colors border ${
                      rfqProduct === key
                        ? 'bg-[#15332B] text-white border-[#15332B] font-medium'
                        : 'bg-[#FAFAFA] text-[#141413] border-[#E5E5E0] hover:bg-[#F4F4F2]'
                    }`}
                  >
                    <span className="block truncate font-medium">{productPrices[key].name}</span>
                    <span className="text-[11px] opacity-75 tabular-nums">
                      {formatPrice(productPrices[key].basePrice)} / {productPrices[key].unit}
                    </span>
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-2 pt-2">
              <div className="flex justify-between text-xs">
                <span className="font-medium text-[#141413]">Target Order Volume</span>
                <span className="font-mono font-semibold text-[#15332B] tabular-nums">
                  {rfqQty} {currentSelection.unit}
                </span>
              </div>
              <input
                type="range"
                min={50}
                max={1000}
                step={25}
                value={rfqQty}
                onChange={(e) => setRfqQty(Number(e.target.value))}
                className="w-full accent-[#15332B]"
              />
              <div className="flex justify-between text-[10px] text-[#6B6A65] font-mono">
                <span>MOQ 50</span>
                <span>500+ (35% Tier)</span>
                <span>1,000 {currentSelection.unit}</span>
              </div>
            </div>

            <div className="p-4 bg-[#FAFAFA] rounded-xl border border-[#E5E5E0] space-y-2 text-xs">
              <div className="flex justify-between">
                <span className="text-[#6B6A65]">Tier Discount Applied</span>
                <span className="font-semibold text-[#15332B]">{discountPercent}% Off Retail</span>
              </div>
              <div className="flex justify-between">
                <span className="text-[#6B6A65]">Estimated Unit Price</span>
                <span className="font-mono font-medium text-[#141413] tabular-nums">
                  {formatPrice(unitPriceAfterDiscount)} / {currentSelection.unit}
                </span>
              </div>
              <div className="flex justify-between border-t border-[#E5E5E0] pt-2">
                <span className="font-medium text-[#141413]">Estimated Consignment Total</span>
                <span className="font-semibold text-base text-[#15332B] tabular-nums">
                  {formatPrice(totalEstimatedCost)}
                </span>
              </div>
            </div>
          </div>

          {/* B2B RFQ Submission Form */}
          <div className="lg:col-span-7 bg-white p-6 sm:p-8 rounded-2xl border border-[#E5E5E0] space-y-6">
            <div className="border-b border-[#E5E5E0] pb-4 space-y-1">
              <div className="flex items-center gap-2 text-[#15332B] font-semibold text-xs uppercase tracking-wider">
                <FileText className="w-4 h-4" />
                <span>Enterprise Request</span>
              </div>
              <h2 className="text-xl font-semibold text-[#141413]">
                Submit Wholesale RFQ Specification
              </h2>
            </div>

            {isSubmitted ? (
              <div className="p-8 text-center space-y-3 bg-[#FAFAFA] rounded-2xl border border-[#E5E5E0]">
                <div className="w-12 h-12 rounded-full bg-emerald-50 text-[#15332B] flex items-center justify-center mx-auto">
                  <CheckCircle2 className="w-6 h-6" />
                </div>
                <h3 className="text-lg font-semibold text-[#141413]">Inquiry Logged with Trade Desk</h3>
                <p className="text-xs text-[#6B6A65] max-w-sm mx-auto leading-relaxed">
                  Our wholesale trade officer will prepare a proforma invoice, lab report package, and courier schedule within 12 business hours.
                </p>
                <button
                  onClick={() => setIsSubmitted(false)}
                  className="px-4 py-2 bg-[#15332B] text-white text-xs font-medium rounded-xl"
                >
                  Submit Another Quote
                </button>
              </div>
            ) : (
              <form onSubmit={handleSubmit} className="space-y-4 text-xs">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="space-y-1">
                    <label className="font-medium text-[#141413]">Company / Store Name *</label>
                    <input
                      type="text"
                      required
                      placeholder="e.g. Serena Hotels / Gourmet Foods"
                      value={formData.companyName}
                      onChange={(e) => setFormData({ ...formData, companyName: e.target.value })}
                      className="w-full p-2.5 bg-[#FAFAFA] border border-[#E5E5E0] rounded-xl text-[#141413] focus:outline-none focus:border-[#15332B]"
                    />
                  </div>

                  <div className="space-y-1">
                    <label className="font-medium text-[#141413]">Contact Person *</label>
                    <input
                      type="text"
                      required
                      placeholder="e.g. Tariq Mansoor"
                      value={formData.contactPerson}
                      onChange={(e) => setFormData({ ...formData, contactPerson: e.target.value })}
                      className="w-full p-2.5 bg-[#FAFAFA] border border-[#E5E5E0] rounded-xl text-[#141413] focus:outline-none focus:border-[#15332B]"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="space-y-1">
                    <label className="font-medium text-[#141413]">Corporate Email *</label>
                    <input
                      type="email"
                      required
                      placeholder="procurement@company.com"
                      value={formData.email}
                      onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                      className="w-full p-2.5 bg-[#FAFAFA] border border-[#E5E5E0] rounded-xl text-[#141413] focus:outline-none focus:border-[#15332B]"
                    />
                  </div>

                  <div className="space-y-1">
                    <label className="font-medium text-[#141413]">Phone / WhatsApp *</label>
                    <input
                      type="text"
                      required
                      placeholder="+92 300 1234567"
                      value={formData.phone}
                      onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                      className="w-full p-2.5 bg-[#FAFAFA] border border-[#E5E5E0] rounded-xl text-[#141413] focus:outline-none focus:border-[#15332B]"
                    />
                  </div>
                </div>

                <div className="space-y-1">
                  <label className="font-medium text-[#141413]">Destination City / Country</label>
                  <input
                    type="text"
                    placeholder="e.g. Dubai (DXB) or Islamabad"
                    value={formData.country}
                    onChange={(e) => setFormData({ ...formData, country: e.target.value })}
                    className="w-full p-2.5 bg-[#FAFAFA] border border-[#E5E5E0] rounded-xl text-[#141413] focus:outline-none focus:border-[#15332B]"
                  />
                </div>

                <div className="space-y-1">
                  <label className="font-medium text-[#141413]">Packaging or Custom Lab Testing Notes</label>
                  <textarea
                    rows={3}
                    placeholder="Specify private label packaging, custom pack weights, or PCSIR testing requirements..."
                    value={formData.customRequirements}
                    onChange={(e) => setFormData({ ...formData, customRequirements: e.target.value })}
                    className="w-full p-2.5 bg-[#FAFAFA] border border-[#E5E5E0] rounded-xl text-[#141413] focus:outline-none focus:border-[#15332B]"
                  />
                </div>

                <button
                  type="submit"
                  disabled={submitting}
                  className="w-full py-3 bg-[#15332B] hover:bg-[#1D463B] disabled:opacity-60 text-white font-medium text-xs rounded-xl transition-colors flex items-center justify-center gap-2"
                >
                  <Send className="w-4 h-4" />
                  <span>{submitting ? 'Submitting RFQ...' : 'Submit Wholesale Inquiry'}</span>
                </button>
              </form>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
