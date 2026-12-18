import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Activity,
  Bell,
  ChevronDown,
  HelpCircle,
  LayoutDashboard,
  LogOut,
  Menu,
  Shield,
  Sliders,
  User,
  X,
} from 'lucide-react';
import { PrimeLogo } from '../common/PrimeLogo';
import type { DashboardTab } from '../../types/dashboard';

interface DashboardLayoutProps {
  activeTab: DashboardTab;
  onSelectTab: (tab: DashboardTab) => void;
  onOpenLogout: () => void;
  unreadCount: number;
  userName: string | null;
  children: React.ReactNode;
}

const SIDEBAR_ITEMS: Array<{
  id: DashboardTab;
  label: string;
  Icon: React.ComponentType<{ className?: string }>;
}> = [
  { id: 'overview', label: 'Overview', Icon: LayoutDashboard },
  { id: 'profile', label: 'My Profile', Icon: User },
  { id: 'activity', label: 'Account Activity', Icon: Activity },
  { id: 'notifications', label: 'Notifications', Icon: Bell },
  { id: 'security', label: 'Security', Icon: Shield },
  { id: 'preferences', label: 'Preferences', Icon: Sliders },
  { id: 'support', label: 'Help & Support', Icon: HelpCircle },
];

const TAB_TITLES: Record<DashboardTab, string> = {
  overview: 'Dashboard Overview',
  profile: 'My Profile',
  activity: 'Account Activity',
  notifications: 'Notification Center',
  security: 'Account Security',
  preferences: 'Preferences',
  support: 'Help & Support',
};

