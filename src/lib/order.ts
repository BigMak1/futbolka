import { GARMENTS, PRINT_MAP, SIDE_LABEL_MAP, SITE_CONFIG, SIZES, formatRub } from '../config/site';
import {
  ALL_SIDES,
  calculateCartPricing,
  calculateItemPricing,
  getActiveLayers,
  getTotalActiveLayersCount,
} from './pricing';
import type {
  CartItem,
  CompletedOrder,
  CustomerCheckoutForm,
  DesignLayer,
  SizeQuantities,
  StudioDesign,
} from '../types/store';

export function formatSizesSummary(sizes: SizeQuantities): string {
  const parts: string[] = [];
  for (const s of SIZES) {
    const qty = Math.max(0, Math.floor(sizes[s] || 0));
    if (qty > 0) {
      parts.push(`${s}×${qty}`);
    }
  }
  return parts.length > 0 ? parts.join(', ') : 'не выбран';
}

export function formatLayerSpec(layer: DesignLayer): string {
  const rotPart = layer.rotation !== 0 ? `, поворот ${layer.rotation}°` : '';
  const sizePart = `масштаб ${layer.scale}%${rotPart}`;

  if (layer.kind === 'template' && layer.templateId) {
    return `шаблон «${PRINT_MAP[layer.templateId].name}» (${sizePart})`;
  }
  if (layer.kind === 'upload') {
    return `свой файл «${layer.fileName || 'изображение'}» (${sizePart})`;
  }
  if (layer.kind === 'text') {
    return `надпись «${(layer.text || '').trim()}» (${layer.fontFamily || 'Unbounded'}, ${sizePart})`;
  }
  return 'слой';
}

export function getDesignSidesSummary(design: StudioDesign): string {
  const activeSides = ALL_SIDES.filter((side) => getActiveLayers(design.layersBySide[side]).length > 0);
  if (activeSides.length === 0) {
    return 'Чистая база (без принта)';
  }
  return activeSides
    .map((side) => {
      const count = getActiveLayers(design.layersBySide[side]).length;
      return count > 1 ? `${SIDE_LABEL_MAP[side]} (${count})` : SIDE_LABEL_MAP[side];
    })
    .join(' + ');
}

export function getDesignDetailedLines(design: StudioDesign): string[] {
  const lines: string[] = [];
  for (const side of ALL_SIDES) {
    const active = getActiveLayers(design.layersBySide[side]);
    if (active.length === 0) continue;
    const desc = active.map(formatLayerSpec).join('; ');
    lines.push(`   • ${SIDE_LABEL_MAP[side]}: ${desc}`);
  }
  return lines;
}

export function hasCustomUploads(design: StudioDesign): boolean {
  return ALL_SIDES.some((side) =>
    getActiveLayers(design.layersBySide[side]).some((layer) => layer.kind === 'upload')
  );
}

export function createOrderObject(
  items: CartItem[],
  customer: CustomerCheckoutForm
): CompletedOrder {
  const orderNum = Math.floor(1000 + Math.random() * 9000);
  const pricing = calculateCartPricing(items, customer.deliveryMethod);
  const isWholesale = pricing.totalQty >= 5;
  const orderId = isWholesale ? `FT-B2B-${orderNum}` : `FT-${orderNum}`;
  const hasCustomUpload = items.some((item) => hasCustomUploads(item.design));

  const itemBlocks: string[] = [];
  items.forEach((item, idx) => {
    const garment = GARMENTS[item.design.garmentId];
    const p = calculateItemPricing(item.design, item.sizes);
    const totalLayers = getTotalActiveLayersCount(item.design);
    const sizeText = formatSizesSummary(item.sizes);
    const discountNote =
      p.discountPercent > 0 ? ` [${p.discountLabel}: ${formatRub(p.finalUnitPrice)}/шт.]` : '';
    const serviceNote =
      item.design.designService === 'b2b_package_3000'
        ? '\n   • Дизайн-пакет мерча B2B: +3 000 ₽ (разово)'
        : item.design.designService === 'prep_500'
          ? '\n   • Доработка макета дизайнером: +500 ₽ (разово)'
          : '';

    const layerLines =
      totalLayers === 0
        ? ['   • Нанесение: без принта (чистая база)']
        : getDesignDetailedLines(item.design);

    itemBlocks.push(
      [
        `${idx + 1}. ${garment.title} (${garment.density}) — ${p.actualQty} шт. (${sizeText})${discountNote} = ${formatRub(p.lineTotal)}`,
        ...layerLines,
      ].join('\n') + serviceNote
    );
  });

  const deliveryLine =
    customer.deliveryMethod === 'pickup'
      ? `Самовывоз (${SITE_CONFIG.pickupAddress}) — Бесплатно`
      : `Курьер / СДЭК (${customer.address.trim() || 'адрес уточню в чате'}) — ${formatRub(pricing.deliveryCost)}`;

  const messageLines = [
    `Привет! Хочу оформить ${isWholesale ? 'оптовый заказ' : 'заказ'} в ${SITE_CONFIG.brandName} (${orderId}):`,
    '',
    ...itemBlocks,
    '',
    `Всего изделий: ${pricing.totalQty} шт.`,
    pricing.totalSavings > 0 ? `Экономия за опт: −${formatRub(pricing.totalSavings)}` : '',
    `Доставка: ${deliveryLine}`,
    `Итого: ${formatRub(pricing.total)}`,
    `Имя: ${customer.customerName.trim()}`,
    `Контакт: ${customer.contact.trim()}`,
    customer.comment.trim() ? `Комментарий: ${customer.comment.trim()}` : '',
    hasCustomUpload ? '📎 Исходные файлы загруженных принтов прикреплю следующим сообщением.' : '',
  ].filter((line, idx, arr) => !(line === '' && arr[idx - 1] === ''));

  const telegramMessage = messageLines.join('\n').trim();
  const telegramUrl = `https://t.me/${SITE_CONFIG.telegramUsername}?text=${encodeURIComponent(
    telegramMessage
  )}`;

  return {
    orderId,
    createdAt: new Date().toISOString(),
    items,
    customer,
    subtotal: pricing.subtotal,
    deliveryCost: pricing.deliveryCost,
    total: pricing.total,
    totalQty: pricing.totalQty,
    hasCustomUpload,
    telegramMessage,
    telegramUrl,
  };
}
