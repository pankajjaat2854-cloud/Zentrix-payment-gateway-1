import React, { useCallback, useEffect, useRef, useState } from 'react';
import { onAuthStateChanged, type User } from 'firebase/auth';
import { ApiWalletView } from './components/ApiWalletView';
import { AdminDashboardView, AdminLoginModal } from './components/AdminModule';
import { AuthScreen } from './components/AuthFlowModal';
import { CashierSettingsView } from './components/CashierSettingsView';
import { DashboardView } from './components/DashboardView';
import { ExtraDashboardsView } from './components/ExtraDashboardsView';
import { FamAppConnectModal } from './components/FamAppConnectModal';
import { PayByLinkView } from './components/PayByLinkView';
import { ProfileView } from './components/ProfileView';
import { SubscriptionView } from './components/SubscriptionView';
import { TopBarAndSidebar } from './components/TopBarAndSidebar';
import { TransactionHistoryView } from './components/TransactionHistoryView';
import { auth } from './firebase';
import { gatewayService } from './services/gatewayService';
import type {
  AdminOverview,
  ApiKeys,
  FamAppPublicConfig,
  LiveLogEntry,
  MerchantProfile,
  NavSection,
  PayLinkRecord,
  PlanId,
  TransactionRecord,
  TransactionStatus,
} from './types/gateway';
import { advanceSecretTapState } from './utils/gatewayLogic';

const EMPTY_FAMAPP: FamAppPublicConfig = {
  configured: false,
  upiId: '',
  famAppGmail: '',
  maskedPassword: '',
  updatedAt: null,
};

const EMPTY_KEYS: ApiKeys = {
  liveKey: '',
  testKey: '',
  webhookSecret: '',
  webhookUrl: '',
};