export const DashboardLayout: React.FC<DashboardLayoutProps> = ({
  activeTab,
  onSelectTab,
  onOpenLogout,
  unreadCount,
  userName,
  children,
}) => {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [dropdownOpen, setDropdownOpen] = useState(false);

  const handleNav = (tab: DashboardTab) => {
    onSelectTab(tab);
    setSidebarOpen(false);
  };

  return (
    <div className="flex min-h-screen w-full overflow-x-hidden bg-[#03020A] text-white">
      {/* Desktop Sidebar */}
      <aside
        aria-label="Dashboard Sidebar"
        className="hidden w-64 shrink-0 flex-col justify-between border-r border-[#9B46FF]/25 bg-[#080412] p-4 lg:flex"
      >
        <div>
          <Link to="/" className="flex items-center gap-2.5 px-2 py-2">
            <PrimeLogo size={32} />
            <span className="font-display text-sm font-bold tracking-[0.14em] text-white uppercase">
              PRIME EVOLVES
            </span>
          </Link>

          <nav className="mt-6 space-y-1">
            {SIDEBAR_ITEMS.map(({ id, label, Icon }) => {
              const active = activeTab === id;
              return (
                <button
                  key={id}
                  type="button"
                  onClick={() => handleNav(id)}
                  aria-current={active ? 'page' : undefined}
                  className={`flex w-full items-center justify-between rounded-xl px-3.5 py-2.5 text-xs font-semibold transition-all ${
                    active
                      ? 'border border-[#B44CFF]/70 bg-[#8B20FF]/25 text-white shadow-[0_0_16px_rgba(139,32,255,0.35)]'
                      : 'border border-transparent text-[#C9B8E8] hover:bg-white/5 hover:text-white'
                  }`}
                >
                  <span className="flex items-center gap-2.5">
                    <Icon className="h-4 w-4 text-[#B44CFF]" />
                    <span>{label}</span>
                  </span>
                  {id === 'notifications' && unreadCount > 0 && (
                    <span className="rounded-full bg-[#8B20FF] px-1.5 py-0.5 text-[10px] font-bold text-white">
                      {unreadCount}
                    </span>
                  )}
                </button>
              );
            })}
          </nav>
        </div>

        <button
          type="button"
          onClick={onOpenLogout}
          className="flex w-full items-center gap-2.5 rounded-xl border border-rose-500/30 bg-rose-500/10 px-3.5 py-2.5 text-xs font-semibold text-rose-300 transition-colors hover:bg-rose-500/20"
        >
          <LogOut className="h-4 w-4" />
          <span>Logout</span>
        </button>
      </aside>

      {/* Mobile Collapsible Sidebar Drawer */}
      {sidebarOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div
            className="fixed inset-0 bg-black/70 backdrop-blur-sm"
            onClick={() => setSidebarOpen(false)}
          />
          <aside className="relative z-10 flex w-64 flex-col justify-between border-r border-[#9B46FF]/35 bg-[#080412] p-4">
            <div>
              <div className="flex items-center justify-between">
                <Link to="/" className="flex items-center gap-2">
                  <PrimeLogo size={28} />
                  <span className="font-display text-xs font-bold tracking-widest text-white uppercase">
                    PRIME EVOLVES
                  </span>
                </Link>
                <button
                  type="button"
                  onClick={() => setSidebarOpen(false)}
                  aria-label="Close sidebar"
                  className="rounded-lg p-1 text-[#C9B8E8]"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
              <nav className="mt-6 space-y-1">
                {SIDEBAR_ITEMS.map(({ id, label, Icon }) => (
                  <button
                    key={id}
                    type="button"
                    onClick={() => handleNav(id)}
                    className={`flex w-full items-center gap-2.5 rounded-xl px-3 py-2.5 text-xs font-semibold ${
                      activeTab === id
                        ? 'bg-[#8B20FF]/25 text-white'
                        : 'text-[#C9B8E8] hover:bg-white/5'
                    }`}
                  >
                    <Icon className="h-4 w-4 text-[#B44CFF]" />
                    <span>{label}</span>
                  </button>
                ))}
              </nav>
            </div>
            <button
              type="button"
              onClick={() => {
                setSidebarOpen(false);
                onOpenLogout();
              }}
              className="flex w-full items-center gap-2.5 rounded-xl border border-rose-500/30 bg-rose-500/10 px-3 py-2.5 text-xs font-semibold text-rose-300"
            >
              <LogOut className="h-4 w-4" />
              <span>Logout</span>
            </button>
          </aside>
        </div>
      )}

      {/* Main Content Area */}
      <div className="flex min-w-0 flex-1 flex-col">
        {/* Top Navigation */}
        <header className="sticky top-0 z-30 flex items-center justify-between border-b border-[#9B46FF]/20 bg-[#070312]/90 px-4 py-3 backdrop-blur-md sm:px-6">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              aria-label="Open sidebar menu"
              className="rounded-lg border border-[#9B46FF]/40 bg-[#120726] p-1.5 text-white lg:hidden"
            >
              <Menu className="h-4 w-4" />
            </button>
            <h1 className="font-display text-sm font-bold tracking-wider text-white uppercase sm:text-base">
              {TAB_TITLES[activeTab]}
            </h1>
          </div>

          <div className="relative flex items-center gap-3">
            <button
              type="button"
              onClick={() => onSelectTab('notifications')}
              aria-label="Open notifications"
              className="relative rounded-xl border border-white/10 bg-white/5 p-2 text-[#C9B8E8] hover:border-[#9B46FF]/50 hover:text-white"
            >
              <Bell className="h-4 w-4" />
              {unreadCount > 0 && (
                <span className="absolute -top-1 -right-1 flex h-4 w-4 items-center justify-center rounded-full bg-[#8B20FF] text-[9px] font-bold text-white">
                  {unreadCount}
                </span>
              )}
            </button>

            <button
              type="button"
              onClick={() => setDropdownOpen((d) => !d)}
              aria-expanded={dropdownOpen}
              className="flex items-center gap-2 rounded-xl border border-white/10 bg-white/5 px-2.5 py-1.5 text-xs hover:border-[#9B46FF]/50"
            >
              <span className="flex h-7 w-7 items-center justify-center rounded-full bg-[#8B20FF]/35 text-xs font-bold text-white">
                {userName ? userName[0].toUpperCase() : 'U'}
              </span>
              <span className="hidden text-[#E6DCF8] sm:inline">
                {userName || 'Account'}
              </span>
              <ChevronDown className="h-3.5 w-3.5 text-[#A996CC]" />
            </button>

            {dropdownOpen && (
              <div className="feature-card-surface absolute top-full right-0 z-40 mt-2 w-44 rounded-xl p-1.5 text-xs shadow-2xl">
                <button
                  type="button"
                  onClick={() => {
                    setDropdownOpen(false);
                    onSelectTab('profile');
                  }}
                  className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-left text-[#E6DCF8] hover:bg-white/10"
                >
                  <User className="h-3.5 w-3.5 text-[#B44CFF]" />
                  <span>My Profile</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setDropdownOpen(false);
                    onSelectTab('preferences');
                  }}
                  className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-left text-[#E6DCF8] hover:bg-white/10"
                >
                  <Sliders className="h-3.5 w-3.5 text-[#B44CFF]" />
                  <span>Preferences</span>
                </button>
                <div className="my-1 h-px bg-white/10" />
                <button
                  type="button"
                  onClick={() => {
                    setDropdownOpen(false);
                    onOpenLogout();
                  }}
                  className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-left text-rose-300 hover:bg-rose-500/15"
                >
                  <LogOut className="h-3.5 w-3.5" />
                  <span>Logout</span>
                </button>
              </div>
            )}
          </div>
        </header>

        <main className="mx-auto w-full max-w-[1320px] flex-1 p-4 sm:p-6">
          {children}
        </main>
      </div>
    </div>
  );
};
