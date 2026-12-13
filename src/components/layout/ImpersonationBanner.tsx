import React from 'react';
import { useApp } from '../../context/AppContext';
import { ShieldAlert, LogOut, Eye, ArrowRight, UserCheck } from 'lucide-react';

export const ImpersonationBanner: React.FC = () => {
  const { impersonation, currentUser, exitImpersonation } = useApp();

  if (!impersonation.isImpersonating || !currentUser) {
    return null;
  }

  return (
    <div className="bg-amber-600 text-white px-4 py-2 text-xs font-sans border-b border-amber-700 shadow-sm sticky top-0 z-50">
      <div className="max-w-7xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-2">
        <div className="flex items-center gap-2 text-center sm:text-left">
          <Eye className="w-4 h-4 text-amber-200 shrink-0" />
          <div>
            <span className="font-bold tracking-wide">Enterprise Impersonation Mode:</span>{' '}
            <span>
              Viewing as <strong>{currentUser.name}</strong> ({currentUser.email} — Role:{' '}
              <span className="font-mono bg-amber-700 px-1.5 py-0.5 rounded text-[11px] font-bold">
                {currentUser.role}
              </span>
              )
            </span>
            {impersonation.reason && (
              <span className="hidden md:inline text-amber-100 ml-2 italic">
                (Reason: "{impersonation.reason}")
              </span>
            )}
          </div>
        </div>

        <button
          onClick={() => exitImpersonation()}
          className="px-3 py-1 bg-amber-950 hover:bg-black text-white font-bold rounded-lg transition-colors flex items-center gap-1.5 shrink-0 shadow-xs"
        >
          <LogOut className="w-3.5 h-3.5 text-amber-300" />
          <span>Exit Impersonation</span>
        </button>
      </div>
    </div>
  );
};
