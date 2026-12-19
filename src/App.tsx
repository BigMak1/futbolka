import { useEffect, useRef, useState } from 'react';
import { Analytics } from '@vercel/analytics/react';
import { Layout } from './components/Layout';
import { UploadPrintModal } from './components/UploadPrintModal';
import { SizeGuideModal } from './components/SizeGuideModal';
import { AnalyticsModal } from './components/AnalyticsModal';
import { LandingView } from './views/LandingView';
import { StudioView } from './views/StudioView';
import { CartView } from './views/CartView';
import { CheckoutView } from './views/CheckoutView';
import { OrderSuccessView } from './views/OrderSuccessView';
import { GARMENTS } from './config/site';
import { initAnalytics, trackEvent } from './lib/analytics';
import { calculateCartTotals, createOrderObject, getDesignUnitPrice } from './lib/order';
import type {
  AppView,
  CartItem,
  CompletedOrder,
  CustomerCheckoutForm,
  PrintTemplateId,
  SizeCode,
  StudioDesign,
} from './types/store';

const CART_STORAGE_KEY = 'futbolka_mvp_cart_v1';
const LAST_ORDER_STORAGE_KEY = 'futbolka_mvp_last_order_v1';

const DEFAULT_DESIGN: StudioDesign = {
  garmentId: 'tee',
  size: 'M',
  printMode: 'none',
  templateId: null,
  customPrintDataUrl: null,
  customPrintName: null,
  caption: '',
  scale: 100,
  offsetX: 0,
  offsetY: 0,
  designerHelp: false,
};

