import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import express from 'express';
import dotenv from 'dotenv';
import { getApp, getApps, initializeApp } from 'firebase-admin/app';
import { getAuth } from 'firebase-admin/auth';
import {
  constantTimeStringEqual,
  encryptSecret,
  hashPassword,
  maskSecret,
  verifyPassword,
  type EncryptedPayload,
} from './src/server/cryptoUtils.ts';

dotenv.config();

interface StoredFamAppRecord {
  uid: string;
  upiId: string;
  famAppGmail: string;
  encryptedPassword: EncryptedPayload;
  maskedPassword: string;
  updatedAt: string;
}

interface ClaimedAdminRecord {
  email: string;
  passwordHash: string;
  claimedAt: string;
}

const PORT = 3000;
const app = express();
app.set('trust proxy', true);
app.use(express.json({ limit: '1mb' }));

// Initialize Firebase Admin Auth solely for stateless verifyIdToken() (requires zero IAM)
const firebaseConfigRaw = fs.readFileSync(
  path.resolve(process.cwd(), 'firebase-applet-config.json'),
  'utf8',
);
const firebaseConfig = JSON.parse(firebaseConfigRaw) as { projectId: string };
const adminApp = getApps().length
  ? getApp()
  : initializeApp({ projectId: firebaseConfig.projectId });
const adminAuth = getAuth(adminApp);

const processSessionSecret =
  process.env.SESSION_SECRET && process.env.SESSION_SECRET.length >= 16
    ? process.env.SESSION_SECRET
    : crypto.randomBytes(32).toString('hex');

const processEncryptionSecret =
  process.env.FAMAPP_ENCRYPTION_KEY && process.env.FAMAPP_ENCRYPTION_KEY.length >= 16
    ? process.env.FAMAPP_ENCRYPTION_KEY
    : crypto.randomBytes(32).toString('hex');

// Server-side AES-256-GCM encrypted store keyed by verified Firebase UID (never stored in Firestore or localStorage)
const famAppStore = new Map<string, StoredFamAppRecord>();

let claimedAdmin: ClaimedAdminRecord | null = null;
const activeAdminTokens = new Map<
  string,
  { email: string; uid: string | null; expiresAt: number }
>();

function getConfiguredAdminUid(): string {
  return process.env.ADMIN_UID?.trim() || '';
}

function hasEnvPasscode(): boolean {
  return Boolean(process.env.ADMIN_EMAIL?.trim() && process.env.ADMIN_PASSWORD?.trim());
}

function issueAdminToken(email: string, uid: string | null): string {
  const tokenId = crypto.randomBytes(24).toString('hex');
  const signature = crypto
    .createHmac('sha256', processSessionSecret)
    .update(`${tokenId}:${email}:${uid ?? ''}`)
    .digest('hex');
  const token = `${tokenId}.${signature}`;
  activeAdminTokens.set(token, {
    email,
    uid,
    expiresAt: Date.now() + 1000 * 60 * 60 * 8,
  });
  return token;
}

function verifyAdminBearer(
  authHeader: string | undefined,
): { email: string; uid: string | null } | null {
  if (!authHeader || !authHeader.startsWith('Bearer ')) return null;
  const token = authHeader.slice(7).trim();
  const session = activeAdminTokens.get(token);
  if (!session) return null;
  if (Date.now() > session.expiresAt) {
    activeAdminTokens.delete(token);
    return null;
  }
  return { email: session.email, uid: session.uid };
}

async function verifyFirebaseCaller(
  req: express.Request,
): Promise<{ uid: string; email: string } | null> {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) return null;
  const idToken = authHeader.slice(7).trim();
  if (!idToken) return null;
  try {
    const decoded = await adminAuth.verifyIdToken(idToken);
    return {
      uid: decoded.uid,
      email: (decoded.email || '').toLowerCase(),
    };
  } catch {
    return null;
  }
}

