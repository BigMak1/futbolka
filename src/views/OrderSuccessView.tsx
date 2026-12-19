import { useState } from 'react';
import { SITE_CONFIG, formatRub } from '../config/site';
import { trackEvent } from '../lib/analytics';
import type { CompletedOrder } from '../types/store';

interface OrderSuccessViewProps {
  order: CompletedOrder | null;
  onGoHome: () => void;
  onCreateAnother: () => void;
}

export function OrderSuccessView({
  order,
  onGoHome,
  onCreateAnother,
}: OrderSuccessViewProps) {
  const [copied, setCopied] = useState(false);

  if (!order) {
    return (
      <section className="page-section">
        <div className="container">
          <div className="empty-card">
            <h1 className="display-h2">Заказ не найден</h1>
            <button type="button" className="btn btn-primary btn-lg" onClick={onGoHome}>
              Вернуться на главную ↗
            </button>
          </div>
        </div>
      </section>
    );
  }

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(order.telegramMessage);
      setCopied(true);
      trackEvent('copy_order_summary', { orderId: order.orderId });
      setTimeout(() => setCopied(false), 2400);
    } catch {
      // fallback ignore
    }
  };

  return (
    <section className="success-wrap">
      <div className="container" style={{ display: 'flex', justifyContent: 'center' }}>
        <div className="success-card">
          <div className="success-check" aria-hidden="true">
            ✓
          </div>

          <p className="eyebrow">
            ЗАКАЗ / {order.orderId} · {formatRub(order.total)}
          </p>

          <h1 className="page-title" style={{ fontSize: 'clamp(28px, 3vw, 39px)' }}>
            Заявка сформирована
          </h1>

          <p className="lead-copy" style={{ maxWidth: 500, fontSize: 16 }}>
            Нажмите кнопку ниже, чтобы написать менеджеру{' '}
            <strong>@{SITE_CONFIG.telegramUsername}</strong> в Telegram — текст заказа уже
            подставится автоматически для быстрого подтверждения и оплаты.
          </p>

          {order.hasCustomUpload && (
            <div className="success-callout" role="note">
              <strong>Вы загрузили свой файл принта:</strong> пожалуйста, прикрепите исходную
              картинку в чате с менеджером, чтобы мы напечатали её в максимальном качестве.
            </div>
          )}

          <div className="success-actions">
            <a
              href={order.telegramUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="btn btn-primary btn-lg"
              style={{ flex: '1 1 260px' }}
              onClick={() =>
                trackEvent('click_telegram_order', {
                  orderId: order.orderId,
                  total: order.total,
                  manager: SITE_CONFIG.telegramUsername,
                })
              }
            >
              Написать в Telegram (@{SITE_CONFIG.telegramUsername}) ↗
            </a>

            <button
              type="button"
              className="btn btn-secondary btn-lg"
              onClick={handleCopy}
            >
              {copied ? 'Текст скопирован ✓' : 'Скопировать текст заказа'}
            </button>
          </div>

          <div className="order-message-box" aria-label="Текст сообщения для менеджера">
            {order.telegramMessage}
          </div>

          <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap', justifyContent: 'center' }}>
            <button type="button" className="btn btn-ghost" onClick={onCreateAnother}>
              Собрать ещё одну вещь ↗
            </button>
            <button type="button" className="btn btn-ghost" onClick={onGoHome}>
              Вернуться на главную
            </button>
          </div>
        </div>
      </div>
    </section>
  );
}
