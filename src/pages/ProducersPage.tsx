import React from 'react';
import { SEED_PRODUCERS } from '../data/seedData';
import { Users, MapPin, ShieldCheck, ArrowRight } from 'lucide-react';
import { useApp } from '../context/AppContext';

interface ProducersPageProps {
  navigate: (route: string, param?: string) => void;
}

export const ProducersPage: React.FC<ProducersPageProps> = ({ navigate }) => {
  const { setPortal } = useApp();

  return (
    <div className="bg-[#FAFAFA] min-h-screen py-8 pb-20">
      <div className="max-w-7xl mx-auto px-4 sm:px-8 space-y-10">
        {/* Breadcrumb */}
        <div className="flex items-center gap-2 text-xs text-[#6B6A65]">
          <button onClick={() => { setPortal('customer'); navigate('home'); }} className="hover:text-[#141413]">
            Home
          </button>
          <span>/</span>
          <span className="text-[#141413] font-medium">Artisans & Growers</span>
        </div>

        {/* Header */}
        <div className="text-center max-w-2xl mx-auto space-y-3">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded bg-[#F4F4F2] border border-[#E5E5E0] text-[#15332B] text-[11px] font-medium uppercase tracking-wider">
            <Users className="w-3.5 h-3.5" />
            <span>Verified Mountain Guilds & Cooperatives</span>
          </div>
          <h1 className="text-3xl sm:text-4xl font-semibold text-[#141413] tracking-tight">
            Artisans & Harvest Custodians
          </h1>
          <p className="text-xs sm:text-sm text-[#6B6A65] leading-relaxed">
            SARO connects buyers directly with family orchards, alpine Salajeet collectors, and high-altitude wild honey keepers across Gilgit-Baltistan.
          </p>
        </div>

        {/* Producers Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {SEED_PRODUCERS.map((producer) => (
            <div
              key={producer.id}
              className="bg-white rounded-2xl border border-[#E5E5E0] overflow-hidden flex flex-col justify-between hover:border-[#141413]/30 transition-colors"
            >
              <div className="relative h-56 bg-[#F4F4F2] overflow-hidden">
                <img
                  src={producer.coverImage || producer.avatar}
                  alt={producer.name}
                  className="w-full h-full object-cover"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/20 to-transparent" />
                <div className="absolute top-3.5 right-3.5">
                  <span className="px-2.5 py-1 rounded text-[11px] font-medium bg-white text-[#141413] flex items-center gap-1">
                    <ShieldCheck className="w-3.5 h-3.5 text-[#15332B]" />
                    Verified Store
                  </span>
                </div>

                <div className="absolute bottom-4 left-5 right-5 flex items-end gap-3.5">
                  <img
                    src={producer.avatar}
                    alt={producer.name}
                    className="w-12 h-12 rounded-xl object-cover border-2 border-white shrink-0"
                  />
                  <div className="text-white min-w-0">
                    <h3 className="text-base font-semibold leading-tight truncate">{producer.name}</h3>
                    <p className="text-[11px] text-white/80 truncate">{producer.title}</p>
                    <div className="flex items-center gap-1 text-[11px] text-white/75 mt-0.5">
                      <MapPin className="w-3 h-3 shrink-0" />
                      <span className="truncate">{producer.village}, {producer.valley}</span>
                    </div>
                  </div>
                </div>
              </div>

              <div className="p-5 space-y-5 flex-1 flex flex-col justify-between">
                <div className="space-y-4">
                  <p className="text-xs text-[#6B6A65] leading-relaxed">
                    "{producer.heritageStory}"
                  </p>

                  <div className="grid grid-cols-2 gap-3 p-3.5 bg-[#FAFAFA] rounded-xl border border-[#E5E5E0] text-xs">
                    <div>
                      <span className="text-[10px] uppercase font-medium text-[#6B6A65] block">Heritage</span>
                      <span className="font-semibold text-[#141413]">{producer.experienceYears} Years</span>
                    </div>
                    <div>
                      <span className="text-[10px] uppercase font-medium text-[#6B6A65] block">Cooperative</span>
                      <span className="font-semibold text-[#141413]">{producer.cooperativeSize} Artisans</span>
                    </div>
                  </div>
                </div>

                <div className="pt-3 border-t border-[#E5E5E0] flex items-center justify-between">
                  <span className="text-[11px] text-[#6B6A65] font-mono">Fair Direct Trade</span>
                  <button
                    onClick={() => {
                      setPortal('customer');
                      navigate('shop');
                    }}
                    className="px-3.5 py-2 rounded-xl bg-[#15332B] hover:bg-[#1D463B] text-white text-xs font-medium flex items-center gap-1.5 transition-colors"
                  >
                    <span>View Products</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
