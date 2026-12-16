import 'dotenv/config';
import express, { type Request, type Response } from 'express';
import { createHash } from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createClient } from '@supabase/supabase-js';
import { GoogleAuth } from 'google-auth-library';
import {
  ANDROID_PACKAGE_NAME,
  getBillingProductById,
} from './src/data/billingProducts.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const EXPECTED_PACKAGE_NAME = process.env.ANDROID_PACKAGE_NAME || ANDROID_PACKAGE_NAME;

const SUPABASE_URL = process.env.SUPABASE_URL || 'https://lkiuvwkpiqfqlifuilnp.supabase.co';
const SUPABASE_PUBLISHABLE_KEY =
  process.env.SUPABASE_ANON_KEY || 'sb_publishable_JtodN8x5NrmNbrmJyB_D3A_gXLPZjkr';
const supabaseAuth = createClient(SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY, {
  auth: { persistSession: false, autoRefreshToken: false },
});
const supabaseAdmin = process.env.SUPABASE_SERVICE_ROLE_KEY
  ? createClient(SUPABASE_URL, process.env.SUPABASE_SERVICE_ROLE_KEY, {
      auth: { persistSession: false, autoRefreshToken: false },
    })
  : null;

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

async function authenticateSupabaseRequest(req: Request): Promise<string | null> {
  const header = req.headers.authorization || '';
  if (!header.startsWith('Bearer ')) return null;
  const accessToken = header.slice('Bearer '.length).trim();
  if (!accessToken) return null;
  try {
    const { data, error } = await supabaseAuth.auth.getUser(accessToken);
    if (error || !data.user) return null;
    return data.user.id;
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
    const uid = await authenticateSupabaseRequest(req);
    if (!uid) {
      res.status(401).json({
        verified: false,
        code: 'UNAUTHENTICATED',
        message: 'Token de autenticação Supabase ausente ou inválido.',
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

    if (!supabaseAdmin) {
      res.status(503).json({
        verified: false,
        code: 'SUPABASE_SERVER_KEY_MISSING',
        message: 'A validação segura de compras aguarda a configuração de SUPABASE_SERVICE_ROLE_KEY no servidor.',
      });
      return;
    }
    const tokenHash = sha256Hex(purchaseToken);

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

      const { data: existingLedger, error: ledgerLookupError } = await supabaseAdmin
        .from('purchase_ledger')
        .select('user_id, grant_data')
        .eq('purchase_token_hash', tokenHash)
        .maybeSingle();
      if (ledgerLookupError) {
        console.error('Falha ao consultar histórico de compras:', ledgerLookupError);
        res.status(500).json({ verified: false, code: 'PURCHASE_LEDGER_READ_FAILED', message: 'Não foi possível consultar o histórico seguro de compras.' });
        return;
      }
      if (existingLedger && existingLedger.user_id !== uid) {
        res.status(403).json({ verified: false, code: 'PURCHASE_TOKEN_OWNED_BY_ANOTHER_ACCOUNT', message: 'Esta compra já está vinculada a outra conta do jogo.' });
        return;
      }

      const expectedAccountHash = sha256Hex(uid).slice(0, 64);
      const purchaseTimestamp = Number(receipt.purchaseTimeMillis || 0);
      const migrationCutoff = Date.parse('2026-12-16T00:00:00Z');
      const isLegacyPurchase = purchaseTimestamp > 0 && purchaseTimestamp < migrationCutoff;
      if (
        receipt.obfuscatedExternalAccountId &&
        receipt.obfuscatedExternalAccountId !== expectedAccountHash &&
        !isLegacyPurchase
      ) {
        res.status(403).json({
          verified: false,
          code: 'ACCOUNT_MISMATCH',
          message: 'Esta compra está vinculada a outra conta do jogo.',
        });
        return;
      }

      if (product.kind === 'consumable' && receipt.consumptionState === 1 && !existingLedger) {
        res.status(409).json({
          verified: false,
          code: 'ALREADY_CONSUMED',
          message: 'Este pacote de moedas já foi consumido e não consta no histórico seguro de compras desta conta.',
        });
        return;
      }

      const requestedGrant = {
        productId: product.productId,
        kind: product.kind,
        orderId: receipt.orderId,
        purchaseTokenHash: tokenHash,
        coins: product.coins,
        bonusItems: product.bonusItems,
        avatarIds: product.avatarIds,
        themeIds: product.themeIds,
      };

      const { data: grantResult, error: grantError } = await supabaseAdmin.rpc('apply_verified_purchase', {
        p_user_id: uid,
        p_product_id: product.productId,
        p_purchase_token_hash: tokenHash,
        p_order_id: receipt.orderId || null,
        p_product_kind: product.kind,
        p_grant_data: requestedGrant,
      });

      if (grantError || !grantResult) {
        console.error('Falha ao persistir compra no Supabase:', grantError);
        res.status(500).json({
          verified: false,
          code: 'PURCHASE_LEDGER_WRITE_FAILED',
          message: 'Não foi possível registrar a compra com segurança. Nenhum item foi consumido; tente novamente.',
        });
        return;
      }

      const appliedNow = grantResult.applied === true;
      const storedGrant = (grantResult.grant_data || requestedGrant) as typeof requestedGrant;
      const grant = appliedNow
        ? storedGrant
        : {
            ...storedGrant,
            // The purchase has already been applied to the cloud profile. Do not add consumables twice.
            coins: 0,
            bonusItems: [],
          };

      let consumedOnServer = receipt.consumptionState === 1;
      let acknowledgedOnServer = receipt.acknowledgementState === 1;
      if (product.kind === 'consumable' && !consumedOnServer) {
        consumedOnServer = await postPlayProductAction(
          playAuth, EXPECTED_PACKAGE_NAME, productId, purchaseToken, 'consume'
        );
        if (consumedOnServer) acknowledgedOnServer = true;
      } else if (product.kind === 'non_consumable' && !acknowledgedOnServer) {
        acknowledgedOnServer = await postPlayProductAction(
          playAuth, EXPECTED_PACKAGE_NAME, productId, purchaseToken, 'acknowledge'
        );
      }

      res.json({
        verified: true,
        status: 'verified',
        alreadyApplied: !appliedNow,
        consumedOnServer,
        acknowledgedOnServer,
        grant,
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
