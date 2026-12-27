import React, { useEffect, useRef, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import {
  ArrowRight,
  ChevronDown,
  LayoutDashboard,
  LogOut,
  Menu,
  User as UserIcon,
  X,
} from 'lucide-react';
import { AnimatePresence, motion } from 'framer-motion';
import { useAuth } from '../../context/AuthContext';

const NAV_LINKS = [
  { label: 'Markets', path: '/markets' },
  { label: 'Trading', path: '/trading' },
  { label: 'Platform', path: '/platform' },
  { label: 'Education', path: '/education' },
  { label: 'About', path: '/about' },
];

function getInitials(name: string, email: string): string {
  const source = name.trim() || email.trim();
  if (!source) return 'U';
  const parts = source.split(/\s+/).filter(Boolean);
  if (parts.length >= 2) {
    return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
  }
  return source.slice(0, 2).toUpperCase();
}

export const Navbar: React.FC = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const { user, isLoading, logout } = useAuth();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const onDocClick = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', onDocClick);
    return () => document.removeEventListener('mousedown', onDocClick);
  }, []);

  useEffect(() => {
    setMenuOpen(false);
    setMobileOpen(false);
  }, [location.pathname]);

  // Highlight "Markets" on homepage "/" to match the reference screenshot's active pill
  const isLinkActive = (path: string) => {
    if (location.pathname === '/' && path === '/markets') return true;
    return location.pathname === path;
  };

  const handleLogout = async () => {
    setMenuOpen(false);
    setMobileOpen(false);
    await logout();
    navigate('/', { replace: true });
  };

  return (
    <header className="relative z-30 w-full bg-black/35 backdrop-blur-sm">
      <nav
        aria-label="Main navigation"
        className="mx-auto flex max-w-[1536px] items-center justify-between px-4 py-2 sm:px-6 lg:px-8"
      >
        {/* Left: Brand Logo & Name */}
        <Link
          to="/"
          className="group flex items-center gap-3 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#B44CFF] rounded-lg px-1"
        >
          <img
            src="/assets/logo/camel-logo.png"
            alt="PRIME EVOLVES"
            className="h-8 w-auto object-contain transition-transform duration-300 group-hover:scale-105 sm:h-9"
          />
          <span className="font-display text-sm font-bold tracking-[0.14em] text-white uppercase sm:text-[15px]">
            PRIME EVOLVES
          </span>
        </Link>

        {/* Center: Desktop Navigation Links */}
        <ul className="hidden items-center gap-2 lg:flex xl:gap-5">
          {NAV_LINKS.map((item) => {
            const active = isLinkActive(item.path);
            return (
              <li key={item.path}>
                <Link
                  to={item.path}
                  className={`inline-flex items-center rounded-full px-5 py-1.5 text-[13px] font-medium tracking-wide transition-all duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#B44CFF] ${
                    active
                      ? 'border border-[#9B46FF]/80 bg-[#8B20FF]/15 text-white shadow-[0_0_20px_rgba(139,32,255,0.42)]'
                      : 'border border-transparent text-[#E6DCF8] hover:border-[#9B46FF]/45 hover:bg-[#8B20FF]/10 hover:text-white'
                  }`}
                >
                  {item.label}
                </Link>
              </li>
            );
          })}
        </ul>

        {/* Right: Auth-Aware Desktop Controls */}
        <div className="hidden items-center gap-5 lg:flex">
          {!isLoading && !user && (
            <>
              <Link
                to="/login"
                className="text-[13px] font-medium text-[#E6DCF8] transition-colors hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#B44CFF] rounded-md px-2 py-1"
              >
                Login
              </Link>
              <Link
                to="/get-started"
                className="group inline-flex items-center gap-1.5 rounded-full bg-gradient-to-r from-[#9D3BFF] via-[#8B20FF] to-[#6B18E8] px-5 py-2 text-[13px] font-semibold text-white shadow-[0_0_24px_rgba(139,32,255,0.7)] transition-all duration-200 hover:scale-[1.03] hover:shadow-[0_0_32px_rgba(180,76,255,0.9)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
              >
                <span>Get Started</span>
                <ArrowRight className="h-3.5 w-3.5 transition-transform duration-200 group-hover:translate-x-0.5" />
              </Link>
            </>
          )}

          {!isLoading && user && (
            <div ref={menuRef} className="relative">
              <button
                type="button"
                onClick={() => setMenuOpen((prev) => !prev)}
                aria-expanded={menuOpen}
                aria-haspopup="menu"
                className="inline-flex items-center gap-2.5 rounded-full border border-[#9B46FF]/55 bg-[#120726]/85 px-2.5 py-1.5 pr-3.5 text-xs font-medium text-white transition-colors hover:border-[#B44CFF]"
              >
                <span className="flex h-7 w-7 items-center justify-center rounded-full bg-gradient-to-br from-[#9D3BFF] to-[#6B18E8] text-[11px] font-bold text-white">
                  {getInitials(user.full_name, user.email)}
                </span>
                <span className="max-w-[140px] truncate">
                  {user.full_name || user.email}
                </span>
                <ChevronDown className="h-3.5 w-3.5 text-[#C9B8E8]" />
              </button>

              {menuOpen && (
                <div
                  role="menu"
                  className="absolute right-0 mt-2 w-56 rounded-2xl border border-[#9B46FF]/40 bg-[#0B0518]/95 p-1.5 shadow-[0_12px_40px_rgba(0,0,0,0.65)] backdrop-blur-xl"
                >
                  <div className="border-b border-white/10 px-3 py-2 mb-1">
                    <p className="truncate text-xs font-semibold text-white">
                      {user.full_name || 'Member'}
                    </p>
                    <p className="truncate text-[11px] text-[#B8A6DA]">{user.email}</p>
                  </div>
                  <Link
                    role="menuitem"
                    to="/profile"
                    onClick={() => setMenuOpen(false)}
                    className="flex items-center gap-2.5 rounded-xl px-3 py-2 text-xs text-[#E6DCF8] transition-colors hover:bg-[#8B20FF]/20 hover:text-white"
                  >
                    <UserIcon className="h-3.5 w-3.5 text-[#D79EFF]" />
                    <span>Profile</span>
                  </Link>
                  <Link
                    role="menuitem"
                    to="/dashboard"
                    onClick={() => setMenuOpen(false)}
                    className="flex items-center gap-2.5 rounded-xl px-3 py-2 text-xs text-[#E6DCF8] transition-colors hover:bg-[#8B20FF]/20 hover:text-white"
                  >
                    <LayoutDashboard className="h-3.5 w-3.5 text-[#D79EFF]" />
                    <span>Dashboard</span>
                  </Link>
                  <button
                    role="menuitem"
                    type="button"
                    onClick={handleLogout}
                    className="mt-1 flex w-full items-center gap-2.5 rounded-xl border-t border-white/10 px-3 py-2 pt-2.5 text-left text-xs text-rose-300 transition-colors hover:bg-rose-500/15 hover:text-rose-200"
                  >
                    <LogOut className="h-3.5 w-3.5" />
                    <span>Sign Out</span>
                  </button>
                </div>
              )}
            </div>
          )}
        </div>

        {/* Mobile Hamburger */}
        <button
          type="button"
          onClick={() => setMobileOpen((prev) => !prev)}
          aria-expanded={mobileOpen}
          aria-label={mobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
          className="inline-flex h-10 w-10 items-center justify-center rounded-lg border border-[#9B46FF]/40 bg-[#180A2E]/70 text-white transition-colors hover:border-[#B44CFF] lg:hidden"
        >
          {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
        </button>
      </nav>

      {/* Mobile Navigation Drawer */}
      <AnimatePresence>
        {mobileOpen && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            transition={{ duration: 0.22 }}
            className="overflow-hidden border-b border-[#9B46FF]/35 bg-[#080412]/95 backdrop-blur-xl lg:hidden"
          >
            <div className="flex flex-col gap-2 px-5 py-4">
              {NAV_LINKS.map((item) => {
                const active = isLinkActive(item.path);
                return (
                  <Link
                    key={item.path}
                    to={item.path}
                    onClick={() => setMobileOpen(false)}
                    className={`rounded-xl px-4 py-2.5 text-sm font-medium transition-colors ${
                      active
                        ? 'border border-[#9B46FF]/70 bg-[#8B20FF]/20 text-white'
                        : 'text-[#C9B8E8] hover:bg-[#8B20FF]/10 hover:text-white'
                    }`}
                  >
                    {item.label}
                  </Link>
                );
              })}

              {!isLoading && !user && (
                <div className="mt-3 flex items-center gap-3 border-t border-white/10 pt-3">
                  <Link
                    to="/login"
                    onClick={() => setMobileOpen(false)}
                    className="flex-1 rounded-full border border-[#9B46FF]/50 py-2 text-center text-sm font-medium text-white hover:bg-[#8B20FF]/15"
                  >
                    Login
                  </Link>
                  <Link
                    to="/get-started"
                    onClick={() => setMobileOpen(false)}
                    className="flex-1 rounded-full bg-gradient-to-r from-[#9D3BFF] to-[#6B18E8] py-2 text-center text-sm font-semibold text-white shadow-[0_0_20px_rgba(139,32,255,0.65)]"
                  >
                    Get Started →
                  </Link>
                </div>
              )}

              {!isLoading && user && (
                <div className="mt-3 flex flex-col gap-2 border-t border-white/10 pt-3">
                  <div className="px-2 pb-1">
                    <p className="text-sm font-semibold text-white">
                      {user.full_name || 'Member'}
                    </p>
                    <p className="text-xs text-[#B8A6DA]">{user.email}</p>
                  </div>
                  <Link
                    to="/profile"
                    onClick={() => setMobileOpen(false)}
                    className="rounded-xl border border-[#9B46FF]/40 bg-[#8B20FF]/10 px-4 py-2 text-sm font-medium text-white"
                  >
                    Profile
                  </Link>
                  <Link
                    to="/dashboard"
                    onClick={() => setMobileOpen(false)}
                    className="rounded-xl border border-white/10 px-4 py-2 text-sm font-medium text-[#E6DCF8]"
                  >
                    Dashboard
                  </Link>
                  <button
                    type="button"
                    onClick={handleLogout}
                    className="rounded-xl border border-rose-500/40 bg-rose-500/15 px-4 py-2 text-left text-sm font-medium text-rose-200"
                  >
                    Sign Out
                  </button>
                </div>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </header>
  );
};
