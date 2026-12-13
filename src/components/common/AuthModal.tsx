import React, { useState, useEffect } from 'react';
import { createPortal } from 'react-dom';
import { useApp } from '../../context/AppContext';
import {
  Lock,
  Mail,
  Key,
  X,
  User as UserIcon,
  Phone,
  ArrowRight,
  ShieldAlert,
  Eye,
  EyeOff,
  Info
} from 'lucide-react';

interface AuthModalProps {
  isOpen: boolean;
  onClose: () => void;
  targetPortal?: 'admin' | 'buyer' | 'wholesale' | 'operations' | 'quality' | 'finance' | 'support';
  initialTab?: 'login' | 'register';
  reason?: string;
  onSuccess?: () => void;
}

export const AuthModal: React.FC<AuthModalProps> = ({
  isOpen,
  onClose,
  initialTab = 'login',
  reason,
  onSuccess
}) => {
  const { login, register } = useApp();
  const [activeTab, setActiveTab] = useState<'login' | 'register'>(initialTab);

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (isOpen) {
      setActiveTab(initialTab);
      setError(null);
    }
  }, [isOpen, initialTab]);

  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const handleLoginSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setIsLoading(true);

    try {
      const res = await login(email.trim(), password);
      setIsLoading(false);
      if (res.success) {
        const callback = onSuccess;
        onClose();
        if (callback) callback();
      } else {
        setError(res.error || 'Invalid credentials. Please verify your email and password.');
      }
    } catch (err: any) {
      setIsLoading(false);
      setError(err.message || 'Authentication error');
    }
  };

  const handleRegisterSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setIsLoading(true);

    try {
      const res = await register({
        name: name.trim(),
        email: email.trim(),
        password,
        phone: phone.trim(),
        role: 'BUYER'
      });

      setIsLoading(false);
      if (res.success) {
        const callback = onSuccess;
        onClose();
        if (callback) callback();
      } else {
        setError(res.error || 'Registration failed. Try a different email address.');
      }
    } catch (err: any) {
      setIsLoading(false);
      setError(err.message || 'Error creating account');
    }
  };

  const fillDemoBuyer = () => {
    setEmail('hamza.tariq@gmail.com');
    setPassword('Karakoram@2026');
    setError(null);
  };

  const modalContent = (
    <div
      className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-black/50 backdrop-blur-xs font-sans overflow-y-auto"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
    >
      <div
        className="relative w-full max-w-md bg-white rounded-2xl shadow-2xl border border-[#E5E5E0] overflow-hidden my-auto"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="bg-[#15332B] text-white px-6 py-5 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-lg bg-white/10 flex items-center justify-center text-white">
              <Lock className="w-4 h-4" />
            </div>
            <div>
              <span className="text-sm font-semibold tracking-[0.14em] uppercase block">
                SARO Buyer Account
              </span>
              <p className="text-xs text-white/75 mt-0.5">
                Sign in with email &amp; password or create an account
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="text-white/70 hover:text-white p-1 rounded-lg hover:bg-white/10 transition-colors"
            aria-label="Close modal"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Tabs */}
        <div className="flex border-b border-[#E5E5E0] bg-[#FAFAFA] px-6 pt-3 text-xs font-medium">
          <button
            type="button"
            onClick={() => {
              setActiveTab('login');
              setError(null);
            }}
            className={`pb-3 px-4 border-b-2 font-semibold transition-colors ${
              activeTab === 'login'
                ? 'border-[#15332B] text-[#141413]'
                : 'border-transparent text-[#6E6E6A] hover:text-[#141413]'
            }`}
          >
            Sign In
          </button>
          <button
            type="button"
            onClick={() => {
              setActiveTab('register');
              setError(null);
            }}
            className={`pb-3 px-4 border-b-2 font-semibold transition-colors ${
              activeTab === 'register'
                ? 'border-[#15332B] text-[#141413]'
                : 'border-transparent text-[#6E6E6A] hover:text-[#141413]'
            }`}
          >
            Create Account
          </button>
        </div>

        <div className="p-6 space-y-4 max-h-[76vh] overflow-y-auto">
          {reason && (
            <div className="p-3 rounded-lg bg-[#15332B]/5 border border-[#15332B]/20 text-[#15332B] text-xs flex items-start gap-2">
              <Info className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{reason}</span>
            </div>
          )}

          {error && (
            <div className="p-3 rounded-lg bg-rose-50 border border-rose-200 text-rose-800 text-xs flex items-center gap-2">
              <ShieldAlert className="w-4 h-4 shrink-0 text-rose-600" />
              <span>{error}</span>
            </div>
          )}

          {activeTab === 'login' && (
            <form onSubmit={handleLoginSubmit} className="space-y-4">
              <div>
                <label className="block text-xs font-medium text-[#6E6E6A] mb-1">Email Address</label>
                <div className="relative">
                  <Mail className="w-4 h-4 text-[#6E6E6A] absolute left-3 top-2.5" />
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="you@example.com"
                    className="w-full pl-9 pr-3 py-2 bg-[#FAFAFA] border border-[#E5E5E0] rounded-lg text-sm text-[#141413] focus:outline-none focus:border-[#15332B]"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-[#6E6E6A] mb-1">Password</label>
                <div className="relative">
                  <Key className="w-4 h-4 text-[#6E6E6A] absolute left-3 top-2.5" />
                  <input
                    type={showPassword ? 'text' : 'password'}
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="••••••••••••"
                    className="w-full pl-9 pr-10 py-2 bg-[#FAFAFA] border border-[#E5E5E0] rounded-lg text-sm text-[#141413] focus:outline-none focus:border-[#15332B]"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-3 top-2.5 text-[#6E6E6A] hover:text-[#141413]"
                    aria-label="Toggle password visibility"
                  >
                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              <button
                type="submit"
                disabled={isLoading}
                className="w-full py-2.5 px-4 bg-[#15332B] hover:bg-[#0F241E] text-white font-medium rounded-lg text-sm transition-colors flex items-center justify-center gap-2 disabled:opacity-50"
              >
                <span>{isLoading ? 'Signing in...' : 'Sign In & Continue'}</span>
                <ArrowRight className="w-4 h-4" />
              </button>

              <p className="text-center text-xs text-[#6E6E6A]">
                New to SARO?{' '}
                <button
                  type="button"
                  onClick={() => {
                    setActiveTab('register');
                    setError(null);
                  }}
                  className="text-[#15332B] font-semibold hover:underline"
                >
                  Create an account
                </button>
              </p>

              <div className="pt-3 border-t border-[#E5E5E0] space-y-2">
                <div className="flex items-center justify-between text-[11px] text-[#6E6E6A]">
                  <span className="font-medium">Demo Buyer Account</span>
                  <span className="font-mono">Pass: Karakoram@2026</span>
                </div>
                <button
                  type="button"
                  onClick={fillDemoBuyer}
                  className="w-full p-2.5 rounded-lg bg-[#FAFAFA] border border-[#E5E5E0] text-[#141413] hover:border-[#15332B] text-left transition-colors text-xs"
                >
                  <div className="font-semibold">Hamza Tariq (Buyer)</div>
                  <div className="text-[11px] text-[#6E6E6A] font-mono">hamza.tariq@gmail.com</div>
                </button>
              </div>
            </form>
          )}

          {activeTab === 'register' && (
            <form onSubmit={handleRegisterSubmit} className="space-y-3.5">
              <div>
                <label className="block text-xs font-medium text-[#6E6E6A] mb-1">Full Name *</label>
                <div className="relative">
                  <UserIcon className="w-4 h-4 text-[#6E6E6A] absolute left-3 top-2.5" />
                  <input
                    type="text"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="e.g. Zahid Hussain"
                    className="w-full pl-9 pr-3 py-2 bg-[#FAFAFA] border border-[#E5E5E0] rounded-lg text-sm text-[#141413] focus:outline-none focus:border-[#15332B]"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-[#6E6E6A] mb-1">Email Address *</label>
                <div className="relative">
                  <Mail className="w-4 h-4 text-[#6E6E6A] absolute left-3 top-2.5" />
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="name@domain.com"
                    className="w-full pl-9 pr-3 py-2 bg-[#FAFAFA] border border-[#E5E5E0] rounded-lg text-sm text-[#141413] focus:outline-none focus:border-[#15332B]"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-[#6E6E6A] mb-1">Mobile Phone</label>
                <div className="relative">
                  <Phone className="w-4 h-4 text-[#6E6E6A] absolute left-3 top-2.5" />
                  <input
                    type="tel"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="03XX-XXXXXXX"
                    className="w-full pl-9 pr-3 py-2 bg-[#FAFAFA] border border-[#E5E5E0] rounded-lg text-sm text-[#141413] focus:outline-none focus:border-[#15332B]"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-[#6E6E6A] mb-1">Password *</label>
                <div className="relative">
                  <Key className="w-4 h-4 text-[#6E6E6A] absolute left-3 top-2.5" />
                  <input
                    type={showPassword ? 'text' : 'password'}
                    required
                    minLength={6}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Min 6 characters"
                    className="w-full pl-9 pr-10 py-2 bg-[#FAFAFA] border border-[#E5E5E0] rounded-lg text-sm text-[#141413] focus:outline-none focus:border-[#15332B]"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-3 top-2.5 text-[#6E6E6A] hover:text-[#141413]"
                    aria-label="Toggle password visibility"
                  >
                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              <button
                type="submit"
                disabled={isLoading}
                className="w-full py-2.5 bg-[#15332B] text-white font-medium rounded-lg text-sm hover:bg-[#0F241E] transition-colors disabled:opacity-50"
              >
                {isLoading ? 'Creating Account...' : 'Create Account & Continue'}
              </button>

              <p className="text-center text-xs text-[#6E6E6A]">
                Already have an account?{' '}
                <button
                  type="button"
                  onClick={() => {
                    setActiveTab('login');
                    setError(null);
                  }}
                  className="text-[#15332B] font-semibold hover:underline"
                >
                  Sign In
                </button>
              </p>
            </form>
          )}
        </div>
      </div>
    </div>
  );

  return createPortal(modalContent, document.body);
};
