import { useState } from 'react';
import { CanvasStage } from '../components/CanvasStage';
import {
  GARMENTS,
  PRINTS,
  PRINT_MAP,
  SIDE_LABEL_MAP,
  SITE_CONFIG,
  SIZES,
  formatRub,
} from '../config/site';
import { trackEvent } from '../lib/analytics';
import {
  ALL_SIDES,
  calculateItemPricing,
  getActiveLayers,
  getLayerTierName,
  getTotalActiveLayersCount,
  getTotalQuantity,
} from '../lib/pricing';
import type {
  DesignLayer,
  DesignServiceOption,
  GarmentId,
  GarmentSide,
  LayerFontFamily,
  LayerTextColor,
  PrintTemplateId,
  SizeCode,
  SizeQuantities,
  StudioDesign,
} from '../types/store';

interface StudioViewProps {
  design: StudioDesign;
  sizes: SizeQuantities;
  wholesaleMode: boolean;
  activeSide: GarmentSide;
  selectedLayerId: string | null;
  editingCartItemId: string | null;
  onChangeDesign: (next: StudioDesign) => void;
  onChangeSizes: (next: SizeQuantities) => void;
  onToggleWholesaleMode: (enabled: boolean) => void;
  onChangeSide: (side: GarmentSide) => void;
  onSelectLayer: (layerId: string | null) => void;
  onOpenUploadModal: () => void;
  onOpenSizeGuide: () => void;
  onAddToCart: () => void;
}

const TEXT_COLORS: { value: LayerTextColor; label: string }[] = [
  { value: '#17181D', label: 'Чёрный' },
  { value: '#FFFFFF', label: 'Белый' },
  { value: '#0749EE', label: 'Синий' },
];

