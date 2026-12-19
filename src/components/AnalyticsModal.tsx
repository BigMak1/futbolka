import { useEffect, useState } from 'react';
import { ModalDialog } from './ModalDialog';
import {
  captureUtmParams,
  clearStoredEvents,
  getStoredEvents,
  type AnalyticsEventName,
  type StoredAnalyticsEvent,
} from '../lib/analytics';
import { SITE_CONFIG } from '../config/site';

interface AnalyticsModalProps {
  open: boolean;
  onClose: () => void;
}

const FUNNEL_METRICS: { key: AnalyticsEventName; label: string }[] = [
  { key: 'view_landing', label: 'Просмотры лендинга' },
  { key: 'open_constructor', label: 'Открытия конструктора' },
  { key: 'switch_garment_side', label: 'Смены ракурсов' },
  { key: 'add_design_layer', label: 'Добавления слоёв' },
  { key: 'enable_wholesale_mode', label: 'Включения опта' },
  { key: 'add_to_cart', label: 'Добавления в корзину' },
  { key: 'submit_order', label: 'Создано заказов' },
  { key: 'submit_wholesale_lead', label: 'Заявки на B2B-мерч' },
  { key: 'click_telegram_order', label: 'Переходы в Telegram' },
];

export function AnalyticsModal({ open, onClose }: AnalyticsModalProps) {
  const [events, setEvents] = useState<StoredAnalyticsEvent[]>([]);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!open) return;
    const sync = () => setEvents(getStoredEvents());
    sync();
    window.addEventListener('futbolka:analytics-updated', sync);
    return () => window.removeEventListener('futbolka:analytics-updated', sync);
  }, [open]);

  const counts = events.reduce<Record<string, number>>((acc, ev) => {
    acc[ev.name] = (acc[ev.name] || 0) + 1;
    return acc;
  }, {});

  const utm = captureUtmParams();
  const utmEntries = Object.entries(utm);

  const handleExportJson = async () => {
    const json = JSON.stringify(events, null, 2);
    try {
      await navigator.clipboard.writeText(json);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      const blob = new Blob([json], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `futbolka-events-${Date.now()}.json`;
      a.click();
      URL.revokeObjectURL(url);
    }
  };

  return (
    <ModalDialog
      open={open}
      onClose={onClose}
      title="Метрики воронки (MVP)"
      subtitle="Локальный лог текущей сессии. На Vercel каждое событие дополнительно уходит в /api/track, Vercel Analytics и Яндекс.Метрику."
      wide
    >
      <div className="funnel-grid">
        {FUNNEL_METRICS.map((item) => (
          <div key={item.key} className="funnel-stat">
            <span className="funnel-stat-num">{counts[item.key] || 0}</span>
            <span className="funnel-stat-label">{item.label}</span>
          </div>
        ))}
      </div>

      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 12, fontSize: 12.5, color: 'var(--text-secondary)' }}>
        <span>
          Telegram менеджер: <strong>@{SITE_CONFIG.telegramUsername}</strong>
        </span>
        <span>
          Яндекс.Метрика:{' '}
          <strong>
            {SITE_CONFIG.ymCounterId ? `#${SITE_CONFIG.ymCounterId}` : 'не задана (VITE_YM_COUNTER_ID)'}
          </strong>
        </span>
        {utmEntries.length > 0 && (
          <span>
            UTM: <strong>{utmEntries.map(([k, v]) => `${k}=${v}`).join(', ')}</strong>
          </span>
        )}
      </div>

      <div className="events-log" aria-label="Последние события">
        {events.length === 0 ? (
          <span style={{ color: 'var(--text-secondary)' }}>События пока не зафиксированы.</span>
        ) : (
          [...events]
            .reverse()
            .slice(0, 25)
            .map((ev) => (
              <div key={ev.id} className="event-row">
                <div>
                  <span className="event-name-tag">{ev.name}</span>{' '}
                  {Object.keys(ev.props).length > 0 && (
                    <span style={{ color: 'var(--text-secondary)' }}>
                      {JSON.stringify(ev.props)}
                    </span>
                  )}
                </div>
                <span style={{ color: 'var(--text-secondary)', flexShrink: 0 }}>
                  {new Date(ev.timestamp).toLocaleTimeString('ru-RU')}
                </span>
              </div>
            ))
        )}
      </div>

      <div style={{ display: 'flex', justifyContent: 'space-between', gap: 10, flexWrap: 'wrap' }}>
        <button type="button" className="btn btn-secondary btn-sm" onClick={clearStoredEvents}>
          Очистить локальный лог
        </button>
        <button type="button" className="btn btn-primary btn-sm" onClick={handleExportJson}>
          {copied ? 'JSON скопирован ✓' : 'Скопировать лог (JSON)'}
        </button>
      </div>
    </ModalDialog>
  );
}
