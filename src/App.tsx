import { useEffect, useRef, useState } from 'react';
import { Analytics } from '@vercel/analytics/react';
import { Layout } from './components/Layout';
import { UploadPrintModal, type UploadedPrintPayload } from './components/UploadPrintModal';
import { SizeGuideModal } from './components/SizeGuideModal';
import { AnalyticsModal } from './components/AnalyticsModal';
import { WholesaleModal } from './components/WholesaleModal';
import { LandingView } from './views/LandingView';
import { StudioView, createLayerId } from './views/StudioView';
import { CartView } from './views/CartView';
import { CheckoutView } from './views/CheckoutView';
import { OrderSuccessView } from './views/OrderSuccessView';
import { GARMENTS, SIZES } from './config/site';
import { initAnalytics, trackEvent } from './lib/analytics';
import {
  calculateCartPricing,
  calculateItemPricing,
  getTotalActiveLayersCount,
  getTotalQuantity,
  type WholesalePrintPreset,
} from './lib/pricing';
import { createOrderObject, getDesignSidesSummary } from './lib/order';
import type {
  AppView,
  CartItem,
  CompletedOrder,
  CustomerCheckoutForm,
  DesignLayer,
  GarmentId,
  GarmentSide,
  PrintTemplateId,
  SizeCode,
  SizeQuantities,
  StudioDesign,
} from './types/store';

const CART_STORAGE_KEY = 'futbolka_mvp_cart_v2';
const LAST_ORDER_STORAGE_KEY = 'futbolka_mvp_last_order_v2';

function createEmptyDesign(garmentId: GarmentId = 'tee'): StudioDesign {
  return {
    garmentId,
    layersBySide: {
      front: [],
      back: [],
      leftSleeve: [],
      rightSleeve: [],
    },
    designService: 'none',
  };
}

