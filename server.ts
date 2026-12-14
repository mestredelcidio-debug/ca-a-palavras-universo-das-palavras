import 'dotenv/config';
import express, { type Request, type Response } from 'express';
import { createHash } from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { cert, getApps, initializeApp } from 'firebase-admin/app';
import { getAuth } from 'firebase-admin/auth';
import { GoogleAuth } from 'google-auth-library';
import {
  ANDROID_PACKAGE_NAME,
  getBillingProductById,
} from './src/data/billingProducts.ts';
import firebaseAppletConfig from './firebase-applet-config.json' with { type: 'json' };

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const EXPECTED_PACKAGE_NAME = process.env.ANDROID_PACKAGE_NAME || ANDROID_PACKAGE_NAME;

// Initialize firebase-admin strictly for ID token verification (requires zero IAM / works on any project).
const adminApp =
  getApps()[0] ||
  initializeApp({
    projectId: firebaseAppletConfig.projectId,
  });

// In-memory replay guard scoped to server uptime.
// NOTE: Persistent Firestore purchase ledger writes (firebase-admin/firestore) are intentionally
// deferred until the Firebase project ownership / IAM tier (user-owned vs Starter Tier) is confirmed.
const redeemedTokenHashes = new Map<string, { uid: string; productId: string; verifiedAt: string }>();

interface PlayProductPurchaseResponse {
  purchaseTimeMillis?: string;
  purchaseState?: number; // 0 = Purchased, 1 = Canceled, 2 = Pending
  consumptionState?: number; // 0 = Yet to be consumed, 1 = Consumed
  acknowledgementState?: number; // 0 = Yet to be acknowledged, 1 = Acknowledged
  orderId?: string;
  obfuscatedExternalAccountId?: string;
  regionCode?: string;
}

function sha256Hex(value: string): string {
  return createHash('sha256').update(value).digest('hex');
}

function loadGooglePlayAuth(): GoogleAuth | null {
  const raw = process.env.GOOGLE_PLAY_SERVICE_ACCOUNT_JSON?.trim();
  if (!raw) return null;

  let credentialsJson: Record<string, unknown>;
  if (raw.startsWith('{')) {
    credentialsJson = JSON.parse(raw) as Record<string, unknown>;
  } else {
    const decoded = Buffer.from(raw, 'base64').toString('utf8');
    credentialsJson = JSON.parse(decoded) as Record<string, unknown>;
  }

  return new GoogleAuth({
    credentials: credentialsJson,
    scopes: ['https://www.googleapis.com/auth/androidpublisher'],
  });
}

// Keep unused `cert` import reference avoided cleanly if unneeded, or support optional admin cert when configured.
void cert;

async function fetchPlayProductPurchase(
  authClient: GoogleAuth,
  packageName: string,
  productId: string,
  purchaseToken: string
): Promise<{ status: number; data: PlayProductPurchaseResponse; rawError?: string }> {
  const client = await authClient.getClient();
  const accessTokenRes = await client.getAccessToken();
  const accessToken = accessTokenRes?.token;
  if (!accessToken) {
    throw new Error('Não foi possível obter access_token OAuth2 para a Google Play Developer API.');
  }

  const encodedPkg = encodeURIComponent(packageName);
  const encodedSku = encodeURIComponent(productId);
  const encodedToken = encodeURIComponent(purchaseToken);

  const url = `https://androidpublisher.googleapis.com/androidpublisher/v3/applications/${encodedPkg}/purchases/products/${encodedSku}/tokens/${encodedToken}`;
  const res = await fetch(url, {
    method: 'GET',
    headers: {
      Authorization: `Bearer ${accessToken}`,
      Accept: 'application/json',
    },
  });

  if (!res.ok) {
    const text = await res.text();
    return { status: res.status, data: {}, rawError: text };
  }

  const data = (await res.json()) as PlayProductPurchaseResponse;
  return { status: res.status, data };
}

