import { useRef, useState, type PointerEvent } from 'react';
import { GARMENTS, GARMENT_SIDES, PRINT_MAP } from '../config/site';
import { getActiveLayers } from '../lib/pricing';
import type { DesignLayer, GarmentId, GarmentSide } from '../types/store';

interface CanvasStageProps {
  garmentId: GarmentId;
  activeSide: GarmentSide;
  layersBySide: Record<GarmentSide, DesignLayer[]>;
  selectedLayerId: string | null;
  onChangeSide: (side: GarmentSide) => void;
  onSelectLayer: (layerId: string | null) => void;
  onUpdateLayer: (layerId: string, patch: Partial<DesignLayer>) => void;
  onDeleteLayer: (layerId: string) => void;
  onOpenUploadModal: () => void;
}

type DragAction =
  | {
      mode: 'move';
      layerId: string;
      startX: number;
      startY: number;
      origX: number;
      origY: number;
    }
  | {
      mode: 'scale';
      layerId: string;
      centerX: number;
      centerY: number;
      startDist: number;
      origScale: number;
    }
  | {
      mode: 'rotate';
      layerId: string;
      centerX: number;
      centerY: number;
      startAngleDeg: number;
      origRotation: number;
    };

function normalizeAngle(deg: number): number {
  let a = ((deg + 180) % 360 + 360) % 360 - 180;
  for (const snap of [-180, -90, 0, 90, 180]) {
    if (Math.abs(a - snap) <= 4) {
      a = snap === -180 ? 180 : snap;
      break;
    }
  }
  return Math.round(a);
}

