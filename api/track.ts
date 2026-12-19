interface ApiRequest {
  method?: string;
  body?: unknown;
  headers: Record<string, string | string[] | undefined>;
}

interface ApiResponse {
  status: (code: number) => ApiResponse;
  setHeader: (name: string, value: string) => void;
  json: (payload: unknown) => void;
}

const ALLOWED_EVENTS = new Set([
  'view_landing',
  'click_pure_base_cta',
  'open_constructor',
  'click_collection_print',
  'select_garment',
  'switch_garment_side',
  'select_print',
  'add_design_layer',
  'upload_custom_print',
  'toggle_designer_help',
  'enable_wholesale_mode',
  'submit_wholesale_lead',
  'open_size_guide',
  'add_to_cart',
  'remove_from_cart',
  'begin_checkout',
  'submit_order',
  'click_telegram_order',
  'copy_order_summary',
]);

export default async function handler(req: ApiRequest, res: ApiResponse) {
  res.setHeader('Cache-Control', 'no-store');

  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST');
    return res.status(405).json({ ok: false, error: 'Method Not Allowed' });
  }

  try {
    const rawBody = typeof req.body === 'string' ? JSON.parse(req.body) : req.body;
    if (!rawBody || typeof rawBody !== 'object') {
      return res.status(400).json({ ok: false, error: 'Invalid JSON payload' });
    }

    const payload = rawBody as Record<string, unknown>;
    const name = typeof payload.name === 'string' ? payload.name : '';
    if (!ALLOWED_EVENTS.has(name)) {
      return res.status(400).json({ ok: false, error: 'Unknown event name' });
    }

    const logRecord = {
      tag: 'FUTBOLKA_EVENT',
      name,
      sessionId: typeof payload.sessionId === 'string' ? payload.sessionId.slice(0, 64) : 'unknown',
      timestamp: typeof payload.timestamp === 'string' ? payload.timestamp : new Date().toISOString(),
      utm: payload.utm && typeof payload.utm === 'object' ? payload.utm : {},
      props: payload.props && typeof payload.props === 'object' ? payload.props : {},
      userAgent:
        typeof req.headers['user-agent'] === 'string'
          ? req.headers['user-agent'].slice(0, 140)
          : undefined,
    };

    console.log(JSON.stringify(logRecord));

    const botToken = process.env.TELEGRAM_BOT_TOKEN;
    const chatId = process.env.TELEGRAM_CHAT_ID;
    if (
      botToken &&
      chatId &&
      (name === 'submit_order' || name === 'submit_wholesale_lead' || name === 'click_telegram_order')
    ) {
      const props = logRecord.props as Record<string, unknown>;
      const title =
        name === 'submit_wholesale_lead'
          ? 'Новая B2B-заявка на мерч в futbolka®'
          : name === 'submit_order'
            ? 'Новый заказ в futbolka® MVP'
            : 'Переход клиента в Telegram';

      const text = [
        title,
        props.orderId ? `Заказ: ${String(props.orderId)}` : '',
        props.total ? `Сумма: ${String(props.total)} ₽` : '',
        props.qty ? `Тираж: ${String(props.qty)} шт.` : '',
        props.summary ? `Состав: ${String(props.summary)}` : '',
        props.delivery ? `Доставка: ${String(props.delivery)}` : '',
      ]
        .filter(Boolean)
        .join('\n');

      await fetch(`https://api.telegram.org/bot${botToken}/sendMessage`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ chat_id: chatId, text }),
      }).catch(() => {
        // non-blocking webhook
      });
    }

    return res.status(200).json({ ok: true });
  } catch {
    return res.status(400).json({ ok: false, error: 'Malformed request' });
  }
}