export function createLayerId(prefix = 'layer'): string {
  return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`;
}

export function StudioView({
  design,
  sizes,
  wholesaleMode,
  activeSide,
  selectedLayerId,
  editingCartItemId,
  onChangeDesign,
  onChangeSizes,
  onToggleWholesaleMode,
  onChangeSide,
  onSelectLayer,
  onOpenUploadModal,
  onOpenSizeGuide,
  onAddToCart,
}: StudioViewProps) {
  const [quickTextInput, setQuickTextInput] = useState('');

  const garment = GARMENTS[design.garmentId];
  const sideLayers = design.layersBySide[activeSide] || [];
  const selectedLayer = sideLayers.find((l) => l.id === selectedLayerId) || null;
  const pricing = calculateItemPricing(design, sizes);
  const totalLayersAllSides = getTotalActiveLayersCount(design);

  const updateSideLayers = (side: GarmentSide, nextLayers: DesignLayer[]) => {
    onChangeDesign({
      ...design,
      layersBySide: {
        ...design.layersBySide,
        [side]: nextLayers,
      },
    });
  };

  const handleSelectGarment = (garmentId: GarmentId) => {
    if (garmentId === design.garmentId) return;
    trackEvent('select_garment', { garmentId, basePrice: GARMENTS[garmentId].basePrice });
    onChangeDesign({
      ...design,
      garmentId,
    });
  };

  const handleSideChange = (side: GarmentSide) => {
    if (side === activeSide) return;
    trackEvent('switch_garment_side', { side, garmentId: design.garmentId });
    onChangeSide(side);
    const firstOnSide = design.layersBySide[side]?.[0];
    onSelectLayer(firstOnSide ? firstOnSide.id : null);
  };

  const handleAddTemplate = (templateId: PrintTemplateId) => {
    const offsetStep = (sideLayers.length % 4) * 6;
    const newLayer: DesignLayer = {
      id: createLayerId('tpl'),
      kind: 'template',
      templateId,
      x: Math.min(82, 50 + offsetStep - (sideLayers.length > 0 ? 4 : 0)),
      y: Math.min(82, 50 + offsetStep - (sideLayers.length > 0 ? 4 : 0)),
      scale: activeSide === 'leftSleeve' || activeSide === 'rightSleeve' ? 85 : 100,
      rotation: 0,
    };
    updateSideLayers(activeSide, [...sideLayers, newLayer]);
    onSelectLayer(newLayer.id);
    trackEvent('add_design_layer', {
      kind: 'template',
      templateId,
      side: activeSide,
      totalOnSide: sideLayers.length + 1,
    });
  };

  const handleAddTextLayer = () => {
    const initialText = quickTextInput.trim() || 'FUTBOLKA';
    const offsetStep = (sideLayers.length % 4) * 7;
    const newLayer: DesignLayer = {
      id: createLayerId('txt'),
      kind: 'text',
      text: initialText,
      textColor: design.garmentId === 'hoodie' ? '#FFFFFF' : '#17181D',
      fontFamily: 'Unbounded',
      x: 50,
      y: Math.min(84, 52 + offsetStep),
      scale: 75,
      rotation: 0,
    };
    updateSideLayers(activeSide, [...sideLayers, newLayer]);
    onSelectLayer(newLayer.id);
    setQuickTextInput('');
    trackEvent('add_design_layer', {
      kind: 'text',
      side: activeSide,
      totalOnSide: sideLayers.length + 1,
    });
  };

  const handleUpdateLayer = (layerId: string, patch: Partial<DesignLayer>) => {
    const next = sideLayers.map((layer) =>
      layer.id === layerId ? { ...layer, ...patch } : layer
    );
    updateSideLayers(activeSide, next);
  };

  const handleDeleteLayer = (layerId: string) => {
    const next = sideLayers.filter((layer) => layer.id !== layerId);
    updateSideLayers(activeSide, next);
    if (selectedLayerId === layerId) {
      onSelectLayer(next.length > 0 ? next[next.length - 1].id : null);
    }
  };

  const handleDuplicateLayer = (layer: DesignLayer) => {
    const clone: DesignLayer = {
      ...layer,
      id: createLayerId(layer.kind),
      x: Math.min(86, layer.x + 8),
      y: Math.min(86, layer.y + 8),
    };
    updateSideLayers(activeSide, [...sideLayers, clone]);
    onSelectLayer(clone.id);
  };

  const handleMoveLayerOrder = (index: number, delta: -1 | 1) => {
    const target = index + delta;
    if (target < 0 || target >= sideLayers.length) return;
    const next = [...sideLayers];
    const [moved] = next.splice(index, 1);
    next.splice(target, 0, moved);
    updateSideLayers(activeSide, next);
  };

  const handleClearAllSides = () => {
    onChangeDesign({
      ...design,
      layersBySide: {
        front: [],
        back: [],
        leftSleeve: [],
        rightSleeve: [],
      },
    });
    onSelectLayer(null);
    trackEvent('select_print', { mode: 'none', source: 'clear_all_sides' });
  };

  const handleRetailSizePick = (sz: SizeCode) => {
    onChangeSizes({ S: 0, M: 0, L: 0, XL: 0, [sz]: 1 });
  };

  const handleBatchSizeChange = (sz: SizeCode, nextVal: number) => {
    const clamped = Math.max(0, Math.min(500, Math.floor(Number.isFinite(nextVal) ? nextVal : 0)));
    onChangeSizes({ ...sizes, [sz]: clamped });
  };

  const handleSwitchWholesaleMode = (enable: boolean) => {
    onToggleWholesaleMode(enable);
    if (enable) {
      trackEvent('enable_wholesale_mode', { source: 'studio_toggle' });
      const currentTotal = getTotalQuantity(sizes);
      if (currentTotal < 5) {
        onChangeSizes({ S: 1, M: 4, L: 4, XL: 1 });
      }
    } else {
      const activeSize = SIZES.find((s) => sizes[s] > 0) || 'M';
      onChangeSizes({ S: 0, M: 0, L: 0, XL: 0, [activeSize]: 1 });
      if (design.designService === 'b2b_package_3000') {
        onChangeDesign({ ...design, designService: 'none' });
      }
    }
  };

  const handleSelectDesignService = (service: DesignServiceOption) => {
    trackEvent('toggle_designer_help', { service, garmentId: design.garmentId });
    onChangeDesign({ ...design, designService: service });
  };

  const selectedSingleSize = SIZES.find((s) => sizes[s] > 0) || 'M';
  const showB2BDesignOption = wholesaleMode || pricing.actualQty >= 5;

  const getLayerDisplayName = (layer: DesignLayer): string => {
    if (layer.kind === 'template' && layer.templateId) {
      return PRINT_MAP[layer.templateId].name;
    }
    if (layer.kind === 'upload') {
      return layer.fileName || 'Свой файл';
    }
    return layer.text?.trim() ? `«${layer.text.trim()}»` : 'Пустая надпись';
  };

  return (
    <section className="studio-view">
      <div className="container">
        <div className="studio-topbar">
          <h1 className="page-title" style={{ fontSize: 'clamp(26px, 2.7vw, 36px)' }}>
            Конструктор
          </h1>
          <span className="studio-status-hint">
            4 РАКУРСА · НЕСКОЛЬКО СЛОЁВ · МАСШТАБ И ПОВОРОТ · ОПТ ОТ 5 ШТ.
          </span>
        </div>

        <div className="studio-workspace">
          {/* LEFT PANEL: 01 / LAYERS & GRAPHICS */}
          <aside className="studio-panel" aria-label="Слои и добавление графики">
            <p className="eyebrow">01 / СЛОИ · {SIDE_LABEL_MAP[activeSide].toUpperCase()}</p>
            <h2 className="panel-heading">Добавь принт или текст</h2>

            <div className="studio-action-row">
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                style={{ flex: 1 }}
                onClick={onOpenUploadModal}
              >
                ↑ Свои фото
              </button>
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                style={{ flex: 1 }}
                onClick={handleAddTextLayer}
              >
                T + Надпись
              </button>
            </div>

            <div className="studio-text-add-row">
              <input
                type="text"
                maxLength={36}
                placeholder="Текст новой надписи (+250 ₽)"
                aria-label="Текст новой надписи"
                className="field-input"
                style={{ minHeight: 42, padding: '6px 10px' }}
                value={quickTextInput}
                onChange={(e) => setQuickTextInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && !e.nativeEvent.isComposing) {
                    e.preventDefault();
                    handleAddTextLayer();
                  }
                }}
              />
              <button
                type="button"
                className="btn btn-primary btn-sm"
                style={{ minHeight: 40, paddingInline: 12 }}
                onClick={handleAddTextLayer}
              >
                +
              </button>
            </div>

            <div className="template-grid">
              {PRINTS.map((print) => (
                <button
                  key={print.id}
                  type="button"
                  className="template-btn"
                  onClick={() => handleAddTemplate(print.id)}
                >
                  <div className="template-thumb" style={{ backgroundColor: print.swatchBg }}>
                    <img src={print.studioSvg} alt={print.name} />
                    <span className="template-add-plus" aria-hidden="true">
                      +
                    </span>
                  </div>
                  <span className="template-name">{print.name}</span>
                </button>
              ))}
            </div>

            {/* SELECTED LAYER INSPECTOR */}
            {selectedLayer && (
              <>
                <div className="studio-divider" />
                <div className="layer-inspector">
                  <div className="studio-label-row">
                    <span className="eyebrow">АКТИВНЫЙ СЛОЙ</span>
                    <span className="layer-fee-pill">
                      {getLayerTierName(activeSide, selectedLayer)}
                    </span>
                  </div>

                  {selectedLayer.kind === 'text' && (
                    <div className="studio-control-group">
                      <label htmlFor="active-layer-text" className="studio-label">
                        Текст надписи
                      </label>
                      <input
                        id="active-layer-text"
                        type="text"
                        maxLength={40}
                        className="field-input"
                        style={{ minHeight: 42, padding: '7px 10px' }}
                        value={selectedLayer.text || ''}
                        onChange={(e) =>
                          handleUpdateLayer(selectedLayer.id, { text: e.target.value })
                        }
                      />

                      <div className="text-style-controls">
                        <div className="preset-pills-row">
                          {(['Unbounded', 'Inter'] as LayerFontFamily[]).map((font) => (
                            <button
                              key={font}
                              type="button"
                              className={`mini-pill-btn${
                                (selectedLayer.fontFamily || 'Unbounded') === font ? ' active' : ''
                              }`}
                              onClick={() =>
                                handleUpdateLayer(selectedLayer.id, { fontFamily: font })
                              }
                            >
                              {font === 'Unbounded' ? 'Заголовочный' : 'Гротеск'}
                            </button>
                          ))}
                        </div>

                        <div className="color-dots-row" role="group" aria-label="Цвет текста">
                          {TEXT_COLORS.map((c) => (
                            <button
                              key={c.value}
                              type="button"
                              aria-label={`Цвет текста: ${c.label}`}
                              title={c.label}
                              className={`color-dot-btn${
                                (selectedLayer.textColor ||
                                  (design.garmentId === 'hoodie' ? '#FFFFFF' : '#17181D')) ===
                                c.value
                                  ? ' active'
                                  : ''
                              }`}
                              style={{ backgroundColor: c.value }}
                              onClick={() =>
                                handleUpdateLayer(selectedLayer.id, { textColor: c.value })
                              }
                            />
                          ))}
                        </div>
                      </div>
                    </div>
                  )}

                  <div className="studio-control-group">
                    <div className="studio-label-row">
                      <label htmlFor="layer-scale-slider" className="studio-label">
                        Размер
                      </label>
                      <span className="mono-badge">{selectedLayer.scale}%</span>
                    </div>
                    <input
                      id="layer-scale-slider"
                      type="range"
                      min={35}
                      max={140}
                      value={selectedLayer.scale}
                      className="studio-range"
                      onChange={(e) =>
                        handleUpdateLayer(selectedLayer.id, { scale: Number(e.target.value) })
                      }
                    />
                  </div>

                  <div className="studio-control-group">
                    <div className="studio-label-row">
                      <label htmlFor="layer-rotate-slider" className="studio-label">
                        Поворот
                      </label>
                      <span className="mono-badge">{selectedLayer.rotation}°</span>
                    </div>
                    <input
                      id="layer-rotate-slider"
                      type="range"
                      min={-180}
                      max={180}
                      value={selectedLayer.rotation}
                      className="studio-range"
                      onChange={(e) =>
                        handleUpdateLayer(selectedLayer.id, { rotation: Number(e.target.value) })
                      }
                    />
                    <div className="preset-pills-row">
                      {[-45, 0, 45, 90].map((deg) => (
                        <button
                          key={deg}
                          type="button"
                          className={`mini-pill-btn${selectedLayer.rotation === deg ? ' active' : ''}`}
                          onClick={() => handleUpdateLayer(selectedLayer.id, { rotation: deg })}
                        >
                          {deg > 0 ? `+${deg}°` : `${deg}°`}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="preset-pills-row">
                    <button
                      type="button"
                      className="mini-pill-btn"
                      onClick={() =>
                        handleUpdateLayer(selectedLayer.id, { x: 50, y: 50, rotation: 0 })
                      }
                    >
                      По центру
                    </button>
                    <button
                      type="button"
                      className="mini-pill-btn"
                      onClick={() => handleDuplicateLayer(selectedLayer)}
                    >
                      Дублировать
                    </button>
                    <button
                      type="button"
                      className="mini-pill-btn danger"
                      onClick={() => handleDeleteLayer(selectedLayer.id)}
                    >
                      Удалить
                    </button>
                  </div>
                </div>
              </>
            )}

            {/* LAYER STACK FOR ACTIVE SIDE */}
            <div className="studio-divider" />
            <div className="studio-control-group">
              <div className="studio-label-row">
                <span className="studio-label">
                  Слои ({SIDE_LABEL_MAP[activeSide]}: {sideLayers.length})
                </span>
                {totalLayersAllSides > 0 && (
                  <button
                    type="button"
                    className="link-action"
                    style={{ fontSize: 12 }}
                    onClick={handleClearAllSides}
                  >
                    Чистая база
                  </button>
                )}
              </div>

              {sideLayers.length === 0 ? (
                <p className="panel-subcopy" style={{ fontSize: 12.5 }}>
                  На стороне «{SIDE_LABEL_MAP[activeSide]}» пока нет слоёв.
                </p>
              ) : (
                <div className="layers-list">
                  {sideLayers.map((layer, idx) => {
                    const active = layer.id === selectedLayerId;
                    return (
                      <div
                        key={layer.id}
                        className={`layer-row-item${active ? ' active' : ''}`}
                      >
                        <button
                          type="button"
                          className="layer-row-select"
                          onClick={() => onSelectLayer(layer.id)}
                        >
                          <span className="layer-kind-dot">
                            {layer.kind === 'text' ? 'T' : layer.kind === 'upload' ? '↑' : '✦'}
                          </span>
                          <span className="layer-row-name">{getLayerDisplayName(layer)}</span>
                        </button>
                        <div className="layer-row-actions">
                          <button
                            type="button"
                            className="layer-mini-icon"
                            aria-label="Выше"
                            disabled={idx === sideLayers.length - 1}
                            onClick={() => handleMoveLayerOrder(idx, 1)}
                          >
                            ↑
                          </button>
                          <button
                            type="button"
                            className="layer-mini-icon"
                            aria-label="Ниже"
                            disabled={idx === 0}
                            onClick={() => handleMoveLayerOrder(idx, -1)}
                          >
                            ↓
                          </button>
                          <button
                            type="button"
                            className="layer-mini-icon danger"
                            aria-label="Удалить слой"
                            onClick={() => handleDeleteLayer(layer.id)}
                          >
                            ×
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}

              {ALL_SIDES.some(
                (s) => s !== activeSide && getActiveLayers(design.layersBySide[s]).length > 0
              ) && (
                <p className="field-hint" style={{ fontSize: 12 }}>
                  Есть слои и на других сторонах — см. счётчики на вкладках сверху.
                </p>
              )}
            </div>
          </aside>

          {/* CENTER STAGE: 4-VIEW MULTI-LAYER CANVAS */}
          <CanvasStage
            garmentId={design.garmentId}
            activeSide={activeSide}
            layersBySide={design.layersBySide}
            selectedLayerId={selectedLayerId}
            onChangeSide={handleSideChange}
            onSelectLayer={onSelectLayer}
            onUpdateLayer={handleUpdateLayer}
            onDeleteLayer={handleDeleteLayer}
            onOpenUploadModal={onOpenUploadModal}
          />

          {/* RIGHT PANEL: 02 / GARMENT, SIZES/WHOLESALE & TRANSPARENT PRICING */}
          <aside className="studio-panel studio-panel-base" aria-label="Основа, тираж и расчёт цены">
            <p className="eyebrow">02 / ОСНОВА И ТИРАЖ</p>
            <h2 className="panel-heading">Твоя вещь</h2>

            <div className="garment-toggle-grid" role="group" aria-label="Выбор модели">
              {(['tee', 'hoodie'] as GarmentId[]).map((id) => {
                const item = GARMENTS[id];
                const isSelected = design.garmentId === id;
                return (
                  <button
                    key={id}
                    type="button"
                    className={`garment-choice${isSelected ? ' active' : ''}`}
                    aria-pressed={isSelected}
                    onClick={() => handleSelectGarment(id)}
                  >
                    <span className="garment-choice-name">{item.shortName}</span>
                    <span className="garment-choice-price">от {formatRub(item.basePrice)}</span>
                    {isSelected && <span className="active-dot" aria-hidden="true" />}
                  </button>
                );
              })}
            </div>

            <p className="panel-subcopy">{garment.fabricLine}</p>

            {/* RETAIL VS WHOLESALE MODE SWITCH */}
            <div className="mode-pill-switch" role="tablist" aria-label="Режим заказа">
              <button
                type="button"
                role="tab"
                aria-selected={!wholesaleMode}
                className={`mode-pill-tab${!wholesaleMode ? ' active' : ''}`}
                onClick={() => handleSwitchWholesaleMode(false)}
              >
                1 вещь (розница)
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={wholesaleMode}
                className={`mode-pill-tab${wholesaleMode ? ' active' : ''}`}
                onClick={() => handleSwitchWholesaleMode(true)}
              >
                Партия / Опт (5+ шт.)
              </button>
            </div>

            <div className="studio-control-group">
              <div className="size-header-row">
                <span className="studio-label">
                  {wholesaleMode ? `Размерная сетка (${pricing.actualQty} шт.)` : 'Размер'}
                </span>
                <button
                  type="button"
                  className="link-action"
                  onClick={() => {
                    trackEvent('open_size_guide', { source: 'studio', garmentId: design.garmentId });
                    onOpenSizeGuide();
                  }}
                >
                  Таблица замеров →
                </button>
              </div>

              {!wholesaleMode ? (
                <div className="size-grid" role="group" aria-label="Выбор размера">
                  {SIZES.map((sz) => (
                    <button
                      key={sz}
                      type="button"
                      className={`size-btn${selectedSingleSize === sz ? ' active' : ''}`}
                      aria-pressed={selectedSingleSize === sz}
                      onClick={() => handleRetailSizePick(sz)}
                    >
                      {sz}
                    </button>
                  ))}
                </div>
              ) : (
                <div className="wholesale-matrix">
                  {SIZES.map((sz) => (
                    <div key={sz} className="wholesale-size-row">
                      <span className="wholesale-size-label">{sz}</span>
                      <div className="wholesale-stepper">
                        <button
                          type="button"
                          className="qty-btn qty-btn-sm"
                          aria-label={`Уменьшить размер ${sz}`}
                          onClick={() => handleBatchSizeChange(sz, (sizes[sz] || 0) - 1)}
                        >
                          −
                        </button>
                        <input
                          type="number"
                          min={0}
                          max={500}
                          aria-label={`Количество размера ${sz}`}
                          className="wholesale-qty-input"
                          value={sizes[sz] || 0}
                          onChange={(e) => handleBatchSizeChange(sz, Number(e.target.value))}
                        />
                        <button
                          type="button"
                          className="qty-btn qty-btn-sm"
                          aria-label={`Увеличить размер ${sz}`}
                          onClick={() => handleBatchSizeChange(sz, (sizes[sz] || 0) + 1)}
                        >
                          +
                        </button>
                      </div>
                    </div>
                  ))}

                  <div className="wholesale-tier-hint">
                    <span className={`tier-pill${pricing.discountPercent > 0 ? ' is-active' : ''}`}>
                      {pricing.discountLabel}
                    </span>
                    {pricing.nextTierMinQty && pricing.nextTierLabel && (
                      <span className="tier-next-note">
                        Ещё {Math.max(1, pricing.nextTierMinQty - pricing.actualQty)} шт. до{' '}
                        {pricing.nextTierLabel}
                      </span>
                    )}
                  </div>
                </div>
              )}
            </div>

            {/* DESIGN SERVICE OPTIONS (MUTUALLY EXCLUSIVE, ONE-TIME FEE) */}
            <div className="studio-control-group">
              <span className="studio-label">Услуги дизайнера (разово на макет)</span>
              <div className="service-options-stack">
                <label className="service-radio-row">
                  <input
                    type="radio"
                    name="studioDesignService"
                    checked={design.designService === 'none'}
                    onChange={() => handleSelectDesignService('none')}
                  />
                  <span>Без доработки (0 ₽)</span>
                </label>
                <label className="service-radio-row">
                  <input
                    type="radio"
                    name="studioDesignService"
                    checked={design.designService === 'prep_500'}
                    onChange={() => handleSelectDesignService('prep_500')}
                  />
                  <span>Доработка макета 300 DPI (+{formatRub(SITE_CONFIG.prices.designerHelp)})</span>
                </label>
                {showB2BDesignOption && (
                  <label className="service-radio-row">
                    <input
                      type="radio"
                      name="studioDesignService"
                      checked={design.designService === 'b2b_package_3000'}
                      onChange={() => handleSelectDesignService('b2b_package_3000')}
                    />
                    <span>
                      Дизайн-пакет мерча B2B (+{formatRub(SITE_CONFIG.prices.b2bDesignPackage)})
                    </span>
                  </label>
                )}
              </div>
            </div>

            {/* TRANSPARENT LINE-BY-LINE PRICE BREAKDOWN */}
            <div className="price-breakdown-card" aria-live="polite">
              <div className="price-bd-row">
                <span>
                  Основа ({garment.shortName} {garment.density})
                </span>
                <strong>{formatRub(pricing.baseUnitPrice)}</strong>
              </div>

              {pricing.sideBreakdowns.length === 0 ? (
                <div className="price-bd-row muted">
                  <span>Нанесение (чистая база)</span>
                  <span>0 ₽</span>
                </div>
              ) : (
                pricing.sideBreakdowns.map((sb) => (
                  <div key={sb.side} className="price-bd-row">
                    <span>{sb.summary}</span>
                    <strong>+{formatRub(sb.totalFee)}</strong>
                  </div>
                ))
              )}

              {pricing.discountPercent > 0 && (
                <div className="price-bd-row highlight">
                  <span>{pricing.discountLabel}</span>
                  <strong>{formatRub(pricing.finalUnitPrice)} / шт.</strong>
                </div>
              )}

              {pricing.designServiceFee > 0 && (
                <div className="price-bd-row">
                  <span>
                    {design.designService === 'b2b_package_3000'
                      ? 'Дизайн-пакет B2B (разово)'
                      : 'Доработка дизайнером (разово)'}
                  </span>
                  <strong>+{formatRub(pricing.designServiceFee)}</strong>
                </div>
              )}

              <div className="price-bd-total">
                <div>
                  <span className="price-label">
                    Итого{pricing.actualQty > 1 ? ` (${pricing.actualQty} шт.)` : ''}
                  </span>
                  {pricing.actualQty > 1 && (
                    <span className="price-unit-sub">
                      {formatRub(pricing.finalUnitPrice)} за штуку
                    </span>
                  )}
                </div>
                <span className="price-value">{formatRub(pricing.lineTotal)}</span>
              </div>
            </div>

            <button
              type="button"
              className="btn btn-primary btn-lg btn-full"
              disabled={pricing.actualQty === 0}
              onClick={onAddToCart}
            >
              {pricing.actualQty === 0
                ? 'Выберите хотя бы 1 размер'
                : editingCartItemId
                  ? `Сохранить изменения (${formatRub(pricing.lineTotal)}) ↗`
                  : `В корзину · ${formatRub(pricing.lineTotal)} ↗`}
            </button>

            <p className="price-footnote">
              Матовый зип-пакет включён. Срок производства {SITE_CONFIG.productionLeadTime}.
            </p>
          </aside>
        </div>
      </div>
    </section>
  );
}
