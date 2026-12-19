import { GARMENTS, PRINT_MAP, SITE_CONFIG, formatRub } from '../config/site';
import type { CartItem, CompletedOrder, CustomerCheckoutForm, StudioDesign } from '../types/store';

export function getDesignPrintLabel(design: StudioDesign): string {
  if (design.printMode === 'template' && design.templateId) {
    const base = `Шаблон «${PRINT_MAP[design.templateId].name}»`;
    return design.caption.trim() ? `${base} + подпись «${design.caption.trim()}»` : base;
  }
  if (design.printMode === 'custom' && design.customPrintDataUrl) {
    const fileLabel = design.customPrintName ? `Свой принт (${design.customPrintName})` : 'Свой принт';
    return design.caption.trim() ? `${fileLabel} + подпись «${design.caption.trim()}»` : fileLabel;
  }
  if (design.caption.trim()) {
    return `Текстовый принт «${design.caption.trim()}»`;
  }
  return 'Без принта (чистая база)';
}

export function getDesignUnitPrice(design: StudioDesign): number {
  const base = GARMENTS[design.garmentId].price;
  const designerAdd = design.designerHelp ? SITE_CONFIG.prices.designerHelp : 0;
  return base + designerAdd;
}

export function calculateCartTotals(
  items: CartItem[],
  deliveryMethod: 'pickup' | 'courier'
): { subtotal: number; deliveryCost: number; total: number; totalQty: number } {
  const subtotal = items.reduce(
    (sum, item) => sum + getDesignUnitPrice(item.design) * item.quantity,
    0
  );
  const totalQty = items.reduce((sum, item) => sum + item.quantity, 0);
  const deliveryCost =
    items.length === 0 || deliveryMethod === 'pickup' ? 0 : SITE_CONFIG.prices.courierDelivery;

  return {
    subtotal,
    deliveryCost,
    total: subtotal + deliveryCost,
    totalQty,
  };
}

export function createOrderObject(
  items: CartItem[],
  customer: CustomerCheckoutForm
): CompletedOrder {
  const orderNum = Math.floor(1000 + Math.random() * 9000);
  const orderId = `FT-${orderNum}`;
  const { subtotal, deliveryCost, total } = calculateCartTotals(items, customer.deliveryMethod);
  const hasCustomUpload = items.some(
    (item) => item.design.printMode === 'custom' && Boolean(item.design.customPrintDataUrl)
  );

  const itemLines = items.map((item, idx) => {
    const garment = GARMENTS[item.design.garmentId];
    const printLabel = getDesignPrintLabel(item.design);
    const unitPrice = getDesignUnitPrice(item.design);
    const designerNote = item.design.designerHelp ? ', +доработка дизайнером (+500 ₽)' : '';
    return `${idx + 1}. ${garment.title} (${garment.density}), размер ${item.design.size}, ${printLabel}${designerNote} × ${item.quantity} шт. — ${formatRub(unitPrice * item.quantity)}`;
  });

  const deliveryLine =
    customer.deliveryMethod === 'pickup'
      ? `Самовывоз (${SITE_CONFIG.pickupAddress}) — Бесплатно`
      : `Курьер / СДЭК (${customer.address.trim() || 'адрес уточню в чате'}) — ${formatRub(deliveryCost)}`;

  const messageLines = [
    `Привет! Хочу оформить заказ в ${SITE_CONFIG.brandName} (${orderId}):`,
    '',
    ...itemLines,
    '',
    `Доставка: ${deliveryLine}`,
    `Итого: ${formatRub(total)}`,
    `Имя: ${customer.customerName.trim()}`,
    `Контакт: ${customer.contact.trim()}`,
    customer.comment.trim() ? `Комментарий: ${customer.comment.trim()}` : '',
    hasCustomUpload ? '📎 Свой файл принта прикреплю следующим сообщением.' : '',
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
    subtotal,
    deliveryCost,
    total,
    hasCustomUpload,
    telegramMessage,
    telegramUrl,
  };
}