export function CanvasStage({
  garmentId,
  activeSide,
  layersBySide,
  selectedLayerId,
  onChangeSide,
  onSelectLayer,
  onUpdateLayer,
  onDeleteLayer,
  onOpenUploadModal,
}: CanvasStageProps) {
  const [cleanPreview, setCleanPreview] = useState(false);
  const [dragState, setDragState] = useState<DragAction | null>(null);
  const zoneRef = useRef<HTMLDivElement | null>(null);
  const layerRefs = useRef<Record<string, HTMLDivElement | null>>({});

  const garment = GARMENTS[garmentId];
  const sideSpec = garment.sides[activeSide];
  const sideLayers = layersBySide[activeSide] || [];
  const activeCountOnSide = getActiveLayers(sideLayers).length;

  const startMove = (e: PointerEvent<HTMLDivElement>, layer: DesignLayer) => {
    if (cleanPreview) return;
    e.stopPropagation();
    onSelectLayer(layer.id);
    e.currentTarget.setPointerCapture(e.pointerId);
    setDragState({
      mode: 'move',
      layerId: layer.id,
      startX: e.clientX,
      startY: e.clientY,
      origX: layer.x,
      origY: layer.y,
    });
  };

  const startScale = (e: PointerEvent<HTMLButtonElement>, layer: DesignLayer) => {
    e.stopPropagation();
    const box = layerRefs.current[layer.id]?.getBoundingClientRect();
    if (!box) return;
    const centerX = box.left + box.width / 2;
    const centerY = box.top + box.height / 2;
    const startDist = Math.max(12, Math.hypot(e.clientX - centerX, e.clientY - centerY));

    e.currentTarget.setPointerCapture(e.pointerId);
    setDragState({
      mode: 'scale',
      layerId: layer.id,
      centerX,
      centerY,
      startDist,
      origScale: layer.scale,
    });
  };

  const startRotate = (e: PointerEvent<HTMLButtonElement>, layer: DesignLayer) => {
    e.stopPropagation();
    const box = layerRefs.current[layer.id]?.getBoundingClientRect();
    if (!box) return;
    const centerX = box.left + box.width / 2;
    const centerY = box.top + box.height / 2;
    const startAngleDeg = (Math.atan2(e.clientY - centerY, e.clientX - centerX) * 180) / Math.PI;

    e.currentTarget.setPointerCapture(e.pointerId);
    setDragState({
      mode: 'rotate',
      layerId: layer.id,
      centerX,
      centerY,
      startAngleDeg,
      origRotation: layer.rotation,
    });
  };

  const handlePointerMove = (e: PointerEvent<HTMLElement>) => {
    if (!dragState) return;

    if (dragState.mode === 'move') {
      const zoneRect = zoneRef.current?.getBoundingClientRect();
      if (!zoneRect || zoneRect.width === 0 || zoneRect.height === 0) return;
      const dxPct = ((e.clientX - dragState.startX) / zoneRect.width) * 100;
      const dyPct = ((e.clientY - dragState.startY) / zoneRect.height) * 100;
      const nextX = Math.max(8, Math.min(92, Math.round(dragState.origX + dxPct)));
      const nextY = Math.max(8, Math.min(92, Math.round(dragState.origY + dyPct)));
      onUpdateLayer(dragState.layerId, { x: nextX, y: nextY });
      return;
    }

    if (dragState.mode === 'scale') {
      const currDist = Math.max(10, Math.hypot(e.clientX - dragState.centerX, e.clientY - dragState.centerY));
      const ratio = currDist / dragState.startDist;
      const nextScale = Math.max(35, Math.min(140, Math.round(dragState.origScale * ratio)));
      onUpdateLayer(dragState.layerId, { scale: nextScale });
      return;
    }

    if (dragState.mode === 'rotate') {
      const currAngle =
        (Math.atan2(e.clientY - dragState.centerY, e.clientX - dragState.centerX) * 180) / Math.PI;
      const delta = currAngle - dragState.startAngleDeg;
      const nextRotation = normalizeAngle(dragState.origRotation + delta);
      onUpdateLayer(dragState.layerId, { rotation: nextRotation });
    }
  };

  const endDrag = () => {
    if (dragState) setDragState(null);
  };

  const sideTitle = GARMENT_SIDES.find((s) => s.id === activeSide)?.label || 'Спереди';

  return (
    <div className="preview-stage-card">
      {/* 4-SIDE VIEW SWITCHER (BasePrint-inspired, Neo-Swiss style) */}
      <div className="preview-stage-bar stage-bar-wrap">
        <div className="side-tabs" role="tablist" aria-label="Ракурс изделия">
          {GARMENT_SIDES.map((side) => {
            const count = getActiveLayers(layersBySide[side.id]).length;
            const isSelected = activeSide === side.id;
            return (
              <button
                key={side.id}
                type="button"
                role="tab"
                aria-selected={isSelected}
                className={`side-tab-btn${isSelected ? ' active' : ''}`}
                onClick={() => onChangeSide(side.id)}
              >
                <span>{side.label}</span>
                {count > 0 && <span className="side-tab-badge">{count}</span>}
              </button>
            );
          })}
        </div>

        <button
          type="button"
          className="preview-frame-toggle"
          onClick={() => {
            setCleanPreview((v) => !v);
            onSelectLayer(null);
          }}
        >
          {cleanPreview ? 'Показать рамку' : 'Чистое превью'}
        </button>
      </div>

      {/* GARMENT PHOTO + PRINT ZONE + MULTI-LAYER TRANSFORM CANVAS */}
      <div
        className="preview-canvas"
        onClick={() => onSelectLayer(null)}
        onPointerMove={handlePointerMove}
        onPointerUp={endDrag}
        onPointerCancel={endDrag}
      >
        <img
          src={sideSpec.image}
          alt={`${garment.title} — ${sideTitle}`}
          width={1024}
          height={1024}
          fetchPriority="high"
          className="preview-garment-img"
        />

        <div
          ref={zoneRef}
          className={`print-zone-box${cleanPreview ? ' is-clean' : ''}${
            activeSide === 'leftSleeve' || activeSide === 'rightSleeve' ? ' is-sleeve' : ''
          }`}
          style={{
            top: `${sideSpec.zone.topPercent}%`,
            left: `${sideSpec.zone.leftPercent}%`,
            width: `${sideSpec.zone.widthPercent}%`,
            height: `${sideSpec.zone.heightPercent}%`,
          }}
        >
          {sideLayers.length === 0 && !cleanPreview && (
            <button
              type="button"
              className="print-zone-empty-cta"
              onClick={(e) => {
                e.stopPropagation();
                onOpenUploadModal();
              }}
            >
              <span className="preview-empty-plus" aria-hidden="true">
                +
              </span>
              <span className="preview-empty-text">Добавить принт</span>
              <span className="print-zone-empty-sub">{sideTitle}</span>
            </button>
          )}

          {sideLayers.map((layer) => {
            const isSelected = !cleanPreview && layer.id === selectedLayerId;
            const imgSrc =
              layer.kind === 'template' && layer.templateId
                ? PRINT_MAP[layer.templateId].studioSvg
                : layer.kind === 'upload'
                  ? layer.imageDataUrl
                  : null;

            const widthPercent =
              layer.kind === 'text'
                ? Math.min(96, Math.round(layer.scale * 0.86))
                : Math.min(98, Math.round(layer.scale * 0.68));

            const fontSizePx = Math.max(10, Math.round((layer.scale / 100) * 18));

            return (
              <div
                key={layer.id}
                ref={(el) => {
                  layerRefs.current[layer.id] = el;
                }}
                className={`canvas-layer${isSelected ? ' is-selected' : ''}${
                  dragState?.layerId === layer.id ? ' is-dragging' : ''
                }`}
                style={{
                  left: `${layer.x}%`,
                  top: `${layer.y}%`,
                  width: `${widthPercent}%`,
                  transform: `translate(-50%, -50%) rotate(${layer.rotation}deg)`,
                }}
                onClick={(e) => {
                  if (cleanPreview) return;
                  e.stopPropagation();
                  onSelectLayer(layer.id);
                }}
                onPointerDown={(e) => startMove(e, layer)}
              >
                {imgSrc && (
                  <img
                    src={imgSrc}
                    alt={layer.fileName || layer.templateId || 'Принт'}
                    className="canvas-layer-img"
                    draggable={false}
                  />
                )}

                {layer.kind === 'text' && (
                  <span
                    className="canvas-layer-text"
                    style={{
                      color:
                        layer.textColor || (garmentId === 'hoodie' ? '#FFFFFF' : '#17181D'),
                      fontFamily:
                        layer.fontFamily === 'Inter' ? 'var(--font-sans)' : 'var(--font-display)',
                      fontSize: `${fontSizePx}px`,
                    }}
                  >
                    {layer.text && layer.text.trim().length > 0 ? layer.text : 'Введите текст'}
                  </span>
                )}

                {isSelected && (
                  <>
                    <button
                      type="button"
                      className="layer-handle layer-handle-delete"
                      aria-label="Удалить слой"
                      title="Удалить слой"
                      onPointerDown={(e) => e.stopPropagation()}
                      onClick={(e) => {
                        e.stopPropagation();
                        onDeleteLayer(layer.id);
                      }}
                    >
                      ×
                    </button>

                    <button
                      type="button"
                      className="layer-handle layer-handle-scale"
                      aria-label="Изменить размер слоя"
                      title="Потяните, чтобы изменить размер"
                      onClick={(e) => e.stopPropagation()}
                      onPointerDown={(e) => startScale(e, layer)}
                    >
                      ↘
                    </button>

                    <button
                      type="button"
                      className="layer-handle layer-handle-rotate"
                      aria-label="Повернуть слой"
                      title="Потяните, чтобы повернуть"
                      onClick={(e) => e.stopPropagation()}
                      onPointerDown={(e) => startRotate(e, layer)}
                    >
                      ↻
                    </button>
                  </>
                )}
              </div>
            );
          })}
        </div>
      </div>

      <div className="preview-stage-footer">
        <span className="preview-bar-title">
          {garment.title} · {sideTitle}
        </span>
        <span className="preview-bar-meta">
          {activeCountOnSide > 0
            ? `Слоёв на стороне: ${activeCountOnSide} · тяни ↘ для размера, ↻ для поворота`
            : 'Чистая сторона · выберите шаблон, файл или текст'}
        </span>
      </div>
    </div>
  );
}