function distributeBatchSizes(totalQty: number): SizeQuantities {
  const safeTotal = Math.max(5, Math.min(500, Math.floor(totalQty)));
  const s = Math.max(1, Math.round(safeTotal * 0.15));
  const m = Math.max(1, Math.round(safeTotal * 0.35));
  const l = Math.max(1, Math.round(safeTotal * 0.35));
  const xl = Math.max(0, safeTotal - s - m - l);
  return { S: s, M: m, L: l, XL: xl };
}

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
  const [design, setDesign] = useState<StudioDesign>(() => createEmptyDesign('tee'));
  const [sizes, setSizes] = useState<SizeQuantities>({ S: 0, M: 1, L: 0, XL: 0 });
  const [wholesaleMode, setWholesaleMode] = useState(false);
  const [activeSide, setActiveSide] = useState<GarmentSide>('front');
  const [selectedLayerId, setSelectedLayerId] = useState<string | null>(null);

  const [cart, setCart] = useState<CartItem[]>(() => loadStoredCart());
  const [editingCartItemId, setEditingCartItemId] = useState<string | null>(null);
  const [lastOrder, setLastOrder] = useState<CompletedOrder | null>(() => loadLastOrder());

  const [uploadModalOpen, setUploadModalOpen] = useState(false);
  const [sizeModalOpen, setSizeModalOpen] = useState(false);
  const [analyticsModalOpen, setAnalyticsModalOpen] = useState(false);
  const [wholesaleModalConfig, setWholesaleModalConfig] = useState<{
    open: boolean;
    garmentId: GarmentId;
    qty: number;
    printPreset: WholesalePrintPreset;
    includeDesignPackage: boolean;
  }>({
    open: false,
    garmentId: 'tee',
    qty: 30,
    printPreset: 'one_side',
    includeDesignPackage: false,
  });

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
    setActiveSide('front');
    trackEvent('open_constructor', { preset });
    if (preset === 'pure-base') {
      setDesign(createEmptyDesign('tee'));
      setSelectedLayerId(null);
      setWholesaleMode(false);
      setSizes({ S: 0, M: 1, L: 0, XL: 0 });
    }
    navigate('studio');
  };

  const handleOpenWholesaleStudio = (params: {
    garmentId: GarmentId;
    qty: number;
    printPreset: WholesalePrintPreset;
    includeDesignPackage: boolean;
  }) => {
    setEditingCartItemId(null);
    setActiveSide('front');
    const nextDesign = createEmptyDesign(params.garmentId);
    nextDesign.designService = params.includeDesignPackage ? 'b2b_package_3000' : 'none';

    let initialSelected: string | null = null;
    if (params.printPreset === 'one_side' || params.printPreset === 'two_sides') {
      const frontLayer: DesignLayer = {
        id: createLayerId('tpl'),
        kind: 'template',
        templateId: 'orbit',
        x: 50,
        y: 50,
        scale: 100,
        rotation: 0,
      };
      nextDesign.layersBySide.front = [frontLayer];
      initialSelected = frontLayer.id;
    }
    if (params.printPreset === 'two_sides') {
      nextDesign.layersBySide.back = [
        {
          id: createLayerId('tpl'),
          kind: 'template',
          templateId: 'wave',
          x: 50,
          y: 50,
          scale: 100,
          rotation: 0,
        },
      ];
    }

    setDesign(nextDesign);
    setSelectedLayerId(initialSelected);
    setWholesaleMode(true);
    setSizes(distributeBatchSizes(params.qty));
    trackEvent('enable_wholesale_mode', { source: 'landing_calculator', qty: params.qty });
    navigate('studio');
  };

  const handleSelectCollectionPrint = (templateId: PrintTemplateId) => {
    setEditingCartItemId(null);
    setActiveSide('front');
    setWholesaleMode(false);
    setSizes({ S: 0, M: 1, L: 0, XL: 0 });
    const layer: DesignLayer = {
      id: createLayerId('tpl'),
      kind: 'template',
      templateId,
      x: 50,
      y: 50,
      scale: 100,
      rotation: 0,
    };
    const nextDesign = createEmptyDesign('tee');
    nextDesign.layersBySide.front = [layer];
    setDesign(nextDesign);
    setSelectedLayerId(layer.id);
    navigate('studio');
  };

  const handleUploadCustomPrints = (files: UploadedPrintPayload[]) => {
    const existing = design.layersBySide[activeSide] || [];
    const appended: DesignLayer[] = files.map((file, idx) => {
      const offset = ((existing.length + idx) % 4) * 6;
      return {
        id: createLayerId('img'),
        kind: 'upload',
        imageDataUrl: file.dataUrl,
        fileName: file.fileName,
        x: Math.min(82, 50 + offset - (existing.length + idx > 0 ? 4 : 0)),
        y: Math.min(82, 50 + offset - (existing.length + idx > 0 ? 4 : 0)),
        scale: activeSide === 'leftSleeve' || activeSide === 'rightSleeve' ? 85 : 100,
        rotation: 0,
      };
    });

    setDesign((prev) => ({
      ...prev,
      layersBySide: {
        ...prev.layersBySide,
        [activeSide]: [...(prev.layersBySide[activeSide] || []), ...appended],
      },
    }));

    const lastAdded = appended[appended.length - 1];
    if (lastAdded) {
      setSelectedLayerId(lastAdded.id);
    }

    trackEvent('upload_custom_print', {
      fileCount: files.length,
      side: activeSide,
      garmentId: design.garmentId,
    });
    showToast(
      files.length === 1
        ? `Добавлен файл «${files[0].fileName}»`
        : `Добавлено ${files.length} изображений`
    );
  };

  const handleUseDemoPrint = () => {
    const existing = design.layersBySide[activeSide] || [];
    const layer: DesignLayer = {
      id: createLayerId('tpl'),
      kind: 'template',
      templateId: 'sunset',
      x: Math.min(80, 50 + (existing.length % 3) * 6),
      y: Math.min(80, 50 + (existing.length % 3) * 6),
      scale: activeSide === 'leftSleeve' || activeSide === 'rightSleeve' ? 85 : 100,
      rotation: 0,
    };
    setDesign((prev) => ({
      ...prev,
      layersBySide: {
        ...prev.layersBySide,
        [activeSide]: [...(prev.layersBySide[activeSide] || []), layer],
      },
    }));
    setSelectedLayerId(layer.id);
    trackEvent('add_design_layer', { kind: 'template', templateId: 'sunset', side: activeSide });
    showToast('Добавлен демо-принт «Закат»');
  };

  const handleApplyRecommendedSize = (size: SizeCode) => {
    if (wholesaleMode) {
      setSizes((prev) => ({ ...prev, [size]: Math.max(1, prev[size] || 0) }));
    } else {
      setSizes({ S: 0, M: 0, L: 0, XL: 0, [size]: 1 });
    }
    showToast(`Выбран размер ${size}`);
  };

  const handleAddToCart = () => {
    const qty = getTotalQuantity(sizes);
    if (qty === 0) return;

    const pricing = calculateItemPricing(design, sizes);
    const clonedDesign: StudioDesign = {
      garmentId: design.garmentId,
      designService: design.designService,
      layersBySide: {
        front: design.layersBySide.front.map((l) => ({ ...l })),
        back: design.layersBySide.back.map((l) => ({ ...l })),
        leftSleeve: design.layersBySide.leftSleeve.map((l) => ({ ...l })),
        rightSleeve: design.layersBySide.rightSleeve.map((l) => ({ ...l })),
      },
    };

    if (editingCartItemId) {
      setCart((prev) =>
        prev.map((item) =>
          item.id === editingCartItemId
            ? { ...item, design: clonedDesign, sizes: { ...sizes } }
            : item
        )
      );
      setEditingCartItemId(null);
      showToast('Изменения в макете сохранены');
      navigate('cart');
      return;
    }

    const newItem: CartItem = {
      id: `item_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 5)}`,
      design: clonedDesign,
      sizes: { ...sizes },
    };

    setCart((prev) => [...prev, newItem]);
    trackEvent('add_to_cart', {
      garmentId: design.garmentId,
      qty,
      layerCount: getTotalActiveLayersCount(design),
      tier: pricing.tier,
      unitPrice: pricing.finalUnitPrice,
      lineTotal: pricing.lineTotal,
      designService: design.designService,
    });
    showToast(`${GARMENTS[design.garmentId].title} (${qty} шт.) добавлена в корзину`);
    navigate('cart');
  };

  const handleUpdateCartSizeQty = (id: string, size: SizeCode, delta: number) => {
    setCart((prev) =>
      prev
        .map((item) => {
          if (item.id !== id) return item;
          const nextSizes: SizeQuantities = {
            ...item.sizes,
            [size]: Math.max(0, Math.min(500, (item.sizes[size] || 0) + delta)),
          };
          return { ...item, sizes: nextSizes };
        })
        .filter((item) => getTotalQuantity(item.sizes) > 0)
    );
  };

  const handleRemoveItem = (id: string) => {
    const target = cart.find((item) => item.id === id);
    setCart((prev) => prev.filter((item) => item.id !== id));
    if (target) {
      trackEvent('remove_from_cart', {
        garmentId: target.design.garmentId,
        qty: getTotalQuantity(target.sizes),
      });
    }
  };

  const handleEditItem = (item: CartItem) => {
    setDesign({
      garmentId: item.design.garmentId,
      designService: item.design.designService,
      layersBySide: {
        front: item.design.layersBySide.front.map((l) => ({ ...l })),
        back: item.design.layersBySide.back.map((l) => ({ ...l })),
        leftSleeve: item.design.layersBySide.leftSleeve.map((l) => ({ ...l })),
        rightSleeve: item.design.layersBySide.rightSleeve.map((l) => ({ ...l })),
      },
    });
    setSizes({ ...item.sizes });
    const qty = getTotalQuantity(item.sizes);
    const activeCount = SIZES.filter((s) => (item.sizes[s] || 0) > 0).length;
    setWholesaleMode(qty > 1 || activeCount > 1);
    setActiveSide('front');
    setSelectedLayerId(item.design.layersBySide.front[0]?.id || null);
    setEditingCartItemId(item.id);
    navigate('studio');
  };

  const handleGoToCheckout = () => {
    const totals = calculateCartPricing(cart, 'pickup');
    trackEvent('begin_checkout', { subtotal: totals.subtotal, totalQty: totals.totalQty });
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
      .map(
        (item) =>
          `${GARMENTS[item.design.garmentId].shortName} (${getDesignSidesSummary(item.design)}) ×${getTotalQuantity(item.sizes)}`
      )
      .join(', ');

    trackEvent('submit_order', {
      orderId: order.orderId,
      total: order.total,
      qty: order.totalQty,
      delivery: customer.deliveryMethod,
      hasCustomUpload: order.hasCustomUpload,
      summary: summary.slice(0, 140),
    });

    setCart([]);
    navigate('success');
  };

  const cartCount = cart.reduce((acc, item) => acc + getTotalQuantity(item.sizes), 0);
  const currentSelectedSize = SIZES.find((s) => (sizes[s] || 0) > 0) || 'M';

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
            onOpenWholesaleStudio={handleOpenWholesaleStudio}
            onOpenWholesaleModal={(cfg) => setWholesaleModalConfig({ open: true, ...cfg })}
            onSelectCollectionPrint={handleSelectCollectionPrint}
            onOpenSizeGuide={() => setSizeModalOpen(true)}
          />
        )}

        {view === 'studio' && (
          <StudioView
            design={design}
            sizes={sizes}
            wholesaleMode={wholesaleMode}
            activeSide={activeSide}
            selectedLayerId={selectedLayerId}
            editingCartItemId={editingCartItemId}
            onChangeDesign={setDesign}
            onChangeSizes={setSizes}
            onToggleWholesaleMode={setWholesaleMode}
            onChangeSide={setActiveSide}
            onSelectLayer={setSelectedLayerId}
            onOpenUploadModal={() => setUploadModalOpen(true)}
            onOpenSizeGuide={() => setSizeModalOpen(true)}
            onAddToCart={handleAddToCart}
          />
        )}

        {view === 'cart' && (
          <CartView
            items={cart}
            onUpdateSizeQty={handleUpdateCartSizeQty}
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
        onUploadFiles={handleUploadCustomPrints}
        onUseDemoPrint={handleUseDemoPrint}
      />

      <SizeGuideModal
        open={sizeModalOpen}
        onClose={() => setSizeModalOpen(false)}
        garmentId={design.garmentId}
        selectedSize={currentSelectedSize}
        onApplySize={handleApplyRecommendedSize}
      />

      <WholesaleModal
        key={`${wholesaleModalConfig.garmentId}-${wholesaleModalConfig.qty}-${wholesaleModalConfig.printPreset}-${wholesaleModalConfig.includeDesignPackage}-${wholesaleModalConfig.open}`}
        open={wholesaleModalConfig.open}
        onClose={() => setWholesaleModalConfig((prev) => ({ ...prev, open: false }))}
        initialGarment={wholesaleModalConfig.garmentId}
        initialQty={wholesaleModalConfig.qty}
        initialPrintPreset={wholesaleModalConfig.printPreset}
        initialDesignPackage={wholesaleModalConfig.includeDesignPackage}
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
