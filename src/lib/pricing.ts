import { SIDE_LABEL_MAP, SITE_CONFIG, SIZES } from '../config/site.ts';
import type {
  CartItem,
  DeliveryMethod,
  DesignLayer,
  GarmentId,
  GarmentSide,
  SizeQuantities,
  StudioDesign,
} from '../types/store.ts';

export const ALL_SIDES: GarmentSide[] = ['front', 'back', 'leftSleeve', 'rightSleeve'];

export type WholesaleTierId = 'retail' | 'tier5' | 'tier15' | 'tier30';

export interface SidePriceBreakdown {
  side: GarmentSide;
  sideLabel: string;
  activeCount: number;
  primaryFee: number;
  extraCount: number;
  extraFee: number;
  totalFee: number;
  summary: string;
}

export interface ItemPriceBreakdown {
  baseUnitPrice: number;
  sideBreakdowns: SidePriceBreakdown[];
  printUnitFee: number;
  rawUnitPrice: number;
  actualQty: number;
  effectiveQty: number;
  tier: WholesaleTierId;
  discountPercent: number;
  discountLabel: string;
  nextTierMinQty: number | null;
  nextTierLabel: string | null;
  finalUnitPrice: number;
  unitSavings: number;
  itemsSubtotal: number;
  designServiceFee: number;
  lineTotal: number;
  totalSavings: number;
}

export interface CartPriceBreakdown {
  itemsSubtotal: number;
  designServicesTotal: number;
  subtotal: number;
  deliveryCost: number;
  total: number;
  totalQty: number;
  totalSavings: number;
}

export function isLayerActive(layer: DesignLayer): boolean {
  if (layer.kind === 'text') {
    return typeof layer.text === 'string' && layer.text.trim().length > 0;
  }
  if (layer.kind === 'template') {
    return Boolean(layer.templateId);
  }
  if (layer.kind === 'upload') {
    return Boolean(layer.imageDataUrl);
  }
  return false;
}

export function getActiveLayers(layers: DesignLayer[] | undefined): DesignLayer[] {
  if (!Array.isArray(layers)) return [];
  return layers.filter(isLayerActive);
}

/**
 * Deterministic integer fee for a single layer if it were the primary layer on its side.
 * - Sleeves: 250 RUB (compact print zone)
 * - Front/Back text: 250 RUB (scale <= 95) or 400 RUB (scale > 95)
 * - Front/Back graphics: 250 RUB (<= 65%), 400 RUB (66..105%), 600 RUB (> 105%)
 */
export function getLayerFee(side: GarmentSide, layer: DesignLayer): number {
  if (!isLayerActive(layer)) return 0;

  if (side === 'leftSleeve' || side === 'rightSleeve') {
    return SITE_CONFIG.prices.sleevePrint;
  }

  const scale = Number.isFinite(layer.scale) ? layer.scale : 100;

  if (layer.kind === 'text') {
    return scale > 95 ? SITE_CONFIG.prices.standardPrint : SITE_CONFIG.prices.smallPrint;
  }

  if (scale <= 65) return SITE_CONFIG.prices.smallPrint;
  if (scale <= 105) return SITE_CONFIG.prices.standardPrint;
  return SITE_CONFIG.prices.largePrint;
}

export function getLayerTierName(side: GarmentSide, layer: DesignLayer): string {
  if (!isLayerActive(layer)) return 'Пустой слой (0 ₽)';
  if (side === 'leftSleeve' || side === 'rightSleeve') return 'Рукав (+250 ₽)';

  const fee = getLayerFee(side, layer);
  if (layer.kind === 'text') {
    return fee === SITE_CONFIG.prices.standardPrint ? 'Крупная надпись (+400 ₽)' : 'Надпись (+250 ₽)';
  }
  if (fee === SITE_CONFIG.prices.smallPrint) return 'Малый принт (+250 ₽)';
  if (fee === SITE_CONFIG.prices.standardPrint) return 'Стандартный принт (+400 ₽)';
  return 'Крупный принт (+600 ₽)';
}

/**
 * Order-invariant side pricing:
 * Primary layer on the side = max(layerFees); every additional active layer on the same side = +150 RUB.
 */
