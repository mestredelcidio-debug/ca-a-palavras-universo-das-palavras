import { Capacitor } from '@capacitor/core';
import {
  NativePurchases,
  PURCHASE_TYPE,
  type Product,
  type Transaction,
} from '@capgo/native-purchases';
import {
  ALL_PLAY_PRODUCT_IDS,
  ANDROID_PACKAGE_NAME,
  BILLING_PRODUCTS,
  type BillingProductDefinition,
  getBillingProductById,
} from '../data/billingProducts';
import { getActiveIdToken } from './authService';

export interface StoreProductWithCatalog extends BillingProductDefinition {
  storePriceLabel: string;
  currencyCode?: string;
  offerToken?: string;
  availableOnStore: boolean;
}

export interface VerifiedPurchaseGrant {
  productId: string;
  kind: 'consumable' | 'non_consumable';
  orderId?: string;
  purchaseTokenHash: string;
  coins: number;
  bonusItems: { itemId: string; quantity: number }[];
  avatarIds: string[];
  themeIds: string[];
}

export type PurchaseFlowStatus =
  | 'success'
  | 'canceled'
  | 'pending'
  | 'unauthenticated'
  | 'unavailable'
  | 'error';

export interface PurchaseFlowResult {
  status: PurchaseFlowStatus;
  message: string;
  grant?: VerifiedPurchaseGrant;
}

const API_BASE_URL = (import.meta.env.VITE_API_BASE_URL || '').replace(/\/$/, '');

function apiUrl(path: string): string {
  return `${API_BASE_URL}${path}`;
}

export function isNativeAndroidBilling(): boolean {
  return Capacitor.isNativePlatform() && Capacitor.getPlatform() === 'android';
}

export async function deriveObfuscatedAccountId(uid: string): Promise<string> {
  if (typeof crypto !== 'undefined' && crypto.subtle) {
    const encoded = new TextEncoder().encode(uid);
    const digest = await crypto.subtle.digest('SHA-256', encoded);
    return Array.from(new Uint8Array(digest))
      .map((b) => b.toString(16).padStart(2, '0'))
      .join('')
      .slice(0, 64);
  }
  return uid.slice(0, 64);
}

let billingConfigured = false;

async function ensureConfigured(): Promise<void> {
  if (!isNativeAndroidBilling() || billingConfigured) return;
  await NativePurchases.configure({ autoFinishTransactions: false });
  billingConfigured = true;
}

export async function isStoreBillingSupported(): Promise<boolean> {
  if (!isNativeAndroidBilling()) return false;
  try {
    await ensureConfigured();
    const { isBillingSupported } = await NativePurchases.isBillingSupported();
    return isBillingSupported;
  } catch {
    return false;
  }
}

export async function fetchStoreCatalog(): Promise<StoreProductWithCatalog[]> {
  const fallbackCatalog: StoreProductWithCatalog[] = BILLING_PRODUCTS.map((item) => ({
    ...item,
    storePriceLabel: item.fallbackPriceLabel,
    availableOnStore: false,
  }));

  if (!isNativeAndroidBilling()) {
    return fallbackCatalog;
  }

  try {
    await ensureConfigured();
    const { products } = await NativePurchases.getProducts({
      productIdentifiers: ALL_PLAY_PRODUCT_IDS,
      productType: PURCHASE_TYPE.INAPP,
    });

    const byId = new Map<string, Product>();
    for (const p of products) {
      if (!byId.has(p.identifier)) {
        byId.set(p.identifier, p);
      }
    }

    return BILLING_PRODUCTS.map((item) => {
      const storeProduct = byId.get(item.productId);
      return {
        ...item,
        storePriceLabel: storeProduct?.priceString || item.fallbackPriceLabel,
        currencyCode: storeProduct?.currencyCode,
        offerToken: storeProduct?.offerToken,
        availableOnStore: Boolean(storeProduct),
      };
    });
  } catch (err) {
    console.warn('Não foi possível consultar catálogo do Google Play:', err);
    return fallbackCatalog;
  }
}

interface BackendVerifyResponse {
  verified: boolean;
  status?: 'verified' | 'pending' | 'canceled';
  message?: string;
  code?: string;
  consumedOnServer?: boolean;
  acknowledgedOnServer?: boolean;
  grant?: VerifiedPurchaseGrant;
}