// FamApp Connect endpoints (Firebase ID token verified, AES-256-GCM encrypted server-side only)
app.get('/api/cashier/famapp', async (req, res) => {
  const caller = await verifyFirebaseCaller(req);
  if (!caller) {
    res.status(401).json({ error: 'Authentication required.' });
    return;
  }
  const record = famAppStore.get(caller.uid);
  if (!record) {
    res.json({
      configured: false,
      upiId: '',
      famAppGmail: '',
      maskedPassword: '',
      updatedAt: null,
    });
    return;
  }
  res.json({
    configured: true,
    upiId: record.upiId,
    famAppGmail: record.famAppGmail,
    maskedPassword: record.maskedPassword,
    updatedAt: record.updatedAt,
  });
});

app.post('/api/cashier/famapp', async (req, res) => {
  const caller = await verifyFirebaseCaller(req);
  if (!caller) {
    res.status(401).json({ error: 'Authentication required.' });
    return;
  }

  const { upiId, famAppGmail, appPassword } = req.body ?? {};
  if (
    typeof upiId !== 'string' ||
    !/^[a-zA-Z0-9._-]{2,}@[a-zA-Z0-9.-]{2,}$/.test(upiId.trim())
  ) {
    res.status(400).json({ error: 'Enter a valid UPI ID (for example: merchant@fam).' });
    return;
  }
  if (
    typeof famAppGmail !== 'string' ||
    !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(famAppGmail.trim())
  ) {
    res.status(400).json({ error: 'Enter a valid FamApp-linked Gmail address.' });
    return;
  }

  const existing = famAppStore.get(caller.uid);
  const passwordInput = typeof appPassword === 'string' ? appPassword.trim() : '';

  if (!passwordInput && !existing) {
    res.status(400).json({ error: 'Gmail App Password is required.' });
    return;
  }

  const encryptedPassword = passwordInput
    ? encryptSecret(passwordInput, processEncryptionSecret)
    : existing!.encryptedPassword;

  const maskedPassword = passwordInput
    ? maskSecret(passwordInput)
    : existing!.maskedPassword;

  const updatedAt = new Date().toISOString();
  famAppStore.set(caller.uid, {
    uid: caller.uid,
    upiId: upiId.trim(),
    famAppGmail: famAppGmail.trim().toLowerCase(),
    encryptedPassword,
    maskedPassword,
    updatedAt,
  });

  res.json({
    configured: true,
    upiId: upiId.trim(),
    famAppGmail: famAppGmail.trim().toLowerCase(),
    maskedPassword,
    updatedAt,
  });
});

app.delete('/api/cashier/famapp', async (req, res) => {
  const caller = await verifyFirebaseCaller(req);
  if (!caller) {
    res.status(401).json({ error: 'Authentication required.' });
    return;
  }
  famAppStore.delete(caller.uid);
  res.json({
    configured: false,
    upiId: '',
    famAppGmail: '',
    maskedPassword: '',
    updatedAt: null,
  });
});

// Admin authentication endpoints (checks server-side ADMIN_UID or env/claimed admin)
app.get('/api/admin/status', (_req, res) => {
  res.json({
    adminUidConfigured: Boolean(getConfiguredAdminUid()),
    envConfigured: hasEnvPasscode(),
    claimed: Boolean(claimedAdmin),
  });
});

app.post('/api/admin/verify-uid', async (req, res) => {
  const configuredUid = getConfiguredAdminUid();
  if (!configuredUid) {
    res.status(403).json({
      error: 'ADMIN_UID is not configured in server environment variables.',
    });
    return;
  }
  const caller = await verifyFirebaseCaller(req);
  if (!caller) {
    res.status(401).json({ error: 'Sign in with Firebase first.' });
    return;
  }
  if (!constantTimeStringEqual(caller.uid, configuredUid)) {
    res.status(403).json({ error: 'This account does not match ADMIN_UID.' });
    return;
  }
  const token = issueAdminToken(caller.email || caller.uid, caller.uid);
  res.json({ token, email: caller.email || caller.uid });
});

