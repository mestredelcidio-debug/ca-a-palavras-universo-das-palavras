export interface StoreProductWithCatalog {
  productId: string;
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

export function isNativeAndroidBilling(): boolean {
  return false;
}

export async function deriveObfuscatedAccountId(uid: string): Promise<string> {
  return uid.slice(0, 64);
}

export async function isStoreBillingSupported(): Promise<boolean> {
  return false;
}

export async function fetchStoreCatalog(): Promise<StoreProductWithCatalog[]> {
  return [];
}

export async function purchasePlayProduct(
  _productId: string,
  _uid: string | null | undefined,
  _offerToken?: string
): Promise<PurchaseFlowResult> {
  return { status: 'unavailable', message: 'Compras em dinheiro real não estão disponíveis na versão Poki.' };
}

export async function restoreVerifiedPurchases(
  _uid: string | null | undefined
): Promise<{ status: 'success' | 'empty' | 'unauthenticated' | 'unavailable' | 'error'; message: string; grants: VerifiedPurchaseGrant[] }> {
  return { status: 'unavailable', message: 'Compras não estão disponíveis na versão Poki.', grants: [] };
}

export async function subscribePendingPurchases(
  _getUid: () => string | null | undefined,
  _onVerifiedGrant: (grant: VerifiedPurchaseGrant) => void
): Promise<() => Promise<void>> {
  return async () => {};
}