export function calculateSideBreakdown(
  side: GarmentSide,
  layers: DesignLayer[] | undefined
): SidePriceBreakdown {
  const active = getActiveLayers(layers);
  const sideLabel = SIDE_LABEL_MAP[side];

  if (active.length === 0) {
    return {
      side,
      sideLabel,
      activeCount: 0,
      primaryFee: 0,
      extraCount: 0,
      extraFee: 0,
      totalFee: 0,
      summary: '',
    };
  }

  const fees = active.map((layer) => getLayerFee(side, layer));
  const primaryFee = Math.max(...fees);
  const extraCount = active.length - 1;
  const extraFee = extraCount * SITE_CONFIG.prices.extraLayerSameSide;
  const totalFee = primaryFee + extraFee;

  const primaryDesc =
    side === 'leftSleeve' || side === 'rightSleeve'
      ? 'рукав'
      : primaryFee >= SITE_CONFIG.prices.largePrint
        ? 'крупный принт'
        : primaryFee >= SITE_CONFIG.prices.standardPrint
          ? 'стандарт'
          : 'малый / текст';

  const summary =
    extraCount > 0
      ? `${sideLabel}: ${primaryDesc} (+${primaryFee} ₽) + ${extraCount} доп. (+${extraFee} ₽)`
      : `${sideLabel}: ${primaryDesc} (+${primaryFee} ₽)`;

  return {
    side,
    sideLabel,
    activeCount: active.length,
    primaryFee,
    extraCount,
    extraFee,
    totalFee,
    summary,
  };
}

export function getTotalQuantity(sizes: SizeQuantities): number {
  let sum = 0;
  for (const s of SIZES) {
    const val = Number(sizes[s] ?? 0);
    if (Number.isFinite(val) && val > 0) {
      sum += Math.floor(val);
    }
  }
  return sum;
}

export function getTotalActiveLayersCount(design: StudioDesign): number {
  return ALL_SIDES.reduce((acc, side) => acc + getActiveLayers(design.layersBySide[side]).length, 0);
}

function roundTo10(value: number): number {
  return Math.round(value / 10) * 10;
}

export function calculateUnitPriceWithWholesale(
  garmentId: GarmentId,
  printUnitFee: number,
  qty: number
): {
  tier: WholesaleTierId;
  discountPercent: number;
  discountLabel: string;
  nextTierMinQty: number | null;
  nextTierLabel: string | null;
  rawUnitPrice: number;
  finalUnitPrice: number;
} {
  const baseUnitPrice =
    garmentId === 'tee' ? SITE_CONFIG.prices.teeBase : SITE_CONFIG.prices.hoodieBase;
  const rawUnitPrice = baseUnitPrice + printUnitFee;
  const safeQty = Math.max(1, Math.floor(qty));

  if (safeQty >= 30) {
    const b2bBase =
      garmentId === 'tee' ? SITE_CONFIG.prices.teeB2BBase30 : SITE_CONFIG.prices.hoodieB2BBase30;
    const b2bPrint = roundTo10((printUnitFee * 70) / 100);
    const finalUnitPrice = b2bBase + b2bPrint;
    const discountPercent =
      rawUnitPrice > 0 ? Math.round(((rawUnitPrice - finalUnitPrice) / rawUnitPrice) * 100) : 0;

    return {
      tier: 'tier30',
      discountPercent,
      discountLabel: `Спеццена B2B 30+ шт. (−${discountPercent}%)`,
      nextTierMinQty: null,
      nextTierLabel: null,
      rawUnitPrice,
      finalUnitPrice,
    };
  }

  if (safeQty >= 15) {
    const finalUnitPrice = roundTo10((rawUnitPrice * 78) / 100);
    return {
      tier: 'tier15',
      discountPercent: 22,
      discountLabel: 'Опт 15–29 шт. (−22%)',
      nextTierMinQty: 30,
      nextTierLabel: 'спеццены B2B (от 30 шт.)',
      rawUnitPrice,
      finalUnitPrice,
    };
  }

  if (safeQty >= 5) {
    const finalUnitPrice = roundTo10((rawUnitPrice * 85) / 100);
    return {
      tier: 'tier5',
      discountPercent: 15,
      discountLabel: 'Опт 5–14 шт. (−15%)',
      nextTierMinQty: 15,
      nextTierLabel: 'скидки −22% (от 15 шт.)',
      rawUnitPrice,
      finalUnitPrice,
    };
  }

  return {
    tier: 'retail',
    discountPercent: 0,
    discountLabel: 'Розница (1–4 шт.)',
    nextTierMinQty: 5,
    nextTierLabel: 'оптовой скидки −15% (от 5 шт.)',
    rawUnitPrice,
    finalUnitPrice: rawUnitPrice,
  };
}

