import { GARMENTS, PRINT_MAP, SIDE_LABEL_MAP, SIZES, formatRub } from '../config/site';
import {
  ALL_SIDES,
  calculateCartPricing,
  calculateItemPricing,
  getActiveLayers,
} from '../lib/pricing';
import { formatSizesSummary, getDesignSidesSummary } from '../lib/order';
import type { CartItem, SizeCode } from '../types/store';

interface CartViewProps {
  items: CartItem[];
  onUpdateSizeQty: (id: string, size: SizeCode, delta: number) => void;
  onRemoveItem: (id: string) => void;
  onEditItem: (item: CartItem) => void;
  onGoToStudio: () => void;
  onGoToCheckout: () => void;
}

export function CartView({
  items,
  onUpdateSizeQty,
  onRemoveItem,
  onEditItem,
  onGoToStudio,
  onGoToCheckout,
}: CartViewProps) {
  const totals = calculateCartPricing(items, 'pickup');

  return (
    <section className="page-section">
      <div className="container">
        <div className="page-header-block">
          <p className="eyebrow">02 / КОРЗИНА</p>
          <h1 className="page-title">Корзина</h1>
          <p className="lead-copy" style={{ fontSize: 16 }}>
            Проверь ракурсы нанесения, разбивку по размерам и оптовую скидку перед оформлением.
          </p>
        </div>

        {items.length === 0 ? (
          <div className="empty-card">
            <div className="empty-circle" aria-hidden="true" />
            <h2 className="display-h2" style={{ fontSize: 28 }}>
              Пока ничего нет
            </h2>
            <p className="lead-copy" style={{ fontSize: 16 }}>
              Собери футболку или худи в конструкторе — от 1 штуки или партией для команды.
            </p>
            <button type="button" className="btn btn-primary btn-lg" onClick={onGoToStudio}>
              Перейти в конструктор ↗
            </button>
          </div>
        ) : (
          <div className="cart-layout">
            <div className="cart-items-list">
              {items.map((item) => {
                const garment = GARMENTS[item.design.garmentId];
                const itemPricing = calculateItemPricing(item.design, item.sizes);
                const sidesLabel = getDesignSidesSummary(item.design);
                const firstActiveSide =
                  ALL_SIDES.find((s) => getActiveLayers(item.design.layersBySide[s]).length > 0) ||
                  'front';
                const previewLayers = getActiveLayers(item.design.layersBySide[firstActiveSide]);
                const firstGraphic = previewLayers.find(
                  (l) => l.kind === 'template' || l.kind === 'upload'
                );
                const overlaySrc =
                  firstGraphic?.kind === 'template' && firstGraphic.templateId
                    ? PRINT_MAP[firstGraphic.templateId].studioSvg
                    : firstGraphic?.kind === 'upload'
                      ? firstGraphic.imageDataUrl
                      : null;

                const activeSizes = SIZES.filter((s) => (item.sizes[s] || 0) > 0);

                return (
                  <article key={item.id} className="cart-item-card">
                    <div className="cart-item-top">
                      <div className="cart-thumb">
                        <img
                          src={garment.sides[firstActiveSide].image}
                          alt={`${garment.title} — ${SIDE_LABEL_MAP[firstActiveSide]}`}
                          className="cart-thumb-garment"
                        />
                        {overlaySrc && (
                          <img
                            src={overlaySrc}
                            alt=""
                            aria-hidden="true"
                            className="cart-thumb-print"
                          />
                        )}
                      </div>

                      <div className="cart-item-info">
                        <h2 className="cart-item-title">{garment.title}</h2>
                        <p className="cart-meta-line">
                          Нанесение: <strong>{sidesLabel}</strong>
                        </p>
                        <p className="cart-meta-line">
                          Размеры ({itemPricing.actualQty} шт.):{' '}
                          <strong>{formatSizesSummary(item.sizes)}</strong>
                        </p>

                        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginTop: 2 }}>
                          {itemPricing.discountPercent > 0 && (
                            <span className="cart-upsell-pill">{itemPricing.discountLabel}</span>
                          )}
                          {item.design.designService === 'prep_500' && (
                            <span className="cart-upsell-pill">
                              + Доработка дизайнером (500 ₽ разово)
                            </span>
                          )}
                          {item.design.designService === 'b2b_package_3000' && (
                            <span className="cart-upsell-pill">
                              + Дизайн-пакет B2B (3 000 ₽ разово)
                            </span>
                          )}
                        </div>

                        {/* Inline size steppers in Cart */}
                        <div className="cart-size-steppers">
                          {activeSizes.map((sz) => (
                            <div key={sz} className="cart-size-chip">
                              <span>{sz}</span>
                              <button
                                type="button"
                                aria-label={`Уменьшить размер ${sz}`}
                                onClick={() => onUpdateSizeQty(item.id, sz, -1)}
                              >
                                −
                              </button>
                              <strong>{item.sizes[sz]}</strong>
                              <button
                                type="button"
                                aria-label={`Увеличить размер ${sz}`}
                                onClick={() => onUpdateSizeQty(item.id, sz, 1)}
                              >
                                +
                              </button>
                            </div>
                          ))}
                        </div>

                        <button
                          type="button"
                          className="btn btn-ghost btn-sm"
                          style={{ marginLeft: -12, marginTop: 2 }}
                          onClick={() => onEditItem(item)}
                        >
                          Редактировать макет и размеры ↗
                        </button>
                      </div>

                      <div className="cart-item-pricing">
                        <div style={{ textAlign: 'right' }}>
                          <div className="cart-unit-price">{formatRub(itemPricing.lineTotal)}</div>
                          <div className="cart-unit-sub">
                            {formatRub(itemPricing.finalUnitPrice)} / шт.
                            {itemPricing.designServiceFee > 0
                              ? ` + ${formatRub(itemPricing.designServiceFee)} дизайн`
                              : ''}
                          </div>
                        </div>
                      </div>
                    </div>

                    <div className="cart-item-footer">
                      <span>
                        {itemPricing.sideBreakdowns.length > 0
                          ? itemPricing.sideBreakdowns.map((b) => b.summary).join(' · ')
                          : 'Чистая база без принта · матовый зип-пакет включён'}
                      </span>
                      <button
                        type="button"
                        className="btn btn-ghost btn-sm"
                        onClick={() => onRemoveItem(item.id)}
                      >
                        Удалить
                      </button>
                    </div>
                  </article>
                );
              })}
            </div>

            <aside className="summary-card" aria-label="Сумма заказа">
              <h2 className="summary-title">Сумма заказа</h2>

              <div className="summary-row">
                <span className="summary-row-muted">Изделия ({totals.totalQty} шт.)</span>
                <strong>{formatRub(totals.itemsSubtotal)}</strong>
              </div>

              {totals.designServicesTotal > 0 && (
                <div className="summary-row">
                  <span className="summary-row-muted">Услуги дизайнера (разово)</span>
                  <strong>+{formatRub(totals.designServicesTotal)}</strong>
                </div>
              )}

              {totals.totalSavings > 0 && (
                <div className="summary-row" style={{ color: 'var(--accent-blue)' }}>
                  <span>Экономия за опт</span>
                  <strong>−{formatRub(totals.totalSavings)}</strong>
                </div>
              )}

              <div className="summary-row">
                <span className="summary-row-muted">Доставка</span>
                <strong>На следующем шаге</strong>
              </div>

              <div className="summary-total-row">
                <strong>Итого</strong>
                <span className="summary-total-val">{formatRub(totals.subtotal)}</span>
              </div>

              <button
                type="button"
                className="btn btn-primary btn-lg btn-full"
                onClick={onGoToCheckout}
              >
                Оформить заказ ↗
              </button>

              <button type="button" className="btn btn-secondary btn-full" onClick={onGoToStudio}>
                Добавить ещё макет
              </button>
            </aside>
          </div>
        )}
      </div>
    </section>
  );
}
