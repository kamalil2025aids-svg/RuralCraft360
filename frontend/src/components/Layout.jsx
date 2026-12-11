import React, { useState, useEffect, useRef } from 'react';
import { NavLink, Link, Outlet, useNavigate, useLocation } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import {
  LayoutDashboard,
  ShoppingBag,
  Package,
  Boxes,
  Factory,
  Users,
  CalendarCheck,
  Wallet,
  ShieldCheck,
  BrainCircuit,
  Mic,
  QrCode,
  FileBarChart2,
  Settings,
  LogOut,
  Bell,
  Menu,
  X,
  Search,
  ChevronDown,
  Sparkles,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { apiRequest } from '../services/api';
import DemoBadge from './DemoBadge';
import BrandLogo from './BrandLogo';
import FloatingVoiceAssistant from './FloatingVoiceAssistant';
import ThreeAmbientBackdrop from './ThreeAmbientBackdrop';

const DIRECT_LINKS = [
  { to: '/', label: 'Dashboard', icon: LayoutDashboard, roles: ['admin', 'production_manager', 'artisan'] },
  { to: '/orders', label: 'Orders', icon: ShoppingBag, roles: ['admin', 'production_manager'] },
  { to: '/products', label: 'Products', icon: Package, roles: ['admin', 'production_manager', 'artisan'] },
  { to: '/inventory', label: 'Inventory', icon: Boxes, roles: ['admin', 'production_manager'] },
  { to: '/production', label: 'Production', icon: Factory, roles: ['admin', 'production_manager', 'artisan'] },
];

const DROPDOWN_MENUS = [
  {
    id: 'workforce',
    label: 'Workforce & QC',
    icon: Users,
    items: [
      { to: '/artisans', label: 'Artisans', desc: 'Profiles, skills & village clusters', icon: Users, roles: ['admin', 'production_manager'] },
      { to: '/attendance', label: 'Attendance', desc: 'Daily shifts & monthly hours', icon: CalendarCheck, roles: ['admin', 'production_manager', 'artisan'] },
      { to: '/payments', label: 'Payments', desc: 'Piece-rate wages & vouchers', icon: Wallet, roles: ['admin', 'production_manager', 'artisan'] },
      { to: '/quality', label: 'Quality Control', desc: 'Photo upload & quality verification', icon: ShieldCheck, roles: ['admin', 'production_manager'] },
    ],
  },
  {
    id: 'intelligence',
    label: 'AI & Traceability',
    icon: BrainCircuit,
    items: [
      { to: '/ai-insights', label: 'AI Insights', desc: 'Demand forecast, shortages & Waste-to-Wealth', icon: BrainCircuit, roles: ['admin', 'production_manager'] },
      { to: '/voice', label: 'Voice Assistant', desc: 'Tamil & English hands-free ERP', icon: Mic, roles: ['admin', 'production_manager', 'artisan'] },
      { to: '/qr-tracking', label: 'QR Tracking', desc: 'Batch QR codes & village provenance', icon: QrCode, roles: ['admin', 'production_manager', 'artisan'] },
    ],
  },
  {
    id: 'system',
    label: 'Reports & Admin',
    icon: FileBarChart2,
    items: [
      { to: '/reports', label: 'Reports', desc: 'Audit summaries & CSV export', icon: FileBarChart2, roles: ['admin', 'production_manager'] },
      { to: '/settings', label: 'Settings', desc: 'Voice language & system health', icon: Settings, roles: ['admin', 'production_manager', 'artisan'] },
    ],
  },
];

export default function Layout() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [openDropdown, setOpenDropdown] = useState(null);
  const [notifOpen, setNotifOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [searchOpen, setSearchOpen] = useState(false);
  const [notifications, setNotifications] = useState([]);

  const navMenuRef = useRef(null);
  const notifRef = useRef(null);
  const profileRef = useRef(null);
  const searchRef = useRef(null);
  const searchInputRef = useRef(null);

  const fetchNotifications = async () => {
    try {
      const data = await apiRequest('/notifications');
      setNotifications(data);
    } catch {
      // silent
    }
  };

  useEffect(() => {
    fetchNotifications();
  }, []);

  useEffect(() => {
    const handleClickOutside = (e) => {
      if (navMenuRef.current && !navMenuRef.current.contains(e.target)) setOpenDropdown(null);
      if (notifRef.current && !notifRef.current.contains(e.target)) setNotifOpen(false);
      if (profileRef.current && !profileRef.current.contains(e.target)) setProfileOpen(false);
      if (searchRef.current && !searchRef.current.contains(e.target)) setSearchOpen(false);
    };
    const handleKeyDown = (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setSearchOpen(true);
        setTimeout(() => searchInputRef.current?.focus(), 40);
      }
      if (e.key === 'Escape') {
        setOpenDropdown(null);
        setSearchOpen(false);
        setNotifOpen(false);
        setProfileOpen(false);
        setMobileOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, []);

  const unreadCount = notifications.filter((n) => !n.read).length;

  const markAllRead = async () => {
    try {
      await apiRequest('/notifications/read-all', { method: 'PATCH' });
      setNotifications((prev) => prev.map((n) => ({ ...n, read: true })));
    } catch {
      // silent
    }
  };

  const userRole = user?.role || 'artisan';
  const visibleDirect = DIRECT_LINKS.filter((item) => item.roles.includes(userRole));
  const visibleDropdowns = DROPDOWN_MENUS.map((menu) => ({
    ...menu,
    items: menu.items.filter((item) => item.roles.includes(userRole)),
  })).filter((menu) => menu.items.length > 0);

  const allAllowedItems = [...visibleDirect, ...visibleDropdowns.flatMap((m) => m.items)];
  const filteredSearchItems = allAllowedItems.filter((item) =>
    item.label.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  const roleLabels = {
    admin: 'Admin',
    production_manager: 'Production Manager',
    artisan: 'Artisan',
  };

  const initials = (user?.name || 'GC')
    .split(' ')
    .map((p) => p[0])
    .slice(0, 2)
    .join('')
    .toUpperCase();

  return (
    <div className="relative flex min-h-screen flex-col bg-[#F6F8FA] text-[#111827]">
      <ThreeAmbientBackdrop />

      {/* Zoho-Grade Crisp Top Navigation System (Brand Emerald Header + Soft Sage Sub-Bar) */}
      <header className="no-print sticky top-0 z-30 shadow-sm">
        {/* Tier 1: Deep Brand Emerald-Teal Header (Zero Navy Blue, Zero Plain White) */}
        <div className="border-b border-[#0B5B55] bg-gradient-to-r from-[#0F766E] to-[#115E59] text-white">
          <div className="mx-auto flex h-16 max-w-[1440px] items-center justify-between gap-3 px-4 sm:px-6 lg:px-8">
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => setMobileOpen((p) => !p)}
                className="rounded-xl border border-white/20 bg-white/10 p-2 text-white lg:hidden"
                title="Toggle navigation menu"
              >
                {mobileOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
              </button>

              <Link to="/" className="flex items-center gap-3">
                <motion.div whileHover={{ scale: 1.05 }} className="shadow-sm">
                  <BrandLogo size={38} />
                </motion.div>
                <div>
                  <h1 className="font-editorial text-base font-bold leading-tight text-white">
                    RuralCraft 360
                  </h1>
                  <p className="hidden text-[11px] font-medium text-[#CCFBF1] sm:block">
                    Rural Artisan Suite
                  </p>
                </div>
              </Link>

              <div className="hidden xl:block">
                <span className="inline-flex items-center gap-1.5 rounded-full border border-white/20 bg-white/10 px-2.5 py-0.5 text-xs font-medium text-[#E6FFFA]">
                  <Sparkles className="h-3 w-3 text-[#FDE68A]" />
                  Demo Data • Handmade Eco-Bags
                </span>
              </div>
            </div>

            {/* Center Quick Search (Ctrl+K) */}
            <div ref={searchRef} className="relative hidden max-w-sm flex-1 md:block">
              <div className="relative">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#CCFBF1]" />
                <input
                  ref={searchInputRef}
                  type="text"
                  value={searchQuery}
                  onFocus={() => setSearchOpen(true)}
                  onChange={(e) => {
                    setSearchQuery(e.target.value);
                    setSearchOpen(true);
                  }}
                  placeholder="Search modules... (Ctrl+K)"
                  className="w-full rounded-xl border border-white/20 bg-white/10 py-1.5 pl-9 pr-3 text-xs text-white placeholder-[#CCFBF1]/80 transition focus:border-white/50 focus:bg-white/15 focus:outline-none"
                />
              </div>

              <AnimatePresence>
                {searchOpen && (
                  <motion.div
                    initial={{ opacity: 0, y: 6 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: 4 }}
                    className="absolute left-0 right-0 top-10 z-50 overflow-hidden rounded-xl border border-[#CBD5E1] bg-[#F8FAFC] shadow-2xl"
                  >
                    <div className="max-h-64 divide-y divide-[#E5E7EB] overflow-y-auto">
                      {filteredSearchItems.length === 0 ? (
                        <p className="p-3 text-center text-xs text-[#6B7280]">No matching module</p>
                      ) : (
                        filteredSearchItems.map((item) => {
                          const Icon = item.icon;
                          return (
                            <button
                              key={item.to}
                              type="button"
                              onClick={() => {
                                navigate(item.to);
                                setSearchOpen(false);
                                setSearchQuery('');
                              }}
                              className="flex w-full items-center gap-2.5 px-3.5 py-2 text-left text-xs font-medium text-[#111827] transition hover:bg-[#E2ECE9]"
                            >
                              <Icon className="h-3.5 w-3.5 text-[#0F766E]" />
                              <span>{item.label}</span>
                            </button>
                          );
                        })
                      )}
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>

            {/* Right Utilities */}
            <div className="flex items-center gap-2 sm:gap-2.5">
              <Link
                to="/craft-story"
                className="hidden items-center gap-1.5 rounded-xl border border-white/25 bg-white/10 px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-white/20 sm:inline-flex"
              >
                <Sparkles className="h-3.5 w-3.5 text-[#FDE68A]" />
                3D Showcase
              </Link>

              <div ref={notifRef} className="relative">
                <motion.button
                  whileTap={{ scale: 0.94 }}
                  type="button"
                  onClick={() => {
                    setNotifOpen((p) => !p);
                    setProfileOpen(false);
                    setOpenDropdown(null);
                    fetchNotifications();
                  }}
                  className="relative rounded-xl border border-white/20 bg-white/10 p-2 text-white transition hover:bg-white/20"
                  title="Notifications"
                >
                  <Bell className="h-4 w-4" />
                  {unreadCount > 0 && (
                    <span className="absolute -right-1 -top-1 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-[#F59E0B] px-1 text-[10px] font-bold text-[#111827]">
                      {unreadCount}
                    </span>
                  )}
                </motion.button>

                <AnimatePresence>
                  {notifOpen && (
                    <motion.div
                      initial={{ opacity: 0, y: 8, scale: 0.96 }}
                      animate={{ opacity: 1, y: 0, scale: 1 }}
                      exit={{ opacity: 0, y: 6, scale: 0.96 }}
                      transition={{ duration: 0.16 }}
                      className="absolute right-0 top-11 z-50 w-80 rounded-2xl border border-[#CBD5E1] bg-[#F8FAFC] text-[#111827] shadow-2xl"
                    >
                      <div className="flex items-center justify-between border-b border-[#E2E8F0] bg-[#E6EFEA] px-4 py-2.5">
                        <span className="text-xs font-semibold text-[#111827]">Notifications</span>
                        <button
                          type="button"
                          onClick={markAllRead}
                          className="text-xs font-semibold text-[#0F766E] hover:underline"
                        >
                          Mark all read
                        </button>
                      </div>
                      <div className="max-h-72 divide-y divide-[#E2E8F0] overflow-y-auto">
                        {notifications.length === 0 ? (
                          <p className="p-4 text-center text-xs text-[#6B7280]">No notifications</p>
                        ) : (
                          notifications.slice(0, 8).map((n) => (
                            <div key={n._id} className={`p-3 text-xs ${n.read ? 'opacity-60' : 'bg-[#ECFDF5]'}`}>
                              <p className="font-semibold text-[#111827]">{n.title}</p>
                              <p className="mt-0.5 text-[#4B5563]">{n.message}</p>
                            </div>
                          ))
                        )}
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>

              <div ref={profileRef} className="relative">
                <button
                  type="button"
                  onClick={() => {
                    setProfileOpen((p) => !p);
                    setNotifOpen(false);
                    setOpenDropdown(null);
                  }}
                  className="flex items-center gap-2 rounded-xl border border-white/20 bg-white/10 py-1 pl-1.5 pr-2.5 text-left transition hover:bg-white/20"
                >
                  <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-white text-[11px] font-bold text-[#0F766E]">
                    {initials}
                  </div>
                  <div className="hidden text-left sm:block">
                    <p className="text-xs font-semibold leading-none text-white">{user?.name}</p>
                    <p className="mt-0.5 text-[10px] leading-none text-[#CCFBF1]">
                      {roleLabels[user?.role] || user?.role}
                    </p>
                  </div>
                  <ChevronDown className="h-3.5 w-3.5 text-[#CCFBF1]" />
                </button>

                <AnimatePresence>
                  {profileOpen && (
                    <motion.div
                      initial={{ opacity: 0, y: 8, scale: 0.96 }}
                      animate={{ opacity: 1, y: 0, scale: 1 }}
                      exit={{ opacity: 0, y: 6, scale: 0.96 }}
                      transition={{ duration: 0.16 }}
                      className="absolute right-0 top-11 z-50 w-56 overflow-hidden rounded-2xl border border-[#CBD5E1] bg-[#F8FAFC] text-[#111827] shadow-2xl"
                    >
                      <div className="border-b border-[#E2E8F0] bg-[#EEF2F6] px-4 py-3">
                        <p className="truncate text-xs font-bold text-[#111827]">{user?.name}</p>
                        <p className="truncate text-[11px] text-[#6B7280]">{user?.email}</p>
                        <span className="mt-1.5 inline-block rounded-full border border-[#99F6E4] bg-[#CCFBF1] px-2 py-0.5 text-[10px] font-semibold text-[#0F766E]">
                          {roleLabels[user?.role]} • {user?.village}
                        </span>
                      </div>
                      <div className="p-1.5 text-xs">
                        <button
                          type="button"
                          onClick={() => {
                            navigate('/settings');
                            setProfileOpen(false);
                          }}
                          className="flex w-full items-center gap-2 rounded-xl px-3 py-2 font-medium text-[#374151] hover:bg-[#E2ECE9]"
                        >
                          <Settings className="h-3.5 w-3.5 text-[#0F766E]" /> Profile & Settings
                        </button>
                        <button
                          type="button"
                          onClick={handleLogout}
                          className="flex w-full items-center gap-2 rounded-xl px-3 py-2 font-medium text-[#DC2626] hover:bg-[#FEE2E2]"
                        >
                          <LogOut className="h-3.5 w-3.5" /> Sign Out
                        </button>
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            </div>
          </div>
        </div>

        {/* Tier 2: Soft Tinted Slate-Sage Horizontal Sub-Navbar (Not White) */}
        <nav ref={navMenuRef} className="hidden border-b border-[#CBD5E1] bg-[#E6EFEA] lg:block">
          <div className="mx-auto flex max-w-[1440px] items-center gap-1 px-4 py-1.5 sm:px-6 lg:px-8">
            {visibleDirect.map((item) => {
              const Icon = item.icon;
              const isActive =
                item.to === '/' ? location.pathname === '/' : location.pathname.startsWith(item.to);
              return (
                <NavLink
                  key={item.to}
                  to={item.to}
                  end={item.to === '/'}
                  onClick={() => setOpenDropdown(null)}
                  className="relative flex items-center gap-2 rounded-xl px-3.5 py-2 text-xs font-semibold transition"
                >
                  {isActive && (
                    <motion.span
                      layoutId="activeTopNavPill"
                      transition={{ type: 'spring', stiffness: 380, damping: 32 }}
                      className="absolute inset-0 rounded-xl bg-[#0F766E] shadow-sm"
                    />
                  )}
                  <Icon
                    className={`relative z-10 h-3.5 w-3.5 ${
                      isActive ? 'text-white' : 'text-[#0F766E]'
                    }`}
                  />
                  <span
                    className={`relative z-10 ${
                      isActive ? 'text-white' : 'text-[#111827] hover:text-[#0F766E]'
                    }`}
                  >
                    {item.label}
                  </span>
                </NavLink>
              );
            })}

            <div className="mx-1.5 h-5 w-px bg-[#C4D6CE]" />

            {visibleDropdowns.map((group) => {
              const GroupIcon = group.icon;
              const activeChild = group.items.find((it) => location.pathname.startsWith(it.to));
              const isOpen = openDropdown === group.id;
              return (
                <div key={group.id} className="relative">
                  <button
                    type="button"
                    onClick={() => setOpenDropdown(isOpen ? null : group.id)}
                    className={`relative flex items-center gap-2 rounded-xl px-3.5 py-2 text-xs font-semibold transition ${
                      activeChild
                        ? 'text-white'
                        : 'text-[#111827] hover:bg-[#D7E6E0] hover:text-[#0F766E]'
                    }`}
                  >
                    {activeChild && (
                      <motion.span
                        layoutId="activeTopNavPill"
                        transition={{ type: 'spring', stiffness: 380, damping: 32 }}
                        className="absolute inset-0 rounded-xl bg-[#0F766E] shadow-sm"
                      />
                    )}
                    <GroupIcon
                      className={`relative z-10 h-3.5 w-3.5 ${
                        activeChild ? 'text-white' : 'text-[#0F766E]'
                      }`}
                    />
                    <span className="relative z-10">
                      {activeChild ? activeChild.label : group.label}
                    </span>
                    <ChevronDown
                      className={`relative z-10 h-3.5 w-3.5 transition-transform ${
                        isOpen ? 'rotate-180' : ''
                      }`}
                    />
                  </button>

                  <AnimatePresence>
                    {isOpen && (
                      <motion.div
                        initial={{ opacity: 0, y: 8, scale: 0.97 }}
                        animate={{ opacity: 1, y: 0, scale: 1 }}
                        exit={{ opacity: 0, y: 6, scale: 0.97 }}
                        transition={{ duration: 0.16 }}
                        className="absolute left-0 top-11 z-50 w-72 overflow-hidden rounded-2xl border border-[#CBD5E1] bg-[#F8FAFC] p-1.5 shadow-2xl"
                      >
                        {group.items.map((sub) => {
                          const SubIcon = sub.icon;
                          const subActive = location.pathname.startsWith(sub.to);
                          return (
                            <Link
                              key={sub.to}
                              to={sub.to}
                              onClick={() => setOpenDropdown(null)}
                              className={`flex items-start gap-3 rounded-xl px-3 py-2.5 transition ${
                                subActive ? 'bg-[#E6EFEA]' : 'hover:bg-[#EEF2F6]'
                              }`}
                            >
                              <div
                                className={`mt-0.5 rounded-lg p-1.5 ${
                                  subActive
                                    ? 'bg-[#0F766E] text-white'
                                    : 'border border-[#D1D5DB] bg-[#E6EFEA] text-[#0F766E]'
                                }`}
                              >
                                <SubIcon className="h-3.5 w-3.5" />
                              </div>
                              <div>
                                <p className="text-xs font-semibold text-[#111827]">{sub.label}</p>
                                <p className="text-[11px] text-[#6B7280]">{sub.desc}</p>
                              </div>
                            </Link>
                          );
                        })}
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>
              );
            })}
          </div>
        </nav>

        {/* Mobile Drawer Menu */}
        <AnimatePresence>
          {mobileOpen && (
            <motion.div
              initial={{ height: 0, opacity: 0 }}
              animate={{ height: 'auto', opacity: 1 }}
              exit={{ height: 0, opacity: 0 }}
              className="overflow-hidden border-t border-[#0B5B55] bg-[#0D625B] lg:hidden"
            >
              <div className="grid grid-cols-2 gap-1.5 p-3 sm:grid-cols-3">
                {allAllowedItems.map((item) => {
                  const Icon = item.icon;
                  const isActive =
                    item.to === '/' ? location.pathname === '/' : location.pathname.startsWith(item.to);
                  return (
                    <NavLink
                      key={item.to}
                      to={item.to}
                      end={item.to === '/'}
                      onClick={() => setMobileOpen(false)}
                      className={`flex items-center gap-2 rounded-xl px-3 py-2 text-xs font-semibold ${
                        isActive
                          ? 'bg-white text-[#0F766E]'
                          : 'border border-white/15 bg-white/10 text-white'
                      }`}
                    >
                      <Icon className="h-3.5 w-3.5 shrink-0" />
                      <span className="truncate">{item.label}</span>
                    </NavLink>
                  );
                })}
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </header>

      {/* Full-Width Main Workspace */}
      <main className="relative z-10 mx-auto w-full max-w-[1440px] flex-1 p-4 sm:p-6 lg:px-8">
        <AnimatePresence mode="wait">
          <motion.div
            key={location.pathname}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
          >
            <Outlet />
          </motion.div>
        </AnimatePresence>
      </main>

      <FloatingVoiceAssistant />
    </div>
  );
}
