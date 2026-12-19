import { GARMENTS, PRINT_MAP, formatRub } from '../config/site';
import { calculateCartTotals, getDesignPrintLabel, getDesignUnitPrice } from '../lib/order';
import type { CartItem } from '../types/store';

interface CartViewProps {
  items: CartItem[];
  onUpdateQty: (id: string, delta: number) => void;
  onRemoveItem: (id: string) => void;
  onEditItem: (item: CartItem) => void;
  onGoToStudio: () => void;
  onGoToCheckout: () => void;
}

export function CartView({
  items,
  onUpdateQty,
  onRemoveItem,
  onEditItem,
  onGoToStudio,
  onGoToCheckout,
}: CartViewProps) {
  const { subtotal, totalQty } = calculateCartTotals(items, 'pickup');

  return (
    <section className="page-section">
      <div className="container">
        <div className="page-header-block">
          <p className="eyebrow">02 / КОРЗИНА</p>
          <h1 className="page-title">Корзина</h1>
          <p className="lead-copy" style={{ fontSize: 16 }}>
            Проверь принт, размер и количество перед оформлением.
          </p>
        </div>

        {items.length === 0 ? (
          <div className="empty-card">
            <div className="empty-circle" aria-hidden="true" />
            <h2 className="display-h2" style={{ fontSize: 28 }}>
              Пока ничего нет
            </h2>
            <p className="lead-copy" style={{ fontSize: 16 }}>
              Собери белую футболку или синее худи и добавь в корзину.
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
                const unitPrice = getDesignUnitPrice(item.design);
                const printLabel = getDesignPrintLabel(item.design);
                const overlaySrc =
                  item.design.printMode === 'template' && item.design.templateId
                    ? PRINT_MAP[item.design.templateId].studioSvg
                    : item.design.printMode === 'custom'
                      ? item.design.customPrintDataUrl
                      : null;

                return (
                  <article key={item.id} className="cart-item-card">
                    <div className="cart-item-top">
                      <div className="cart-thumb">
                        <img
                          src={garment.studioImage}
                          alt={garment.title}
                          className="cart-thumb-garment"
                        />
                        {overlaySrc && (
                          <img src={overlaySrc} alt="" aria-hidden="true" className="cart-thumb-print" />
                        )}
                      </div>

                      <div className="cart-item-info">
                        <h2 className="cart-item-title">{garment.title}</h2>
                        <p className="cart-meta-line">
                          Принт: <strong>{printLabel}</strong>
                        </p>
                        <p className="cart-meta-line">
                          Размер: <strong>{item.design.size}</strong> · {garment.density}
                        </p>
                        {item.design.designerHelp && (
                          <span className="cart-upsell-pill">+ Доработка дизайнером (+500 ₽)</span>
                        )}
                        <button
                          type="button"
                          className="btn btn-ghost btn-sm"
                          style={{ marginLeft: -12, marginTop: 4 }}
                          onClick={() => onEditItem(item)}
                        >
                          Редактировать макет ↗
                        </button>
                      </div>

                      <div className="cart-item-pricing">
                        <div style={{ textAlign: 'right' }}>
                          <div className="cart-unit-price">{formatRub(unitPrice * item.quantity)}</div>
                          <div className="cart-unit-sub">{formatRub(unitPrice)} за штуку</div>
                        </div>

                        <div className="qty-control" role="group" aria-label="Количество">
                          <button
                            type="button"
                            className="qty-btn"
                            aria-label="Уменьшить количество"
                            onClick={() => onUpdateQty(item.id, -1)}
                          >
                            −
                          </button>
                          <span className="qty-value">{item.quantity}</span>
                          <button
                            type="button"
                            className="qty-btn"
                            aria-label="Увеличить количество"
                            onClick={() => onUpdateQty(item.id, 1)}
                          >
                            +
                          </button>
                        </div>
                      </div>
                    </div>

                    <div className="cart-item-footer">
                      <span>Печать DTF и матовый зип-пакет включены в стоимость</span>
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
                <span className="summary-row-muted">Товары ({totalQty} шт.)</span>
                <strong>{formatRub(subtotal)}</strong>
              </div>

              <div className="summary-row">
                <span className="summary-row-muted">Доставка</span>
                <strong>На следующем шаге</strong>
              </div>

              <div className="summary-total-row">
                <strong>Итого</strong>
                <span className="summary-total-val">{formatRub(subtotal)}</span>
              </div>

              <button type="button" className="btn btn-primary btn-lg btn-full" onClick={onGoToCheckout}>
                Оформить заказ ↗
              </button>

              <button type="button" className="btn btn-secondary btn-full" onClick={onGoToStudio}>
                Добавить ещё вещь
              </button>
            </aside>
          </div>
        )}
      </div>
    </section>
  );
}
