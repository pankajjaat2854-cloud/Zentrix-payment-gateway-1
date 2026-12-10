import React, { useState } from 'react';
import {
  BarChart3,
  ChevronDown,
  ChevronRight,
  CreditCard,
  History,
  KeyRound,
  LayoutDashboard,
  Link2,
  LogOut,
  Menu,
  Send,
  Settings2,
  ShieldCheck,
  UserCircle2,
  Wallet,
  X,
} from 'lucide-react';
import type { MerchantProfile, NavSection } from '../types/gateway';
import { ProfileAvatar, ZPGLogo } from './ZPGLogo';

interface TopBarAndSidebarProps {
  activeSection: NavSection;
  onSelectSection: (section: NavSection) => void;
  onOpenFamAppPopup: () => void;
  onSignOut: () => Promise<void>;
  onAvatarTap: () => void;
  profile: MerchantProfile;
  isAdminAuthenticated: boolean;
}

export function TopBarAndSidebar({
  activeSection,
  onSelectSection,
  onOpenFamAppPopup,
  onSignOut,
  onAvatarTap,
  profile,
  isAdminAuthenticated,
}: TopBarAndSidebarProps) {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [payLinkExpanded, setPayLinkExpanded] = useState(true);
  const [cashierExpanded, setCashierExpanded] = useState(true);
  const [extraMenuOpen, setExtraMenuOpen] = useState(false);

  const navigate = (section: NavSection) => {
    onSelectSection(section);
    setSidebarOpen(false);
    setExtraMenuOpen(false);
  };

  const navBtnClass = (isActive: boolean) =>
    `w-full min-h-[44px] px-3.5 py-2.5 rounded-xl flex items-center justify-between text-left text-sm font-medium transition-colors whitespace-nowrap ${
      isActive
        ? 'bg-white text-blue-900 shadow-sm'
        : 'text-blue-50/90 hover:bg-white/12 hover:text-white'
    }`;

  const subNavBtnClass = (isActive: boolean) =>
    `w-full min-h-[40px] pl-10 pr-3.5 py-2 rounded-lg flex items-center gap-2.5 text-left text-xs font-medium transition-colors whitespace-nowrap ${
      isActive
        ? 'bg-white/20 text-white'
        : 'text-blue-100/80 hover:bg-white/10 hover:text-white'
    }`;

  return (
    <>
      {/* Top Bar */}
      <header className="sticky top-0 z-30 h-14 sm:h-16 bg-white/95 backdrop-blur-md border-b border-slate-200/80">
        <div className="max-w-7xl mx-auto h-full px-4 sm:px-6 flex items-center justify-between gap-4">
          {/* Top-left: ZPG logo + full name */}
          <button
            type="button"
            onClick={() => navigate('dashboard')}
            className="flex items-center gap-2.5 min-w-0 text-left focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 rounded-xl py-1"
          >
            <ZPGLogo className="w-9 h-9" />
            <span className="text-base sm:text-lg font-bold tracking-tight text-slate-900 truncate">
              Zentrix Payment Gateway
            </span>
          </button>

          {/* Top-right: Three-line hamburger button */}
          <button
            type="button"
            onClick={() => setSidebarOpen(true)}
            aria-label="Open navigation menu"
            aria-expanded={sidebarOpen}
            className="min-h-[44px] min-w-[44px] rounded-xl border border-slate-200 bg-white hover:bg-blue-50 hover:border-blue-200 text-slate-700 hover:text-blue-700 flex items-center justify-center transition-colors shrink-0 focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-600"
          >
            <Menu className="w-5 h-5" />
          </button>
        </div>
      </header>

      {/* Blurred Overlay + Slide-in Blue Sidebar */}
      {sidebarOpen && (
        <div className="fixed inset-0 z-50 flex justify-end">
          <div
            className="fixed inset-0 bg-slate-950/45 backdrop-blur-sm transition-opacity"
            onClick={() => {
              setSidebarOpen(false);
              setExtraMenuOpen(false);
            }}
            aria-hidden="true"
          />

          <aside
            aria-label="Primary Navigation"
            className="relative z-10 w-[84vw] max-w-[320px] h-full zpg-sidebar-gradient text-white shadow-2xl flex flex-col overflow-hidden"
          >
            {/* Sidebar Header with Profile Avatar & "3" Button */}
            <div className="px-5 pt-5 pb-4 border-b border-white/15 flex items-start justify-between gap-3">
              <div className="flex items-start gap-3.5 min-w-0">
                <div className="flex flex-col items-center gap-1.5 shrink-0">
                  <ProfileAvatar
                    name={profile.fullName}
                    avatarDataUrl={profile.avatarDataUrl}
                    size="sm"
                    onTap={onAvatarTap}
                    className="ring-2 ring-white/30 bg-white/15"
                  />
                  <button
                    type="button"
                    onClick={() => setExtraMenuOpen((prev) => !prev)}
                    aria-label="Open extra menus and dashboards"
                    aria-expanded={extraMenuOpen}
                    className="w-7 h-7 rounded-full bg-white/15 hover:bg-white/25 border border-white/25 text-xs font-bold text-white flex items-center justify-center transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-white"
                  >
                    3
                  </button>
                </div>

                <div className="min-w-0 pt-0.5">
                  <p className="text-sm font-semibold text-white truncate">
                    {profile.fullName}
                  </p>
                  <p className="text-xs text-blue-100/80 truncate">{profile.gmail}</p>
                  <p className="text-[11px] text-blue-200/80 mt-0.5 truncate">
                    {profile.category}
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={() => {
                  setSidebarOpen(false);
                  setExtraMenuOpen(false);
                }}
                aria-label="Close navigation menu"
                className="min-h-[40px] min-w-[40px] rounded-xl bg-white/10 hover:bg-white/20 text-white flex items-center justify-center transition-colors shrink-0"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Extra Menus / Other Dashboards revealed by "3" button */}
            {extraMenuOpen && (
              <div className="mx-4 mt-3 p-2.5 rounded-2xl bg-slate-950/35 border border-white/15 space-y-1">
                <p className="px-2 py-1 text-[11px] font-semibold text-blue-200">
                  Other Dashboards &amp; Shortcuts
                </p>
                <button
                  type="button"
                  onClick={() => navigate('extra-analytics')}
                  className={subNavBtnClass(activeSection === 'extra-analytics').replace('pl-10', 'pl-3')}
                >
                  <BarChart3 className="w-4 h-4 shrink-0" />
                  <span>Merchant Analytics</span>
                </button>
                <button
                  type="button"
                  onClick={() => navigate('extra-bot-webhooks')}
                  className={subNavBtnClass(activeSection === 'extra-bot-webhooks').replace('pl-10', 'pl-3')}
                >
                  <Send className="w-4 h-4 shrink-0" />
                  <span>Bot &amp; Webhook Console</span>
                </button>
                <button
                  type="button"
                  onClick={() => navigate('extra-settlements')}
                  className={subNavBtnClass(activeSection === 'extra-settlements').replace('pl-10', 'pl-3')}
                >
                  <Wallet className="w-4 h-4 shrink-0" />
                  <span>Settlements &amp; Payouts</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setSidebarOpen(false);
                    setExtraMenuOpen(false);
                    void onSignOut();
                  }}
                  className={subNavBtnClass(false).replace('pl-10', 'pl-3')}
                >
                  <LogOut className="w-4 h-4 shrink-0" />
                  <span>Sign Out</span>
                </button>
              </div>
            )}

            {/* Sidebar Menu — Exact Order */}
            <nav className="flex-1 overflow-y-auto px-4 py-4 space-y-1.5">
              {/* 1. Dashboard */}
              <button
                type="button"
                onClick={() => navigate('dashboard')}
                className={navBtnClass(activeSection === 'dashboard')}
              >
                <span className="flex items-center gap-3">
                  <LayoutDashboard className="w-4 h-4 shrink-0" />
                  <span>Dashboard</span>
                </span>
              </button>

              {/* 2. API Wallet */}
              <button
                type="button"
                onClick={() => navigate('api-wallet')}
                className={navBtnClass(activeSection === 'api-wallet')}
              >
                <span className="flex items-center gap-3">
                  <KeyRound className="w-4 h-4 shrink-0" />
                  <span>API Wallet</span>
                </span>
              </button>

              {/* 3. Pay by Link (Create PayLink / Live Logs) */}
              <div>
                <button
                  type="button"
                  onClick={() => setPayLinkExpanded((prev) => !prev)}
                  aria-expanded={payLinkExpanded}
                  className={navBtnClass(
                    activeSection === 'paylink-create' || activeSection === 'paylink-logs',
                  )}
                >
                  <span className="flex items-center gap-3">
                    <Link2 className="w-4 h-4 shrink-0" />
                    <span>Pay by Link</span>
                  </span>
                  {payLinkExpanded ? (
                    <ChevronDown className="w-4 h-4 shrink-0 opacity-75" />
                  ) : (
                    <ChevronRight className="w-4 h-4 shrink-0 opacity-75" />
                  )}
                </button>
                {payLinkExpanded && (
                  <div className="mt-1 space-y-1">
                    <button
                      type="button"
                      onClick={() => navigate('paylink-create')}
                      className={subNavBtnClass(activeSection === 'paylink-create')}
                    >
                      <span>Create PayLink</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => navigate('paylink-logs')}
                      className={subNavBtnClass(activeSection === 'paylink-logs')}
                    >
                      <span>Live Logs</span>
                    </button>
                  </div>
                )}
              </div>

              {/* 4. Cashier Settings (FamApp Connect) */}
              <div>
                <button
                  type="button"
                  onClick={() => setCashierExpanded((prev) => !prev)}
                  aria-expanded={cashierExpanded}
                  className={navBtnClass(activeSection === 'cashier-settings')}
                >
                  <span className="flex items-center gap-3">
                    <Settings2 className="w-4 h-4 shrink-0" />
                    <span>Cashier Settings</span>
                  </span>
                  {cashierExpanded ? (
                    <ChevronDown className="w-4 h-4 shrink-0 opacity-75" />
                  ) : (
                    <ChevronRight className="w-4 h-4 shrink-0 opacity-75" />
                  )}
                </button>
                {cashierExpanded && (
                  <div className="mt-1 space-y-1">
                    <button
                      type="button"
                      onClick={() => {
                        setSidebarOpen(false);
                        onSelectSection('cashier-settings');
                        onOpenFamAppPopup();
                      }}
                      className={subNavBtnClass(activeSection === 'cashier-settings')}
                    >
                      <span>FamApp Connect</span>
                    </button>
                  </div>
                )}
              </div>

              {/* 5. Transaction History */}
              <button
                type="button"
                onClick={() => navigate('transactions')}
                className={navBtnClass(activeSection === 'transactions')}
              >
                <span className="flex items-center gap-3">
                  <History className="w-4 h-4 shrink-0" />
                  <span>Transaction History</span>
                </span>
              </button>

              {/* 6. Subscription */}
              <button
                type="button"
                onClick={() => navigate('subscription')}
                className={navBtnClass(activeSection === 'subscription')}
              >
                <span className="flex items-center gap-3">
                  <CreditCard className="w-4 h-4 shrink-0" />
                  <span>Subscription</span>
                </span>
              </button>

              {/* 7. Profile */}
              <button
                type="button"
                onClick={() => navigate('profile')}
                className={navBtnClass(activeSection === 'profile')}
              >
                <span className="flex items-center gap-3">
                  <UserCircle2 className="w-4 h-4 shrink-0" />
                  <span>Profile</span>
                </span>
              </button>

              {/* Hidden Admin Menu Item — ONLY visible after authenticated admin login */}
              {isAdminAuthenticated && (
                <button
                  type="button"
                  onClick={() => navigate('admin')}
                  className={navBtnClass(activeSection === 'admin')}
                >
                  <span className="flex items-center gap-3">
                    <ShieldCheck className="w-4 h-4 shrink-0" />
                    <span>Admin</span>
                  </span>
                </button>
              )}
            </nav>

            <div className="p-4 border-t border-white/15">
              <button
                type="button"
                onClick={() => {
                  setSidebarOpen(false);
                  void onSignOut();
                }}
                className="w-full min-h-[44px] px-4 py-2.5 rounded-xl bg-white/12 hover:bg-white/20 text-white text-sm font-medium flex items-center justify-center gap-2 transition-colors"
              >
                <LogOut className="w-4 h-4" />
                <span>Sign Out</span>
              </button>
            </div>
          </aside>
        </div>
      )}
    </>
  );
}