async function postPlayProductAction(
  authClient: GoogleAuth,
  packageName: string,
  productId: string,
  purchaseToken: string,
  action: 'acknowledge' | 'consume'
): Promise<boolean> {
  try {
    const client = await authClient.getClient();
    const accessTokenRes = await client.getAccessToken();
    const accessToken = accessTokenRes?.token;
    if (!accessToken) return false;

    const encodedPkg = encodeURIComponent(packageName);
    const encodedSku = encodeURIComponent(productId);
    const encodedToken = encodeURIComponent(purchaseToken);

    const url = `https://androidpublisher.googleapis.com/androidpublisher/v3/applications/${encodedPkg}/purchases/products/${encodedSku}/tokens/${encodedToken}:${action}`;
    const res = await fetch(url, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${accessToken}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({}),
    });
    return res.ok;
  } catch {
    return false;
  }
}

async function authenticateFirebaseRequest(req: Request): Promise<string | null> {
  const header = req.headers.authorization || '';
  if (!header.startsWith('Bearer ')) return null;
  const idToken = header.slice('Bearer '.length).trim();
  if (!idToken) return null;

  try {
    const decoded = await getAuth(adminApp).verifyIdToken(idToken);
    return decoded.uid;
  } catch {
    return null;
  }
}

export async function createAppServer() {
  const app = express();
  app.set('trust proxy', 1);
  app.use(express.json({ limit: '64kb' }));

  // Allow Capacitor Android WebView origin and local dev origins to call verification endpoints.
  app.use((req, res, next) => {
    const origin = req.headers.origin;
    const allowedOrigins = new Set([
      'https://localhost',
      'http://localhost',
      'capacitor://localhost',
      'http://localhost:3000',
      process.env.APP_URL || '',
    ]);
    if (origin && (allowedOrigins.has(origin) || origin.endsWith('.run.app'))) {
      res.setHeader('Access-Control-Allow-Origin', origin);
      res.setHeader('Vary', 'Origin');
      res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');
      res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
    }
    if (req.method === 'OPTIONS') {
      res.status(204).end();
      return;
    }
    next();
  });

  app.get('/api/health', (_req: Request, res: Response) => {
    res.json({
      status: 'ok',
      packageName: EXPECTED_PACKAGE_NAME,
      playApiConfigured: Boolean(process.env.GOOGLE_PLAY_SERVICE_ACCOUNT_JSON?.trim()),
    });
  });

  app.post('/api/billing/google-play/verify', async (req: Request, res: Response) => {
    const uid = await authenticateFirebaseRequest(req);
    if (!uid) {
      res.status(401).json({
        verified: false,
        code: 'UNAUTHENTICATED',
        message: 'Token de autenticação Firebase ausente ou inválido.',
      });
      return;
    }

    const body = req.body as {
      packageName?: unknown;
      productId?: unknown;
      purchaseToken?: unknown;
    };

    const packageName = typeof body?.packageName === 'string' ? body.packageName.trim() : '';
    const productId = typeof body?.productId === 'string' ? body.productId.trim() : '';
    const purchaseToken = typeof body?.purchaseToken === 'string' ? body.purchaseToken.trim() : '';

    if (packageName !== EXPECTED_PACKAGE_NAME) {
      res.status(400).json({
        verified: false,
        code: 'INVALID_PACKAGE_NAME',
        message: 'Identificador do aplicativo não corresponde ao pacote oficial.',
      });
      return;
    }

    if (!productId || !purchaseToken || purchaseToken.length > 512) {
      res.status(400).json({
        verified: false,
        code: 'INVALID_REQUEST',
        message: 'Produto ou token de compra inválido.',
      });
      return;
    }

    const product = getBillingProductById(productId);
    if (!product) {
      res.status(400).json({
        verified: false,
        code: 'UNKNOWN_PRODUCT',
        message: 'Produto não reconhecido no catálogo do servidor.',
      });
      return;
    }

    const tokenHash = sha256Hex(purchaseToken);
    const alreadyRedeemed = redeemedTokenHashes.get(tokenHash);
    if (alreadyRedeemed && product.kind === 'consumable') {
      res.status(409).json({
        verified: false,
        code: 'TOKEN_ALREADY_USED',
        message: 'Este comprovante de compra já foi validado e entregue anteriormente.',
      });
      return;
    }

    let playAuth: GoogleAuth | null = null;
    try {
      playAuth = loadGooglePlayAuth();
    } catch (cfgErr) {
      console.error('Erro ao ler GOOGLE_PLAY_SERVICE_ACCOUNT_JSON:', cfgErr);
      res.status(500).json({
        verified: false,
        code: 'INVALID_PLAY_CREDENTIALS',
        message: 'Configuração de conta de serviço do Google Play inválida no servidor.',
      });
      return;
    }

    if (!playAuth) {
      res.status(503).json({
        verified: false,
        code: 'GOOGLE_PLAY_CONFIG_MISSING',
        message:
          'A validação oficial da Google Play Developer API aguarda configuração da chave GOOGLE_PLAY_SERVICE_ACCOUNT_JSON no servidor.',
      });
      return;
    }

    try {
      const playRes = await fetchPlayProductPurchase(
        playAuth,
        EXPECTED_PACKAGE_NAME,
        productId,
        purchaseToken
      );

      if (playRes.status !== 200) {
        res.status(402).json({
          verified: false,
          code: 'PLAY_API_REJECTED',
          message: 'A Google Play Developer API não confirmou esta compra.',
        });
        return;
      }

      const receipt = playRes.data;
      if (receipt.purchaseState === 2) {
        res.status(202).json({
          verified: false,
          status: 'pending',
          code: 'PURCHASE_PENDING',
          message: 'Pagamento pendente de confirmação na Google Play.',
        });
        return;
      }

      if (receipt.purchaseState !== 0) {
        res.status(402).json({
          verified: false,
          status: 'canceled',
          code: 'PURCHASE_NOT_COMPLETED',
          message: 'Compra cancelada ou estornada segundo a Google Play.',
        });
        return;
      }

      const expectedAccountHash = sha256Hex(uid).slice(0, 64);
      if (
        receipt.obfuscatedExternalAccountId &&
        receipt.obfuscatedExternalAccountId !== expectedAccountHash
      ) {
        res.status(403).json({
          verified: false,
          code: 'ACCOUNT_MISMATCH',
          message: 'Esta compra pertence a outro usuário.',
        });
        return;
      }

      if (product.kind === 'consumable' && receipt.consumptionState === 1) {
        res.status(409).json({
          verified: false,
          code: 'ALREADY_CONSUMED',
          message: 'Este pacote consumível já foi consumido anteriormente.',
        });
        return;
      }

      let consumedOnServer = false;
      let acknowledgedOnServer = receipt.acknowledgementState === 1;

      if (product.kind === 'consumable') {
        consumedOnServer = await postPlayProductAction(
          playAuth,
          EXPECTED_PACKAGE_NAME,
          productId,
          purchaseToken,
          'consume'
        );
        if (consumedOnServer) {
          acknowledgedOnServer = true;
        }
      } else if (!acknowledgedOnServer) {
        acknowledgedOnServer = await postPlayProductAction(
          playAuth,
          EXPECTED_PACKAGE_NAME,
          productId,
          purchaseToken,
          'acknowledge'
        );
      }

      redeemedTokenHashes.set(tokenHash, {
        uid,
        productId: product.productId,
        verifiedAt: new Date().toISOString(),
      });

      res.json({
        verified: true,
        status: 'verified',
        consumedOnServer,
        acknowledgedOnServer,
        grant: {
          productId: product.productId,
          kind: product.kind,
          orderId: receipt.orderId,
          purchaseTokenHash: tokenHash,
          coins: product.coins,
          bonusItems: product.bonusItems,
          avatarIds: product.avatarIds,
          themeIds: product.themeIds,
        },
      });
    } catch (err) {
      console.error('Erro na validação Google Play:', err);
      res.status(502).json({
        verified: false,
        code: 'PLAY_VERIFICATION_FAILED',
        message: 'Erro ao consultar os servidores da Google Play.',
      });
    }
  });

  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    if (fs.existsSync(distDir)) {
      app.use(express.static(distDir));
      app.get('*', (_req, res) => {
        res.sendFile(path.join(distDir, 'index.html'));
      });
    }
  }

  return app;
}

const isMainModule =
  process.argv[1] && path.resolve(process.argv[1]) === path.resolve(__filename);

if (isMainModule) {
  createAppServer().then((app) => {
    app.listen(PORT, '0.0.0.0', () => {
      console.log(`Server running on http://0.0.0.0:${PORT}`);
    });
  });
}
