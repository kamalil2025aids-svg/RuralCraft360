import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { Lock, Mail, User, MapPin, Phone, Loader2, CheckCircle2 } from 'lucide-react';
import { motion } from 'framer-motion';
import { useAuth } from '../context/AuthContext';
import ThreeAmbientBackdrop from '../components/ThreeAmbientBackdrop';
import BrandLogo from '../components/BrandLogo';

export default function LoginPage() {
  const { login, register } = useAuth();
  const navigate = useNavigate();
  const [mode, setMode] = useState('login');
  const [form, setForm] = useState({
    name: '',
    email: '',
    password: '',
    role: 'artisan',
    phone: '',
    village: 'Chettinad',
    preferredLanguage: 'ta-IN',
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      if (mode === 'login') {
        await login(form.email, form.password);
      } else {
        await register(form);
      }
      navigate('/');
    } catch (err) {
      setError(err.message || 'Unable to sign in right now. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="relative flex min-h-screen flex-col justify-center overflow-hidden bg-gradient-to-br from-[#F8FAFC] via-[#F0FDF9] to-[#EFF6FF] p-4 sm:p-8">
      <ThreeAmbientBackdrop />
      <motion.div
        initial={{ opacity: 0, y: 16, scale: 0.99 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        transition={{ duration: 0.35, ease: [0.16, 1, 0.3, 1] }}
        className="relative z-10 mx-auto grid w-full max-w-5xl overflow-hidden rounded-3xl border border-[#E5E7EB] bg-white shadow-[0_20px_50px_-12px_rgba(15,23,42,0.12)] lg:grid-cols-2"
      >
        {/* Brand Showcase Left Panel */}
        <div className="flex flex-col justify-between border-b border-[#E5E7EB] bg-gradient-to-br from-[#0F766E] to-[#115E59] p-7 text-white lg:border-b-0 lg:border-r lg:p-9">
          <div>
            <div className="flex items-center gap-3">
              <BrandLogo size={42} />
              <div>
                <h1 className="font-editorial text-xl font-bold">RuralCraft 360</h1>
                <p className="text-xs text-[#CCFBF1]">Rural Manufacturing & Artisan Suite</p>
              </div>
            </div>

            <div className="mt-7 overflow-hidden rounded-2xl border border-white/20 shadow-lg">
              <img
                src="/craft-3d/step-4-finished-bag.jpg"
                alt="Handcrafted crimson and gold eco-bag"
                className="h-52 w-full object-cover"
              />
            </div>

            <h2 className="mt-6 font-editorial text-2xl font-bold leading-snug">
              Smart Operations for Village Manufacturing Clusters
            </h2>
            <p className="mt-2 text-xs leading-relaxed text-[#CCFBF1]">
              Unified platform for customer orders, raw material inventory, production batches,
              artisan attendance, wages, and batch traceability.
            </p>
          </div>

          <ul className="mt-8 space-y-2.5 border-t border-white/15 pt-5 text-xs text-[#E6FFFA]">
            <li className="flex items-center gap-2">
              <CheckCircle2 className="h-4 w-4 shrink-0 text-[#99F6E4]" />
              Orders, Inventory & Automatic Material Deduction
            </li>
            <li className="flex items-center gap-2">
              <CheckCircle2 className="h-4 w-4 shrink-0 text-[#99F6E4]" />
              AI Demand Forecasting & Tamil Voice ERP
            </li>
            <li className="flex items-center gap-2">
              <CheckCircle2 className="h-4 w-4 shrink-0 text-[#99F6E4]" />
              QR Provenance & Transparent Artisan Wages
            </li>
          </ul>
        </div>

        {/* Auth Form Right Panel */}
        <div className="flex flex-col justify-center p-7 sm:p-10">
          <div className="mb-5 flex items-center justify-between text-xs">
            <Link to="/craft-story" className="font-semibold text-[#0F766E] hover:underline">
              ← 3D Showcase Intro
            </Link>
            <Link to="/trace" className="font-semibold text-[#2563EB] hover:underline">
              QR Trace Story →
            </Link>
          </div>

          <div className="mb-6 flex rounded-xl border border-[#E5E7EB] bg-[#F3F4F6] p-1">
            <button
              type="button"
              onClick={() => {
                setMode('login');
                setError('');
              }}
              className={`flex-1 rounded-lg py-2 text-sm font-semibold transition ${
                mode === 'login' ? 'bg-white text-[#111827] shadow-sm' : 'text-[#6B7280]'
              }`}
            >
              Sign In
            </button>
            <button
              type="button"
              onClick={() => {
                setMode('register');
                setError('');
              }}
              className={`flex-1 rounded-lg py-2 text-sm font-semibold transition ${
                mode === 'register' ? 'bg-white text-[#111827] shadow-sm' : 'text-[#6B7280]'
              }`}
            >
              Register Account
            </button>
          </div>

          {error && (
            <div className="mb-4 rounded-xl border border-[#FECACA] bg-[#FEF2F2] px-4 py-3 text-xs font-medium text-[#B91C1C]">
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            {mode === 'register' && (
              <>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-[#374151]">Full Name</label>
                  <div className="relative">
                    <User className="pointer-events-none absolute left-3.5 top-1/2 z-10 h-4 w-4 -translate-y-1/2 text-[#9CA3AF]" />
                    <input
                      type="text"
                      required
                      value={form.name}
                      onChange={(e) => setForm({ ...form, name: e.target.value })}
                      className="earthy-input pl-10"
                      placeholder="e.g. Anitha Rajendran"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="mb-1 block text-xs font-semibold text-[#374151]">Role</label>
                    <select
                      value={form.role}
                      onChange={(e) => setForm({ ...form, role: e.target.value })}
                      className="earthy-input"
                    >
                      <option value="artisan">Artisan</option>
                      <option value="production_manager">Production Manager</option>
                      <option value="admin">Admin</option>
                    </select>
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-semibold text-[#374151]">Village</label>
                    <div className="relative">
                      <MapPin className="pointer-events-none absolute left-3.5 top-1/2 z-10 h-4 w-4 -translate-y-1/2 text-[#9CA3AF]" />
                      <input
                        type="text"
                        value={form.village}
                        onChange={(e) => setForm({ ...form, village: e.target.value })}
                        className="earthy-input pl-10"
                        placeholder="Chettinad"
                      />
                    </div>
                  </div>
                </div>

                <div>
                  <label className="mb-1 block text-xs font-semibold text-[#374151]">Phone</label>
                  <div className="relative">
                    <Phone className="pointer-events-none absolute left-3.5 top-1/2 z-10 h-4 w-4 -translate-y-1/2 text-[#9CA3AF]" />
                    <input
                      type="text"
                      value={form.phone}
                      onChange={(e) => setForm({ ...form, phone: e.target.value })}
                      className="earthy-input pl-10"
                      placeholder="+91 98421 00000"
                    />
                  </div>
                </div>
              </>
            )}

            <div>
              <label className="mb-1 block text-xs font-semibold text-[#374151]">Email Address</label>
              <div className="relative">
                <Mail className="pointer-events-none absolute left-3.5 top-1/2 z-10 h-4 w-4 -translate-y-1/2 text-[#9CA3AF]" />
                <input
                  type="email"
                  required
                  autoComplete="email"
                  value={form.email}
                  onChange={(e) => setForm({ ...form, email: e.target.value })}
                  className="earthy-input pl-10"
                  placeholder="Enter your email address"
                />
              </div>
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-[#374151]">Password</label>
              <div className="relative">
                <Lock className="pointer-events-none absolute left-3.5 top-1/2 z-10 h-4 w-4 -translate-y-1/2 text-[#9CA3AF]" />
                <input
                  type="password"
                  required
                  minLength={6}
                  autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
                  value={form.password}
                  onChange={(e) => setForm({ ...form, password: e.target.value })}
                  className="earthy-input pl-10"
                  placeholder="Minimum 6 characters"
                />
              </div>
            </div>

            <button type="submit" disabled={loading} className="btn-primary w-full py-2.5">
              {loading && <Loader2 className="h-4 w-4 animate-spin" />}
              {mode === 'login' ? 'Sign In to Workspace' : 'Create Account'}
            </button>
          </form>
        </div>
      </motion.div>
    </div>
  );
}