async function verifyTransactionWithBackend(
  productId: string,
  purchaseToken: string,
  orderId?: string
): Promise<BackendVerifyResponse> {
  if (isNativeAndroidBilling() && !API_BASE_URL) {
    throw new Error(
      'Backend de validação não configurado para Android (defina VITE_API_BASE_URL com a URL HTTPS pública do servidor antes do build).'
    );
  }

  const idToken = await getActiveIdToken(true);
  if (!idToken) {
    throw new Error('UNAUTHENTICATED');
  }

  const response = await fetch(apiUrl('/api/billing/google-play/verify'), {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${idToken}`,
    },
    body: JSON.stringify({
      packageName: ANDROID_PACKAGE_NAME,
      productId,
      purchaseToken,
      orderId: orderId || undefined,
    }),
  });

  const payload = (await response.json().catch(() => ({}))) as BackendVerifyResponse;
  if (response.status === 202 || payload.status === 'pending') {
    return {
      verified: false,
      status: 'pending',
      message: payload.message || 'Pagamento pendente de confirmação na Google Play.',
    };
  }

  if (!response.ok || !payload.verified || !payload.grant) {
    throw new Error(
      payload.message || `Falha ao validar compra no servidor (HTTP ${response.status}).`
    );
  }

  return payload;
}

async function finalizeNativeTransaction(
  product: BillingProductDefinition,
  purchaseToken: string,
  serverResult: BackendVerifyResponse
): Promise<void> {
  if (!isNativeAndroidBilling()) return;

  if (product.kind === 'consumable') {
    if (!serverResult.consumedOnServer) {
      try {
        await NativePurchases.consumePurchase({ purchaseToken });
      } catch (consumeErr) {
        console.warn('Aviso ao consumir compra no cliente Play Billing:', consumeErr);
      }
    }
  } else if (!serverResult.acknowledgedOnServer) {
    try {
      await NativePurchases.acknowledgePurchase({ purchaseToken });
    } catch (ackErr) {
      console.warn('Aviso ao confirmar (acknowledge) compra no cliente Play Billing:', ackErr);
    }
  }
}

export async function purchasePlayProduct(
  productId: string,
  uid: string | null | undefined,
  offerToken?: string
): Promise<PurchaseFlowResult> {
  if (!uid) {
    return {
      status: 'unauthenticated',
      message: 'Entre na sua conta antes de realizar compras para garantir vínculo e recuperação em qualquer dispositivo.',
    };
  }

  const catalogProduct = getBillingProductById(productId);
  if (!catalogProduct) {
    return {
      status: 'error',
      message: 'Produto não encontrado no catálogo oficial.',
    };
  }

  if (!isNativeAndroidBilling()) {
    return {
      status: 'unavailable',
      message:
        'Compras reais estão disponíveis exclusivamente no aplicativo Android instalado pela Google Play Store.',
    };
  }

  try {
    await ensureConfigured();
    const { isBillingSupported } = await NativePurchases.isBillingSupported();
    if (!isBillingSupported) {
      return {
        status: 'unavailable',
        message: 'O faturamento da Google Play Store não está disponível neste dispositivo.',
      };
    }

    const appAccountToken = await deriveObfuscatedAccountId(uid);

    // Always disable autoAcknowledge/autoConsume until backend validation confirms payment.
    const tx: Transaction = await NativePurchases.purchaseProduct({
      productIdentifier: productId,
      productType: PURCHASE_TYPE.INAPP,
      offerToken,
      appAccountToken,
      isConsumable: false,
      autoAcknowledgePurchases: false,
    });

    if (tx.purchaseState && tx.purchaseState.toLowerCase() === 'pending') {
      return {
        status: 'pending',
        message:
          'Sua compra está aguardando confirmação da Google Play. Assim que aprovar, seus itens serão liberados.',
      };
    }

    const token = tx.purchaseToken || tx.transactionId;
    if (!token) {
      return {
        status: 'error',
        message: 'A Google Play não retornou o token da compra para validação.',
      };
    }

    const verification = await verifyTransactionWithBackend(
      productId,
      token,
      tx.orderId
    );

    if (verification.status === 'pending') {
      return {
        status: 'pending',
        message: verification.message || 'Compra pendente de aprovação na Google Play.',
      };
    }

    if (!verification.verified || !verification.grant) {
      return {
        status: 'error',
        message: verification.message || 'Não foi possível validar o pagamento.',
      };
    }

    await finalizeNativeTransaction(catalogProduct, token, verification);

    return {
      status: 'success',
      message: `${catalogProduct.title} confirmado e entregue com sucesso!`,
      grant: verification.grant,
    };
  } catch (err: unknown) {
    const anyErr = err as { code?: string; message?: string };
    const code = anyErr?.code || '';
    const rawMsg = anyErr?.message || '';

    if (code === 'USER_CANCELED' || rawMsg.toLowerCase().includes('cancel')) {
      return {
        status: 'canceled',
        message: 'Compra cancelada pelo usuário.',
      };
    }

    if (code === 'PURCHASE_PENDING') {
      return {
        status: 'pending',
        message: 'Compra pendente. Aguarde a aprovação da forma de pagamento na Google Play.',
      };
    }

    if (code === 'ITEM_ALREADY_OWNED') {
      return {
        status: 'error',
        message:
          'Este item já pertence à sua conta Google Play. Entre na mesma conta do jogo para recuperar seus itens automaticamente.',
      };
    }

    if (rawMsg === 'UNAUTHENTICATED') {
      return {
        status: 'unauthenticated',
        message: 'Sessão expirada. Faça login novamente para concluir a validação da compra.',
      };
    }

    return {
      status: 'error',
      message: rawMsg || 'Não foi possível concluir a compra. Tente novamente.',
    };
  }
}

export async function restoreVerifiedPurchases(
  uid: string | null | undefined
): Promise<{
  status: 'success' | 'empty' | 'unauthenticated' | 'unavailable' | 'error';
  message: string;
  grants: VerifiedPurchaseGrant[];
}> {
  if (!uid) {
    return {
      status: 'unauthenticated',
      message: 'Entre na sua conta para restaurar compras vinculadas ao seu perfil.',
      grants: [],
    };
  }

  if (!isNativeAndroidBilling()) {
    return {
      status: 'unavailable',
      message: 'A restauração pela Google Play funciona no aplicativo Android.',
      grants: [],
    };
  }

  try {
    await ensureConfigured();
    const appAccountToken = await deriveObfuscatedAccountId(uid);

    const [{ purchases }, { transactions: unfinished }] = await Promise.all([
      NativePurchases.getPurchases({
        productType: PURCHASE_TYPE.INAPP,
        appAccountToken,
      }),
      NativePurchases.getUnfinishedTransactions().catch(() => ({ transactions: [] as Transaction[] })),
    ]);

    const mergedTx = new Map<string, Transaction>();
    for (const tx of [...purchases, ...unfinished]) {
      const token = tx.purchaseToken || tx.transactionId;
      if (token && !mergedTx.has(token)) {
        mergedTx.set(token, tx);
      }
    }

    if (mergedTx.size === 0) {
      return {
        status: 'empty',
        message: 'Nenhuma compra permanente ou pendente encontrada nesta conta Google Play.',
        grants: [],
      };
    }

    const grants: VerifiedPurchaseGrant[] = [];
    for (const tx of mergedTx.values()) {
      const token = tx.purchaseToken || tx.transactionId;
      const productId = tx.productIdentifier;
      const productDef = productId ? getBillingProductById(productId) : undefined;
      if (!token || !productDef) continue;
      if (tx.purchaseState && tx.purchaseState.toLowerCase() === 'pending') continue;

      try {
        const verification = await verifyTransactionWithBackend(productDef.productId, token, tx.orderId);
        if (verification.verified && verification.grant) {
          await finalizeNativeTransaction(productDef, token, verification);
          grants.push(verification.grant);
        }
      } catch (verifyErr) {
        console.warn(`Falha ao validar compra restaurada (${productDef.productId}):`, verifyErr);
      }
    }

    if (grants.length === 0) {
      return {
        status: 'empty',
        message: 'Nenhuma nova compra elegível foi restaurada.',
        grants: [],
      };
    }

    return {
      status: 'success',
      message: `${grants.length} compra(s) verificada(s) e restaurada(s) com sucesso!`,
      grants,
    };
  } catch (err: unknown) {
    const anyErr = err as { message?: string };
    return {
      status: 'error',
      message: anyErr?.message || 'Erro ao consultar compras na Google Play.',
      grants: [],
    };
  }
}

export async function subscribePendingPurchases(
  getUid: () => string | null | undefined,
  onVerifiedGrant: (grant: VerifiedPurchaseGrant) => void
): Promise<() => Promise<void>> {
  if (!isNativeAndroidBilling()) {
    return async () => {};
  }

  await ensureConfigured();
  const handle = await NativePurchases.addListener('transactionUpdated', async (tx) => {
    const uid = getUid();
    const token = tx.purchaseToken || tx.transactionId;
    const productDef = tx.productIdentifier ? getBillingProductById(tx.productIdentifier) : undefined;
    if (!uid || !token || !productDef) return;
    if (tx.purchaseState && tx.purchaseState.toLowerCase() !== 'purchased') return;

    try {
      const verification = await verifyTransactionWithBackend(productDef.productId, token, tx.orderId);
      if (verification.verified && verification.grant) {
        await finalizeNativeTransaction(productDef, token, verification);
        onVerifiedGrant(verification.grant);
      }
    } catch (err) {
      console.warn('Falha ao processar transactionUpdated:', err);
    }
  });

  return async () => {
    await handle.remove();
  };
}
