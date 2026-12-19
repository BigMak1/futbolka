import { useRef, useState, type FormEvent } from 'react';
import { ModalDialog } from './ModalDialog';
import { SITE_CONFIG, formatRub } from '../config/site';
import { estimateWholesaleQuote, type WholesalePrintPreset } from '../lib/pricing';
import { trackEvent } from '../lib/analytics';
import type { GarmentId } from '../types/store';

interface WholesaleModalProps {
  open: boolean;
  onClose: () => void;
  initialGarment?: GarmentId;
  initialQty?: number;
  initialPrintPreset?: WholesalePrintPreset;
  initialDesignPackage?: boolean;
}

export function WholesaleModal({
  open,
  onClose,
  initialGarment = 'tee',
  initialQty = 20,
  initialPrintPreset = 'one_side',
  initialDesignPackage = false,
}: WholesaleModalProps) {
  const [name, setName] = useState('');
  const [org, setOrg] = useState('');
  const [contact, setContact] = useState('');
  const [garmentId, setGarmentId] = useState<GarmentId>(initialGarment);
  const [qty, setQty] = useState(initialQty);
  const [printPreset, setPrintPreset] = useState<WholesalePrintPreset>(initialPrintPreset);
  const [includeDesignPackage, setIncludeDesignPackage] = useState(initialDesignPackage);
  const [comment, setComment] = useState('');
  const [errorMsg, setErrorMsg] = useState('');
  const [submitted, setSubmitted] = useState<{
    leadId: string;
    message: string;
    telegramUrl: string;
  } | null>(null);
  const [copied, setCopied] = useState(false);

  const nameRef = useRef<HTMLInputElement | null>(null);
  const contactRef = useRef<HTMLInputElement | null>(null);

  const quote = estimateWholesaleQuote({
    garmentId,
    qty,
    printPreset,
    includeDesignPackage,
  });

  const handleSubmit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setErrorMsg('');

    if (name.trim().length < 2) {
      setErrorMsg('Укажите ваше имя.');
      nameRef.current?.focus();
      return;
    }
    if (contact.trim().length < 3) {
      setErrorMsg('Укажите Telegram (@username) или номер телефона.');
      contactRef.current?.focus();
      return;
    }

    const leadId = `FT-B2B-${Math.floor(1000 + Math.random() * 9000)}`;
    const garmentLabel =
      garmentId === 'tee' ? 'Белые футболки 350 г/м²' : 'Синие худи 460 г/м²';
    const printLabel =
      printPreset === 'none'
        ? 'Без принта (чистая база)'
        : printPreset === 'one_side'
          ? 'Печать с 1 стороны'
          : 'Печать с 2 сторон (грудь + спина)';

    const message = [
      `Привет! Нужен расчёт оптового заказа / мерча в ${SITE_CONFIG.brandName} (${leadId}):`,
      `• Изделие: ${garmentLabel}`,
      `• Тираж: ${quote.qty} шт. (${quote.discountLabel})`,
      `• Нанесение: ${printLabel}`,
      includeDesignPackage ? '• Нужен дизайн-пакет мерча B2B (+3 000 ₽)' : '',
      `• Ориентировочная стоимость: ${formatRub(quote.finalUnitPrice)}/шт., итого ~${formatRub(quote.total)}`,
      org.trim() ? `• Команда / компания: ${org.trim()}` : '',
      `• Имя: ${name.trim()}`,
      `• Контакт: ${contact.trim()}`,
      comment.trim() ? `• Комментарий / сроки: ${comment.trim()}` : '',
    ]
      .filter(Boolean)
      .join('\n');

    const telegramUrl = `https://t.me/${SITE_CONFIG.telegramUsername}?text=${encodeURIComponent(
      message
    )}`;

    trackEvent('submit_wholesale_lead', {
      orderId: leadId,
      garmentId,
      qty: quote.qty,
      printPreset,
      includeDesignPackage,
      total: quote.total,
    });

    setSubmitted({ leadId, message, telegramUrl });
  };

  const handleCopy = async () => {
    if (!submitted) return;
    try {
      await navigator.clipboard.writeText(submitted.message);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // ignore
    }
  };

  const handleClose = () => {
    setSubmitted(null);
    setErrorMsg('');
    onClose();
  };

  return (
    <ModalDialog
      open={open}
      onClose={handleClose}
      title={submitted ? `Заявка ${submitted.leadId} готова` : 'Быстрая заявка на опт / мерч'}
      subtitle={
        submitted
          ? 'Нажмите кнопку ниже — откроется Telegram менеджера с готовым расчётом вашей партии.'
          : 'Для команд, студклубов, кофеен и ивентов от 5 до 500 шт. Срок пошива и печати 2–4 дня.'
      }
      wide
    >
      {submitted ? (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          <div className="order-message-box" style={{ maxWidth: 'none' }}>
            {submitted.message}
          </div>

          <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
            <a
              href={submitted.telegramUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="btn btn-primary btn-lg"
              style={{ flex: '1 1 240px' }}
              onClick={() =>
                trackEvent('click_telegram_order', {
                  orderId: submitted.leadId,
                  total: quote.total,
                  manager: SITE_CONFIG.telegramUsername,
                  channel: 'wholesale_modal',
                })
              }
            >
              Отправить в Telegram (@{SITE_CONFIG.telegramUsername}) ↗
            </a>
            <button type="button" className="btn btn-secondary btn-lg" onClick={handleCopy}>
              {copied ? 'Скопировано ✓' : 'Скопировать текст'}
            </button>
          </div>
        </div>
      ) : (
        <form onSubmit={handleSubmit} noValidate style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          <div className="fields-grid-2">
            <div className="field-group">
              <label htmlFor="b2b-name" className="field-label">
                Ваше имя <span className="field-required">*</span>
              </label>
              <input
                ref={nameRef}
                id="b2b-name"
                type="text"
                required
                autoComplete="name"
                placeholder="Например, Максим"
                className="field-input"
                value={name}
                onChange={(e) => setName(e.target.value)}
              />
            </div>

            <div className="field-group">
              <label htmlFor="b2b-org" className="field-label">
                Команда / компания / клуб
              </label>
              <input
                id="b2b-org"
                type="text"
                autoComplete="organization"
                placeholder="Например, Клуб ИТМО или кофейня"
                className="field-input"
                value={org}
                onChange={(e) => setOrg(e.target.value)}
              />
            </div>
          </div>

          <div className="fields-grid-2">
            <div className="field-group">
              <label htmlFor="b2b-contact" className="field-label">
                Telegram или телефон <span className="field-required">*</span>
              </label>
              <input
                ref={contactRef}
                id="b2b-contact"
                type="text"
                required
                autoComplete="tel"
                autoCorrect="off"
                autoCapitalize="none"
                placeholder="@username или +7 999..."
                className="field-input"
                value={contact}
                onChange={(e) => setContact(e.target.value)}
              />
            </div>

            <div className="field-group">
              <label htmlFor="b2b-qty" className="field-label">
                Ориентировочный тираж (от 5 шт.)
              </label>
              <input
                id="b2b-qty"
                type="number"
                min={5}
                max={500}
                className="field-input"
                value={qty}
                onChange={(e) => setQty(Math.max(5, Math.min(500, Number(e.target.value) || 5)))}
              />
            </div>
          </div>

          <div className="fields-grid-2">
            <div className="field-group">
              <span className="field-label">Изделие</span>
              <div className="garment-toggle-grid">
                <button
                  type="button"
                  className={`garment-choice${garmentId === 'tee' ? ' active' : ''}`}
                  onClick={() => setGarmentId('tee')}
                >
                  <span className="garment-choice-name">Футболка</span>
                  <span className="garment-choice-price">350 г/м²</span>
                </button>
                <button
                  type="button"
                  className={`garment-choice${garmentId === 'hoodie' ? ' active' : ''}`}
                  onClick={() => setGarmentId('hoodie')}
                >
                  <span className="garment-choice-name">Худи</span>
                  <span className="garment-choice-price">460 г/м²</span>
                </button>
              </div>
            </div>

            <div className="field-group">
              <span className="field-label">Нанесение</span>
              <div className="preset-pills-row">
                {(
                  [
                    ['none', 'Без принта'],
                    ['one_side', '1 сторона'],
                    ['two_sides', '2 стороны'],
                  ] as [WholesalePrintPreset, string][]
                ).map(([key, label]) => (
                  <button
                    key={key}
                    type="button"
                    className={`mini-pill-btn${printPreset === key ? ' active' : ''}`}
                    onClick={() => setPrintPreset(key)}
                  >
                    {label}
                  </button>
                ))}
              </div>
            </div>
          </div>

          <label className="upsell-card">
            <input
              type="checkbox"
              checked={includeDesignPackage}
              onChange={(e) => setIncludeDesignPackage(e.target.checked)}
            />
            <span>
              <span className="upsell-title">
                Дизайн-пакет мерча под ключ (+{formatRub(SITE_CONFIG.prices.b2bDesignPackage)})
              </span>
              <span className="upsell-desc">
                Подготовим 2–3 концепции мерча по вашему логотипу/идее и соберём макеты для печати.
              </span>
            </span>
          </label>

          <div className="field-group">
            <label htmlFor="b2b-comment" className="field-label">
              Комментарий, дедлайн или пожелания
            </label>
            <input
              id="b2b-comment"
              type="text"
              placeholder="Например: нужно 25 футболок к хакатону через 4 дня"
              className="field-input"
              value={comment}
              onChange={(e) => setComment(e.target.value)}
            />
          </div>

          <div className="active-layer-box">
            <span className="active-layer-label">{quote.discountLabel}</span>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', gap: 12, flexWrap: 'wrap' }}>
              <span className="active-layer-val">
                {formatRub(quote.finalUnitPrice)} / шт. × {quote.qty} шт.
                {quote.designFee > 0 ? ` + ${formatRub(quote.designFee)} дизайн` : ''}
              </span>
              <strong style={{ fontFamily: 'var(--font-display)', fontSize: 20 }}>
                ~ {formatRub(quote.total)}
              </strong>
            </div>
          </div>

          {errorMsg && (
            <p className="field-error" role="alert">
              {errorMsg}
            </p>
          )}

          <button type="submit" className="btn btn-primary btn-lg btn-full">
            Сформировать B2B-заявку на {formatRub(quote.total)} ↗
          </button>
        </form>
      )}
    </ModalDialog>
  );
}
