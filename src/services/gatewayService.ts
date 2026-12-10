import {
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut,
  type User,
} from 'firebase/auth';
import {
  collection,
  doc,
  getDoc,
  limit,
  onSnapshot,
  query,
  serverTimestamp,
  Timestamp,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import {
  auth,
  db,
  googleProvider,
  handleFirestoreError,
  OperationType,
} from '../firebase';
import type {
  AdminOverview,
  AdminStatusResponse,
  ApiKeys,
  FamAppPublicConfig,
  LiveLogEntry,
  MerchantCategory,
  MerchantProfile,
  PayLinkRecord,
  PlanId,
  TransactionRecord,
  TransactionStatus,
} from '../types/gateway';
import {
  calculateGatewayCharge,
  generateApiKey,
  generateWebhookSecret,
  getPlanById,
} from '../utils/gatewayLogic';

function toIsoString(value: unknown): string {
  if (value instanceof Timestamp) {
    return value.toDate().toISOString();
  }
  if (typeof value === 'string') {
    return value;
  }
  return new Date().toISOString();
}

function sortByCreatedDesc<T extends { createdAt: string }>(items: T[]): T[] {
  return [...items].sort(
    (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime(),
  );
}

async function getIdTokenHeader(): Promise<Record<string, string>> {
  const user = auth.currentUser;
  if (!user) {
    throw new Error('Authentication required.');
  }
  const token = await user.getIdToken();
  return {
    Authorization: `Bearer ${token}`,
  };
}

const provisioningInFlight = new Map<string, Promise<void>>();
const pendingSignUpProfiles = new Map<
  string,
  { fullName: string; category: MerchantCategory }
>();

export const gatewayService = {
  async signUpWithEmail(input: {
    gmail: string;
    password: string;
    fullName: string;
    category: MerchantCategory;
  }): Promise<User> {
    const email = input.gmail.trim().toLowerCase();
    const meta = {
      fullName: input.fullName.trim(),
      category: input.category,
    };
    pendingSignUpProfiles.set(email, meta);
    try {
      const cred = await createUserWithEmailAndPassword(auth, email, input.password);
      await this.ensureUserProvisioned(cred.user, meta);
      return cred.user;
    } finally {
      pendingSignUpProfiles.delete(email);
    }
  },

  async loginWithEmail(gmail: string, password: string): Promise<User> {
    const cred = await signInWithEmailAndPassword(
      auth,
      gmail.trim().toLowerCase(),
      password,
    );
    await this.ensureUserProvisioned(cred.user);
    return cred.user;
  },

  async loginWithGoogle(): Promise<User> {
    const cred = await signInWithPopup(auth, googleProvider);
    await this.ensureUserProvisioned(cred.user);
    return cred.user;
  },

  async logoutUser(): Promise<void> {
    await signOut(auth);
  },

  async ensureUserProvisioned(
    user: User,
    overrides?: { fullName?: string; category?: MerchantCategory },
  ): Promise<void> {
    const uid = user.uid;
    const active = provisioningInFlight.get(uid);
    if (active) {
      return active;
    }

    const email = (user.email || '').trim().toLowerCase();
    const pendingMeta = email ? pendingSignUpProfiles.get(email) : undefined;
    const resolvedOverrides = overrides ?? pendingMeta;

    const promise = (async () => {
      const userRef = doc(db, 'users', uid);

      let snap;
      try {
        snap = await getDoc(userRef);
      } catch (error) {
        handleFirestoreError(error, OperationType.GET, `users/${uid}`);
      }

      if (snap.exists()) {
        return;
      }

      const fallbackName =
        resolvedOverrides?.fullName?.trim() ||
        user.displayName?.trim() ||
        email.split('@')[0] ||
        'Merchant';
      const category: MerchantCategory = resolvedOverrides?.category ?? 'App';

      const batch = writeBatch(db);
      batch.set(userRef, {
        uid,
        fullName: fallbackName.slice(0, 100),
        gmail: email || `${uid}@zentrix.local`,
        category,
        avatarDataUrl: null,
        planId: 'free',
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });

      const freePlan = getPlanById('free');
      batch.set(doc(db, 'subscriptions', uid), {
        userId: uid,
        planId: 'free',
        priceInr: freePlan.priceInr,
        chargeRate: freePlan.chargeRate,
        status: 'active',
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });

      batch.set(doc(db, 'apiKeys', uid), {
        userId: uid,
        liveKey: generateApiKey('live'),
        testKey: generateApiKey('test'),
        webhookSecret: generateWebhookSecret(),
        webhookUrl: '',
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });

      try {
        await batch.commit();
      } catch (error) {
        handleFirestoreError(error, OperationType.WRITE, `users/${uid}`);
      }
    })();

    provisioningInFlight.set(uid, promise);
    try {
      await promise;
    } finally {
      provisioningInFlight.delete(uid);
    }
  },

  subscribeUserProfile(
    uid: string,
    onData: (profile: MerchantProfile | null) => void,
  ): () => void {
    const ref = doc(db, 'users', uid);
    return onSnapshot(
      ref,
      (snap) => {
        if (!snap.exists()) {
          onData(null);
          return;
        }
        const d = snap.data();
        onData({
          id: uid,
          fullName: String(d.fullName ?? ''),
          gmail: String(d.gmail ?? ''),
          category: (d.category as MerchantCategory) ?? 'App',
          avatarDataUrl: typeof d.avatarDataUrl === 'string' ? d.avatarDataUrl : null,
          planId: (d.planId as PlanId) ?? 'free',
          createdAt: toIsoString(d.createdAt),
        });
      },
      (error) => handleFirestoreError(error, OperationType.GET, `users/${uid}`),
    );
  },

  subscribeApiKeys(uid: string, onData: (keys: ApiKeys | null) => void): () => void {
    const ref = doc(db, 'apiKeys', uid);
    return onSnapshot(
      ref,
      (snap) => {
        if (!snap.exists()) {
          onData(null);
          return;
        }
        const d = snap.data();
        onData({
          liveKey: String(d.liveKey ?? ''),
          testKey: String(d.testKey ?? ''),
          webhookSecret: String(d.webhookSecret ?? ''),
          webhookUrl: String(d.webhookUrl ?? ''),
        });
      },
      (error) => handleFirestoreError(error, OperationType.GET, `apiKeys/${uid}`),
    );
  },

  subscribeTransactions(
    uid: string,
    onData: (items: TransactionRecord[]) => void,
  ): () => void {
    const q = query(
      collection(db, 'transactions'),
      where('userId', '==', uid),
      limit(100),
    );
    return onSnapshot(
      q,
      (snapshot) => {
        const items: TransactionRecord[] = snapshot.docs.map((docSnap) => {
          const d = docSnap.data();
          return {
            id: docSnap.id,
            orderId: String(d.orderId ?? ''),
            amountInr: Number(d.amountInr ?? 0),
            chargeInr: Number(d.chargeInr ?? 0),
            customerMobile: String(d.customerMobile ?? ''),
            remark: String(d.remark ?? ''),
            status: (d.status as TransactionStatus) ?? 'pending',
            createdAt: toIsoString(d.createdAt),
            utr: typeof d.utr === 'string' ? d.utr : undefined,
            payLinkId: typeof d.payLinkId === 'string' ? d.payLinkId : undefined,
          };
        });
        onData(sortByCreatedDesc(items));
      },
      (error) => handleFirestoreError(error, OperationType.LIST, 'transactions'),
    );
  },

  subscribePayLinks(
    uid: string,
    onData: (items: PayLinkRecord[]) => void,
  ): () => void {
    const q = query(
      collection(db, 'paylinks'),
      where('userId', '==', uid),
      limit(100),
    );
    return onSnapshot(
      q,
      (snapshot) => {
        const items: PayLinkRecord[] = snapshot.docs.map((docSnap) => {
          const d = docSnap.data();
          return {
            id: docSnap.id,
            orderId: String(d.orderId ?? ''),
            amountInr: Number(d.amountInr ?? 0),
            customerMobile: String(d.customerMobile ?? ''),
            remark: String(d.remark ?? ''),
            url: String(d.url ?? ''),
            status: (d.status as TransactionStatus) ?? 'pending',
            createdAt: toIsoString(d.createdAt),
          };
        });
        onData(sortByCreatedDesc(items));
      },
      (error) => handleFirestoreError(error, OperationType.LIST, 'paylinks'),
    );
  },

  subscribeLiveLogs(
    uid: string,
    onData: (items: LiveLogEntry[]) => void,
  ): () => void {
    const q = query(
      collection(db, 'liveLogs'),
      where('userId', '==', uid),
      limit(100),
    );
    return onSnapshot(
      q,
      (snapshot) => {
        const items: LiveLogEntry[] = snapshot.docs.map((docSnap) => {
          const d = docSnap.data();
          return {
            id: docSnap.id,
            timestamp: toIsoString(d.createdAt),
            orderId: String(d.orderId ?? ''),
            event: (d.event as LiveLogEntry['event']) ?? 'CREATED',
            amountInr: Number(d.amountInr ?? 0),
            message: String(d.message ?? ''),
          };
        });
        onData(
          [...items].sort(
            (a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime(),
          ),
        );
      },
      (error) => handleFirestoreError(error, OperationType.LIST, 'liveLogs'),
    );
  },

  async updateProfile(uid: string, patch: Partial<MerchantProfile>): Promise<void> {
    const payload: Record<string, unknown> = {
      updatedAt: serverTimestamp(),
    };
    if (patch.fullName !== undefined) payload.fullName = patch.fullName.trim().slice(0, 100);
    if (patch.gmail !== undefined) payload.gmail = patch.gmail.trim().toLowerCase().slice(0, 160);
    if (patch.category !== undefined) payload.category = patch.category;
    if (patch.avatarDataUrl !== undefined) payload.avatarDataUrl = patch.avatarDataUrl;
    if (patch.planId !== undefined) payload.planId = patch.planId;

    try {
      await updateDoc(doc(db, 'users', uid), payload);
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, `users/${uid}`);
    }
  },

  async upgradePlan(uid: string, planId: PlanId): Promise<void> {
    const plan = getPlanById(planId);
    const batch = writeBatch(db);
    batch.update(doc(db, 'users', uid), {
      planId,
      updatedAt: serverTimestamp(),
    });
    batch.update(doc(db, 'subscriptions', uid), {
      planId,
      priceInr: plan.priceInr,
      chargeRate: plan.chargeRate,
      updatedAt: serverTimestamp(),
    });
    try {
      await batch.commit();
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, `subscriptions/${uid}`);
    }
  },

  async rotateApiKey(uid: string, env: 'live' | 'test'): Promise<void> {
    const nextKey = generateApiKey(env);
    const field = env === 'live' ? 'liveKey' : 'testKey';
    try {
      await updateDoc(doc(db, 'apiKeys', uid), {
        [field]: nextKey,
        updatedAt: serverTimestamp(),
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, `apiKeys/${uid}`);
    }
  },

  async updateWebhookUrl(uid: string, webhookUrl: string): Promise<void> {
    try {
      await updateDoc(doc(db, 'apiKeys', uid), {
        webhookUrl: webhookUrl.trim().slice(0, 300),
        updatedAt: serverTimestamp(),
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, `apiKeys/${uid}`);
    }
  },

  async createPayLink(input: {
    uid: string;
    orderId: string;
    amountInr: number;
    customerMobile: string;
    remark: string;
  }): Promise<PayLinkRecord> {
    const cleanOrderId = input.orderId.trim().slice(0, 40);
    const cleanMobile = input.customerMobile.replace(/\D/g, '').slice(0, 10);
    const cleanRemark = input.remark.trim().slice(0, 140);
    const suffix = `${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
    const linkId = `pl_${suffix}`;
    const txId = `tx_${suffix}`;
    const logId = `log_${suffix}`;
    const url = `https://pay.zentrix.in/l/${encodeURIComponent(cleanOrderId)}`;

    const batch = writeBatch(db);
    batch.set(doc(db, 'paylinks', linkId), {
      id: linkId,
      userId: input.uid,
      orderId: cleanOrderId,
      amountInr: input.amountInr,
      customerMobile: cleanMobile,
      remark: cleanRemark,
      url,
      status: 'pending',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });

    batch.set(doc(db, 'transactions', txId), {
      id: txId,
      userId: input.uid,
      orderId: cleanOrderId,
      amountInr: input.amountInr,
      chargeInr: 0,
      customerMobile: cleanMobile,
      remark: cleanRemark,
      status: 'pending',
      payLinkId: linkId,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });

    batch.set(doc(db, 'liveLogs', logId), {
      id: logId,
      userId: input.uid,
      orderId: cleanOrderId,
      event: 'CREATED',
      amountInr: input.amountInr,
      message: `PayLink generated for ${cleanMobile} (${cleanRemark})`.slice(0, 240),
      createdAt: serverTimestamp(),
    });

    try {
      await batch.commit();
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, `paylinks/${linkId}`);
    }

    return {
      id: linkId,
      orderId: cleanOrderId,
      amountInr: input.amountInr,
      customerMobile: cleanMobile,
      remark: cleanRemark,
      url,
      status: 'pending',
      createdAt: new Date().toISOString(),
    };
  },

  async updateTransactionStatus(input: {
    uid: string;
    tx: TransactionRecord;
    payLinkId?: string;
    planId: PlanId;
    status: TransactionStatus;
  }): Promise<void> {
    const utr =
      input.status === 'success'
        ? String(Math.floor(600000000000 + Math.random() * 399999999999))
        : null;
    const chargeInr =
      input.status === 'success'
        ? calculateGatewayCharge(input.tx.amountInr, input.planId)
        : 0;
    const logId = `log_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;

    const batch = writeBatch(db);
    batch.update(doc(db, 'transactions', input.tx.id), {
      status: input.status,
      chargeInr,
      utr,
      updatedAt: serverTimestamp(),
    });

    const targetLinkId = input.payLinkId ?? input.tx.payLinkId;
    if (targetLinkId) {
      batch.update(doc(db, 'paylinks', targetLinkId), {
        status: input.status,
        updatedAt: serverTimestamp(),
      });
    }

    const eventMap: Record<TransactionStatus, LiveLogEntry['event']> = {
      success: 'SUCCESS',
      pending: 'PENDING',
      failed: 'FAILED',
    };

    batch.set(doc(db, 'liveLogs', logId), {
      id: logId,
      userId: input.uid,
      orderId: input.tx.orderId,
      event: eventMap[input.status],
      amountInr: input.tx.amountInr,
      message:
        input.status === 'success'
          ? `Payment settled via UPI (UTR ${utr ?? ''})`
          : input.status === 'failed'
            ? 'Payment marked failed / expired'
            : 'Payment returned to pending queue',
      createdAt: serverTimestamp(),
    });

    try {
      await batch.commit();
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, `transactions/${input.tx.id}`);
    }
  },

  // FamApp Connect (encrypted AES-256-GCM on Express server only, authenticated via Firebase ID token)
  async getFamAppConfig(): Promise<FamAppPublicConfig> {
    const headers = await getIdTokenHeader();
    const res = await fetch('/api/cashier/famapp', { headers });
    if (!res.ok) {
      throw new Error('Failed to load FamApp settings.');
    }
    return (await res.json()) as FamAppPublicConfig;
  },

  async saveFamAppConfig(input: {
    upiId: string;
    famAppGmail: string;
    appPassword: string;
  }): Promise<FamAppPublicConfig> {
    const authHeaders = await getIdTokenHeader();
    const res = await fetch('/api/cashier/famapp', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        ...authHeaders,
      },
      body: JSON.stringify(input),
    });
    const data = await res.json();
    if (!res.ok) {
      throw new Error(data.error || 'Unable to save FamApp Connect credentials.');
    }
    return data as FamAppPublicConfig;
  },

  async disconnectFamApp(): Promise<FamAppPublicConfig> {
    const headers = await getIdTokenHeader();
    const res = await fetch('/api/cashier/famapp', {
      method: 'DELETE',
      headers,
    });
    if (!res.ok) {
      throw new Error('Failed to disconnect FamApp settings.');
    }
    return (await res.json()) as FamAppPublicConfig;
  },

  // Hidden Admin Auth (server-side ADMIN_UID / claim verification, zero hardcoded credentials)
  async getAdminStatus(): Promise<AdminStatusResponse> {
    const res = await fetch('/api/admin/status');
    if (!res.ok) {
      throw new Error('Unable to check admin status.');
    }
    return (await res.json()) as AdminStatusResponse;
  },

  async verifyAdminWithFirebaseToken(): Promise<{ token: string; email: string }> {
    const headers = await getIdTokenHeader();
    const res = await fetch('/api/admin/verify-uid', {
      method: 'POST',
      headers,
    });
    const data = await res.json();
    if (!res.ok) {
      throw new Error(data.error || 'Admin UID verification failed.');
    }
    return data as { token: string; email: string };
  },

  async claimAdmin(email: string, password: string): Promise<{ token: string; email: string }> {
    const res = await fetch('/api/admin/claim', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, password }),
    });
    const data = await res.json();
    if (!res.ok) {
      throw new Error(data.error || 'Failed to configure admin account.');
    }
    return data as { token: string; email: string };
  },

  async loginAdmin(email: string, password: string): Promise<{ token: string; email: string }> {
    const res = await fetch('/api/admin/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, password }),
    });
    const data = await res.json();
    if (!res.ok) {
      throw new Error(data.error || 'Invalid credentials.');
    }
    return data as { token: string; email: string };
  },

  async logoutAdmin(token: string): Promise<void> {
    await fetch('/api/admin/logout', {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}` },
    });
  },

  async getAdminOverview(token: string): Promise<AdminOverview> {
    const res = await fetch('/api/admin/overview', {
      headers: { Authorization: `Bearer ${token}` },
    });
    const data = await res.json();
    if (!res.ok) {
      throw new Error(data.error || 'Unauthorized.');
    }
    return data as AdminOverview;
  },
};
