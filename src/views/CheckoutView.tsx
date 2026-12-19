import { useRef, useState, type FormEvent } from 'react';
import { GARMENTS, SITE_CONFIG, formatRub } from '../config/site';
import { calculateCartPricing, calculateItemPricing } from '../lib/pricing';
import { formatSizesSummary, getDesignSidesSummary } from '../lib/order';
import type { CartItem, CustomerCheckoutForm, DeliveryMethod } from '../types/store';

interface CheckoutViewProps {
  items: CartItem[];
  onSubmitOrder: (customer: CustomerCheckoutForm) => void;
  onGoToStudio: () => void;
}

interface FormErrors {
  customerName?: string;
  contact?: string;
  address?: string;
}

export function CheckoutView({ items, onSubmitOrder, onGoToStudio }: CheckoutViewProps) {
  const [form, setForm] = useState<CustomerCheckoutForm>({
    customerName: '',
    contact: '',
    comment: '',
    deliveryMethod: 'pickup',
    address: '',
  });
  const [errors, setErrors] = useState<FormErrors>({});
  const [touched, setTouched] = useState<Record<string, boolean>>({});
  const [submitting, setSubmitting] = useState(false);

  const nameRef = useRef<HTMLInputElement | null>(null);
  const contactRef = useRef<HTMLInputElement | null>(null);
  const addressRef = useRef<HTMLTextAreaElement | null>(null);

  const totals = calculateCartPricing(items, form.deliveryMethod);

  const validateField = (field: keyof FormErrors, state: CustomerCheckoutForm): string | undefined => {
    if (field === 'customerName') {
      return state.customerName.trim().length < 2 ? 'Укажите ваше имя (от 2 символов).' : undefined;
    }
    if (field === 'contact') {
      return state.contact.trim().length < 3
        ? 'Укажите @username в Telegram или номер телефона.'
        : undefined;
    }
    if (field === 'address' && state.deliveryMethod === 'courier') {
      return state.address.trim().length < 6 ? 'Укажите город и адрес доставки (или ПВЗ СДЭК).' : undefined;
    }
    return undefined;
  };

  const handleFieldChange = <K extends keyof CustomerCheckoutForm>(
    key: K,
    value: CustomerCheckoutForm[K]
  ) => {
    const next = { ...form, [key]: value };
    setForm(next);
    if (key in errors) {
      setErrors((prev) => ({ ...prev, [key]: undefined }));
    }
  };

  const handleBlur = (field: keyof FormErrors) => {
    setTouched((prev) => ({ ...prev, [field]: true }));
    const err = validateField(field, form);
    setErrors((prev) => ({ ...prev, [field]: err }));
  };

  const handleFillDemo = () => {
    const demo: CustomerCheckoutForm = {
      customerName: 'Алекс Смирнов',
      contact: '@alex_spb',
      comment: 'В подарок, положите пожалуйста в матовый зип-пакет',
      deliveryMethod: form.deliveryMethod,
      address:
        form.deliveryMethod === 'courier' ? 'Санкт-Петербург, Большой пр. П.С., 45, кв. 12' : '',
    };
    setForm(demo);
    setErrors({});
  };

  const handleSubmit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (items.length === 0 || submitting) return;

    const nextErrors: FormErrors = {
      customerName: validateField('customerName', form),
      contact: validateField('contact', form),
      address: validateField('address', form),
    };

    setErrors(nextErrors);
    setTouched({ customerName: true, contact: true, address: true });

    if (nextErrors.customerName) {
      nameRef.current?.focus();
      return;
    }
    if (nextErrors.contact) {
      contactRef.current?.focus();
      return;
    }
    if (nextErrors.address) {
      addressRef.current?.focus();
      return;
    }

    setSubmitting(true);
    onSubmitOrder(form);
  };

  if (items.length === 0) {
    return (
      <section className="page-section">
        <div className="container">
          <div className="empty-card">
            <div className="empty-circle" aria-hidden="true" />
            <h1 className="display-h2" style={{ fontSize: 28 }}>
              Корзина пуста
            </h1>
            <p className="lead-copy" style={{ fontSize: 16 }}>
              Сначала соберите футболку или худи в конструкторе.
            </p>
            <button type="button" className="btn btn-primary btn-lg" onClick={onGoToStudio}>
              Перейти в конструктор ↗
            </button>
          </div>
        </div>
      </section>
    );
  }

  return (
    <section className="page-section">
      <div className="container">
        <div className="page-header-block">
          <p className="eyebrow">03 / ОФОРМЛЕНИЕ</p>
          <h1 className="page-title">Оформление заказа</h1>
          <p className="lead-copy" style={{ fontSize: 16 }}>
            Оставьте контакты и выберите доставку — после подтверждения сразу откроется чат с
            менеджером в Telegram.
          </p>
        </div>

        <form className="checkout-form-layout" method="POST" noValidate onSubmit={handleSubmit}>
          <div className="checkout-cards-col">
            <div className="checkout-card">
              <div className="checkout-card-head">
                <h2 className="checkout-card-title">01 Контакты</h2>
                <button
                  type="button"
                  className="btn btn-secondary btn-sm"
                  onClick={handleFillDemo}
                >
                  Заполнить демоданными
                </button>
              </div>

              <div className="fields-grid-2">
                <div className="field-group">
                  <label htmlFor="checkout-name" className="field-label">
                    Имя <span className="field-required" aria-hidden="true">*</span>
                  </label>
                  <input
                    ref={nameRef}
                    id="checkout-name"
                    name="customerName"
                    type="text"
                    required
                    autoComplete="name"
                    enterKeyHint="next"
                    placeholder="Ваше имя"
                    className="field-input"
                    value={form.customerName}
                    aria-invalid={Boolean(touched.customerName && errors.customerName)}
                    aria-describedby={errors.customerName ? 'checkout-name-err' : undefined}
                    onChange={(e) => handleFieldChange('customerName', e.target.value)}
                    onBlur={() => handleBlur('customerName')}
                  />
                  {touched.customerName && errors.customerName && (
                    <p id="checkout-name-err" className="field-error" role="alert">
                      {errors.customerName}
                    </p>
                  )}
                </div>

                <div className="field-group">
                  <label htmlFor="checkout-contact" className="field-label">
                    Telegram или телефон <span className="field-required" aria-hidden="true">*</span>
                  </label>
                  <input
                    ref={contactRef}
                    id="checkout-contact"
                    name="contact"
                    type="text"
                    required
                    autoComplete="tel"
                    autoCorrect="off"
                    autoCapitalize="none"
                    spellCheck={false}
                    enterKeyHint="next"
                    placeholder="@username или +7 (900) 000-00-00"
                    className="field-input"
                    value={form.contact}
                    aria-invalid={Boolean(touched.contact && errors.contact)}
                    aria-describedby={errors.contact ? 'checkout-contact-err' : undefined}
                    onChange={(e) => handleFieldChange('contact', e.target.value)}
                    onBlur={() => handleBlur('contact')}
                  />
                  {touched.contact && errors.contact && (
                    <p id="checkout-contact-err" className="field-error" role="alert">
                      {errors.contact}
                    </p>
                  )}
                </div>
              </div>

              <div className="field-group">
                <label htmlFor="checkout-comment" className="field-label">
                  Комментарий к заказу (необязательно)
                </label>
                <input
                  id="checkout-comment"
                  name="comment"
                  type="text"
                  enterKeyHint="done"
                  placeholder="Пожелания по принту, срокам или подарочной упаковке"
                  className="field-input"
                  value={form.comment}
                  onChange={(e) => handleFieldChange('comment', e.target.value)}
                />
              </div>

              <p className="field-hint">
                На этапе MVP оплата не списывается на сайте — менеджер подтвердит макет и детали в
                личной переписке Telegram.
              </p>
            </div>

            <div className="checkout-card">
              <fieldset className="delivery-fieldset">
                <legend className="delivery-legend">02 Доставка</legend>

                <div className="delivery-options-grid">
                  <label className="radio-card">
                    <input
                      type="radio"
                      name="deliveryMethod"
                      value="pickup"
                      className="visually-hidden"
                      checked={form.deliveryMethod === 'pickup'}
                      onChange={() => {
                        handleFieldChange('deliveryMethod', 'pickup' as DeliveryMethod);
                        setErrors((prev) => ({ ...prev, address: undefined }));
                      }}
                    />
                    <span className="radio-card-title">Самовывоз (СПб)</span>
                    <span className="radio-card-meta">Бесплатно · 2–4 рабочих дня</span>
                    <span className="radio-dot-indicator" aria-hidden="true" />
                  </label>

                  <label className="radio-card">
                    <input
                      type="radio"
                      name="deliveryMethod"
                      value="courier"
                      className="visually-hidden"
                      checked={form.deliveryMethod === 'courier'}
                      onChange={() =>
                        handleFieldChange('deliveryMethod', 'courier' as DeliveryMethod)
                      }
                    />
                    <span className="radio-card-title">Курьер / СДЭК</span>
                    <span className="radio-card-meta">
                      {formatRub(SITE_CONFIG.prices.courierDelivery)} · 3–5 рабочих дней
                    </span>
                    <span className="radio-dot-indicator" aria-hidden="true" />
                  </label>
                </div>

                {form.deliveryMethod === 'pickup' ? (
                  <p className="field-hint">Пункт выдачи: {SITE_CONFIG.pickupAddress}</p>
                ) : (
                  <div className="field-group">
                    <label htmlFor="checkout-address" className="field-label">
                      Город и адрес доставки / ПВЗ СДЭК{' '}
                      <span className="field-required" aria-hidden="true">*</span>
                    </label>
                    <textarea
                      ref={addressRef}
                      id="checkout-address"
                      name="address"
                      required
                      autoComplete="street-address"
                      maxLength={280}
                      placeholder="Например: Санкт-Петербург, ул. Большая Пушкарская, 20, кв. 8"
                      className="field-textarea"
                      value={form.address}
                      aria-invalid={Boolean(touched.address && errors.address)}
                      aria-describedby={errors.address ? 'checkout-address-err' : undefined}
                      onChange={(e) => handleFieldChange('address', e.target.value)}
                      onBlur={() => handleBlur('address')}
                    />
                    {touched.address && errors.address && (
                      <p id="checkout-address-err" className="field-error" role="alert">
                        {errors.address}
                      </p>
                    )}
                  </div>
                )}
              </fieldset>
            </div>
          </div>

          <aside className="summary-card" aria-label="Сводка заказа">
            <h2 className="summary-title">Твой заказ</h2>

            <div className="checkout-summary-items">
              {items.map((item) => {
                const garment = GARMENTS[item.design.garmentId];
                const p = calculateItemPricing(item.design, item.sizes);
                return (
                  <div key={item.id}>
                    <div className="checkout-mini-item">
                      <strong>{garment.title}</strong>
                      <span>
                        × {p.actualQty} · {formatRub(p.lineTotal)}
                      </span>
                    </div>
                    <div className="checkout-mini-meta">
                      {getDesignSidesSummary(item.design)} · {formatSizesSummary(item.sizes)}
                      {p.discountPercent > 0 ? ` · −${p.discountPercent}%` : ''}
                    </div>
                  </div>
                );
              })}
            </div>

            <div className="summary-row">
              <span className="summary-row-muted">Изделия ({totals.totalQty} шт.)</span>
              <strong>{formatRub(totals.itemsSubtotal)}</strong>
            </div>

            {totals.designServicesTotal > 0 && (
              <div className="summary-row">
                <span className="summary-row-muted">Услуги дизайнера</span>
                <strong>+{formatRub(totals.designServicesTotal)}</strong>
              </div>
            )}

            <div className="summary-row">
              <span className="summary-row-muted">Доставка</span>
              <strong>{totals.deliveryCost === 0 ? 'Бесплатно' : formatRub(totals.deliveryCost)}</strong>
            </div>

            <div className="summary-total-row">
              <strong>Итого</strong>
              <span className="summary-total-val">{formatRub(totals.total)}</span>
            </div>

            <button
              type="submit"
              className="btn btn-primary btn-lg btn-full"
              disabled={submitting}
            >
              Оформить заказ на {formatRub(totals.total)} ↗
            </button>

            <p className="field-hint">
              После нажатия откроется карточка заказа со ссылкой в Telegram на менеджера{' '}
              <strong>@{SITE_CONFIG.telegramUsername}</strong>.
            </p>
          </aside>
        </form>
      </div>
    </section>
  );
}
