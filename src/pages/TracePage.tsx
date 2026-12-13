import React, { useState } from 'react';
import { SEED_TRACEABILITY_RECORDS, SEED_PRODUCTS } from '../data/seedData';
import { useApp } from '../context/AppContext';
import {
  QrCode,
  Search,
  ShieldCheck,
  MapPin,
  ArrowRight,
  Check
} from 'lucide-react';

interface TracePageProps {
  initialCode?: string;
  navigate: (route: string, param?: string) => void;
}

export const TracePage: React.FC<TracePageProps> = ({ initialCode, navigate }) => {
  const { setPortal, products } = useApp();
  const [queryCode, setQueryCode] = useState(initialCode || 'GB-HUN-APR-2026-081');
  const [searchedCode, setSearchedCode] = useState(initialCode || 'GB-HUN-APR-2026-081');

  const record = SEED_TRACEABILITY_RECORDS[searchedCode] || SEED_TRACEABILITY_RECORDS['GB-HUN-APR-2026-081'];
  const allProducts = products.length > 0 ? products : SEED_PRODUCTS;
  const matchedProduct = allProducts.find((p) => p.traceCode === searchedCode || p.id === record?.productId);

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    if (queryCode.trim()) {
      setSearchedCode(queryCode.trim());
    }
  };

  const sampleCodes = [
    { code: 'GB-HUN-APR-2026-081', label: 'Hunza Halman Apricots' },
    { code: 'GB-GLG-SHL-2026-003', label: 'Gold Salajeet Resin' }
  ];

  return (
    <div className="bg-[#FAFAFA] min-h-screen py-8 pb-20">
      <div className="max-w-5xl mx-auto px-4 sm:px-8 space-y-8">
        {/* Breadcrumb */}
        <div className="flex items-center gap-2 text-xs text-[#6B6A65]">
          <button onClick={() => { setPortal('customer'); navigate('home'); }} className="hover:text-[#141413]">
            Home
          </button>
          <span>/</span>
          <span className="text-[#141413] font-medium">Provenance & Traceability</span>
        </div>

        {/* Header */}
        <div className="text-center space-y-3 max-w-2xl mx-auto">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded bg-[#F4F4F2] border border-[#E5E5E0] text-[#15332B] text-[11px] font-medium uppercase tracking-wider">
            <ShieldCheck className="w-3.5 h-3.5" />
            <span>Batch Origin & Lab Assay Verification</span>
          </div>
          <h1 className="text-3xl sm:text-4xl font-semibold text-[#141413] tracking-tight">
            Verify Batch Provenance
          </h1>
          <p className="text-xs sm:text-sm text-[#6B6A65] leading-relaxed">
            Every dry-fruit harvest, raw wildflower honey, and pure Salajeet jar shipped via SARO carries an authenticated batch trace code.
          </p>
        </div>

        {/* Search Bar */}
        <div className="bg-white p-6 rounded-2xl border border-[#E5E5E0] space-y-4">
          <form onSubmit={handleSearch} className="flex flex-col sm:flex-row gap-2.5">
            <div className="relative flex-1">
              <input
                type="text"
                value={queryCode}
                onChange={(e) => setQueryCode(e.target.value)}
                placeholder="Enter Batch Code (e.g. GB-HUN-APR-2026-081)"
                className="w-full bg-[#FAFAFA] border border-[#E5E5E0] rounded-xl pl-10 pr-4 py-2.5 text-xs sm:text-sm text-[#141413] font-mono focus:outline-none focus:border-[#15332B]"
              />
              <Search className="w-4 h-4 text-[#6B6A65] absolute left-3.5 top-1/2 -translate-y-1/2" />
            </div>
            <button
              type="submit"
              className="px-6 py-2.5 bg-[#15332B] hover:bg-[#1D463B] text-white font-medium text-xs rounded-xl transition-colors"
            >
              Verify Passport
            </button>
          </form>

          <div className="flex flex-wrap items-center gap-2 pt-3 border-t border-[#E5E5E0]">
            <span className="text-[11px] font-medium text-[#6B6A65] uppercase tracking-wider mr-1">Sample Batches:</span>
            {sampleCodes.map((s) => (
              <button
                key={s.code}
                onClick={() => {
                  setQueryCode(s.code);
                  setSearchedCode(s.code);
                }}
                className={`px-3 py-1 rounded-lg text-xs font-mono transition-colors border ${
                  searchedCode === s.code
                    ? 'bg-[#15332B] text-white border-[#15332B] font-medium'
                    : 'bg-[#FAFAFA] text-[#141413] hover:bg-[#F4F4F2] border-[#E5E5E0]'
                }`}
              >
                {s.code}
              </button>
            ))}
          </div>
        </div>

        {/* Verification Result Card */}
        {record ? (
          <div className="bg-white rounded-2xl border border-[#E5E5E0] p-6 sm:p-8 space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-[#E5E5E0] pb-6">
              <div className="space-y-1.5">
                <div className="flex items-center gap-2">
                  <span className="px-2.5 py-0.5 rounded text-[10px] font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200 flex items-center gap-1">
                    <Check className="w-3 h-3" />
                    AUTHENTICATED RECORD
                  </span>
                  <span className="text-xs font-mono text-[#6B6A65]">Batch: {record.batchNumber}</span>
                </div>
                <h2 className="text-2xl font-semibold text-[#141413] tracking-tight">
                  {record.productName}
                </h2>
                <p className="text-xs text-[#6B6A65] flex items-center gap-1.5">
                  <MapPin className="w-3.5 h-3.5 text-[#15332B]" />
                  <span>
                    {record.producerVillage}, {record.producerValley} (
                    {typeof record.gpsCoordinates === 'object' && record.gpsCoordinates.lat
                      ? `${record.gpsCoordinates.lat}° N, ${record.gpsCoordinates.lng}° E`
                      : '36.3167° N, 74.6500° E'}
                    )
                  </span>
                </p>
              </div>

              <div className="flex items-center gap-3.5 bg-[#FAFAFA] p-3.5 rounded-xl border border-[#E5E5E0] shrink-0">
                <div className="w-12 h-12 bg-[#15332B] rounded-lg flex items-center justify-center text-white">
                  <QrCode className="w-6 h-6" />
                </div>
                <div className="text-xs font-mono">
                  <span className="text-[10px] text-[#6B6A65] block uppercase">Tamper Seal</span>
                  <span className="text-[#15332B] font-semibold">VERIFIED INTACT</span>
                </div>
              </div>
            </div>

            {/* Supply Chain Timeline */}
            <div className="space-y-3">
              <h3 className="text-xs font-semibold uppercase tracking-wider text-[#6B6A65]">
                Origin & Craft Journey
              </h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
                {record.timeline.map((step, i) => (
                  <div key={i} className="p-4 rounded-xl bg-[#FAFAFA] border border-[#E5E5E0] space-y-1.5">
                    <div className="flex items-center justify-between text-[11px] text-[#6B6A65]">
                      <span className="font-semibold text-[#15332B]">0{i + 1}. {step.badge || 'STEP'}</span>
                      <span className="font-mono">{step.date.split(' ')[0]}</span>
                    </div>
                    <p className="text-xs font-semibold text-[#141413]">{step.title}</p>
                    <p className="text-[11px] text-[#6B6A65] leading-relaxed">{step.description}</p>
                  </div>
                ))}
              </div>
            </div>

            {/* Lab Assays */}
            {record.labTestResults && record.labTestResults.length > 0 && (
              <div className="space-y-3 pt-4 border-t border-[#E5E5E0]">
                <div className="flex items-center justify-between">
                  <h3 className="text-xs font-semibold uppercase tracking-wider text-[#6B6A65]">
                    Quality & Laboratory Test Findings
                  </h3>
                  <span className="text-[11px] font-mono text-[#6B6A65]">{record.certificateIssuer}</span>
                </div>

                <div className="overflow-x-auto rounded-xl border border-[#E5E5E0]">
                  <table className="w-full text-left text-xs">
                    <thead className="bg-[#FAFAFA] text-[#6B6A65] uppercase tracking-wider text-[11px]">
                      <tr>
                        <th className="py-3 px-4 font-semibold">Parameter Tested</th>
                        <th className="py-3 px-4 font-semibold">Result</th>
                        <th className="py-3 px-4 font-semibold">Benchmark</th>
                        <th className="py-3 px-4 font-semibold">Status</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#E5E5E0]">
                      {record.labTestResults.map((t, idx) => (
                        <tr key={idx}>
                          <td className="py-3 px-4 font-medium text-[#141413]">{t.parameter}</td>
                          <td className="py-3 px-4 font-mono font-semibold text-[#15332B]">{t.result}</td>
                          <td className="py-3 px-4 font-mono text-[#6B6A65]">{t.benchmark}</td>
                          <td className="py-3 px-4">
                            <span className="px-2 py-0.5 rounded text-[10px] font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200">
                              PASS
                            </span>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            {/* Custodian Footer */}
            <div className="p-4 rounded-xl bg-[#FAFAFA] border border-[#E5E5E0] flex flex-col sm:flex-row sm:items-center justify-between gap-4 text-xs">
              <div>
                <span className="font-semibold text-[#141413] block">Certified Origin Record</span>
                <span className="text-[#6B6A65]">Inspector: {record.qcInspectorName} • Seal: {record.tamperProofSealId}</span>
              </div>

              {matchedProduct && (
                <button
                  onClick={() => {
                    setPortal('customer');
                    navigate('product', matchedProduct.slug);
                  }}
                  className="px-4 py-2 rounded-xl bg-[#15332B] text-white font-medium flex items-center gap-1.5 self-start sm:self-auto hover:bg-[#1D463B] transition-colors"
                >
                  <span>View Product</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
          </div>
        ) : null}
      </div>
    </div>
  );
};