function parseViewFromHash(): AppView {
  const hash = window.location.hash.replace(/^#\/?/, '').trim();
  if (hash === 'studio' || hash === 'cart' || hash === 'checkout' || hash === 'success') {
    return hash;
  }
  return 'landing';
}

function loadStoredCart(): CartItem[] {
  try {
    const raw = localStorage.getItem(CART_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as CartItem[]) : [];
  } catch {
    return [];
  }
}

function loadLastOrder(): CompletedOrder | null {
  try {
    const raw = localStorage.getItem(LAST_ORDER_STORAGE_KEY);
    return raw ? (JSON.parse(raw) as CompletedOrder) : null;
  } catch {
    return null;
  }
}

export default function App() {
  const [view, setView] = useState<AppView>(() => parseViewFromHash());
  const [design, setDesign] = useState<StudioDesign>(DEFAULT_DESIGN);
  const [cart, setCart] = useState<CartItem[]>(() => loadStoredCart());
  const [editingCartItemId, setEditingCartItemId] = useState<string | null>(null);
  const [lastOrder, setLastOrder] = useState<CompletedOrder | null>(() => loadLastOrder());

  const [uploadModalOpen, setUploadModalOpen] = useState(false);
  const [sizeModalOpen, setSizeModalOpen] = useState(false);
  const [analyticsModalOpen, setAnalyticsModalOpen] = useState(false);
  const [toastText, setToastText] = useState<string | null>(null);

  const landingTrackedRef = useRef(false);
  const toastTimerRef = useRef<number | null>(null);

  const showToast = (message: string) => {
    setToastText(message);
    if (toastTimerRef.current) {
      window.clearTimeout(toastTimerRef.current);
    }
    toastTimerRef.current = window.setTimeout(() => {
      setToastText(null);
    }, 2800);
  };

  useEffect(() => {
    initAnalytics();

    const params = new URLSearchParams(window.location.search);
    if (params.get('analytics') === '1') {
      setAnalyticsModalOpen(true);
    }

    if (!landingTrackedRef.current) {
      landingTrackedRef.current = true;
      trackEvent('view_landing', { initialView: parseViewFromHash() });
    }

    const onHashChange = () => {
      setView(parseViewFromHash());
      window.scrollTo({ top: 0, behavior: 'auto' });
    };
    window.addEventListener('hashchange', onHashChange);
    return () => window.removeEventListener('hashchange', onHashChange);
  }, []);

  useEffect(() => {
    try {
      localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(cart));
    } catch {
      // ignore storage quota errors on huge custom uploads
    }
  }, [cart]);

  const navigate = (nextView: AppView) => {
    const targetHash = nextView === 'landing' ? '' : `#${nextView}`;
    if (window.location.hash !== targetHash) {
      if (targetHash === '') {
        window.history.pushState(null, '', window.location.pathname + window.location.search);
      } else {
        window.location.hash = nextView;
      }
    }
    setView(nextView);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleOpenStudio = (preset: 'default' | 'pure-base' = 'default') => {
    setEditingCartItemId(null);
    trackEvent('open_constructor', { preset });
    if (preset === 'pure-base') {
      setDesign({
        ...DEFAULT_DESIGN,
        garmentId: 'tee',
        printMode: 'none',
        templateId: null,
        customPrintDataUrl: null,
        customPrintName: null,
        caption: '',
      });
    }
    navigate('studio');
  };

  const handleSelectCollectionPrint = (templateId: PrintTemplateId) => {
    setEditingCartItemId(null);
    setDesign({
      ...DEFAULT_DESIGN,
      garmentId: 'tee',
      printMode: 'template',
      templateId,
    });
    navigate('studio');
  };

  const handleUploadCustomPrint = (dataUrl: string, fileName: string) => {
    trackEvent('upload_custom_print', { fileName: fileName.slice(0, 48), garmentId: design.garmentId });
    setDesign((prev) => ({
      ...prev,
      printMode: 'custom',
      templateId: null,
      customPrintDataUrl: dataUrl,
      customPrintName: fileName,
    }));
    showToast(`Загружен файл «${fileName}»`);
  };

  const handleUseDemoPrint = () => {
    trackEvent('select_print', { mode: 'template', templateId: 'sunset', source: 'upload_modal_demo' });
    setDesign((prev) => ({
      ...prev,
      printMode: 'template',
      templateId: 'sunset',
      customPrintDataUrl: null,
      customPrintName: null,
    }));
    showToast('Применён демо-принт «Закат»');
  };

  const handleApplyRecommendedSize = (size: SizeCode) => {
    setDesign((prev) => ({ ...prev, size }));
    showToast(`Выбран размер ${size}`);
  };

  const handleAddToCart = () => {
    const unitPrice = getDesignUnitPrice(design);
    if (editingCartItemId) {
      setCart((prev) =>
        prev.map((item) => (item.id === editingCartItemId ? { ...item, design: { ...design } } : item))
      );
      setEditingCartItemId(null);
      showToast('Изменения в макете сохранены');
      navigate('cart');
      return;
    }

    const newItem: CartItem = {
      id: `item_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 5)}`,
      design: { ...design },
      quantity: 1,
    };

    setCart((prev) => [...prev, newItem]);
    trackEvent('add_to_cart', {
      garmentId: design.garmentId,
      size: design.size,
      printMode: design.printMode,
      templateId: design.templateId || 'none',
      hasCaption: Boolean(design.caption.trim()),
      designerHelp: design.designerHelp,
      price: unitPrice,
    });
    showToast(`${GARMENTS[design.garmentId].title} (${design.size}) добавлена в корзину`);
    navigate('cart');
  };

  const handleUpdateQty = (id: string, delta: number) => {
    setCart((prev) =>
      prev
        .map((item) => (item.id === id ? { ...item, quantity: item.quantity + delta } : item))
        .filter((item) => item.quantity > 0)
    );
  };

  const handleRemoveItem = (id: string) => {
    const target = cart.find((item) => item.id === id);
    setCart((prev) => prev.filter((item) => item.id !== id));
    if (target) {
      trackEvent('remove_from_cart', {
        garmentId: target.design.garmentId,
        printMode: target.design.printMode,
      });
    }
  };

  const handleEditItem = (item: CartItem) => {
    setDesign({ ...item.design });
    setEditingCartItemId(item.id);
    navigate('studio');
  };

  const handleGoToCheckout = () => {
    const { subtotal, totalQty } = calculateCartTotals(cart, 'pickup');
    trackEvent('begin_checkout', { subtotal, totalQty });
    navigate('checkout');
  };

  const handleSubmitOrder = (customer: CustomerCheckoutForm) => {
    const order = createOrderObject(cart, customer);
    setLastOrder(order);
    try {
      localStorage.setItem(LAST_ORDER_STORAGE_KEY, JSON.stringify(order));
    } catch {
      // ignore storage errors
    }

    const summary = order.items
      .map((item) => `${GARMENTS[item.design.garmentId].shortName} ${item.design.size} (${item.design.printMode}) ×${item.quantity}`)
      .join(', ');

    trackEvent('submit_order', {
      orderId: order.orderId,
      total: order.total,
      itemCount: order.items.reduce((acc, i) => acc + i.quantity, 0),
      delivery: customer.deliveryMethod,
      hasCustomUpload: order.hasCustomUpload,
      hasDesignerHelp: order.items.some((i) => i.design.designerHelp),
      summary: summary.slice(0, 140),
    });

    setCart([]);
    navigate('success');
  };

  const cartCount = cart.reduce((acc, item) => acc + item.quantity, 0);

  return (
    <>
      <Layout
        view={view}
        cartCount={cartCount}
        onNavigate={navigate}
        onOpenStudio={handleOpenStudio}
        onOpenAnalytics={() => setAnalyticsModalOpen(true)}
      >
        {view === 'landing' && (
          <LandingView
            onOpenStudio={handleOpenStudio}
            onSelectCollectionPrint={handleSelectCollectionPrint}
            onOpenSizeGuide={() => setSizeModalOpen(true)}
          />
        )}

        {view === 'studio' && (
          <StudioView
            design={design}
            editingCartItemId={editingCartItemId}
            onChangeDesign={setDesign}
            onOpenUploadModal={() => setUploadModalOpen(true)}
            onOpenSizeGuide={() => setSizeModalOpen(true)}
            onAddToCart={handleAddToCart}
          />
        )}

        {view === 'cart' && (
          <CartView
            items={cart}
            onUpdateQty={handleUpdateQty}
            onRemoveItem={handleRemoveItem}
            onEditItem={handleEditItem}
            onGoToStudio={() => handleOpenStudio('default')}
            onGoToCheckout={handleGoToCheckout}
          />
        )}

        {view === 'checkout' && (
          <CheckoutView
            items={cart}
            onSubmitOrder={handleSubmitOrder}
            onGoToStudio={() => handleOpenStudio('default')}
          />
        )}

        {view === 'success' && (
          <OrderSuccessView
            order={lastOrder}
            onGoHome={() => navigate('landing')}
            onCreateAnother={() => handleOpenStudio('default')}
          />
        )}
      </Layout>

      <UploadPrintModal
        open={uploadModalOpen}
        onClose={() => setUploadModalOpen(false)}
        onUploadFile={handleUploadCustomPrint}
        onUseDemoPrint={handleUseDemoPrint}
      />

      <SizeGuideModal
        open={sizeModalOpen}
        onClose={() => setSizeModalOpen(false)}
        garmentId={design.garmentId}
        selectedSize={design.size}
        onApplySize={handleApplyRecommendedSize}
      />

      <AnalyticsModal
        open={analyticsModalOpen}
        onClose={() => setAnalyticsModalOpen(false)}
      />

      {toastText && (
        <div className="toast" role="status" aria-live="polite">
          <span>{toastText}</span>
        </div>
      )}

      <Analytics />
    </>
  );
}