app.post('/api/admin/claim', (req, res) => {
  if (getConfiguredAdminUid() || hasEnvPasscode()) {
    res.status(409).json({ error: 'Admin access is managed by environment secrets.' });
    return;
  }
  if (claimedAdmin) {
    res.status(409).json({ error: 'Admin access has already been configured.' });
    return;
  }

  const { email, password } = req.body ?? {};
  if (typeof email !== 'string' || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
    res.status(400).json({ error: 'Enter a valid admin email address.' });
    return;
  }
  if (typeof password !== 'string' || password.length < 8) {
    res.status(400).json({ error: 'Admin password must be at least 8 characters.' });
    return;
  }

  const normalizedEmail = email.trim().toLowerCase();
  claimedAdmin = {
    email: normalizedEmail,
    passwordHash: hashPassword(password),
    claimedAt: new Date().toISOString(),
  };

  const token = issueAdminToken(normalizedEmail, null);
  res.json({ token, email: normalizedEmail });
});

app.post('/api/admin/login', (req, res) => {
  if (getConfiguredAdminUid()) {
    res.status(403).json({
      error: 'Use Firebase UID verification when ADMIN_UID is configured.',
    });
    return;
  }

  const { email, password } = req.body ?? {};
  if (typeof email !== 'string' || typeof password !== 'string') {
    res.status(400).json({ error: 'Email and password are required.' });
    return;
  }

  const normalizedEmail = email.trim().toLowerCase();

  if (hasEnvPasscode()) {
    const expectedEmail = process.env.ADMIN_EMAIL!.trim().toLowerCase();
    const expectedPassword = process.env.ADMIN_PASSWORD!;
    if (
      !constantTimeStringEqual(normalizedEmail, expectedEmail) ||
      !constantTimeStringEqual(password, expectedPassword)
    ) {
      res.status(401).json({ error: 'Invalid admin credentials.' });
      return;
    }
    const token = issueAdminToken(normalizedEmail, null);
    res.json({ token, email: normalizedEmail });
    return;
  }

  if (!claimedAdmin) {
    res.status(403).json({ error: 'Admin access has not been claimed yet.' });
    return;
  }

  if (
    !constantTimeStringEqual(normalizedEmail, claimedAdmin.email) ||
    !verifyPassword(password, claimedAdmin.passwordHash)
  ) {
    res.status(401).json({ error: 'Invalid admin credentials.' });
    return;
  }

  const token = issueAdminToken(claimedAdmin.email, null);
  res.json({ token, email: claimedAdmin.email });
});

app.post('/api/admin/logout', (req, res) => {
  const authHeader = req.headers.authorization;
  if (authHeader && authHeader.startsWith('Bearer ')) {
    activeAdminTokens.delete(authHeader.slice(7).trim());
  }
  res.json({ ok: true });
});

app.get('/api/admin/overview', (req, res) => {
  const session = verifyAdminBearer(req.headers.authorization);
  if (!session) {
    res.status(401).json({ error: 'Unauthorized.' });
    return;
  }

  res.json({
    adminEmail: session.email,
    adminUid: session.uid,
    famAppConfiguredMerchants: famAppStore.size,
    configuredCredentials: Array.from(famAppStore.values()).map((item) => ({
      uid: item.uid,
      upiId: item.upiId,
      famAppGmail: item.famAppGmail,
      updatedAt: item.updatedAt,
    })),
  });
});

async function startServer() {
  const isProd = process.env.NODE_ENV === 'production';

  if (!isProd) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      const indexFile = path.join(distDir, 'index.html');
      if (fs.existsSync(indexFile)) {
        res.sendFile(indexFile);
      } else {
        res.status(404).send('Build output not found.');
      }
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`ZPG server listening on http://localhost:${PORT}`);
  });
}

startServer();
