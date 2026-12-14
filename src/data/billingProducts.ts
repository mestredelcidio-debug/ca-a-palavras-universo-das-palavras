import { COIN_PACKS } from './coinPacks.ts';
import { AVATARS, PREMIUM_AVATAR_IDS, PREMIUM_THEME_IDS, THEMES } from './themes.ts';

export const ANDROID_PACKAGE_NAME = 'com.mestredelcidio.cacapalavrasbrasil';

export type BillingProductKind = 'consumable' | 'non_consumable';

export interface BillingProductDefinition {
  productId: string;
  kind: BillingProductKind;
  title: string;
  description: string;
  fallbackPriceLabel: string;
  coins: number;
  bonusItems: { itemId: string; quantity: number }[];
  avatarIds: string[];
  themeIds: string[];
}

const PACK_BILLING_PRODUCTS: BillingProductDefinition[] = COIN_PACKS.map((pack) => ({
  productId: pack.id,
  kind: 'consumable',
  title: pack.name,
  description: pack.description,
  fallbackPriceLabel: pack.priceLabel,
  coins: pack.coins,
  bonusItems: pack.bonusItems.map((b) => ({ itemId: b.itemId, quantity: b.quantity })),
  avatarIds: [...pack.avatarIds],
  themeIds: [...(pack.themeIds || [])],
}));

const PREMIUM_THEME_PRODUCTS: BillingProductDefinition[] = PREMIUM_THEME_IDS.map((themeId) => {
  const theme = THEMES.find((t) => t.id === themeId);
  return {
    productId: `theme_${themeId.replace(/-/g, '_')}`,
    kind: 'non_consumable',
    title: theme ? `Tema ${theme.name}` : `Tema ${themeId}`,
    description: theme?.description || 'Tema cósmico permanente exclusivo.',
    fallbackPriceLabel: 'R$ 9,90',
    coins: 0,
    bonusItems: [],
    avatarIds: [],
    themeIds: [themeId],
  };
});

const PREMIUM_AVATAR_PRODUCTS: BillingProductDefinition[] = PREMIUM_AVATAR_IDS.map((avatarId) => {
  const avatar = AVATARS.find((a) => a.id === avatarId);
  return {
    productId: `avatar_${avatarId.replace(/-/g, '_')}`,
    kind: 'non_consumable',
    title: avatar ? `Avatar ${avatar.name}` : `Avatar ${avatarId}`,
    description: avatar ? `${avatar.powerName}: ${avatar.powerDescription}` : 'Personagem permanente exclusivo.',
    fallbackPriceLabel: 'R$ 7,90',
    coins: 0,
    bonusItems: [],
    avatarIds: [avatarId],
    themeIds: [],
  };
});

export const BILLING_PRODUCTS: BillingProductDefinition[] = [
  ...PACK_BILLING_PRODUCTS,
  ...PREMIUM_THEME_PRODUCTS,
  ...PREMIUM_AVATAR_PRODUCTS,
];

export const ALL_PLAY_PRODUCT_IDS: string[] = BILLING_PRODUCTS.map((p) => p.productId);

export function getBillingProductById(productId: string): BillingProductDefinition | undefined {
  return BILLING_PRODUCTS.find((p) => p.productId === productId);
}

export function getBillingProductForTheme(themeId: string): BillingProductDefinition | undefined {
  return PREMIUM_THEME_PRODUCTS.find((p) => p.themeIds.includes(themeId));
}

export function getBillingProductForAvatar(avatarId: string): BillingProductDefinition | undefined {
  return PREMIUM_AVATAR_PRODUCTS.find((p) => p.avatarIds.includes(avatarId));
}
