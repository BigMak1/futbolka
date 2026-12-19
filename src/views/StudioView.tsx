import { useRef, useState, type PointerEvent } from 'react';
import { GARMENTS, PRINTS, PRINT_MAP, SITE_CONFIG, formatRub } from '../config/site';
import { trackEvent } from '../lib/analytics';
import { getDesignPrintLabel, getDesignUnitPrice } from '../lib/order';
import type { GarmentId, PrintTemplateId, SizeCode, StudioDesign } from '../types/store';

interface StudioViewProps {
  design: StudioDesign;
  editingCartItemId: string | null;
  onChangeDesign: (next: StudioDesign) => void;
  onOpenUploadModal: () => void;
  onOpenSizeGuide: () => void;
  onAddToCart: () => void;
}

const SIZES: SizeCode[] = ['S', 'M', 'L', 'XL'];

export function StudioView({
  design,
  editingCartItemId,
  onChangeDesign,
  onOpenUploadModal,
  onOpenSizeGuide,
  onAddToCart,
}: StudioViewProps) {
  const [hideEmptyFrame, setHideEmptyFrame] = useState(false);
  const [isDragging, setIsDragging] = useState(false);
  const stageRef = useRef<HTMLDivElement | null>(null);
  const dragStartRef = useRef<{
    clientX: number;
    clientY: number;
    startOffsetX: number;
    startOffsetY: number;
  } | null>(null);

  const garment = GARMENTS[design.garmentId];
  const unitPrice = getDesignUnitPrice(design);
  const printLabel = getDesignPrintLabel(design);

  const hasVisualPrint =
    (design.printMode === 'template' && Boolean(design.templateId)) ||
    (design.printMode === 'custom' && Boolean(design.customPrintDataUrl)) ||
    Boolean(design.caption.trim());

  const activePrintSrc =
    design.printMode === 'template' && design.templateId
      ? PRINT_MAP[design.templateId].studioSvg
      : design.printMode === 'custom'
        ? design.customPrintDataUrl
        : null;

  const handleSelectGarment = (garmentId: GarmentId) => {
    if (garmentId === design.garmentId) return;
    trackEvent('select_garment', { garmentId, price: GARMENTS[garmentId].price });
    onChangeDesign({
      ...design,
      garmentId,
      offsetX: 0,
      offsetY: 0,
    });
  };

  const handleSelectTemplate = (templateId: PrintTemplateId) => {
    trackEvent('select_print', { mode: 'template', templateId });
    setHideEmptyFrame(false);
    onChangeDesign({
      ...design,
      printMode: 'template',
      templateId,
    });
  };

  const handleClearPrint = () => {
    trackEvent('select_print', { mode: 'none' });
    onChangeDesign({
      ...design,
      printMode: 'none',
      templateId: null,
      customPrintDataUrl: null,
      customPrintName: null,
      caption: '',
      offsetX: 0,
      offsetY: 0,
      scale: 100,
    });
  };

  const handlePointerDown = (e: PointerEvent<HTMLDivElement>) => {
    if (!hasVisualPrint) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    setIsDragging(true);
    dragStartRef.current = {
      clientX: e.clientX,
      clientY: e.clientY,
      startOffsetX: design.offsetX,
      startOffsetY: design.offsetY,
    };
  };

  const handlePointerMove = (e: PointerEvent<HTMLDivElement>) => {
    if (!isDragging || !dragStartRef.current || !stageRef.current) return;
    const rect = stageRef.current.getBoundingClientRect();
    const dxPercent = ((e.clientX - dragStartRef.current.clientX) / rect.width) * 100;
    const dyPercent = ((e.clientY - dragStartRef.current.clientY) / rect.height) * 100;

    const nextX = Math.max(-14, Math.min(14, Math.round(dragStartRef.current.startOffsetX + dxPercent)));
    const nextY = Math.max(-12, Math.min(18, Math.round(dragStartRef.current.startOffsetY + dyPercent)));

    onChangeDesign({
      ...design,
      offsetX: nextX,
      offsetY: nextY,
    });
  };

  const handlePointerUp = () => {
    setIsDragging(false);
    dragStartRef.current = null;
  };

  const zone = garment.previewZone;

  return (
    <section className="studio-view">
      <div className="container">
        <div className="studio-topbar">
          <h1 className="page-title" style={{ fontSize: 'clamp(26px, 2.7vw, 36px)' }}>
            Конструктор
          </h1>
          <span className="studio-status-hint">
            МАКЕТ ОБНОВЛЯЕТСЯ МГНОВЕННО · ПЕРЕТАЩИ ПРИНТ НА ПРЕВЬЮ
          </span>
        </div>

        <div className="studio-workspace">
          {/* LEFT PANEL: 01 / GRAPHICS */}
          <aside className="studio-panel" aria-label="Выбор принта">
            <p className="eyebrow">01 / ГРАФИКА</p>
            <h2 className="panel-heading">Выбери принт</h2>
            <p className="panel-subcopy">
              Начни с шаблона, загрузи свой файл или оставь чистую базу без принта.
            </p>

            <button
              type="button"
              className="btn btn-secondary btn-full"
              onClick={onOpenUploadModal}
            >
              ↑ Загрузить свой принт
            </button>

            <div className="template-grid">
              {PRINTS.map((print) => {
                const isActive = design.printMode === 'template' && design.templateId === print.id;
                return (
                  <button
                    key={print.id}
                    type="button"
                    className={`template-btn${isActive ? ' active' : ''}`}
                    aria-pressed={isActive}
                    onClick={() => handleSelectTemplate(print.id)}
                  >
                    <div className="template-thumb" style={{ backgroundColor: print.swatchBg }}>
                      <img src={print.studioSvg} alt={print.name} />
                      {isActive && (
                        <span className="template-check" aria-hidden="true">
                          ✓
                        </span>
                      )}
                    </div>
                    <span className="template-name">{print.name}</span>
                  </button>
                );
              })}
            </div>

            <button
              type="button"
              className={`btn btn-sm btn-full ${
                !hasVisualPrint ? 'btn-primary' : 'btn-secondary'
              }`}
              onClick={handleClearPrint}
            >
              {!hasVisualPrint ? 'Чистая база без принта ✓' : 'Снять принт (чистая база)'}
            </button>

            <div className="studio-divider" />

            <div className="studio-control-group">
              <label htmlFor="studio-caption-input" className="studio-label">
                Подпись или дата (необязательно)
              </label>
              <input
                id="studio-caption-input"
                type="text"
                maxLength={32}
                value={design.caption}
                placeholder="Например: SPB / 2026"
                className="field-input"
                style={{ minHeight: 42, padding: '8px 12px' }}
                onChange={(e) => onChangeDesign({ ...design, caption: e.target.value })}
              />
            </div>

            {hasVisualPrint && (
              <div className="studio-control-group">
                <div className="studio-label-row">
                  <label htmlFor="studio-scale-range" className="studio-label">
                    Размер принта
                  </label>
                  <span style={{ fontSize: 12.5, fontWeight: 600, color: 'var(--text-secondary)' }}>
                    {design.scale}%
                  </span>
                </div>
                <input
                  id="studio-scale-range"
                  type="range"
                  min={75}
                  max={125}
                  value={design.scale}
                  className="studio-range"
                  onChange={(e) => onChangeDesign({ ...design, scale: Number(e.target.value) })}
                />
              </div>
            )}

            <label className="upsell-card">
              <input
                type="checkbox"
                checked={design.designerHelp}
                onChange={(e) => {
                  const checked = e.target.checked;
                  trackEvent('toggle_designer_help', { enabled: checked, garmentId: design.garmentId });
                  onChangeDesign({ ...design, designerHelp: checked });
                }}
              />
              <span>
                <span className="upsell-title">
                  Доработка макета дизайнером (+{SITE_CONFIG.prices.designerHelp} ₽)
                </span>
                <span className="upsell-desc">
                  Уберём фон, подгоним композицию и подготовим файл 300 DPI для идеальной DTF-печати.
                </span>
              </span>
            </label>
          </aside>

          {/* CENTER STAGE: LIVE PREVIEW */}
          <div className="preview-stage-card">
            <div className="preview-stage-bar">
              <span className="preview-bar-title">Вид спереди</span>
              <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                {!hasVisualPrint && (
                  <button
                    type="button"
                    className="preview-frame-toggle"
                    onClick={() => setHideEmptyFrame((v) => !v)}
                  >
                    {hideEmptyFrame ? 'Показать зону принта' : 'Вид чистой базы'}
                  </button>
                )}
                <span className="preview-bar-meta">ПРЕДПРОСМОТР / 01</span>
              </div>
            </div>

            <div className="preview-canvas" ref={stageRef}>
              <img
                src={garment.studioImage}
                alt={garment.title}
                width={1024}
                height={1024}
                fetchPriority="high"
                className="preview-garment-img"
              />

              {!hasVisualPrint && !hideEmptyFrame && (
                <button
                  type="button"
                  className="preview-empty-slot"
                  style={{
                    top: `${zone.topPercent}%`,
                    left: `${zone.leftPercent}%`,
                    width: `${zone.widthPercent}%`,
                    minHeight: '112px',
                  }}
                  onClick={onOpenUploadModal}
                >
                  <span className="preview-empty-plus" aria-hidden="true">
                    +
                  </span>
                  <span className="preview-empty-text">Свой принт</span>
                </button>
              )}

              {hasVisualPrint && (
                <div
                  className={`preview-print-layer${isDragging ? ' dragging' : ''}`}
                  style={{
                    top: `${zone.topPercent + design.offsetY}%`,
                    left: `${zone.leftPercent + design.offsetX}%`,
                    width: `${Math.round((zone.widthPercent * design.scale) / 100)}%`,
                  }}
                  title="Потяните, чтобы сдвинуть принт"
                  onPointerDown={handlePointerDown}
                  onPointerMove={handlePointerMove}
                  onPointerUp={handlePointerUp}
                  onPointerCancel={handlePointerUp}
                >
                  {activePrintSrc && (
                    <img
                      src={activePrintSrc}
                      alt={printLabel}
                      className="preview-print-img"
                      style={{ maxHeight: 165 }}
                    />
                  )}
                  {design.caption.trim() && (
                    <span
                      className={`preview-caption-text ${
                        design.garmentId === 'hoodie' ? 'on-dark' : 'on-light'
                      }`}
                    >
                      {design.caption.trim()}
                    </span>
                  )}
                </div>
              )}
            </div>

            <div className="preview-stage-footer">
              <span className="preview-bar-title">
                {garment.title} · {garment.density}
              </span>
              <span className="preview-bar-meta">
                {hasVisualPrint
                  ? 'Потяните принт, чтобы поправить положение'
                  : 'Макет для предварительного просмотра'}
              </span>
            </div>
          </div>

          {/* RIGHT PANEL: 02 / BASE GARMENT & CHECKOUT */}
          <aside className="studio-panel studio-panel-base" aria-label="Параметры изделия">
            <p className="eyebrow">02 / ОСНОВА</p>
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
                    <span className="garment-choice-price">{formatRub(item.price)}</span>
                    {isSelected && <span className="active-dot" aria-hidden="true" />}
                  </button>
                );
              })}
            </div>

            <p className="panel-subcopy">{garment.fabricLine}</p>

            <div className="studio-control-group">
              <div className="size-header-row">
                <span className="studio-label">Размер</span>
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

              <div className="size-grid" role="group" aria-label="Выбор размера">
                {SIZES.map((sz) => (
                  <button
                    key={sz}
                    type="button"
                    className={`size-btn${design.size === sz ? ' active' : ''}`}
                    aria-pressed={design.size === sz}
                    onClick={() => onChangeDesign({ ...design, size: sz })}
                  >
                    {sz}
                  </button>
                ))}
              </div>
            </div>

            <div className="studio-divider" />

            <div className="active-layer-box">
              <span className="active-layer-label">СЛОЙ ПЕЧАТИ</span>
              <span className="active-layer-val">{printLabel}</span>
              {design.designerHelp && (
                <span className="active-layer-extra">
                  + Доработка макета дизайнером ({formatRub(SITE_CONFIG.prices.designerHelp)})
                </span>
              )}
            </div>

            <div style={{ marginTop: 'auto', display: 'flex', flexDirection: 'column', gap: 12, paddingTop: 12 }}>
              <div className="price-row">
                <span className="price-label">Стоимость</span>
                <span className="price-value">{formatRub(unitPrice)}</span>
              </div>

              <button type="button" className="btn btn-primary btn-lg btn-full" onClick={onAddToCart}>
                {editingCartItemId ? 'Сохранить изменения ↗' : 'В корзину ↗'}
              </button>

              <p className="price-footnote">
                Печать DTF и матовый зип-пакет уже включены. Готовность {SITE_CONFIG.productionLeadTime}.
              </p>
            </div>
          </aside>
        </div>
      </div>
    </section>
  );
}