export function getDesignServiceFee(design: StudioDesign): number {
  if (design.designService === 'b2b_package_3000') {
    return SITE_CONFIG.prices.b2bDesignPackage;
  }
  if (design.designService === 'prep_500') {
    return SITE_CONFIG.prices.designerHelp;
  }
  return 0;
}

export function calculateItemPricing(
  design: StudioDesign,
  sizes: SizeQuantities
): ItemPriceBreakdown {
  const baseUnitPrice =
    design.garmentId === 'tee' ? SITE_CONFIG.prices.teeBase : SITE_CONFIG.prices.hoodieBase;

  const sideBreakdowns = ALL_SIDES.map((side) =>
    calculateSideBreakdown(side, design.layersBySide[side])
  ).filter((b) => b.activeCount > 0);

  const printUnitFee = sideBreakdowns.reduce((sum, b) => sum + b.totalFee, 0);
  const actualQty = getTotalQuantity(sizes);
  const effectiveQty = Math.max(1, actualQty);

  const wholesale = calculateUnitPriceWithWholesale(design.garmentId, printUnitFee, effectiveQty);
  const unitSavings = Math.max(0, wholesale.rawUnitPrice - wholesale.finalUnitPrice);
  const itemsSubtotal = wholesale.finalUnitPrice * actualQty;
  const designServiceFee = actualQty > 0 ? getDesignServiceFee(design) : 0;
  const lineTotal = itemsSubtotal + designServiceFee;
  const totalSavings = unitSavings * actualQty;

  return {
    baseUnitPrice,
    sideBreakdowns,
    printUnitFee,
    rawUnitPrice: wholesale.rawUnitPrice,
    actualQty,
    effectiveQty,
    tier: wholesale.tier,
    discountPercent: wholesale.discountPercent,
    discountLabel: wholesale.discountLabel,
    nextTierMinQty: wholesale.nextTierMinQty,
    nextTierLabel: wholesale.nextTierLabel,
    finalUnitPrice: wholesale.finalUnitPrice,
    unitSavings,
    itemsSubtotal,
    designServiceFee,
    lineTotal,
    totalSavings,
  };
}

export function calculateCartPricing(
  items: CartItem[],
  deliveryMethod: DeliveryMethod
): CartPriceBreakdown {
  let itemsSubtotal = 0;
  let designServicesTotal = 0;
  let totalQty = 0;
  let totalSavings = 0;

  for (const item of items) {
    const p = calculateItemPricing(item.design, item.sizes);
    itemsSubtotal += p.itemsSubtotal;
    designServicesTotal += p.designServiceFee;
    totalQty += p.actualQty;
    totalSavings += p.totalSavings;
  }

  const subtotal = itemsSubtotal + designServicesTotal;
  const deliveryCost =
    items.length === 0 || deliveryMethod === 'pickup' ? 0 : SITE_CONFIG.prices.courierDelivery;

  return {
    itemsSubtotal,
    designServicesTotal,
    subtotal,
    deliveryCost,
    total: subtotal + deliveryCost,
    totalQty,
    totalSavings,
  };
}

export type WholesalePrintPreset = 'none' | 'one_side' | 'two_sides';

export function estimateWholesaleQuote(params: {
  garmentId: GarmentId;
  qty: number;
  printPreset: WholesalePrintPreset;
  includeDesignPackage: boolean;
}) {
  const safeQty = Math.max(5, Math.min(500, Math.floor(params.qty || 5)));
  const printUnitFee =
    params.printPreset === 'none'
      ? 0
      : params.printPreset === 'one_side'
        ? SITE_CONFIG.prices.standardPrint
        : SITE_CONFIG.prices.standardPrint * 2;

  const pricing = calculateUnitPriceWithWholesale(params.garmentId, printUnitFee, safeQty);
  const designFee = params.includeDesignPackage ? SITE_CONFIG.prices.b2bDesignPackage : 0;
  const itemsSubtotal = pricing.finalUnitPrice * safeQty;
  const total = itemsSubtotal + designFee;
  const savings = (pricing.rawUnitPrice - pricing.finalUnitPrice) * safeQty;

  return {
    qty: safeQty,
    rawUnitPrice: pricing.rawUnitPrice,
    finalUnitPrice: pricing.finalUnitPrice,
    discountPercent: pricing.discountPercent,
    discountLabel: pricing.discountLabel,
    designFee,
    itemsSubtotal,
    total,
    savings,
  };
}
