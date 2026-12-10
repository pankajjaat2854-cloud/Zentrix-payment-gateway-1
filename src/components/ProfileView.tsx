import React, { useEffect, useRef, useState } from 'react';
import {
  BarChart3,
  Camera,
  CheckCircle2,
  LogOut,
  Send,
  Trash2,
  Wallet,
} from 'lucide-react';
import type { MerchantCategory, MerchantProfile, NavSection } from '../types/gateway';
import { getPlanById } from '../utils/gatewayLogic';
import { ProfileAvatar } from './ZPGLogo';

interface ProfileViewProps {
  profile: MerchantProfile;
  onUpdateProfile: (patch: Partial<MerchantProfile>) => Promise<void>;
  onAvatarTap: () => void;
  onNavigate: (section: NavSection) => void;
  onSignOut: () => Promise<void>;
}

export function ProfileView({
  profile,
  onUpdateProfile,
  onAvatarTap,
  onNavigate,
  onSignOut,
}: ProfileViewProps) {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [fullName, setFullName] = useState(profile.fullName);
  const [gmail, setGmail] = useState(profile.gmail);
  const [category, setCategory] = useState<MerchantCategory>(profile.category);
  const [saving, setSaving] = useState(false);
  const [savedToast, setSavedToast] = useState(false);
  const [extraMenusOpen, setExtraMenusOpen] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);

  useEffect(() => {
    setFullName(profile.fullName);
    setGmail(profile.gmail);
    setCategory(profile.category);
  }, [profile.fullName, profile.gmail, profile.category]);

  const activePlan = getPlanById(profile.planId);

  const handleAvatarUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      setUploadError('Please select a PNG, JPG, or WebP image file.');
      return;
    }
    if (file.size > 4 * 1024 * 1024) {
      setUploadError('Image must be smaller than 4 MB.');
      return;
    }
    setUploadError(null);

    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = async () => {
        const size = 96;
        const canvas = document.createElement('canvas');
        canvas.width = size;
        canvas.height = size;
        const ctx = canvas.getContext('2d');
        if (!ctx) return;

        const minDim = Math.min(img.width, img.height);
        const sx = (img.width - minDim) / 2;
        const sy = (img.height - minDim) / 2;
        ctx.drawImage(img, sx, sy, minDim, minDim, 0, 0, size, size);
        let resizedDataUrl = canvas.toDataURL('image/jpeg', 0.75);
        if (resizedDataUrl.length > 39000) {
          resizedDataUrl = canvas.toDataURL('image/jpeg', 0.55);
        }
        if (resizedDataUrl.length > 40000) {
          setUploadError('Image is too complex after compression. Try another photo.');
          return;
        }
        await onUpdateProfile({ avatarDataUrl: resizedDataUrl });
      };
      img.src = String(reader.result);
    };
    reader.readAsDataURL(file);
  };

  const handleSaveDetails = async (e: React.FormEvent) => {
    e.preventDefault();
    if (fullName.trim().length < 2) return;
    setSaving(true);
    try {
      await onUpdateProfile({
        fullName: fullName.trim(),
        gmail: gmail.trim().toLowerCase(),
        category,
      });
      setSavedToast(true);
      window.setTimeout(() => setSavedToast(false), 2000);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl sm:text-2xl font-bold text-slate-900">Profile</h1>
        <p className="text-sm text-slate-500 mt-1">
          Manage your merchant logo, project category, and workspace shortcuts.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Avatar & "3" Extra Menus Card */}
        <section className="lg:col-span-5 rounded-2xl bg-white border border-slate-200/80 p-6 space-y-5">
          <div className="flex items-start gap-4">
            <div className="flex flex-col items-center gap-2 shrink-0">
              <ProfileAvatar
                name={profile.fullName}
                avatarDataUrl={profile.avatarDataUrl}
                size="lg"
                onTap={onAvatarTap}
                className="ring-2 ring-blue-100 shadow-sm"
              />
              {/* Small "3" button right underneath the small profile avatar */}
              <button
                type="button"
                onClick={() => setExtraMenusOpen((prev) => !prev)}
                aria-label="Open extra dashboards menu"
                aria-expanded={extraMenusOpen}
                className="w-8 h-8 rounded-full bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold flex items-center justify-center shadow-sm transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 focus-visible:ring-offset-2"
              >
                3
              </button>
            </div>

            <div className="min-w-0 space-y-1 pt-1">
              <h2 className="text-base font-bold text-slate-900 truncate">
                {profile.fullName}
              </h2>
              <p className="text-xs text-slate-500 truncate">{profile.gmail}</p>
              <p className="text-xs font-medium text-blue-700">
                {profile.category} · {activePlan.name} Plan
              </p>

              <div className="pt-2 flex flex-wrap items-center gap-2">
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/*"
                  onChange={handleAvatarUpload}
                  className="hidden"
                  aria-label="Upload profile logo file"
                />
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="min-h-[38px] px-3.5 rounded-xl bg-blue-50 hover:bg-blue-100 text-blue-700 text-xs font-semibold inline-flex items-center gap-1.5 transition-colors"
                >
                  <Camera className="w-3.5 h-3.5" />
                  <span>Upload Logo</span>
                </button>
                {profile.avatarDataUrl && (
                  <button
                    type="button"
                    onClick={() => void onUpdateProfile({ avatarDataUrl: null })}
                    className="min-h-[38px] px-3 rounded-xl border border-slate-200 hover:bg-slate-50 text-slate-600 text-xs font-medium inline-flex items-center gap-1"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>Reset</span>
                  </button>
                )}
              </div>
              {uploadError && (
                <p className="text-xs text-rose-700 pt-1">{uploadError}</p>
              )}
            </div>
          </div>

          {extraMenusOpen && (
            <div className="pt-4 border-t border-slate-100 space-y-2">
              <p className="text-xs font-semibold text-slate-500">
                Extra Menus &amp; Other Dashboards
              </p>
              <div className="grid grid-cols-1 gap-2">
                <button
                  type="button"
                  onClick={() => onNavigate('extra-analytics')}
                  className="min-h-[44px] px-3.5 rounded-xl bg-slate-50 hover:bg-blue-50 text-slate-800 hover:text-blue-800 text-sm font-medium flex items-center gap-3 transition-colors"
                >
                  <BarChart3 className="w-4 h-4 text-blue-600" />
                  <span>Merchant Analytics Dashboard</span>
                </button>
                <button
                  type="button"
                  onClick={() => onNavigate('extra-bot-webhooks')}
                  className="min-h-[44px] px-3.5 rounded-xl bg-slate-50 hover:bg-blue-50 text-slate-800 hover:text-blue-800 text-sm font-medium flex items-center gap-3 transition-colors"
                >
                  <Send className="w-4 h-4 text-blue-600" />
                  <span>Telegram Bot &amp; Webhook Console</span>
                </button>
                <button
                  type="button"
                  onClick={() => onNavigate('extra-settlements')}
                  className="min-h-[44px] px-3.5 rounded-xl bg-slate-50 hover:bg-blue-50 text-slate-800 hover:text-blue-800 text-sm font-medium flex items-center gap-3 transition-colors"
                >
                  <Wallet className="w-4 h-4 text-blue-600" />
                  <span>Settlements &amp; Payout Ledger</span>
                </button>
                <button
                  type="button"
                  onClick={() => void onSignOut()}
                  className="min-h-[44px] px-3.5 rounded-xl bg-slate-50 hover:bg-rose-50 text-slate-800 hover:text-rose-700 text-sm font-medium flex items-center gap-3 transition-colors"
                >
                  <LogOut className="w-4 h-4 text-slate-600" />
                  <span>Sign Out</span>
                </button>
              </div>
            </div>
          )}
        </section>

        {/* Merchant Account Details Form */}
        <section className="lg:col-span-7 rounded-2xl bg-white border border-slate-200/80 p-6">
          <div className="flex items-center justify-between gap-3 pb-4 border-b border-slate-100">
            <h2 className="text-base font-semibold text-slate-900">
              Merchant Details
            </h2>
            <button
              type="button"
              onClick={() => void onSignOut()}
              className="text-xs font-semibold text-slate-600 hover:text-rose-700 inline-flex items-center gap-1"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span>Sign Out</span>
            </button>
          </div>

          <form onSubmit={handleSaveDetails} className="pt-5 space-y-4">
            <div>
              <label htmlFor="profile-full-name" className="block text-xs font-medium text-slate-700 mb-1.5">
                Full Name
              </label>
              <input
                id="profile-full-name"
                type="text"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                className="w-full min-h-[44px] px-3.5 rounded-xl border border-slate-200 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600"
              />
            </div>

            <div>
              <label htmlFor="profile-gmail" className="block text-xs font-medium text-slate-700 mb-1.5">
                Gmail
              </label>
              <input
                id="profile-gmail"
                type="email"
                value={gmail}
                onChange={(e) => setGmail(e.target.value)}
                className="w-full min-h-[44px] px-3.5 rounded-xl border border-slate-200 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600"
              />
            </div>

            <div>
              <label htmlFor="profile-category" className="block text-xs font-medium text-slate-700 mb-1.5">
                Category
              </label>
              <select
                id="profile-category"
                value={category}
                onChange={(e) => setCategory(e.target.value as MerchantCategory)}
                className="w-full min-h-[44px] px-3.5 rounded-xl border border-slate-200 bg-white text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600"
              >
                <option value="App">App</option>
                <option value="Website">Website</option>
                <option value="Telegram Bot">Telegram Bot</option>
              </select>
            </div>

            <div className="flex items-center justify-between gap-3 pt-2">
              {savedToast ? (
                <span className="text-xs font-semibold text-emerald-700 inline-flex items-center gap-1.5">
                  <CheckCircle2 className="w-4 h-4" />
                  <span>Profile saved</span>
                </span>
              ) : (
                <span className="text-xs font-mono text-slate-500 truncate max-w-[220px]">
                  UID: {profile.id}
                </span>
              )}
              <button
                type="submit"
                disabled={saving}
                className="min-h-[44px] px-5 rounded-xl zpg-blue-gradient text-white text-sm font-semibold shadow-sm hover:opacity-95 transition-opacity disabled:opacity-60"
              >
                {saving ? 'Saving...' : 'Save Changes'}
              </button>
            </div>
          </form>
        </section>
      </div>
    </div>
  );
}