export default function App() {
  const [authReady, setAuthReady] = useState(false);
  const [firebaseUser, setFirebaseUser] = useState<User | null>(null);

  const [profile, setProfile] = useState<MerchantProfile | null>(null);
  const [apiKeys, setApiKeys] = useState<ApiKeys>(EMPTY_KEYS);
  const [transactions, setTransactions] = useState<TransactionRecord[]>([]);
  const [payLinks, setPayLinks] = useState<PayLinkRecord[]>([]);
  const [liveLogs, setLiveLogs] = useState<LiveLogEntry[]>([]);

  const [activeSection, setActiveSection] = useState<NavSection>('dashboard');
  const [famAppConfig, setFamAppConfig] = useState<FamAppPublicConfig>(EMPTY_FAMAPP);
  const [famAppModalOpen, setFamAppModalOpen] = useState(false);

  // Admin auth state lives exclusively in React memory (never persisted in localStorage)
  const [adminLoginOpen, setAdminLoginOpen] = useState(false);
  const [adminToken, setAdminToken] = useState<string | null>(null);
  const [adminOverview, setAdminOverview] = useState<AdminOverview | null>(null);

  const tapStateRef = useRef<{ count: number; lastTapMs: number }>({
    count: 0,
    lastTapMs: 0,
  });

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (user) => {
      setFirebaseUser(user);
      setAuthReady(true);
      if (!user) {
        setProfile(null);
        setApiKeys(EMPTY_KEYS);
        setTransactions([]);
        setPayLinks([]);
        setLiveLogs([]);
        setFamAppConfig(EMPTY_FAMAPP);
        setAdminToken(null);
        setAdminOverview(null);
        setActiveSection('dashboard');
      }
    });
    return unsubscribe;
  }, []);

  useEffect(() => {
    if (!authReady || !firebaseUser) return;

    let cancelled = false;
    const unsubs: Array<() => void> = [];

    gatewayService
      .ensureUserProvisioned(firebaseUser)
      .then(() => {
        if (cancelled) return;
        const uid = firebaseUser.uid;
        unsubs.push(gatewayService.subscribeUserProfile(uid, setProfile));
        unsubs.push(
          gatewayService.subscribeApiKeys(uid, (keys) => {
            setApiKeys(keys ?? EMPTY_KEYS);
          }),
        );
        unsubs.push(gatewayService.subscribeTransactions(uid, setTransactions));
        unsubs.push(gatewayService.subscribePayLinks(uid, setPayLinks));
        unsubs.push(gatewayService.subscribeLiveLogs(uid, setLiveLogs));
      })
      .catch(() => {
        // ErrorBoundary handles fatal Firestore permission failures if raised
      });

    gatewayService
      .getFamAppConfig()
      .then((cfg) => {
        if (!cancelled) setFamAppConfig(cfg);
      })
      .catch(() => {
        // Keep empty state gracefully if server is restarting
      });

    return () => {
      cancelled = true;
      unsubs.forEach((unsub) => unsub());
    };
  }, [authReady, firebaseUser]);

  useEffect(() => {
    if (!adminToken) {
      setAdminOverview(null);
      return;
    }
    gatewayService
      .getAdminOverview(adminToken)
      .then((data) => setAdminOverview(data))
      .catch(() => {
        setAdminToken(null);
      });
  }, [adminToken]);

  const handleAvatarTap = useCallback(() => {
    const next = advanceSecretTapState(
      tapStateRef.current.count,
      tapStateRef.current.lastTapMs,
      Date.now(),
      7,
      3500,
    );
    tapStateRef.current = { count: next.count, lastTapMs: next.lastTapMs };
    if (next.triggered) {
      setAdminLoginOpen(true);
    }
  }, []);

  if (!authReady) {
    return (
      <div className="min-h-screen bg-[#F4F7FB] flex items-center justify-center p-6">
        <div className="flex flex-col items-center gap-3 text-slate-600">
          <div className="w-9 h-9 rounded-full border-4 border-blue-600 border-t-transparent animate-spin" />
          <p className="text-sm font-medium">Loading Zentrix Payment Gateway...</p>
        </div>
      </div>
    );
  }

  if (!firebaseUser) {
    return (
      <AuthScreen
        onSignUpEmail={async (input) => {
          await gatewayService.signUpWithEmail(input);
        }}
        onLoginEmail={async (gmail, password) => {
          await gatewayService.loginWithEmail(gmail, password);
        }}
        onLoginGoogle={async () => {
          await gatewayService.loginWithGoogle();
        }}
      />
    );
  }

  if (!profile) {
    return (
      <div className="min-h-screen bg-[#F4F7FB] flex items-center justify-center p-6">
        <div className="flex flex-col items-center gap-3 text-slate-600">
          <div className="w-9 h-9 rounded-full border-4 border-blue-600 border-t-transparent animate-spin" />
          <p className="text-sm font-medium">Preparing your merchant workspace...</p>
        </div>
      </div>
    );
  }

  const uid = firebaseUser.uid;

  const handleUpdateProfile = async (patch: Partial<MerchantProfile>) => {
    await gatewayService.updateProfile(uid, patch);
  };

  const handleUpgradePlan = async (planId: PlanId) => {
    await gatewayService.upgradePlan(uid, planId);
  };

  const handleRotateKey = async (env: 'live' | 'test') => {
    await gatewayService.rotateApiKey(uid, env);
  };

  const handleUpdateWebhookUrl = async (url: string) => {
    await gatewayService.updateWebhookUrl(uid, url);
  };

  const handleCreatePayLink = async (input: {
    orderId: string;
    amountInr: number;
    customerMobile: string;
    remark: string;
  }) => {
    return gatewayService.createPayLink({
      uid,
      ...input,
    });
  };

  const handleUpdateTransactionStatus = async (
    tx: TransactionRecord,
    status: TransactionStatus,
  ) => {
    await gatewayService.updateTransactionStatus({
      uid,
      tx,
      planId: profile.planId,
      status,
    });
  };

  const handleSimulatePayLinkStatus = async (
    payLink: PayLinkRecord,
    status: TransactionStatus,
  ) => {
    const matchingTx =
      transactions.find((t) => t.payLinkId === payLink.id || t.orderId === payLink.orderId) ??
      {
        id: payLink.id.replace(/^pl_/, 'tx_'),
        orderId: payLink.orderId,
        amountInr: payLink.amountInr,
        chargeInr: 0,
        customerMobile: payLink.customerMobile,
        remark: payLink.remark,
        status: payLink.status,
        createdAt: payLink.createdAt,
        payLinkId: payLink.id,
      };
    await gatewayService.updateTransactionStatus({
      uid,
      tx: matchingTx,
      payLinkId: payLink.id,
      planId: profile.planId,
      status,
    });
  };

  const handleSaveFamApp = async (input: {
    upiId: string;
    famAppGmail: string;
    appPassword: string;
  }) => {
    const updated = await gatewayService.saveFamAppConfig(input);
    setFamAppConfig(updated);
  };

  const handleDisconnectFamApp = async () => {
    const cleared = await gatewayService.disconnectFamApp();
    setFamAppConfig(cleared);
  };

  const handleVerifyAdminUid = async () => {
    const { token } = await gatewayService.verifyAdminWithFirebaseToken();
    setAdminToken(token);
    setActiveSection('admin');
  };

  const handleAdminClaim = async (email: string, password: string) => {
    const { token } = await gatewayService.claimAdmin(email, password);
    setAdminToken(token);
    setActiveSection('admin');
  };

  const handleAdminLogin = async (email: string, password: string) => {
    const { token } = await gatewayService.loginAdmin(email, password);
    setAdminToken(token);
    setActiveSection('admin');
  };

  const handleAdminLogout = async () => {
    if (adminToken) {
      await gatewayService.logoutAdmin(adminToken);
    }
    setAdminToken(null);
    setAdminOverview(null);
    setActiveSection('dashboard');
  };

  const handleSignOut = async () => {
    if (adminToken) {
      await gatewayService.logoutAdmin(adminToken).catch(() => undefined);
    }
    setAdminToken(null);
    setAdminOverview(null);
    await gatewayService.logoutUser();
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#F4F7FB] text-slate-900">
      <TopBarAndSidebar
        activeSection={activeSection}
        onSelectSection={setActiveSection}
        onOpenFamAppPopup={() => setFamAppModalOpen(true)}
        onSignOut={handleSignOut}
        onAvatarTap={handleAvatarTap}
        profile={profile}
        isAdminAuthenticated={Boolean(adminToken)}
      />

      <main className="flex-1 w-full max-w-7xl mx-auto px-4 sm:px-6 py-6 sm:py-8">
        {activeSection === 'dashboard' && (
          <DashboardView
            profile={profile}
            transactions={transactions}
            famAppConfig={famAppConfig}
            onNavigate={setActiveSection}
            onOpenFamAppPopup={() => setFamAppModalOpen(true)}
          />
        )}

        {activeSection === 'api-wallet' && (
          <ApiWalletView
            apiKeys={apiKeys}
            onRotateKey={handleRotateKey}
            onUpdateWebhookUrl={handleUpdateWebhookUrl}
          />
        )}

        {(activeSection === 'paylink-create' || activeSection === 'paylink-logs') && (
          <PayByLinkView
            activeTab={activeSection === 'paylink-logs' ? 'logs' : 'create'}
            onTabChange={(tab) =>
              setActiveSection(tab === 'logs' ? 'paylink-logs' : 'paylink-create')
            }
            payLinks={payLinks}
            liveLogs={liveLogs}
            onCreatePayLink={handleCreatePayLink}
            onSimulateStatus={handleSimulatePayLinkStatus}
          />
        )}

        {activeSection === 'cashier-settings' && (
          <CashierSettingsView
            config={famAppConfig}
            onOpenPopup={() => setFamAppModalOpen(true)}
            onDisconnect={handleDisconnectFamApp}
          />
        )}

        {activeSection === 'transactions' && (
          <TransactionHistoryView
            transactions={transactions}
            onUpdateStatus={handleUpdateTransactionStatus}
          />
        )}

        {activeSection === 'subscription' && (
          <SubscriptionView
            currentPlanId={profile.planId}
            onUpgradePlan={handleUpgradePlan}
          />
        )}

        {activeSection === 'profile' && (
          <ProfileView
            profile={profile}
            onUpdateProfile={handleUpdateProfile}
            onAvatarTap={handleAvatarTap}
            onNavigate={setActiveSection}
            onSignOut={handleSignOut}
          />
        )}

        {(activeSection === 'extra-analytics' ||
          activeSection === 'extra-bot-webhooks' ||
          activeSection === 'extra-settlements') && (
          <ExtraDashboardsView
            section={activeSection}
            transactions={transactions}
            apiKeys={apiKeys}
            onNavigate={setActiveSection}
          />
        )}

        {activeSection === 'admin' && adminToken && (
          <AdminDashboardView overview={adminOverview} onLogout={handleAdminLogout} />
        )}
      </main>

      <FamAppConnectModal
        open={famAppModalOpen}
        onClose={() => setFamAppModalOpen(false)}
        config={famAppConfig}
        onSave={handleSaveFamApp}
      />

      <AdminLoginModal
        open={adminLoginOpen}
        onClose={() => setAdminLoginOpen(false)}
        getStatus={gatewayService.getAdminStatus}
        onVerifyUid={handleVerifyAdminUid}
        onClaim={handleAdminClaim}
        onLogin={handleAdminLogin}
      />
    </div>
  );
}
